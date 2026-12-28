package com.navipilot.obf;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.ColorDrawable;
import android.media.AudioAttributes;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONObject;
import java.util.Locale;

// No screenshots, files, coordinates, audio uploads or second projection.
public final class Shield116 implements View.OnAttachStateChangeListener {
  private static volatile String state = "waiting";
  private static volatile long last = -1;
  private static volatile long cleared = -1;
  private static int limit, metres;
  private final WebView web;
  private final Context app;
  private final Handler main = new Handler(Looper.getMainLooper());
  private TextToSpeech tts;
  private volatile String voice = "off";
  private volatile boolean wanted;
  private volatile long heartbeat;
  private boolean attached;
  private volatile int generation;
  private long spoken = -10000;

  Shield116(WebView view) {
    web=view;attached=view.isAttachedToWindow();
    app=view.getContext().getApplicationContext();
    view.addOnAttachStateChangeListener(this);
    view.addJavascriptInterface(this,"SpeedAlert116");
  }

  public static void prepare(Dialog panel) {
    // Keep the projection surface underneath the opaque WebView eligible for composition.
    Window w=panel.getWindow();
    if(w!=null) {
      w.setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
      w.setFormat(PixelFormat.TRANSLUCENT);
    }
  }

  public static synchronized void clear() {
    state="waiting";metres=limit=0;
    cleared=SystemClock.elapsedRealtime();
  }

  // Invoked before the recording switch in WideBridgeLog. The producer already
  // requires two consistent OCR observations. No dependency on log recording.
  public static void event(String key,Object data) {
    if(!"shield_frame".equals(key)||!(data instanceof JSONObject))return;
    JSONObject j=(JSONObject)data;
    synchronized(Shield116.class) {
      long sample=j.optLong("sample_mono_ms",-1);
      long age=SystemClock.elapsedRealtime()-sample;
      if(sample<=cleared||sample<=last||age<0||age>=2600)return;
      last=sample;metres=limit=0;
      String code=j.optString("state","");
      if("camera_recognized".equals(code)) {
        String k=j.optString("camera_type","");
        int m=j.optInt("distance_m",0),v=j.optInt("camera_limit_kph",0);
        if(("固定式".equals(k)||"移動式".equals(k))&&m>0&&m<=5000&&v>=20&&v<=130&&v%10==0) {
          state="固定式".equals(k)?"fixed":"mobile";
          metres=m;limit=v;return;
        }
      }
      state="pane_too_small".equals(code)?"small":"recognizer_unavailable".equals(code)?"ocr":
        "capture_unavailable".equals(code)?"capture":"listening";
    }
  }

  @JavascriptInterface public String sample() {
    synchronized(Shield116.class) {
      long age=SystemClock.elapsedRealtime()-last;
      if(last<0||age<0||age>=2600)return "waiting,0,0,0,"+voice;
      return state+","+metres+","+limit+","+age+","+voice;
    }
  }

  private boolean enabled() {
    return app.getSharedPreferences("taiwan_camera_voice",0).getBoolean("enabled",true);
  }

  @JavascriptInterface public void listen(boolean on) {
    heartbeat=SystemClock.elapsedRealtime();
    if(wanted==on){
      if(on&&("ready".equals(voice)||"muted".equals(voice)))voice=enabled()?"ready":"muted";
      return;
    }
    wanted=on;
    main.post(()->{if(!wanted)stop();else start();});
  }

  private void start(){
    if(!attached||tts!=null||!wanted)return;
    main.removeCallbacks(expiry);main.postDelayed(expiry,1000);
    int id=++generation;voice="starting";
    try {
      tts=new TextToSpeech(app,result->main.post(()->{
        if(id!=generation||!attached||tts==null)return;
        voice="unavailable";
        if(result!=TextToSpeech.SUCCESS)return;
        try {
          if(tts.setLanguage(Locale.TAIWAN)<0)return;
          Voice v=tts.getVoice();
          if(v==null||v.isNetworkConnectionRequired()||!"zh".equals(v.getLocale().getLanguage()))return;
          tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
          voice=enabled()?"ready":"muted";
        }catch(RuntimeException ignored){voice="unavailable";}
      }));
      main.postDelayed(()->{if(id==generation&&"starting".equals(voice))voice="unavailable";},5000);
    }catch(RuntimeException error){voice="unavailable";}
  }

  private final Runnable expiry=new Runnable(){
    public void run(){
      if(!wanted||SystemClock.elapsedRealtime()-heartbeat>=1000){stop();wanted=false;}
      else main.postDelayed(this,600);
    }
  };
  @JavascriptInterface public boolean announce(int m,int v) {
    if(!wanted||!("ready".equals(voice)||"muted".equals(voice))||m<1||m>1000||v<20||v>130||v%10!=0)return false;
    if(!enabled()){voice="muted";return false;}
    long at=SystemClock.elapsedRealtime();
    int id=generation;
    return main.post(()->{
      long now=SystemClock.elapsedRealtime();
      if(id!=generation||!wanted||!attached||!web.isShown()||!web.hasWindowFocus()||tts==null||!enabled()||
          now-at>350||now-heartbeat>500||now-spoken<4000)return;
      try {
        String text="前方"+m+"公尺，測速提醒，速限"+v;
        int ret=tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"sr-speed-"+now);
        voice=ret==TextToSpeech.SUCCESS?"ready":"unavailable";
        spoken=now;
      }catch(RuntimeException error){voice="unavailable";}
    });
  }
  private void stop(){
    generation++;
    if(tts!=null){try{tts.stop();tts.shutdown();}catch(RuntimeException ignored){}tts=null;}
    voice="off";
  }
  @Override public void onViewAttachedToWindow(View view){
    attached=true;
    if(wanted)start();
  }
  @Override public void onViewDetachedFromWindow(View view){
    wanted=attached=false;main.removeCallbacksAndMessages(null);stop();
  }
}
