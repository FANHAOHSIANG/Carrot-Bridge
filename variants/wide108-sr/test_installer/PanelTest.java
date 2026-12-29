package com.navipilot.obf;

import android.app.Activity;
import android.app.Dialog;
import android.os.Bundle;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

/** Standalone emulator fixture. Never packaged into Carrot Bridge. */
public final class PanelTest extends Activity {
  private static final String TAG="SrPanelTest";
  private WebView web;
  private Dialog panel,cover;
  private Update116 updater;
  private Update116.Offer candidate;
  private boolean retry;

  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    web=new WebView(this);
    panel=new Dialog(this);
    panel.setContentView(web);
    panel.show();
    candidate=new Update116.Offer(getIntent().getIntExtra("version",0),getIntent().getLongExtra("bytes",0),
        "http://127.0.0.1:8765/candidate.apk",getIntent().getStringExtra("sha"),true);
    updater=new Update116(this,web);
    web.getSettings().setJavaScriptEnabled(true);
    web.addJavascriptInterface(new Callback(),"Test");
    web.setWebViewClient(new WebViewClient(){
      @Override public void onPageFinished(WebView view,String url){whenFocused(true,PanelTest.this::prepare,100);}
    });
    web.loadDataWithBaseURL(null,"<p>SR update dialog</p><script>function installReady116(){Test.ready()}"+
        "function updateStatus116(m,v){Test.status(m,v)}</script>","text/html","UTF-8",null);
  }
  private void whenFocused(boolean expected,Runnable action,int remaining){
    if(web.hasWindowFocus()==expected){action.run();return;}
    if(remaining==0)throw new AssertionError("Wrong SR focus");
    web.postDelayed(()->whenFocused(expected,action,remaining-1),100);
  }
  private void prepare(){
    if(hasWindowFocus()||!Update116.foreground(this,web))throw new AssertionError("Need focused SR above unfocused host");
    Log.i(TAG,"Activity focus=false, SR focus=true, retry="+retry);
    new Thread(()->{
      try{updater.prepareInstall(candidate);}
      catch(Exception ex){Log.e(TAG,"Download or verification failed",ex);}
    }).start();
  }
  public final class Callback {
    @JavascriptInterface public void ready(){
      runOnUiThread(()->{
        if(retry){
          if(hasWindowFocus()||!Update116.foreground(PanelTest.this,web))throw new AssertionError("SR lost focus");
          Log.i(TAG,"PASS verified APK, focused SR over unfocused Activity");
          updater.install();
          return;
        }
        cover=new Dialog(PanelTest.this);
        cover.setContentView(new TextView(PanelTest.this));
        cover.show();
        whenFocused(false,updater::install,100);
      });
    }
    @JavascriptInterface public void status(String message,int version){
      runOnUiThread(()->{
        if(retry)return;
        if(version!=candidate.version||!message.contains("回到 SR")||web.hasWindowFocus())
          throw new AssertionError("Unexpected handoff: "+message);
        Log.i(TAG,"PASS covered SR blocked, retry preserved");
        retry=true;
        cover.dismiss();
        whenFocused(true,PanelTest.this::prepare,100);
      });
    }
  }
}
