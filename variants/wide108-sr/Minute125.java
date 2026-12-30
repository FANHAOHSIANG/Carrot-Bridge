package com.navipilot.obf;
public final class Minute125 {
  private Minute125(){}
  public static long delay(){return 60015L-System.currentTimeMillis()%60000L;}
}
