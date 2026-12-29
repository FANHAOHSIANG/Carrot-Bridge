package com.navipilot.obf;

import org.json.*;
import static java.lang.Math.*;

/** Along-route guidance in metres. No WebView, timers, extrapolation or control output. */
final class Guide120 {
  final String route,host;
  final double[] x,y,m;
  final double[] at;
  final String[] turn;
  final boolean[] arrival;
  double progress,speed;
  long stamp=-1,matched=-1,off=-1;
  int index,lastStep=-1,lastBand=0;
  boolean arrived;
  String label="等待精確定位",speech="";
  int step,band;

  Guide120(String raw) throws Exception {
    if(raw==null||raw.length()>5000000)throw new IllegalArgumentException();
    JSONObject r=new JSONObject(raw);
    route=raw;host=r.getString("host");
    JSONArray path=r.getJSONArray("path"),steps=r.getJSONArray("steps");
    int n=path.length(),k=steps.length();
    if(n<2||n>65000||k<1||k>10000)throw new IllegalArgumentException();
    x=new double[n];y=new double[n];m=new double[n];
    for(int i=0;i<n;i++){
      JSONArray p=path.getJSONArray(i);
      x[i]=p.getDouble(0);y[i]=p.getDouble(1);
      if(!valid(x[i],y[i]))throw new IllegalArgumentException();
      if(i>0)m[i]=m[i-1]+hypot((x[i]-x[i-1])*scale(y[i]),(y[i]-y[i-1])*110900);
    }
    if(m[n-1]<2)throw new IllegalArgumentException();
    at=new double[k];turn=new String[k];arrival=new boolean[k];
    int prev=0;
    for(int i=0;i<k;i++){
      JSONObject s=steps.getJSONObject(i);
      int j=s.getInt("at");
      if(j<prev||j>=n||s.getDouble("seconds")<0)throw new IllegalArgumentException();
      prev=j;at[i]=m[j];
      arrival[i]="arrive".equals(s.optString("type"))||i==k-1&&j==n-1;
      String road=s.optString("road","");
      turn[i]=arrival[i]?"即將抵達目的地":s.optString("action","繼續行駛")+
        (road.isEmpty()?"":"，"+road.substring(0,min(32,road.length())));
    }
  }
  static double scale(double lat){return 111320*cos(toRadians(lat));}
  static boolean valid(double lon,double lat){return lon>=118&&lon<=123&&lat>=21&&lat<=27;}
  static boolean usable(double lon,double lat,double acc,double v){
    return valid(lon,lat)&&acc>0&&acc<=25&&v>=0&&v<90;
  }
  // Only expose the measured projection from this exact accepted C4 sample.
  // progress may be held for the UI at a stop, so do not derive a fraction from it.
  int measuredIndex=-1;
  double measuredFraction;
  boolean measured(long ts){return !arrived&&stamp==ts&&matched==ts&&measuredIndex>=0;}
  boolean stale(long now){return stamp<0||now-stamp>=3000;}
  boolean deviated(long now){return off>=0&&now-off>=4000&&!stale(now);}
  void spoken(){lastStep=step;lastBand=band;}
  boolean fix(long now,long ts,double lon,double lat,double acc,double v,double course){
    if(arrived||!usable(lon,lat,acc,v)||ts<=stamp||now-ts>=1500||now<ts)return false;
    double dt=stamp<0?0:(ts-stamp)*.001,elapsed=matched<0?dt:(ts-matched)*.001,travel=elapsed*(v+speed)*.5;
    double ahead=stamp<0?100:min(2500,30+max(v,speed)*elapsed*1.65);
    double cos=scale(lat),radius=max(12,min(22,acc*1.55));
    double best=Double.POSITIVE_INFINITY,next=best,pos=-1,alt=-1,nearest=best;
    int idx=-1;
    for(int i=max(0,index-35);i+1<x.length&&m[i]<progress+ahead;i++){
      double ax=(x[i]-lon)*cos,ay=(y[i]-lat)*110900;
      double dx=(x[i+1]-x[i])*cos,dy=(y[i+1]-y[i])*110900,l=hypot(dx,dy);
      if(l<.1)continue;
      double f=max(0,min(1,-(ax*dx+ay*dy)/(l*l))),d=hypot(ax+f*dx,ay+f*dy);
      nearest=min(nearest,d);
      double here=m[i]+f*(m[i+1]-m[i]),delta=here-progress;
      double dot=v<2||!Double.isFinite(course)?1:(dx*sin(toRadians(course))+dy*cos(toRadians(course)))/l;
      if(dot<.2||d>radius||delta< -max(acc,6)||delta>ahead)continue;
      double score=d+14*(1-dot)+min(20,.32*abs(delta-travel));
      if(score<best){
        if(abs(here-pos)>32){next=best;alt=pos;}
        best=score;pos=here;idx=i;
      }else if(abs(here-pos)>32&&score<next){next=score;alt=here;}
    }
    speech="";
    if(idx<0||abs(pos-alt)>32&&next-best<max(2.5,acc*.5)){
      // Don't advance or speak on another leg, an ambiguous crossing or a single jump.
      if(nearest>max(28,acc*2)&&acc<=16&&v>=1){
        if(off<0||dt>3)off=ts;
      }else off=-1;
      stamp=ts;speed=v;label=deviated(now)?"偏離路線，等待重新規劃":"核對路線中";
      return true;
    }
    if(stamp<0||v>.45||speed>.45||off>=0){progress=max(progress,pos);index=idx;}
    measuredIndex=idx;
    measuredFraction=max(0,min(1,(pos-m[idx])/(m[idx+1]-m[idx])));
    stamp=matched=ts;speed=v;off=-1;
    int end=x.length-1;
    if(m[end]-progress<18&&v<1.3&&hypot((x[end]-lon)*cos,(y[end]-lat)*110900)<25){
      arrived=true;label=speech="已抵達目的地";return true;
    }
    step=min(1,at.length-1);
    while(step+1<at.length&&at[step]<progress+1)step++;
    double d=max(0,at[step]-progress);
    label=(d>999?round(d/100)/10.0+" 公里":max(0,round(d))+" 公尺")+" · "+turn[step];
    band=d<=40?3:d<=150?2:d<=500&&!arrival[step]?1:0;
    if(v>=1&&d>=5&&band>0&&(step>lastStep||step==lastStep&&band>lastBand)){
      speech="前方"+max(10,round(d/10)*10)+"公尺，"+turn[step];
    }
    return true;
  }
}
