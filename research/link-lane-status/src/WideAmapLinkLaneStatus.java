package com.navipilot.obf;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Read-only Link candidate lease. Caller must bind an authenticated source epoch
 * and verify the selected road geometry before providing location indices. */
public final class WideAmapLinkLaneStatus {
    static final long TTL = 2000;
    private long last=-1, route=-1, progressAt=-1, progressWall=0, locRoute=-1, locAt=-1, laneAt=-1, laneWall=0;
    private int segment=-1, locSegment=-1, link=-1, point=-1, laneSegment=-1;
    private Map<String,Object> candidate;

    private static Map<String,Object> object(Object... pairs) {
        Map<String,Object> m=new LinkedHashMap<>();
        for(int i=0;i<pairs.length;i+=2)m.put((String)pairs[i],pairs[i+1]);
        return m;
    }
    private static boolean fresh(long t,long now){return t>=0 && now>=t && now-t<TTL;}
    private static boolean index(int v){return v>=0 && v<=50000;}
    private boolean ordered(long t){if(t<0||t<last)return false;last=t;return true;}
    private void clearLane(){candidate=null;laneAt=-1;laneWall=0;laneSegment=-1;}
    private void clearContext(){route=-1;segment=-1;progressAt=-1;progressWall=0;locRoute=-1;locAt=-1;locSegment=link=point=-1;clearLane();}
    public void reset(){last=-1;clearContext();}
    public void invalidate(long t){if(ordered(t))clearContext();}
    public void hide(long t){if(ordered(t))clearLane();}
    public void progress(long t,long wall,long routeId,int s){
        if(!ordered(t))return;
        if(wall<=0||routeId<0||routeId>4294967295L||!index(s)){clearContext();return;}
        if(route!=routeId||segment!=s){clearLane();if(locRoute!=routeId||locSegment!=s)locAt=-1;}
        route=routeId;segment=s;progressAt=t;progressWall=wall;
    }
    /** Caller supplies only indices already checked against selected road geometry. */
    public void location(long t,long routeId,int s,int l,int p){
        if(!ordered(t))return;
        if(routeId<0||routeId>4294967295L||!index(s)||!index(l)||!index(p)){locAt=-1;clearLane();return;}
        locRoute=routeId;locSegment=s;link=l;point=p;locAt=t;
        if(route!=routeId||segment!=s)clearLane();
    }
    private boolean context(long t){return route>=0&&route==locRoute&&segment==locSegment&&fresh(progressAt,t)&&fresh(locAt,t);}
    private static boolean codes(int[] a,int n){if(a==null||a.length!=n)return false;for(int v:a)if(v<0||v>255)return false;return true;}
    public boolean guide(long t,long wall,int n,int[] back,int[] front,int[] optimal){
        if(!ordered(t))return false;
        clearLane();
        if(wall<=0||!context(t)||n<1||n>32||!codes(back,n)||!codes(front,n))return false;
        boolean useOptimal=codes(optimal,n);
        if(useOptimal)for(int i=0;i<n;i++)if(optimal[i]!=255&&front[i]==255)useOptimal=false;
        List<Map<String,Object>> rows=new ArrayList<>();
        for(int i=0;i<n;i++){
            Map<String,Object> r=object("index",i,"back_code",back[i],"front_code",front[i],"advised",front[i]!=255);
            if(useOptimal)r.put("optimal_code",optimal[i]);rows.add(r);
        }
        candidate=object("source","amap_link_14","count",n,"lanes",rows,"absolute_lane_index",null,"absolute_mapping_verified",false,"control_input",false);
        laneAt=t;laneWall=wall;laneSegment=segment;return true;
    }
    public Map<String,Object> snapshot(long now,long statusWall){
        if(candidate==null||!context(now)||!fresh(laneAt,now)||laneSegment!=segment||progressAt<laneAt||statusWall!=progressWall||statusWall<laneWall||statusWall-laneWall>=TTL)return null;
        return object("version",1,"scope","display_only","carrier","navigation_status","generated_at_ms",statusWall,
            "observed_at_ms",laneWall,"observation_age_ms",now-laneAt,
            "road_context",object("route_id",route,"segment_index",segment,"link_index",link,"point_index",point,"same_source_geometry",true),"candidate",candidate);
    }
}
