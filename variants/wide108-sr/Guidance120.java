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
    volatile RouteLink120.Session routeLink;
    void detach(){
      RouteLink120.Session old=routeLink;routeLink=null;
      if(old!=null)old.close();
    }
    String connection(){
      RouteLink120.Session s=routeLink;
      if(s==null)return "C4 路線未同步";
      return s.read().isEmpty()?"等待 C4 路線確認":"C4 路線已同步";
    }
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
    ended=t.id;error=reason;current=null;t.detach();
    new android.util.AtomicFile(new File(c.getNoBackupFilesDir(),"resume119.json")).delete();
    c.stopService(new Intent(c,Guidance120.class));
  }
  public static final class Bridge {
    private final Activity host;
    private final WebView web;
    Bridge(Activity a,WebView w){host=a;web=w;}
    private volatile RouteLink120.Session pending;
    @JavascriptInterface public boolean native121(){
      try{return (host.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED||
                  host.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED)
        &&host.getSystemService(LocationManager.class).isLocationEnabled();}
      catch(RuntimeException e){return false;}
    }
    // Create a socket before asking for a route. Only the verified, paired C4 can
    // choose its polyline and generation. Never copy a route to a second session.
    @JavascriptInterface public synchronized String prepare121(String addr,String raw){
      if(raw==null||raw.length()>1500||!Nearby111.local(addr)||!addr.equals(Nearby111.verified))return "";
      if(pending!=null)pending.close();
      final RouteLink120.Session s=new RouteLink120.Session(addr,Guidance120::now);
      pending=s;
      main.post(()->{
        if(pending!=s||!Update116.foreground(host,web)){discard121(s.key);return;}
        try{
          s.writer.execute(()->{
            try{
              JSONObject r=s.start(new JSONObject(raw));
              if(!s.closed)s.initial=r.toString();
            }catch(Exception e){s.initial="!";s.close();}
          });
        }catch(RejectedExecutionException e){discard121(s.key);}
      });
      main.postDelayed(()->discard121(s.key),21000);
      return s.key;
    }
    @JavascriptInterface public synchronized String take121(String key){
      RouteLink120.Session s=pending;
      return s==null||!s.key.equals(key)||s.closed?"!":s.initial;
    }
    @JavascriptInterface public synchronized void discard121(String key){
      if(pending!=null&&pending.key.equals(key)){pending.close();pending=null;}
    }
    @JavascriptInterface public void pulse121(String id,String state,int i,double fraction,int age){
      Trip t=current;
      if(t==null||!t.id.equals(id)||!t.live||now()-t.visible>=1800)return;
      if("active".equals(state)&&(age<0||age>=1200))state="waiting";
      RouteLink120.Session s=t.routeLink;
      if(s!=null)s.send(state,i,fraction,now()-age);
    }
    @JavascriptInterface public String receipt121(String id){
      Trip t=current;
      RouteLink120.Session s=t==null?null:t.routeLink;
      return s!=null&&t.id.equals(id)?s.read():"";
    }
    @JavascriptInterface public synchronized String start(String json,boolean voice){
      try{
        Guide120 g=new Guide120(json);
        if(!Nearby111.local(g.host)||!g.host.equals(Nearby111.verified))return "";
        Trip t=new Trip(g,voice);
        String key=new JSONObject(json).optString("key121");
        if(!key.isEmpty()){
          RouteLink120.Session s=pending;
          if(s==null||!key.equals(s.key)||!s.host.equals(g.host)||s.closed||s.initial.isEmpty())return "";
          JSONObject result=new JSONObject(s.initial);
          JSONArray pts=result.getJSONArray("path");
          if(pts.length()!=g.x.length)return "";
          for(int i=0;i<pts.length();i++){
            JSONArray p=pts.getJSONArray(i);
            if(p.getDouble(0)!=g.x[i]||p.getDouble(1)!=g.y[i])return "";
          }
          pending=null;s.initial="";t.routeLink=s;
        }
        main.post(()->{
          Trip old=current;
          if(old!=null)clear(host,old,"replaced");
          // In split screen a visible SR WebView can lack focus while Maps owns the keyboard.
          boolean visibleSplit=host.isInMultiWindowMode()&&!host.isDestroyed()&&!host.isFinishing()&&
            web.isAttachedToWindow()&&web.isShown()&&web.getWindowVisibility()==android.view.View.VISIBLE;
          if((!Update116.foreground(host,web)&&!visibleSplit)||
              (host.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED&&
               host.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)!=PackageManager.PERMISSION_GRANTED)||
              !host.getSystemService(LocationManager.class).isLocationEnabled()){
            t.detach();ended=t.id;error="permission";return;
          }
          current=t;
          try{host.startForegroundService(new Intent(host,Guidance120.class));}
          catch(RuntimeException e){t.detach();current=null;ended=t.id;error="failed";}
        });
        return t.id;
      }catch(Exception e){return "";}
    }
    @JavascriptInterface public String state(){
      try{
        Trip t=current;
        if(t==null)return new JSONObject().put("ended",ended).put("error",error).toString();
        return new JSONObject().put("id",t.id).put("revision",t.revision).put("at",t.distance)
          .put("linked121",t.routeLink!=null).put("connection121",t.connection()).put("label",t.info).put("live",t.live).put("ready",t.ready).put("failed",t.failed).toString();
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
    }catch(RuntimeException e){t.detach();t.live=false;current=null;ended=t.id;error="failed";stopSelf();}
    return START_NOT_STICKY;
  }
  private Notification notice(Trip t){
    Intent back=getPackageManager().getLaunchIntentForPackage(getPackageName());
    Intent end=new Intent(this,Guidance120.class).setAction("end").putExtra("trip",t.id);
    int opts=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
    Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_map)
      .setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
      .setCategory(Notification.CATEGORY_NAVIGATION).setShowWhen(false)
      .setContentTitle("SR 導航"+(now()-t.visible>=1800?" · "+t.connection():"")+(!t.voice?" · 靜音":t.failed?" · 中文語音不可用":""))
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
      String msg=t.info+t.voice+t.failed+(now()-t.visible>=1800?t.connection():"");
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
            Guide120 sampleGuide=t.g;
            long sent=now();
            JSONObject p=ws.call(new JSONObject().put("op","gps116"),false).optJSONObject("fix");
            if(p!=null&&p.optBoolean("hasFix")&&p.optLong("unixTimestampMillis")>t.lastC4&&now()-sent<=600){
              int age=p.optInt("ageMs",-1);
              double lon=p.optDouble("longitude"),lat=p.optDouble("latitude"),a=p.optDouble("horizontalAccuracy");
              double speed=p.optDouble("speed"),ba=p.optDouble("bearingAccuracyDeg");
              double dir=ba>0&&ba<=25?p.optDouble("bearingDeg"):Double.NaN;
              if(age>=0&&age<1500&&Guide120.usable(lon,lat,a,speed)){
                t.lastC4=p.getLong("unixTimestampMillis");
                main.post(()->{if(sampleGuide==t.g&&now()-t.visible>=1800)accept(t,sent-age,lon,lat,a,speed,dir,true);});
              }
            }
            Thread.sleep(300);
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
    RouteLink120.Session link=t.routeLink;
    // In the background only a new C4 fix may advance the paired feed. Android
    // fixes remain useful for local voice guidance. A stale fix never gets a new age.
    if(link!=null&&now()-t.visible>=1800)link.measured(g,ts,acc,speed,dir,preferred);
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
    final RouteLink120.Session replacement=new RouteLink120.Session(g.host,Guidance120::now);
    try{
      JSONObject old=new JSONObject(g.route),d=old.getJSONObject("dest");
      JSONObject args=new JSONObject().put("op","route").put("style",old.getString("style"))
        .put("start",new JSONArray().put(lon).put(lat)).put("end",new JSONArray().put(d.getDouble("lon")).put(d.getDouble("lat")))
        .put("heading",Double.isFinite(dir)?Double.valueOf(dir):JSONObject.NULL);
      // An imported itinerary may be for navigation only. Rerouting must
      // preserve that choice and never acquire a progress channel.
      boolean local=old.optBoolean("local122",false);
      JSONObject route;
      if(local){
        try(RouteLink120 query=new RouteLink120()){
          query.open(g.host);route=query.call(args.put("sync",0),true);
          route.put("local122",true);
        }
      }else route=replacement.start(args);
      Guide120 next=new Guide120(route.put("dest",d).put("host",g.host).put("style",old.getString("style")).toString());
      main.post(()->{
        if(current==t&&t.g==g&&now()-t.visible>=1800&&g.deviated(now())&&now()-t.lastPlan<8000){
          t.detach();if(local)replacement.close();else t.routeLink=replacement;t.g=next;t.revision++;t.distance=0;t.info="已更新路線";
        }else replacement.close();
      });
    }catch(Exception ignored){replacement.close();}finally{main.post(()->t.planning=false);}
  }
  @Override public void onTaskRemoved(Intent intent){if(trip!=null&&trip==current)clear(this,trip,"stop");}
  @Override public void onDestroy(){
    if(owner==this)owner=null;
    if(trip!=null){trip.detach();trip.live=false;if(current==trip){ended=trip.id;error="failed";current=null;}}
    main.removeCallbacks(refresh);main.removeCallbacks(release);release.run();pool.shutdownNow();
    if(gps!=null)try{gps.removeUpdates(this);}catch(RuntimeException ignored){}
    if(tts!=null){tts.stop();tts.shutdown();tts=null;}
    stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
  }
}
