"""Read-only Link status-carrier reference and replay of exported diagnostics.
No Android, network, vehicle or control IO. Geometry agreement is same-source only.
"""
import argparse
import collections
import math
import json
import zipfile

TTL = 2000


def integer(v, maximum):
    return type(v) is int and 0 <= v <= maximum


def coordinate(v, bound):
    return type(v) in (int, float) and math.isfinite(v) and abs(v) <= bound


def normalize(d):
    n = d.get('laneCount')
    if not integer(n, 32) or n == 0:
        return None
    def codes(k):
        a = d.get(k)
        return a if type(a) is list and len(a) == n and all(integer(v, 255) for v in a) else None
    b, f, o = (codes(k) for k in ('backLane', 'frontLane', 'optimalLane'))
    if b is None or f is None:
        return None
    optimal = o is not None and all(v == 255 or f[i] != 255 for i, v in enumerate(o))
    rows = [dict(index=i, back_code=b[i], front_code=f[i], advised=f[i] != 255) for i in range(n)]
    if optimal:
        for i, v in enumerate(o): rows[i]['optimal_code'] = v
    return dict(source='amap_link_14', count=n, lanes=rows, control_input=False,
                absolute_mapping_verified=False, absolute_lane_index=None)


def selected_route(d):
    try:
        rid = d['highlightRoute']
        if not integer(rid, 4294967295): return None
        r = d['info'][str(rid)]
        ss = r['segmentInfo']
        if not isinstance(ss, list) or not 1 <= len(ss) <= 8192: return None
        total = r['routeLength']
        if not integer(total, 2000000) or not total: return None
        lengths = [s['length'] for s in ss]
        if not all(integer(x, 2000000) for x in lengths) or abs(sum(lengths)-total)>max(50,total*.02): return None
        out = []; last = None; first = None; points = 0
        for s in ss:
            links = []
            if not isinstance(s['linkInfo'], list) or not s['linkInfo']: return None
            for l in s['linkInfo']:
                a, b = l['lat'], l['lon']
                if type(a) is not list or type(b) is not list or len(a)!=len(b) or len(a)<2: return None
                p = list(zip(a,b)); points += len(p)
                if points>50000 or any(not coordinate(y,90) or not coordinate(x,180) or (x==y==0) for y,x in p): return None
                # Only accept connected links; no stitching disconnected alternatives.
                if last is not None and last!=p[0]: return None
                if first is None: first=p[0]
                last=p[-1]; links.append(p)
            out.append(links)
        start,end=(r[k]["coor"] for k in ("routeStartPoint","routeEndPoint"))
        if first!=(start["y"],start["x"]) or last!=(end["y"],end["x"]): return None
        return rid,out
    except (KeyError, TypeError, IndexError, ValueError, OverflowError):
        return None


def location_context(route, d):
    if route is None or d.get('isMatchNaviPath') is not True: return None
    try:
        s,l,p = (d[k] for k in ('currentSegmentIndex','currentLinkIndex','currentPointIndex'))
        if not all(integer(v,50000) for v in (s,l,p)): return None
        line=route[1][s][l]
        if p>=len(line): return None
        y,x=d['coords']['lat'],d['coords']['lon']
        if not coordinate(y,90) or not coordinate(x,180) or (x==y==0): return None
        # Distance to the indexed link (same-source internal consistency, not GPS accuracy).
        c=math.cos(math.radians(y))*111320
        xy=[((b-x)*c,(a-y)*111320) for a,b in line]
        best=float('inf')
        for (a,b),(u,v) in zip(xy,xy[1:]):
            dx,dy=u-a,v-b; den=dx*dx+dy*dy
            t=max(0,min(1,-(a*dx+b*dy)/den)) if den else 0
            best=min(best,math.hypot(a+t*dx,b+t*dy))
        if best>10: return None  # diagnostic threshold, not physical lane accuracy
        return dict(route_id=route[0],segment_index=s,link_index=l,point_index=p)
    except (KeyError, TypeError, IndexError, ValueError, OverflowError):
        return None


class Observer:
    def __init__(self): self.reset(None)
    def reset(self, epoch):
        self.epoch=epoch; self.route=None; self.progress=None; self.loc=None; self.lane=None; self.last=-1
    def context(self, now):
        if self.route is None or self.progress is None or self.loc is None: return None
        t,wall,seg=self.progress; lt,c=self.loc
        if not 0<=now-t<TTL or not 0<=now-lt<TTL or c['segment_index']!=seg: return None
        return c
    def accept(self, epoch, typ, d, t, wall):
        if epoch is None or epoch!=self.epoch or not integer(t,2**53-1) or not integer(wall,2**53-1) or not wall or t<self.last: return 'rejected_epoch_or_time'
        self.last=t; d=d if type(d) is dict else {}
        if typ in (3,19,20,100,200):
            self.route=self.progress=self.loc=self.lane=None
        elif typ==2:
            self.route=selected_route(d); self.progress=self.loc=self.lane=None
            return 'route_valid' if self.route else 'route_invalid'
        elif typ==4:
            seg=d.get('curSegIdx')
            if self.route is None or d.get('pathID')!=self.route[0] or not integer(seg,len(self.route[1])-1):
                self.progress=self.loc=self.lane=None
                return 'progress_unbound'
            if self.progress is not None and self.progress[2]!=seg: self.loc=self.lane=None
            self.progress=(t,wall,seg)
        elif typ==16:
            c=location_context(self.route,d)
            self.loc=(t,c) if c else None
            if c is None or (self.progress is not None and self.progress[2]!=c['segment_index']): self.lane=None
        elif typ==15:
            self.lane=None
            return 'withdrawal'
        elif typ==14:
            self.lane=None
            candidate=normalize(d); c=self.context(t)
            if candidate is None: return 'invalid_guide'
            if c is None: return 'guide_without_road_context'
            self.lane=(t,wall,c['segment_index'],candidate)
            return 'guide_with_road_context'
        return 'accepted'
    def snapshot(self, now):
        c=self.context(now)
        if c is None or self.lane is None: return None
        t,wall,seg,candidate=self.lane
        pt,pwall,_=self.progress
        if seg!=c['segment_index'] or not 0<=now-t<TTL or pt<t or not 0<=pwall-wall<TTL: return None
        return dict(version=1, scope='display_only', carrier='navigation_status', generated_at_ms=pwall,
                    observed_at_ms=wall, observation_age_ms=now-t, road_context=dict(c, same_source_geometry=True), candidate=candidate)


def replay(path, allow_selected_geometry=False):
    with zipfile.ZipFile(path) as z:
        rows=[json.loads(l) for n in z.namelist() if n.endswith('.jsonl') for l in z.open(n)]
    # Use original packet receipt, not diagnostic writer time; stable order within each packet.
    events=[]
    for i,e in enumerate(rows):
        k=e.get('event'); d=e.get('data') or {}; t=e.get('mono_ms'); w=e.get('wall_ms')
        if not integer(t,2**53-1) or not integer(w,2**53-1): continue
        if k=='amap_link_packet':
            rt=d.get('received_mono_ms')
            if not integer(rt,t) or d.get('parse_status')!='decoded': continue
            if d.get('truncated') is not False:
                # A truncated route update is still a withdrawal barrier. Only the
                # explicitly requested diagnostic mode may salvage selected geometry.
                d=dict(d,payload={'datas':[i if allow_selected_geometry else {'type':2,'data':None} for i in d.get('payload',{}).get('datas',[]) if i.get('type')==2]})
            events.append((rt,i,k,d,w-(t-rt)))
        elif k in ('amap_link_capture','amap_auto_packet'):
            events.append((t,i,k,d,w))
    events.sort(key=lambda x:(x[0],x[1]))
    obs=Observer(); counts=collections.Counter(); guides=set(); sent=set(); best=set(); example=None
    for t,_,k,d,w in events:
        if k=='amap_link_capture':
            obs.reset(d.get('epoch') if d.get('authenticated') is True and d.get('subscribed') is True else None); continue
        if k=='amap_auto_packet':
            if obs.epoch is not None: counts['source_switch']+=1; obs.reset(None)
            continue
        for item in d.get('payload',{}).get('datas',[]):
            typ=item.get('type'); data=item.get('data'); reason=obs.accept(d.get('epoch'),typ,data,t,w)
            if typ in (2,14,15): counts[reason]+=1
            if typ==14: guides.add(t)
            # Candidate is published only with a new progress/status snapshot, not a lane-triggered control update.
            if typ==4:
                v=obs.snapshot(t)
                if v:
                    sent.add(obs.lane[0]); counts['eligible_status_snapshots']+=1
                    if any(r.get('optimal_code',255)!=255 for r in v['candidate']['lanes']): best.add(obs.lane[0]); example=v
                    assert v['candidate']['absolute_lane_index'] is None and v['candidate']['control_input'] is False
                    assert obs.snapshot(obs.lane[0]+TTL) is None
            if typ in (3,19,20,100,200,15): assert obs.lane is None
    return dict(counts,guide_events=len(guides),unique_eligible_guides=len(sent),unique_optimal_guides=len(best)),example


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('archive'); p.add_argument('--selected-geometry-only',action='store_true',help='Diagnostic salvage of selected route inside a truncated export'); p.add_argument('--example',help='Optional private local status extension JSON'); a=p.parse_args()
    report,example=replay(a.archive,a.selected_geometry_only); print(json.dumps(report,sort_keys=True))
    if a.example and example:
        with open(a.example,'w') as f: json.dump(example,f)
