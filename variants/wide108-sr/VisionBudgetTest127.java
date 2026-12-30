package com.navipilot.obf;
public final class VisionBudgetTest127 {
  public static void main(String[] args){
    VisionBudget127 b=new VisionBudget127();
    assert !b.lite()&&!b.allowWide();
    assert !VisionBudget127.current(-1)&&VisionBudget127.current(949)&&!VisionBudget127.current(950);
    for(int i=0;i<4;i++)b.observe(205,110,false);
    // Two captures, last inference and normal poll jitter fit the freshness window.
    assert VisionBudget127.current(2*VisionBudget127.interval(true)+215+125);
    assert VisionBudget127.rest(150,false,true)+150<VisionBudget127.interval(true);
    assert b.allowWide()&&b.allowLanes(1800,235);
    b.lanesDone(2000,250);
    assert !b.allowLanes(2800,180)&&b.allowLanes(17100,170);
    b.observe(1550,1300,false);
    assert !b.lite()&&!b.allowWide();
    b.observe(1600,1200,false);
    assert b.lite()&&!b.allowLanes(22000,120);
    for(int i=0;i<6;i++)b.observe(270,120,false);
    assert b.lite()&&!b.allowWide();
    assert VisionBudget127.rest(270,false,false)+270==405;
    assert VisionBudget127.rest(510,false,false)+510<1100;
    assert VisionBudget127.rest(125,true,false)+125>=860;
    System.out.println("PASS startup, expiry, sustained overrun, camera priority, bounded CPU and optional lanes");
  }
}
