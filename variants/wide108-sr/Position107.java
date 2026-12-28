package com.navipilot.obf;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.location.*;
import android.os.*;
import android.webkit.*;
import android.view.View;
import org.json.JSONObject;
import java.util.concurrent.atomic.AtomicBoolean;

// Foreground only. Never store coordinates in the preferences or the offline database.
final class Position107 implements View.OnAttachStateChangeListener, LocationListener {
  private final Activity activity;
  private final WebView web;
  private final LocationManager system;
  private final Handler main=new Handler(Looper.getMainLooper());
  private final AtomicBoolean pending=new AtomicBoolean();
  private boolean watching;
  private final Runnable expire=()->end();
  Position107(Activity a,WebView w){
    activity=a;web=w;system=a.getSystemService(LocationManager.class);
    w.addOnAttachStateChangeListener(this);
  }
  private boolean has(String p){return activity.checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
  private void end(){
    main.removeCallbacks(expire);
    if(watching&&system!=null)try{system.removeUpdates(this);}catch(RuntimeException ignored){}
    watching=false;
  }
  public void onViewAttachedToWindow(View v){}
  public void onViewDetachedFromWindow(View v){end();}
  @JavascriptInterface public void pause(){main.post(this::end);}
  @JavascriptInterface public void refresh(){
    if(!pending.compareAndSet(false,true))return;
    main.post(()->{
      try{
        if(activity.isDestroyed()||!web.isShown()||web.getWindowVisibility()!=View.VISIBLE){end();return;}
        boolean fine=has(Manifest.permission.ACCESS_FINE_LOCATION);
        boolean allowed=fine||has(Manifest.permission.ACCESS_COARSE_LOCATION);
        boolean enabled=system!=null&&system.isLocationEnabled();
        web.evaluateJavascript("window.permit107&&permit107("+allowed+","+fine+","+enabled+")",null);
        if(!enabled||!allowed){end();return;}
        main.removeCallbacks(expire);
        main.postDelayed(expire,9000);
        if(watching)return;
        for(String provider:new String[]{LocationManager.GPS_PROVIDER,LocationManager.NETWORK_PROVIDER}){
          if(!fine&&LocationManager.GPS_PROVIDER.equals(provider))continue;
          try{
            if(!system.isProviderEnabled(provider))continue;
            Location last=system.getLastKnownLocation(provider);
            if(last!=null)emit(last,true);
            // The base activity already requests GPS. Re-register this listener only
            // for network fixes and as backup when permission was granted after boot.
            system.requestLocationUpdates(provider,LocationManager.GPS_PROVIDER.equals(provider)?500L:3000L,0f,this,Looper.getMainLooper());
            watching=true;
          }catch(RuntimeException unavailable){}
        }
      }finally{pending.set(false);}
    });
  }
  public void onLocationChanged(Location l){if(watching)emit(l,false);}
  public void onProviderDisabled(String p){end();}
  public void onProviderEnabled(String p){}
  private void emit(Location l,boolean last){
    if(!web.isShown()||activity.isDestroyed())return;
    try{
      long age=(SystemClock.elapsedRealtimeNanos()-l.getElapsedRealtimeNanos())/1000000;
      if(age<0||age>86400000L||!l.hasAccuracy()||l.getAccuracy()<=0||l.getAccuracy()>250)return;
      JSONObject p=new JSONObject().put("lat",l.getLatitude()).put("lon",l.getLongitude())
        .put("accuracy",l.getAccuracy()).put("age",age).put("cached",last)
        .put("network",LocationManager.NETWORK_PROVIDER.equals(l.getProvider()));
      if(l.hasSpeed())p.put("speed",l.getSpeed());
      if(l.hasBearing()&&l.hasSpeed()&&l.getSpeed()>=1.3&&(!l.hasBearingAccuracy()||l.getBearingAccuracyDegrees()<40))
        p.put("heading",l.getBearing());
      web.evaluateJavascript("window.loc107&&loc107("+p+")",null);
    }catch(Exception ignored){}
  }
}
