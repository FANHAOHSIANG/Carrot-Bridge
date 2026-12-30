package com.navipilot.obf;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import android.webkit.WebView;

/** Only included in the emulator fixture. Use the shipping share receiver
 * and WebView bindings. No map service or external app is needed. */
public final class ShareTest extends Activity {
  private static final String LINK="https://maps.google.com/?q=24.805,120.98";
  private WebView web;
  private boolean sent;

  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    web=new WebView(this);
    setContentView(web);
    web.getSettings().setJavaScriptEnabled(true);
    SrNav.bind(this,web);
    web.loadDataWithBaseURL(null,"<p>SR share test</p>","text/html","UTF-8",null);
  }

  @Override public void onWindowFocusChanged(boolean focused){
    super.onWindowFocusChanged(focused);
    if(!focused||sent||web==null)return;
    sent=true;
    Intent pin=new Intent(this,Share122.class).setAction(Intent.ACTION_SEND)
      .setType("text/plain").putExtra(Intent.EXTRA_TEXT,LINK);
    startActivityForResult(pin,1);
  }

  @Override protected void onActivityResult(int request,int result,Intent data){
    super.onActivityResult(request,result,data);
    if(request==1)web.post(()->check(120));
  }

  private void check(int tries){
    if(tries<=0)throw new AssertionError("share not received");
    if(!web.hasWindowFocus()||web.getProgress()<100){
      web.postDelayed(()->check(tries-1),150);
      return;
    }
    web.evaluateJavascript(
      "typeof GooglePanel116==='undefined' && typeof Dual122==='undefined' && "+
      "Places.pending122()==='"+LINK+"' && Places.pending122()===''", result->{
        if(!"true".equals(result))throw new AssertionError("unexpected share or embedded map bridge");
        Log.i("SrShareTest","PASS single-use share through Places, no embedded map bridge");
        finish();
      });
  }
}
