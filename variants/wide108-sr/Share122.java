package com.navipilot.obf;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.widget.Toast;

/** Receive a single shared Maps link as a short-lived draft. No persistence,
 * component forwarding, automatic start, itinerary change or vehicle command. */
public final class Share122 extends Activity {
  private static String last="";
  private static long until;
  static synchronized String take(){
    String value=SystemClock.elapsedRealtime()<until?last:"";
    last="";until=0;
    return value;
  }
  private static synchronized boolean accept(Intent intent){
    if(intent==null||!Intent.ACTION_SEND.equals(intent.getAction())||
        !"text/plain".equals(intent.getType())||intent.hasExtra(Intent.EXTRA_STREAM))return false;
    String value=Maps116.shared(intent.getCharSequenceExtra(Intent.EXTRA_TEXT));
    if(value.isEmpty())return false;
    last=value;until=SystemClock.elapsedRealtime()+90000;
    return true;
  }
  @Override public void onCreate(Bundle saved){
    super.onCreate(saved);
    boolean ok=false;
    try{if(saved==null)ok=accept(getIntent());}catch(RuntimeException invalid){}
    Toast.makeText(this,ok?"已收到地點，請在 SR 確認路線":"請分享單一 Google 地圖地點或座標",Toast.LENGTH_SHORT).show();
    finish();
  }
}
