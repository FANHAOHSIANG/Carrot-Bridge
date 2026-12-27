package com.navipilot.obf;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.location.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.GZIPInputStream;
import org.json.*;

/** UI-only consumer. All resources belong to this one dialog. */
public final class SrTw implements LocationListener {
  private final Activity host;
  private final Dialog panel;
  private final WebView web;
  private final LocationManager gps;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final ExecutorService worker=Executors.newSingleThreadExecutor();
  private volatile boolean closed, busy;
  private static volatile String lastNav="";
  private static volatile long received;
  private static volatile long generation;
  private static int prevTotal=-1,prevRemain=-1;

  public static void attach(Activity a) {
    try {
      FrameLayout decor=(FrameLayout)a.getWindow().getDecorView();
      decor.post(()->{
        if(a.isFinishing()||a.isDestroyed()||decor.findViewWithTag("sr101")!=null)return;
        int unit=Math.max(1,Math.round(a.getResources().getDisplayMetrics().density));
        TextView tab=new TextView(a);
        tab.setTag("sr101"); tab.setText("SR 3D");tab.setTextSize(14);tab.setGravity(Gravity.CENTER);
        tab.setTextColor(Color.WHITE);
        GradientDrawable bg=new GradientDrawable(); bg.setColor(0xeb0c455a);bg.setCornerRadius(18*unit);
        bg.setStroke(unit,0xff69dfcf);tab.setBackground(bg);
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(68*unit,38*unit,Gravity.RIGHT|Gravity.CENTER_VERTICAL);
        p.rightMargin=5*unit;
        decor.addView(tab,p);
        tab.setOnClickListener(v->{
          try {new SrTw(a);} catch(Exception|LinkageError e) {
            Toast.makeText(a,"SR 啟動失敗，請檢查 Android WebView",Toast.LENGTH_LONG).show();
          }
        });
        tab.setOnLongClickListener(v->{p.gravity=(p.gravity==(Gravity.RIGHT|Gravity.CENTER_VERTICAL)?Gravity.LEFT:Gravity.RIGHT)|Gravity.CENTER_VERTICAL;v.setLayoutParams(p);return true;});
      });
    }catch(RuntimeException ignored){}
  }

  private static int number(Bundle b,String key){
    try{return Integer.parseInt(String.valueOf(b.get(key)));}catch(Exception e){return -1;}
  }
  private static String field(Bundle b,String key){
    Object v=b.get(key);if(!(v instanceof String))return "";
    String s=((String)v).trim();return s.substring(0, Math.min(72,s.length()));
  }
  // Invoked only after the stock Bridge source filter accepts an Auto packet.
  public static synchronized void accepted(Intent i) {
    try {
      if(i==null||!"AUTONAVI_STANDARD_BROADCAST_SEND".equals(i.getAction()))return;
      Bundle b=i.getExtras();if(b==null)return;
      int type=number(b,"KEY_TYPE"),state=number(b,"EXTRA_STATE");
      if(type==10003 || (type==10019 && (state==9||state==25||state==39))) {
        generation++;lastNav="";prevRemain=prevTotal=-1;return;
      }
      if(type!=10001)return;
      int distance=number(b,"SEG_REMAIN_DIS"),total=number(b,"ROUTE_ALL_DIS"),rem=number(b,"ROUTE_REMAIN_DIS");
      if((prevTotal>0&&total>0&&Math.abs(total-prevTotal)>80)||(prevRemain>=0&&rem>prevRemain+120))generation++;
      prevTotal=total;prevRemain=rem;
      JSONObject n=new JSONObject().put("road",field(b,"CUR_ROAD_NAME")).put("next",field(b,"NEXT_ROAD_NAME"))
        .put("exit",field(b,"EXIT_NAME_INFO")).put("distance",distance).put("remaining",rem)
        .put("total",total).put("seg",number(b,"CUR_SEG_NUM")).put("gen",generation);
      lastNav=n.toString();received=SystemClock.elapsedRealtime();
    }catch(Exception ignored){}
  }
  private static String read(InputStream in,int limit)throws IOException{
    try(InputStream stream=in;ByteArrayOutputStream buf=new ByteArrayOutputStream()){
      byte[] b=new byte[16384];int n;
      while((n=stream.read(b))!=-1){if(buf.size()+n>limit)throw new IOException();buf.write(b,0,n);}
      return buf.toString("UTF-8");
    }
  }
  private void send(String expr){
    if(!closed)ui.post(()->{if(!closed)web.evaluateJavascript(expr,null);});
  }
  private long shown=-1;
  private final Runnable refresh=new Runnable(){public void run(){
    if(closed)return;
    long stamp=received,age=SystemClock.elapsedRealtime()-stamp;String value=lastNav;
    if(stamp!=shown||value.isEmpty()&&shown!=-2) {
      if(!value.isEmpty()&&age>=0&&age<4500){
        send("window.autoNav&&autoNav("+JSONObject.quote(value)+","+age+")");shown=stamp;
      }else if(shown!=-2){send("window.autoNav&&autoNav('',0)");shown=-2;}
    }
    ui.postDelayed(this,200);
  }};
  @SuppressWarnings("SetJavaScriptEnabled")
  private SrTw(Activity a)throws Exception {
    host=a;gps=(LocationManager)a.getSystemService(Context.LOCATION_SERVICE);
    panel=new Dialog(a,android.R.style.Theme_Material_NoActionBar_Fullscreen);
    web=new WebView(a);web.setBackgroundColor(0xff0b151f);
    WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);
    s.setAllowFileAccess(false);s.setAllowContentAccess(false);
    s.setGeolocationEnabled(false);s.setJavaScriptCanOpenWindowsAutomatically(false);
    web.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
      public void onPageFinished(WebView w,String url){
        if(closed)return;
        String saved=a.getSharedPreferences("sr_tw",0).getString("ip","");
        send("window.boot&&boot("+JSONObject.quote(saved)+")");
        ui.removeCallbacks(refresh);shown=-1;ui.post(refresh);locate();
      }
    });
    web.addJavascriptInterface(new Local(),"Local");
    String html=read(a.getAssets().open("sr101.html"),500000);
    panel.setContentView(web);panel.setOnDismissListener(d->cleanup());
    panel.show();
    web.loadDataWithBaseURL("http://localhost/",html,"text/html","UTF-8",null);
    a.registerActivityLifecycleCallbacks(lifecycle);
  }
  private final Application.ActivityLifecycleCallbacks lifecycle=new Application.ActivityLifecycleCallbacks(){
    public void onActivityStopped(Activity a){if(a==host&&!a.isChangingConfigurations()&&!closed){web.onPause();if(gps!=null)gps.removeUpdates(SrTw.this);send("window.suspendSR&&suspendSR()");}}
    public void onActivityStarted(Activity a){if(a==host&&!closed){web.onResume();locate();send("window.resumeSR&&resumeSR()");}}
    public void onActivityDestroyed(Activity a){if(a==host&&!closed)panel.dismiss();}
    public void onActivityPaused(Activity a){}
    public void onActivityResumed(Activity a){}
    public void onActivitySaveInstanceState(Activity a,Bundle b){}
    public void onActivityCreated(Activity a,Bundle b){}
  };
  private void cleanup(){
    if(closed)return;closed=true;host.unregisterActivityLifecycleCallbacks(lifecycle);
    ui.removeCallbacksAndMessages(null);worker.shutdownNow();
    if(gps!=null)gps.removeUpdates(this);
    web.removeJavascriptInterface("Local");web.stopLoading();web.destroy();
  }
  private void locate(){
    if(gps==null||host.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED)return;
    try{gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,500,0,this,Looper.getMainLooper());}catch(RuntimeException ignored){}
  }
  public void onLocationChanged(Location p){
    try{
      long age=(SystemClock.elapsedRealtimeNanos()-p.getElapsedRealtimeNanos())/1000000L;
      if(age<0||age>3000||!p.hasAccuracy()||p.getAccuracy()>28)return;
      JSONObject j=new JSONObject().put("lat",p.getLatitude()).put("lon",p.getLongitude())
        .put("accuracy",p.getAccuracy()).put("speed",p.getSpeed()).put("age",age);
      if(p.hasBearing()&&p.getSpeed()>=1.3&&(!p.hasBearingAccuracy()||p.getBearingAccuracyDegrees()<40))j.put("heading",p.getBearing());
      send("window.phoneFix&&phoneFix("+j+")");
    }catch(Exception ignored){}
  }
  private final android.util.LruCache<String,JSONArray> cache=new android.util.LruCache<>(5);
  private JSONArray tile(int x,int y)throws Exception{
    String name=x+"_"+y;JSONArray a=cache.get(name);
    if(a==null){
      try{a=new JSONObject(read(new GZIPInputStream(host.getAssets().open("tw_hcop/"+name+".json.gz")),12582912)).getJSONArray("r");}
      catch(FileNotFoundException e){a=new JSONArray();}
      cache.put(name,a);
    }
    return a;
  }
  public final class Local {
    @JavascriptInterface public void exit(){ui.post(()->panel.dismiss());}
    @JavascriptInterface public void allowGps(){ui.post(()->{
      if(host.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED){locate();return;}
      host.requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},5812);
      ui.postDelayed(()->{if(!closed)locate();},3000);
    });}
    @JavascriptInterface public void save(String ip){
      if(ip!=null&&ip.length()<=15&&ip.matches("[0-9.]*"))host.getSharedPreferences("sr_tw",0).edit().putString("ip",ip).apply();
    }
    @JavascriptInterface public synchronized void roads(double lon,double lat){
      if(closed||busy||!(lon>=118&&lon<=123&&lat>=21&&lat<=27))return;
      busy=true;worker.execute(()->{
        try{
          JSONArray out=new JSONArray();HashSet<String> ids=new HashSet<>();
          double dx=0.0048,dy=0.0043;
          for(int x=(int)Math.floor((lon-dx)/.02);x<=(int)Math.floor((lon+dx)/.02);x++)
          for(int y=(int)Math.floor((lat-dy)/.02);y<=(int)Math.floor((lat+dy)/.02);y++){
            JSONArray t=tile(x,y);
            for(int i=0;i<t.length()&&out.length()<2500;i++){
              if(closed)return;
              JSONArray r=t.getJSONArray(i), points=r.getJSONArray(6);
              if(points.length()<2||!ids.add(r.getString(0)))continue;
              double px=0,py=0;
              for(int k=0;k<points.length();k++){
                JSONArray pt=points.getJSONArray(k);
                double ax=(pt.getDouble(0)-lon)/dx,ay=(pt.getDouble(1)-lat)/dy;
                if(k>0&&Math.min(ax,px)<=1&&Math.max(ax,px)>=-1&&Math.min(ay,py)<=1&&Math.max(ay,py)>=-1){
                  out.put(r);break;
                }
                px=ax;py=ay;
              }
            }
          }
          send("window.mapRows&&mapRows("+lon+","+lat+","+out+")");
        }catch(Exception e){send("window.mapError&&mapError()");}
        finally{busy=false;}
      });
    }
  }
}
