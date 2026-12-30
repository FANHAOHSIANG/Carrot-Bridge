package com.navipilot.obf;

import android.app.*;
import android.os.Bundle;
import android.content.Intent;
import android.util.Log;
import android.view.*;
import android.webkit.WebView;
import android.widget.*;

/** Android dialog and split layout test. The projection producer is a fixture,
 * not a running copy of Google Maps. No network, key or road data. */
public final class DualTest extends Activity {
  private WebView web;
  private Dialog dialog;
  private WideDirect.Pane pane;
  private Dual122 dual;
  private int initial,first;
  private String received;
  private static void check(boolean b,String reason){if(!b)throw new AssertionError(reason);}
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    pane=new WideDirect.Pane(this);setContentView(pane);
    dialog=new Dialog(this,android.R.style.Theme_Material_NoActionBar_Fullscreen);
    web=new WebView(this);dialog.setContentView(web);
    dual=new Dual122(this,web);
    dialog.show();web.postDelayed(()->start(60),300);
  }
  private void start(int n){
    if(!web.hasWindowFocus()||web.getWidth()==0){
      check(n>0,"no window");web.postDelayed(()->start(n-1),100);return;
    }
    check(Dual122.url(true,0,0).isEmpty()&&Dual122.url(true,24,Double.NaN).isEmpty(),"invalid coordinate");
    // A clock and a live map use the same pane. Only a visible projection
    // can be moved into the SR dialog. Never launch an external app here.
    try {
      java.lang.reflect.Method select=Dual122.class.getDeclaredMethod("mapPane",View.class);
      select.setAccessible(true);
      pane.texture.setVisibility(View.INVISIBLE);
      check(select.invoke(null,pane)==null,"clock pane selected");
      pane.texture.setVisibility(View.VISIBLE);
      check(select.invoke(null,pane)==pane,"visible projection missing");
      Log.i("SrDualTest","PASS clock ignored and visible map selected");
    } catch (ReflectiveOperationException e) {throw new AssertionError(e);}
    initial=web.getWidth();dual.open(false,0,0);web.postDelayed(this::opened,450);
  }
  private void opened(){
    first=web.getWidth();
    check(first<initial&&first>initial/2&&pane.body.getParent()!=pane,"not split: "+initial+" / "+first);
    check(WideDirect.last==null&&pane.handle.getVisibility()==View.GONE,"side effects on open");
    Intent pin=new Intent(Intent.ACTION_SEND).setType("text/plain")
      .setClass(this,Share122.class).putExtra(Intent.EXTRA_TEXT,"https://maps.google.com/?q=24.805,120.98");
    startActivity(pin);web.postDelayed(()->afterShare(100),500);
  }
  private void afterShare(int attempts){
    String pin=dual.pending();
    if(pin.isEmpty()||!web.hasWindowFocus()){
      if(!pin.isEmpty())received=pin;
      if(!web.hasWindowFocus()||received==null){
        check(attempts>0,"share delivery");web.postDelayed(()->afterShare(attempts-1),100);return;
      }
    }else received=pin;
    check("https://maps.google.com/?q=24.805,120.98".equals(received)&&dual.automatic()&&
        !dual.automatic()&&dual.pending().isEmpty(),"single-use share");
    Log.i("SrDualTest","PASS Android ACTION_SEND to the one-shot dual navigation receiver");
    View divider=find(web.getRootView(),"Ⅱ");
    check(divider!=null,"handle missing");
    long now=android.os.SystemClock.uptimeMillis();
    int[] actions={MotionEvent.ACTION_DOWN,MotionEvent.ACTION_MOVE,MotionEvent.ACTION_UP};
    for(int action:actions){
      MotionEvent ev=MotionEvent.obtain(now,now+action,action,action==0?0:-initial*.11f,1,0);
      divider.dispatchTouchEvent(ev);ev.recycle();
    }
    dual.navigate(24.805,120.98,true);web.postDelayed(this::checkRoute,1250);
  }
  private void checkRoute(){
    check(web.getWidth()<first&&web.getWidth()>initial*.43,"drag did not resize");
    check(WideDirect.last!=null&&"com.google.android.apps.maps".equals(WideDirect.last.getPackage())&&
      "navigate".equals(WideDirect.last.getData().getQueryParameter("dir_action"))&&
      "24.805000,120.980000".equals(WideDirect.last.getData().getQueryParameter("destination")),"route intent");
    int saved=web.getWidth();
    find(web.getRootView(),"收合").performClick();
    web.postDelayed(()->{
      check(web.getWidth()==initial&&pane.body.getParent()==pane&&pane.handle.getVisibility()==View.VISIBLE,"restore");
      dual.open(false,0,0);
      web.postDelayed(()->{
        check(saved==web.getWidth(),"lost ratio");
        dialog.dismiss();
        pane.postDelayed(()->{
          check(pane.body.getParent()==pane,"dialog detached without restoring pane");
          Log.i("SrDualTest","PASS projection fixture, Google intent, divider drag, remembered ratio, close and detach");
          finish();
        },250);
      },450);
    },450);
  }
  private View find(View v,String s){
    if(v instanceof TextView&&s.contentEquals(((TextView)v).getText()))return v;
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;
      for(int i=0;i<g.getChildCount();i++){View child=find(g.getChildAt(i),s);if(child!=null)return child;}
    }
    return null;
  }
}
final class WideVariant {
  public static String packageName(){return "com.google.android.apps.maps";}
}
final class WideDirect {
  static Intent last;
  public static boolean projectionReady(){return true;}
  static void launchMapIntent(Intent i,Runnable onFailure){last=i;}
  static class Pane extends LinearLayout {
    final boolean shield=false,frameShown=true;
    final Object session=new Object();
    final FrameLayout body;
    final View handle;
    final TextureView texture;
    Pane(Activity a){
      super(a);
      body=new FrameLayout(a);texture=new TextureView(a);handle=new View(a);
      body.addView(texture);body.addView(handle);addView(body);
    }
  }
}
