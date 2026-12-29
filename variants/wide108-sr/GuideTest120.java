package com.navipilot.obf;
import org.json.*;

public final class GuideTest120 {
  static String example()throws Exception{
    JSONObject r=new JSONObject().put("host","10.0.2.15").put("style","fast")
      .put("dest",new JSONObject().put("lon",121).put("lat",25.009));
    r.put("path",new JSONArray("[[121,25],[121,25.005],[121,25.009]]"));
    JSONArray steps=new JSONArray();
    for(int i=0;i<3;i++)steps.put(new JSONObject().put("at",i).put("seconds",i==2?0:40)
      .put("type",new String[]{"depart","turn","arrive"}[i]).put("road","測試路")
      .put("action",new String[]{"出發","右轉","抵達目的地"}[i]));
    return r.put("steps",steps).toString();
  }
  public static void main(String[] args)throws Exception{
    Guide120 g=new Guide120(example());
    int count=0;
    assert !g.fix(3000,100,121,25,5,10,0);
    assert !g.fix(3000,2800,121,25,97,10,0);
    for(int i=0;i<=99;i++){
      long t=5000+1000*i;
      assert g.fix(t,t,121,25+i*10/110900.,5,10,0);
      assert !g.fix(t,t,121,25,5,10,0);
      assert g.measured(t)&&!g.measured(t-1);
      int j=g.measuredIndex;
      assert Math.abs(g.m[j]+g.measuredFraction*(g.m[j+1]-g.m[j])-i*10)<1;
      assert Math.abs(g.progress-i*10)<1;
      if(!g.speech.isEmpty()){
        assert g.speech.contains(i<55?"右轉":"即將抵達");
        g.spoken();count++;
      }
    }
    assert count==5;
    assert g.fix(105000,105000,121,25.009,6,0,0)&&g.arrived&&!g.measured(105000);
    assert !g.fix(106000,106000,121,25.009,6,0,0);
    g=new Guide120(example());
    for(int i=0;i<7;i++){
      long t=1000*(i+1);
      assert g.fix(t,t,121.002,25+.0001*i,5,12,0);
      assert !g.measured(t);
      assert g.deviated(t)==(i>=4)&&g.speech.isEmpty();
    }
    assert !g.deviated(12000);
    assert g.fix(12000,12000,121,25.0004,4,10,0)&&!g.deviated(12000);
    assert g.fix(13000,13000,121,25.0005,5,10,180)&&g.speech.isEmpty();
    assert g.fix(14000,14000,121,25.0005,5,0,0)&&g.speech.isEmpty();
    System.out.println("PASS 100 moving fixes, 5 deduplicated prompts, arrival, stale, coarse, duplicate, reverse and off-route recovery");
  }
}
