package com.navipilot.obf;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import java.util.Map;
import org.json.*;
/** Display-only extension to existing guidance_current; no writes to driving fields. */
public final class WideLaneLive {
    private static final String FIELD="amap_lane_candidate";
    private static final long TTL=2000, MATCH=1000, AUTO_MAX_AGE=180000, AUTO_PROGRESS_TTL=3000;
    private static long autoAt=-1, autoSeg=-1, autoTotal=-1, autoRemain=-1, autoPoint=-1;
    private static String selected="";
    private static long epoch, lastLink=-1, path=-1, progress=-1, receipt=-1, wall=-1;
    private static JSONObject candidate;
    private static int[] phaseCodes, phaseSeconds;
    private static long phaseAt=-1, phaseWall=-1;
    private static void clearPhase(){phaseCodes=phaseSeconds=null;phaseAt=phaseWall=-1;}
    private static int phaseInt(Object n,int max){
        long v=id(n);return v>=0&&v<=max?(int)v:-1;
    }
    private static void capturePhase(JSONObject data,long at,long stamp)throws JSONException{
        clearPhase();
        if(data==null||phaseInt(data.opt("eventType"),100000)!=26035||path<0||!fresh(progress,at))return;
        JSONArray infos=data.optJSONArray("commonInfos");
        if(infos==null||infos.length()==0||infos.length()>32)return;
        java.util.ArrayList<Integer> codes=new java.util.ArrayList<>(), secs=new java.util.ArrayList<>();
        for(int i=0;i<infos.length();i++){
            JSONObject info=infos.optJSONObject(i);
            JSONArray states=info==null?null:info.optJSONArray("statusInfos");
            if(states==null||states.length()>16)return;
            for(int j=0;j<states.length();j++){
                JSONObject row=states.optJSONObject(j);
                if(row==null)return;
                int remain=phaseInt(row.opt("remainTime"),999);
                if(remain<1)continue;
                if(codes.size()>=128)return;
                // Keep all same-countdown candidates, including unsupported actions.
                int raw=phaseInt(row.opt("status"),255);
                codes.add(phaseInt(row.opt("mainAction"),255)==8?raw:-1);secs.add(remain);
            }
        }
        phaseCodes=new int[codes.size()];phaseSeconds=new int[secs.size()];
        for(int i=0;i<codes.size();i++){phaseCodes[i]=codes.get(i);phaseSeconds[i]=secs.get(i);}
        phaseAt=at;phaseWall=stamp;
    }
    private static JSONObject decoratePhase(JSONObject value,Map stamps){
        if(value==null)return null;
        try{
            JSONObject out=new JSONObject(value.toString());out.remove("experimental_link_phase");
            long now=SystemClock.elapsedRealtime(),w=System.currentTimeMillis();
            if(!"com.autonavi.minimap".equals(selected)||!"amap_link".equals(out.optString("source"))
                ||!Boolean.TRUE.equals(out.opt("visible"))||!fresh(progress,now)||phaseAt<0||phaseWall<=0
                ||w<phaseWall||w-phaseWall>=WideLinkPhasePreview.MAX_AGE_MS)return out;
            Object ts=stamps==null?null:stamps.get("traffic_signal");
            if(!(ts instanceof Long)||w<(Long)ts||w-(Long)ts>=WideLinkPhasePreview.MAX_AGE_MS)return out;
            JSONObject counter=out.optJSONObject("ui_counter");
            int remain=counter==null?-1:phaseInt(counter.opt("remain_sec"),999);
            int raw=WideLinkPhasePreview.match(phaseCodes,phaseSeconds,remain,now-phaseAt,(Long)ts-phaseWall);
            if(raw<0)return out;
            out.put("experimental_link_phase",new JSONObject().put("version",1).put("scope","display_preview_only")
                .put("status_raw",raw).put("phase_candidate",WideLinkPhasePreview.phase(raw))
                .put("color_verified",false).put("control_input",false)
                .put("generated_at_ms",phaseWall).put("remain_sec",remain));
            return out;
        }catch(Exception invalid){return value;}
    }
    private static long lastDiagnostic=-1;
    private static String diagnosticState="";
    private static void trace(String state,long now){
        try{
            if(!WideBridgeLog.recording()||(state.equals(diagnosticState)&&lastDiagnostic>=0&&now>=lastDiagnostic&&now-lastDiagnostic<1000))return;
            diagnosticState=state;lastDiagnostic=now;
            JSONObject d=new JSONObject().put("state",state).put("source",selected).put("control_input",false);
            if(candidate!=null&&receipt>=0&&now>=receipt)d.put("observation_age_ms",now-receipt).put("count",candidate.optInt("count",0));
            WideBridgeLog.event("amap_lane_wire_attempt",d);
        }catch(Exception ignored){}
    }
    private static void clear(){candidate=null;receipt=wall=-1;}
    private static void clearAuto(){clear();autoAt=autoSeg=autoTotal=autoRemain=autoPoint=-1;}
    public static synchronized void select(String name){
        selected=name==null?"":name;epoch=0;lastLink=path=progress=-1;clearAuto();clearPhase();clearNativePre();
    }
    public static synchronized void reset(long next){epoch=next>0?next:0;lastLink=path=progress=-1;clear();clearPhase();}
    public static synchronized void invalidate(){reset(0);}
    private static boolean fresh(long time,long now){return time>=0&&now>=time&&now-time<TTL;}
    private static long id(Object n){
        if(!(n instanceof Number))return -1;
        double d=((Number)n).doubleValue();return Double.isFinite(d)&&d>=0&&d<=4294967295L&&d==Math.floor(d)?(long)d:-1;
    }
    private static void accept(JSONObject c,long at,long stamp)throws JSONException{
        clear();
        if(c==null||c.optJSONArray("lanes")==null||stamp<=0)return;
        candidate=c;receipt=at;wall=stamp;
    }
    // Route evidence is a continuity guard, not a confirmed route ID.
    // Preserve a provider lane event only during a fresh, continuous guidance stream.
    static synchronized void autoProgress(long at,long seg,long total,long remain,long point){
        if(seg<0||total<=0||remain<=0||remain>total+100||point<0||at<0){clearAuto();return;}
        if(autoAt>=0&&(at<autoAt||at-autoAt>=AUTO_PROGRESS_TTL||seg!=autoSeg||total!=autoTotal||remain>autoRemain+80||point<autoPoint)){clear();}
        autoAt=at;autoSeg=seg;autoTotal=total;autoRemain=remain;autoPoint=point;
    }
    static synchronized boolean autoFresh(long now){
        return candidate!=null&&receipt>=0&&now>=receipt&&now-receipt<AUTO_MAX_AGE&&autoAt>=0&&now>=autoAt&&now-autoAt<AUTO_PROGRESS_TTL;
    }
    public static synchronized void auto(Intent i){
        try{
            if(!"com.autonavi.amapauto".equals(selected)||i==null||!"AUTONAVI_STANDARD_BROADCAST_SEND".equals(i.getAction()))return;
            Bundle b=i.getExtras();if(b==null)return;
            Object t=b.get("KEY_TYPE");if(!(t instanceof Number))return;
            double type=((Number)t).doubleValue();
            if(type==10019){Object state=b.get("EXTRA_STATE");if(state instanceof Number&&(((Number)state).intValue()==9||((Number)state).intValue()==25)){clearAuto();clearNativePre();}return;}
            if(type==10001){autoProgress(SystemClock.elapsedRealtime(),id(b.get("CUR_SEG_NUM")),id(b.get("ROUTE_ALL_DIS")),id(b.get("ROUTE_REMAIN_DIS")),id(b.get("CUR_POINT_NUM")));return;}
            if(type!=13012)return;
            clear();
            if(autoAt<0||SystemClock.elapsedRealtime()<autoAt||SystemClock.elapsedRealtime()-autoAt>=AUTO_PROGRESS_TTL)return;
            Object raw=b.get("EXTRA_DRIVE_WAY");
            if(!(raw instanceof String)||((String)raw).length()>65536)return;
            String s=((String)raw).trim();
            if(!WideAutoObservation.Budget.safeDepth(s))return;
            JSONTokener parser=new JSONTokener(s);
            Object obj=parser.nextValue();if(!(obj instanceof JSONObject)||parser.nextClean()!=0)return;
            accept(WideLaneCandidate.auto((JSONObject)obj),SystemClock.elapsedRealtime(),System.currentTimeMillis());
        }catch(Exception invalid){clear();}
    }
    public static synchronized void link(long e,int type,JSONObject data,long at,long stamp){
        if(!"com.autonavi.minimap".equals(selected)||e<=0||e!=epoch||at<0||at<lastLink||!fresh(at,SystemClock.elapsedRealtime())||stamp<=0)return;
        lastLink=at;
        try{
            if(type==1||type==2||type==3||type==19||type==20||type==100||type==200){path=progress=-1;clear();clearPhase();return;}
            if(type==4){
                long p=id(data==null?null:data.opt("pathID"));
                if(p<0||p!=path){clear();clearPhase();}
                path=p;progress=p<0?-1:at;return;
            }
            if(type==12){capturePhase(data,at,stamp);return;}
            if(type!=14)return;
            clear();
            if(path<0||!fresh(progress,at))return;
            if(data!=null&&data.has("pathID")&&id(data.opt("pathID"))!=path)return;
            accept(WideLaneCandidate.link(data),at,stamp);
        }catch(Exception invalid){clear();}
    }
    // Live observation only; independent of recording and existing PRE advisory.
    private static JSONObject nativePreSample;
    private static long nativePreAt=-1,nativePreWall=-1;
    private static void clearNativePre(){nativePreSample=null;nativePreAt=nativePreWall=-1;}
    public static synchronized void nativePre(JSONObject sample){
        if(!"com.autonavi.amapauto".equals(selected)||sample==null){clearNativePre();return;}
        nativePreSample=sample;nativePreAt=SystemClock.elapsedRealtime();nativePreWall=System.currentTimeMillis();
    }
    private static JSONObject decorateNativePre(JSONObject value,Map stamps){
        if(value==null)return null;
        try{
            JSONObject out=new JSONObject(value.toString());out.remove("native_pre_observation");
            long now=SystemClock.elapsedRealtime(),wallNow=System.currentTimeMillis();
            Object stamp=stamps==null?null:stamps.get("speed");
            if(!"com.autonavi.amapauto".equals(selected)||nativePreSample==null||!fresh(nativePreAt,now)
                ||nativePreWall<=0||wallNow<nativePreWall||wallNow-nativePreWall>=TTL
                ||!(stamp instanceof Long)||wallNow<(Long)stamp||wallNow-(Long)stamp>=TTL
                ||Math.abs((Long)stamp-nativePreWall)>MATCH)return out;
            JSONObject item=new JSONObject(nativePreSample.toString());
            item.put("generated_at_ms",nativePreWall).put("scope","observation_only");
            out.put("native_pre_observation",item);
            return out;
        }catch(Exception invalid){return value;}
    }
    // Observe the independent input stamps before decorating any output.
    // A missing or withdrawn native advisory must not be resurrected.
    private static final long[] preSyncTraceAt={-1,-1,-1};
    private static final String[] preSyncTraceKey={"","",""};
    private static long stampOf(Map stamps,String key){
        Object v=stamps==null?null:stamps.get(key);
        return v instanceof Long?(Long)v:-1;
    }
    private static long ageOf(long stamp,long now){
        return stamp>0&&now>=stamp?now-stamp:-1;
    }
    private static void tracePreSync(String stream,JSONObject value,Map stamps){
        try{
            if(!WideBridgeLog.recording()||!"com.autonavi.amapauto".equals(selected)
                ||!("speed".equals(stream)||"guidance_current".equals(stream)||"guidance_next".equals(stream)))return;
            long now=SystemClock.elapsedRealtime(), w=System.currentTimeMillis();
            long speed=stampOf(stamps,"speed"), current=stampOf(stamps,"guidance_current"), next=stampOf(stamps,"guidance_next");
            long nativeAge=ageOf(nativePreWall,w);
            boolean nativeFresh=nativePreSample!=null&&fresh(nativePreAt,now)&&nativeAge>=0&&nativeAge<TTL;
            // Do not suppress a PRE withdrawal or a native transition under the
            // unchanged-stream throttle. This is a local serialization observation,
            // not proof of delivery or permission to control.
            boolean prePresent=value!=null&&value.optJSONObject("pre_adjust")!=null;
            String state=nativePreSample==null?"unknown":nativePreSample.optString("transition_type","unknown");
            long generation=nativePreSample==null?-1:nativePreSample.optLong("route_generation",-1);
            JSONObject wirePre=value==null?null:value.optJSONObject("pre_adjust");
            int wireTarget=wirePre==null?-1:wirePre.optInt("target_kph",-1);
            int nativeTarget=nativePreSample==null?-1:nativePreSample.optInt("target_kph",-1);
            String key=stream+":"+(value!=null)+":"+nativeFresh+":"+prePresent+":"+state+":"+generation+":"+wireTarget+":"+nativeTarget
                +":"+(ageOf(current,w)>=0&&ageOf(current,w)<TTL)+":"+(ageOf(next,w)>=0&&ageOf(next,w)<TTL);
            int bucket="speed".equals(stream)?0:("guidance_current".equals(stream)?1:2);
            if(key.equals(preSyncTraceKey[bucket])&&preSyncTraceAt[bucket]>=0&&now>=preSyncTraceAt[bucket]&&now-preSyncTraceAt[bucket]<1000)return;
            preSyncTraceKey[bucket]=key;preSyncTraceAt[bucket]=now;
            JSONObject d=new JSONObject().put("schema",1).put("control_input",false)
                .put("stream",stream).put("receipt_mono_ms",now).put("wall_ms",w)
                .put("value_present",value!=null).put("native_fresh",nativeFresh)
                .put("native_age_ms",nativeAge).put("speed_age_ms",ageOf(speed,w))
                .put("current_age_ms",ageOf(current,w)).put("next_age_ms",ageOf(next,w))
                .put("native_speed_skew_ms",nativePreWall>0&&speed>0?speed-nativePreWall:JSONObject.NULL)
                .put("wire_pre_present",prePresent).put("wire_target_kph",wireTarget)
                .put("wire_pre_generated_at_ms",wirePre==null?-1:wirePre.optLong("generated_at_ms",-1))
                .put("capture_stage","before_decoration");
            if(nativePreSample!=null)d.put("route_generation",nativePreSample.optLong("route_generation",-1))
                .put("native_state",nativePreSample.optString("transition_type","unknown"))
                .put("native_target_kph",nativePreSample.opt("target_kph")==null?JSONObject.NULL:nativePreSample.opt("target_kph"))
                .put("native_remaining_distance_m",nativePreSample.optInt("remaining_distance_m",-1))
                .put("native_input_distance_m",nativePreSample.optInt("input_distance_m",-1))
                .put("native_output_kph",nativePreSample.optInt("output_kph",-1))
                .put("native_raw_limit_kph",nativePreSample.optInt("raw_limit_kph",-1))
                .put("native_received_at_ms",nativePreSample.optLong("received_at_ms",-1));
            WideBridgeLog.event("amap_pre_sync_observation",d);
        }catch(Exception | LinkageError ignored){}
    }
    public static synchronized JSONObject decorate(String stream,JSONObject value,Map stamps){
        tracePreSync(stream,value,stamps);
        if("speed".equals(stream))return decorateNativePre(value,stamps);
        if("traffic_signal".equals(stream))return decoratePhase(value,stamps);
        if(!"guidance_current".equals(stream)||value==null)return value;
        try{
            JSONObject out=new JSONObject(value.toString());out.remove(FIELD);
            long now=SystemClock.elapsedRealtime(),w=System.currentTimeMillis();
            Object ts=stamps==null?null:stamps.get(stream);
            boolean auto="com.autonavi.amapauto".equals(selected);
            if(candidate==null||wall<=0||w<wall||!(ts instanceof Long)){trace("no_candidate_or_stamp",now);return out;}
            if(auto ? (!autoFresh(now)||w-wall>=AUTO_MAX_AGE) : (!fresh(receipt,now)||w-wall>=TTL)){trace("expired",now);return out;}
            long stamp=(Long)ts;
            if(stamp<=0||w<stamp||w-stamp>=TTL||(!auto&&Math.abs(stamp-wall)>MATCH))return out;
            if("com.autonavi.minimap".equals(selected)&&!fresh(progress,now))return out;
            if(!"com.autonavi.minimap".equals(selected)&&!"com.autonavi.amapauto".equals(selected))return out;
            out.put(FIELD,new JSONObject().put("version",1).put("scope","display_only")
                .put("generated_at_ms",auto?stamp:wall).put("observed_at_ms",wall)
                .put("observation_age_ms",now-receipt).put("candidate",candidate));
            trace("decorated_not_acknowledged",now);
            return out;
        }catch(Exception invalid){return value;}
    }
}
