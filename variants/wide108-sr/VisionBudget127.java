package com.navipilot.obf;

/** Local display scheduling only. Ages start at the camera request, never the poll. */
final class VisionBudget127 {
  static final long OBJECT_TTL = 950;
  private int expensive, quick;
  private long lanesAfter;
  private boolean lite;
  boolean lite(){return lite;}
  void forceLite(){lite=true;quick=0;}
  static boolean current(long age){return age>=0 && age<OBJECT_TTL;}

  // Ignore one cold model start. Change once per session to avoid alternating
  // detector identities and repeatedly paying session startup on a slow unit.
  void observe(long age,long inference,boolean warm){
    if(warm||age>=680||inference>=400){
      expensive++;quick=0;
    }else{
      expensive=0;
      quick=age<225&&inference<165?Math.min(8,quick+1):0;
    }
    if(warm||expensive>=2)lite=true;
  }
  boolean allowWide(){return !lite&&quick>=4;}
  boolean allowLanes(long now,long age){return !lite&&age<330&&now>=lanesAfter;}
  void lanesDone(long now,long elapsed){
    // Skip the optional second pass for a while if the hardware is struggling.
    lanesAfter=elapsed>185?now+15000:now;
  }
  static long interval(boolean wide){return wide?300:460;}
  static long rest(long work,boolean warm,boolean wide){
    // Limit CPU duty cycle, without adding the network/queue latency to sleep.
    return Math.max(Math.max(25,work/2),(warm?860:wide?270:405)-work);
  }
}
