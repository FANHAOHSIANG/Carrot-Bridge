package com.navipilot.obf;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import java.util.concurrent.TimeUnit;

/** Metadata only. Never fetch an APK, open the installer or read vehicle data in a job. */
public final class UpdateJob116 extends JobService {
  private static final String CHANNEL="sr_tw_updates";
  private static final int ID=0x53520116;
  private static final long PERIOD=TimeUnit.HOURS.toMillis(1);
  private static final long CACHE=TimeUnit.MINUTES.toMillis(15);
  private static final Object FETCH=new Object();
  private volatile Thread worker;

  static SharedPreferences prefs(Context c){return c.getSharedPreferences("srUpdates",0);}
  static boolean enabled(Context c){return prefs(c).getBoolean("auto",true);}
  static boolean fresh(long now,long last,long ttl){return last>0&&now>=last&&now-last<ttl;}
  static boolean shouldNotify(int installed,int candidate,int posted,boolean enabled){
    return enabled&&candidate>installed&&candidate>posted;
  }
  static synchronized void configure(Context c,boolean on){
    prefs(c).edit().putBoolean("auto",on).apply();
    try{
      JobScheduler scheduler=c.getSystemService(JobScheduler.class);
      if(!on){scheduler.cancel(ID);return;}
      JobInfo job=scheduler.getPendingJob(ID);
      ComponentName service=new ComponentName(c,UpdateJob116.class);
      if(job==null||!service.equals(job.getService())||job.getIntervalMillis()!=PERIOD){
        scheduler.schedule(new JobInfo.Builder(ID,service)
          .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(PERIOD).build());
      }
    }catch(RuntimeException unavailable){ /* Foreground check also runs on restricted head units. */ }
    finally{if(!on)clear(c);}
  }
  static void clear(Context c){
    try{c.getSystemService(NotificationManager.class).cancel(ID);}catch(RuntimeException ignored){}
  }
  static boolean allowed(Context c){
    try{
      NotificationManager m=c.getSystemService(NotificationManager.class);
      NotificationChannel ch=m.getNotificationChannel(CHANNEL);
      return m.areNotificationsEnabled()&&(ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE);
    }catch(RuntimeException unavailable){return false;}
  }
  static void request(Activity host,android.webkit.WebView web){
    host.runOnUiThread(()->{
      if(!Update116.foreground(host,web)||!enabled(host))return;
      try{
        if(Build.VERSION.SDK_INT>=33&&!host.getSystemService(NotificationManager.class).areNotificationsEnabled()
            &&!prefs(host).getBoolean("asked",false)){
          prefs(host).edit().putBoolean("asked",true).apply();
          host.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},0x5316);
        }else{
          host.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE,host.getPackageName()));
        }
      }catch(RuntimeException ignored){}
    });
  }
  private static synchronized void notifyOnce(Context c,int current,Update116.Offer offer){
    if(offer==null){clear(c);return;}
    if(!shouldNotify(current,offer.version,prefs(c).getInt("posted",0),enabled(c))||!allowed(c))return;
    try{
      Intent launch=c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
      if(launch==null)return;
      PendingIntent tap=PendingIntent.getActivity(c,ID,launch,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
      NotificationManager m=c.getSystemService(NotificationManager.class);
      m.createNotificationChannel(new NotificationChannel(CHANNEL,"SR 版本更新",NotificationManager.IMPORTANCE_LOW));
      m.notify(ID,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentTitle("Carrot Bridge 可更新至 SR"+offer.version)
        .setContentText(offer.label()+" · 停妥後開啟 SR，按「立即更新」")
        .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true).build());
      prefs(c).edit().putInt("posted",offer.version).apply();
    }catch(RuntimeException unavailable){ /* The in-app offer remains available. */ }
  }

  // Only cache verified metadata fields, never persist an arbitrary download URL.
  static Update116.Offer poll(Context c,int installed,boolean automatic)throws Exception{
    synchronized(FETCH){
      if(Thread.currentThread().isInterrupted()||(automatic&&!enabled(c)))return null;
      SharedPreferences p=prefs(c);
      long now=System.currentTimeMillis();
      Update116.Offer item;
      if(automatic&&installed==p.getInt("checkedFor",-1)&&fresh(now,p.getLong("checkedAt",0),CACHE)){
        item=Update116.cached(p.getInt("offered",0),p.getLong("bytes",0),p.getString("sha",""),p.getBoolean("preview",true),installed);
      }else{
        if(automatic&&fresh(now,p.getLong("failure",0),120000L))return null;
        try{item=Update116.check(installed);}
        catch(Exception error){p.edit().putLong("failure",now).apply();throw error;}
        if(Thread.currentThread().isInterrupted())return null;
        p.edit().putLong("checkedAt",now).putInt("checkedFor",installed).remove("failure")
          .putInt("offered",item==null?0:item.version).putLong("bytes",item==null?0:item.size)
          .putString("sha",item==null?"":item.hash).putBoolean("preview",item!=null&&item.preview).apply();
      }
      if(automatic)notifyOnce(c,installed,item);
      return item;
    }
  }
  @Override public boolean onStartJob(JobParameters params){
    if(!enabled(this))return false;
    worker=new Thread(()->{
      try{poll(this,Update116.installed(this),true);}
      catch(Exception ignored){ /* Keep old version, retry on next run. */ }
      finally{
        Thread me=Thread.currentThread();
        new Handler(Looper.getMainLooper()).post(()->{
          if(worker==me){worker=null;jobFinished(params,false);}
        });
      }
    },"sr-release-metadata");
    worker.start();return true;
  }
  @Override public boolean onStopJob(JobParameters params){
    Thread prior=worker;worker=null;
    if(prior!=null)prior.interrupt();
    return false;
  }
}
