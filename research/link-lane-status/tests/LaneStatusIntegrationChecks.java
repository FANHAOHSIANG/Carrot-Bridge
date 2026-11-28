package com.navipilot.obf;
import org.json.*;
public final class LaneStatusIntegrationChecks {
    public static void main(String[] args)throws Exception{
        JSONObject link=new JSONObject().put("lat",new JSONArray("[24.7,24.701]")).put("lon",new JSONArray("[121,121]"));
        JSONObject seg=new JSONObject().put("length",111).put("iconType",5).put("linkInfo",new JSONArray().put(link));
        JSONObject route=new JSONObject().put("routeLength",111).put("segmentInfo",new JSONArray().put(seg))
            .put("routeStartPoint",new JSONObject().put("coor",new JSONObject().put("x",121).put("y",24.7)))
            .put("routeEndPoint",new JSONObject().put("coor",new JSONObject().put("x",121).put("y",24.701)));
        JSONObject group=new JSONObject().put("highlightRoute",1).put("info",new JSONObject().put("1",route));
        JSONObject progress=new JSONObject().put("pathID",1).put("curSegIdx",0).put("curManeuverID",5).put("segmentRemainDist",111);
        JSONObject location=new JSONObject().put("isMatchNaviPath",true).put("currentSegmentIndex",0).put("currentLinkIndex",0).put("currentPointIndex",0)
            .put("coords",new JSONObject().put("lat",24.7001).put("lon",121));
        JSONObject lane=new JSONObject().put("laneCount",2).put("backLane",new JSONArray("[0,4]")).put("frontLane",new JSONArray("[0,0]")).put("optimalLane",new JSONArray("[255,0]"));
        WideAmapLinkNavigation n=new WideAmapLinkNavigation();n.reset(1);
        n.accept(1,2,group,100,10000);n.accept(1,4,progress,110,10010);
        n.accept(1,16,location,120,10020);n.accept(1,14,lane,130,10030);
        n.accept(1,4,progress,140,10040);WideAmapLinkNavigation.Snapshot s=n.snapshot(140);
        if(s.guidance!=null||s.status.getBoolean("guidance_active")||s.status.isNull("amap_lane_candidate"))throw new AssertionError("independent status");
        if(s.status.getJSONObject("amap_lane_candidate").getJSONObject("candidate").getJSONArray("lanes").getJSONObject(1).getInt("optimal_code")!=0)throw new AssertionError("optimal");
        n.accept(1,15,new JSONObject(),150,10050);if(!n.snapshot(150).status.isNull("amap_lane_candidate"))throw new AssertionError("withdraw");
        System.out.println("source overlay integration assertions passed");
    }
}
