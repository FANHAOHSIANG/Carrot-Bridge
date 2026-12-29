package com.navipilot.obf;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.location.*;
import android.media.*;
import android.os.*;
import android.speech.tts.TextToSpeech;
import android.webkit.*;
import java.io.File;
import java.util.Locale;
import java.util.concurrent.*;
import org.json.*;

/** A single in-memory trip. Own positioning and speech independently of the SR dialog. */
public final class Guidance120 extends Service implements LocationListener {
  private static final String CHANNEL="sr_navigation_120";
  private static final int ID=6120;
  private static final Handler main=new Handler(Looper.getMainLooper());
  private static volatile Trip current;
  private static volatile String ended="",error="";
  private static final class Trip {
    final String id=Pair111.nonce();
    volatile Guide120 g;
    volatile boolean voice,live,ready,failed;
    volatile int revision;
    volatile long visible,preferred,lastC4,spoken,lastPlan;
    volatile boolean planning;
    volatile double distance;
    volatile String info="等待定位";
    Trip(Guide120 g,boolean v){this.g=g;voice=v;visible=now();}
  }
  static long now(){return SystemClock.elapsedRealtime();}
  private static void clear(Context c,Trip t,String reason){
    if(current!=t)return;
    ended=t.id;error=reason;current=null;
    new android.util.AtomicFile(new File(c.getNoBackupFilesDir(),"resume119.json")).delete();
    c.stopService(new Intent(c,Guidance120.class));
  }
  public static final class Bridge {
    private final Activity host;
    private final WebView web;
    Bridge(Activity a,WebView w){host=a;web=w;}
    @JavascriptInterface public String start(String json,boolean voice){
      try{
        Guide120 g=new Guide120(json);
        if(!Nearby111.local(g.host)||!g.host.equals(Nearby111.verified))return "";
        Trip t=new Trip(g,voice);
        main.post(()->{
          Trip old=current;
          if(old!=null)clear(host,old,"replaced");
          if(!Update116.foreground(host,web)||
              (host.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED&&
               host.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)!=PackageManager.PERMISSION_GRANTED)||
              !host.getSystemService(LocationManager.class).isLocationEnabled()){
            ended=t.id;error="permission";return;
          }
          current=t;
          try{host.startForegroundService(new Intent(host,Guidance120.class));}
          catch(RuntimeException e){current=null;ended=t.id;error="failed";}
        });
        return t.id;
      }catch(Exception e){return "";}
    }
    @JavascriptInterface public String state(){
      try{
        Trip t=current;
        if(t==null)return new JSONObject().put("ended",ended).put("error",error).toString();
        return new JSONObject().put("id",t.id).put("revision",t.revision).put("at",t.distance)
          .put("label",t.info).put("live",t.live).put("ready",t.ready).put("failed",t.failed).toString();
      }catch(Exception e){return "{}";}
    }
    @JavascriptInterface public String route(String id){
      Trip t=current;return t!=null&&t.id.equals(id)?t.g.route:"";
    }
    @JavascriptInterface public void stop(String id){
      main.post(()->{Trip t=current;if(t!=null&&t.id.equals(id))clear(host,t,"stop");});
    }
    @JavascriptInterface public void voice(String id,boolean enabled){
      main.post(()->{Trip t=current;if(t!=null&&t.id.equals(id))t.voice=enabled;});
    }
    @JavascriptInterface public void away(String id){
      Trip t=current;if(t!=null&&t.id.equals(id))t.visible=0;
    }
    @JavascriptInterface public void here(String id){
      main.post(()->{Trip t=current;if(t!=null&&t.id.equals(id)&&Update116.foreground(host,web))t.visible=now();});
    }
    @JavascriptInterface public void position(String id,double lon,double lat,double accuracy,double speed,double bearing,int age){
      long ts=now()-age;
      main.post(()->{
        Trip t=current;
        if(t!=null&&t.id.equals(id)&&owner!=null&&owner.trip==t&&age>=0&&now()-t.visible<1800)
          owner.accept(t,ts,lon,lat,accuracy,speed,bearing<0?Double.NaN:bearing,true);
      });
    }
  }
  private static Guidance120 owner;
  private Trip trip;
  private TextToSpeech tts;
  private AudioFocusRequest focus;
  private final Runnable release=()->{
    if(focus!=null){
      try{getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);}catch(RuntimeException ignored){}
      focus=null;
    }
  };
  private final AudioAttributes audio=new AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
  private LocationManager gps;
  private final ExecutorService pool=Executors.newFixedThreadPool(2);
  private long notified;
  private String lastNotice="";
  private boolean muted;
  @Override public IBinder onBind(Intent intent){return null;}
  @Override public int onStartCommand(Intent intent,int flags,int startId){
    Trip t=current;
    if(t==null){stopSelf();return START_NOT_STICKY;}
    if(intent!=null&&"end".equals(intent.getAction())){
      if(t.id.equals(intent.getStringExtra("trip")))clear(this,t,"stop");
      return START_NOT_STICKY;
    }
    if(trip==t)return START_NOT_STICKY;
    trip=t;owner=this;
    try{
      NotificationChannel ch=new NotificationChannel(CHANNEL,"SR 導航",NotificationManager.IMPORTANCE_LOW);
      ch.setSound(null,null);ch.setShowBadge(false);
      getSystemService(NotificationManager.class).createNotificationChannel(ch);
      startForeground(ID,notice(t),ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
      t.live=true;
      gps=getSystemService(LocationManager.class);
      for(String provider:new String[]{LocationManager.GPS_PROVIDER,LocationManager.NETWORK_PROVIDER}){
        try{gps.requestLocationUpdates(provider,700L,0f,this,Looper.getMainLooper());}catch(RuntimeException ignored){}
      }
      try{
        tts=new TextToSpeech(this,status->main.post(()->{
          if(t!=current||tts==null)return;
          try{
            tts.setAudioAttributes(audio);
            tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener(){
              public void onStart(String id){}
              public void onDone(String id){main.post(()->{if(tts==null||!tts.isSpeaking())release.run();});}
              public void onError(String id){main.post(()->{t.failed=true;release.run();});}
            });
            t.ready=status==TextToSpeech.SUCCESS&&tts.setLanguage(Locale.TAIWAN)>=0;
          }catch(RuntimeException ignored){}
          t.failed=!t.ready;
        }));
      }catch(RuntimeException ignored){t.failed=true;}
      main.post(refresh);
      pool.execute(()->poll(t));
    }catch(RuntimeException e){t.live=false;current=null;ended=t.id;error="failed";stopSelf();}
    return START_NOT_STICKY;
  }
  private Notification notice(Trip t){
    Intent back=getPackageManager().getLaunchIntentForPackage(getPackageName());
    Intent end=new Intent(this,Guidance120.class).setAction("end").putExtra("trip",t.id);
    int opts=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
    Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_map)
      .setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
      .setCategory(Notification.CATEGORY_NAVIGATION).setShowWhen(false)
      .setContentTitle("SR 導航"+(now()-t.visible>=1800?" · C4 路線同步暫停":"")+(!t.voice?" · 靜音":t.failed?" · 中文語音不可用":""))
      .setContentText(t.info).addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,
          "結束導航",PendingIntent.getService(this,ID,end,opts)).build());
    if(back!=null)b.setContentIntent(PendingIntent.getActivity(this,ID,back.addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT),opts));
    return b.build();
  }
  private final Runnable refresh=new Runnable(){
    public void run(){
      Trip t=trip;if(t!=current||t==null)return;
      if(t.g.stale(now()))t.info="等待精確定位";
      if(!t.voice&&!muted&&tts!=null){tts.stop();release.run();}
      muted=!t.voice;
      String msg=t.info+t.voice+t.failed+(now()-t.visible>=1800);
      if(now()-notified>=1200&&!lastNotice.equals(msg)){
        try{getSystemService(NotificationManager.class).notify(ID,notice(t));}catch(RuntimeException ignored){}
        notified=now();lastNotice=msg;
      }
      main.postDelayed(this,500);
    }
  };
  private void poll(Trip t){
    while(current==t&&!Thread.currentThread().isInterrupted()){
      try{
        if(now()-t.visible<1800){Thread.sleep(500);continue;}
        try(RouteLink120 ws=new RouteLink120()){
          ws.open(t.g.host);
          while(current==t&&now()-t.visible>=1800){
            long sent=now();
            JSONObject p=ws.call(new JSONObject().put("op","gps116"),false).optJSONObject("fix");
            if(p!=null&&p.optBoolean("hasFix")&&p.optLong("unixTimestampMillis")>t.lastC4&&now()-sent<=600){
              int age=p.optInt("ageMs",-1);
              double lon=p.optDouble("longitude"),lat=p.optDouble("latitude"),a=p.optDouble("horizontalAccuracy");
              double speed=p.optDouble("speed"),ba=p.optDouble("bearingAccuracyDeg");
              double dir=ba>0&&ba<=25?p.optDouble("bearingDeg"):Double.NaN;
              if(age>=0&&age<1500&&Guide120.usable(lon,lat,a,speed)){
                t.lastC4=p.getLong("unixTimestampMillis");
                main.post(()->{if(now()-t.visible>=1800)accept(t,sent-age,lon,lat,a,speed,dir,true);});
              }
            }
            Thread.sleep(450);
          }
        }
      }catch(InterruptedException e){return;}
      catch(Exception e){try{Thread.sleep(2800);}catch(InterruptedException ex){return;}}
    }
  }
  @Override public void onLocationChanged(Location p){
    Trip t=trip;
    if(t==null||t!=current||now()-t.preferred<1600||!p.hasAccuracy()||!p.hasSpeed())return;
    accept(t,p.getElapsedRealtimeNanos()/1000000,p.getLongitude(),p.getLatitude(),p.getAccuracy(),p.getSpeed(),
      p.hasBearing()&&(!p.hasBearingAccuracy()||p.getBearingAccuracyDegrees()<=25)?p.getBearing():Double.NaN,false);
  }
  private void accept(Trip t,long ts,double lon,double lat,double acc,double speed,double dir,boolean preferred){
    if(t!=current||trip!=t||!t.live)return;
    Guide120 g=t.g;
    if(!g.fix(now(),ts,lon,lat,acc,speed,dir))return;
    if(preferred)t.preferred=now();
    t.distance=g.progress;t.info=g.label;
    if(!g.speech.isEmpty()&&t.ready&&t.voice&&tts!=null&&(g.arrived||now()-t.spoken>=3200)){
      try{
        release.run();
        focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
          .setAudioAttributes(audio).setOnAudioFocusChangeListener(change->{
            if(change<0&&tts!=null){tts.stop();release.run();}
          },main).build();
        if(getSystemService(AudioManager.class).requestAudioFocus(focus)!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED){
          focus=null;if(g.arrived)clear(this,t,"arrived");return;
        }
        main.removeCallbacks(release);main.postDelayed(release,10000);
        if(tts.speak(g.speech,TextToSpeech.QUEUE_FLUSH,null,t.id+"-"+ts)==TextToSpeech.SUCCESS){
          g.spoken();t.spoken=now();t.failed=false;
        }else{t.failed=true;release.run();}
      }catch(RuntimeException e){t.failed=true;}
    }
    if(g.arrived){
      main.postDelayed(()->{if(t==current&&g==t.g)clear(this,t,"arrived");},2600);
    }else if(g.deviated(now())&&now()-t.visible>=1800&&!t.planning&&now()-t.lastPlan>=15000){
      t.planning=true;t.lastPlan=now();t.info="偏航，正在重新規劃";
      pool.execute(()->replan(t,g,lon,lat,dir));
    }
  }
  private void replan(Trip t,Guide120 g,double lon,double lat,double dir){
    try(RouteLink120 ws=new RouteLink120()){
      JSONObject old=new JSONObject(g.route),d=old.getJSONObject("dest");
      JSONObject args=new JSONObject().put("op","route").put("style",old.getString("style"))
        .put("start",new JSONArray().put(lon).put(lat)).put("end",new JSONArray().put(d.getDouble("lon")).put(d.getDouble("lat")))
        .put("heading",Double.isFinite(dir)?Double.valueOf(dir):JSONObject.NULL);
      ws.open(g.host);
      JSONObject route=ws.call(args,true);
      route.remove("profile");
      Guide120 next=new Guide120(route.put("dest",d).put("host",g.host).put("style",old.getString("style")).toString());
      main.post(()->{
        if(current==t&&t.g==g&&now()-t.visible>=1800&&g.deviated(now())&&now()-t.lastPlan<8000){
          t.g=next;t.revision++;t.distance=0;t.info="已更新路線";
        }
      });
    }catch(Exception ignored){}finally{main.post(()->t.planning=false);}
  }
  @Override public void onTaskRemoved(Intent intent){if(trip!=null&&trip==current)clear(this,trip,"stop");}
  @Override public void onDestroy(){
    if(owner==this)owner=null;
    if(trip!=null){trip.live=false;if(current==trip){ended=trip.id;error="failed";current=null;}}
    main.removeCallbacks(refresh);main.removeCallbacks(release);release.run();pool.shutdownNow();
    if(gps!=null)try{gps.removeUpdates(this);}catch(RuntimeException ignored){}
    if(tts!=null){tts.stop();tts.shutdown();tts=null;}
    stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
  }
}
