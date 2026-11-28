package com.navipilot.obf;
import java.util.Map;
import java.util.List;
public final class LaneStatusChecks {
    private static int checks;
    static void check(boolean b,String s){if(!b)throw new AssertionError(s);checks++;}
    static WideAmapLinkLaneStatus ready(){WideAmapLinkLaneStatus x=new WideAmapLinkLaneStatus();x.progress(100,10000,1,5);x.location(110,1,5,2,0);return x;}
    @SuppressWarnings("unchecked") static Map<String,Object> row(Map<String,Object> v,int i){return ((List<Map<String,Object>>)((Map<String,Object>)v.get("candidate")).get("lanes")).get(i);}
    public static void main(String[] args){
        WideAmapLinkLaneStatus x=ready();check(x.guide(120,10020,2,new int[]{0,4},new int[]{0,0},new int[]{255,0}),"real lane codes");
        check(x.snapshot(120,10000)==null,"wait for regular progress");x.progress(130,10030,1,5);
        Map<String,Object> v=x.snapshot(130,10030);check(v!=null,"independent status");check(row(v,1).get("optimal_code").equals(0),"optimal raw code");
        check(row(v,0).get("advised").equals(true)&&row(v,1).get("advised").equals(true),"both eligible");
        check(((Map<?,?>)v.get("candidate")).get("absolute_lane_index")==null,"no physical lane");
        check(x.snapshot(2120,10030)==null,"observation TTL");x.hide(140);check(x.snapshot(140,10030)==null,"hide");
        x=ready();check(x.guide(120,10020,2,new int[]{0,4},new int[]{0,255},new int[]{255,0}),"invalid optional only");x.progress(130,10030,1,5);check(!row(x.snapshot(130,10030),1).containsKey("optimal_code"),"contradiction dropped");
        x.progress(140,10040,1,6);check(x.snapshot(140,10040)==null,"segment change");x.location(150,1,6,0,0);check(x.snapshot(150,10040)==null,"cannot revive previous guide");
        x=ready();x.guide(120,10020,2,new int[]{0,4},new int[]{0,0},null);x.invalidate(130);check(x.snapshot(130,10000)==null,"route reset");
        check(!x.guide(120,10020,2,new int[]{0,4},new int[]{0,0},null),"old callback");
        x=ready();check(!x.guide(120,10020,2,new int[]{0},new int[]{0,0},null),"bad length");x=ready();check(!x.guide(2120,12020,2,new int[]{0,4},new int[]{0,0},null),"stale road context");
        x.reset();check(x.snapshot(130,10030)==null,"source reset");System.out.println(checks+" assertions passed");
    }
}
