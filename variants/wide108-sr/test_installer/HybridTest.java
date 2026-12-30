package org.carrotbridge.hybridtest;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import android.webkit.*;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** Isolated, permission-free WebView. No SDK, credentials, real routes or sensors. */
public final class HybridTest extends Activity {
  private WebView web;
  @Override public boolean dispatchKeyEvent(android.view.KeyEvent e) {
    if(e.getKeyCode()!=android.view.KeyEvent.KEYCODE_SPACE)return super.dispatchKeyEvent(e);
    if(e.getAction()==android.view.KeyEvent.ACTION_UP)
      web.evaluateJavascript("if(window.resumeHybrid)window.resumeHybrid()",null);
    return true;
  }
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    web=new WebView(this);
    setContentView(web);
    WebSettings settings=web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setBlockNetworkLoads(true);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){ return true; }
    });
    web.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onConsoleMessage(ConsoleMessage message){
        String s=message.message();
        if(s.startsWith("HYBRID ")||message.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
          Log.i("SrHybridTest",s.substring(0,Math.min(s.length(),320))+" (line "+message.lineNumber()+")");
        return true;
      }
    });
    Log.i("SrHybridTest",settings.getUserAgentString());
    try(InputStream input=getAssets().open("index.html");ByteArrayOutputStream buf=new ByteArrayOutputStream()){
      byte[] block=new byte[16384];int n;
      while((n=input.read(block))!=-1)buf.write(block,0,n);
      web.loadDataWithBaseURL("https://appassets.androidplatform.net/",buf.toString("UTF-8"),"text/html","utf-8",null);
    }catch(Exception e){throw new AssertionError(e);}
  }
}
