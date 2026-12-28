package com.navipilot.obf;

import java.io.*;
import java.util.*;
/** Serialized by Journal111. A loss of telemetry is never treated as an ignition-off edge. */
final class Trips114 {
  final File dir;
  File open;
  long last=-1;
  int stops;
  Trips114(File dir){
    this.dir=dir;dir.mkdirs();
    for(File f:list())if(f.getName().endsWith(".active"))rename(f,"partial");
    prune();
  }
  File[] list(){
    File[] all=dir.listFiles((d,n)->n.matches("[0-9]+\\.(active|done|partial)"));
    if(all==null)return new File[0];
    Arrays.sort(all,(a,b)->Long.compare(start(b),start(a)));
    return all;
  }
  static long start(File f){return Long.parseLong(f.getName().split("\\.")[0]);}
  void rename(File f,String state){f.renameTo(new File(dir,start(f)+"."+state));}
  void prune(){
    long total=0;int count=0;
    for(File f:list()){
      total+=f.length();
      if((++count>60||total>32L*1024*1024)&&!f.equals(open))f.delete();
    }
  }
  int sample(boolean on,long now,long wall){
    if(open!=null&&now-last>90000)finish(false);
    last=now;
    if(!on){
      if(open!=null&&++stops>=2)return -1;
      return 0;
    }
    stops=0;
    if(open!=null)return 0;
    for(File f:list())if(start(f)==wall)wall++;
    open=new File(dir,wall+".active");
    prune();return 1;
  }
  void finish(boolean complete){
    if(open!=null)rename(open,complete?"done":"partial");
    open=null;stops=0;prune();
  }
}
