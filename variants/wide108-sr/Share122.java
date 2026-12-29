package com.navipilot.obf;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.widget.Toast;

/** Hold only the next shared Maps link in memory. A recent user request
 * permits one countdown, never a C4 route session or an itinerary replacement. */
public final class Share122 extends Activity {
  private static String last="";
  private static long until, armedUntil, received;
  private static boolean eligible, delivered;
  static synchronized void arm(){
    armedUntil=SystemClock.elapsedRealtime()+300000;
    eligible=delivered=false;
  }
  static synchronized boolean automatic(){
    boolean ok=delivered&&SystemClock.elapsedRealtime()-received<15000;
    delivered=false;
    return ok;
  }
  static synchronized String take(){
    String value=SystemClock.elapsedRealtime()<until?last:"";
    if(!value.isEmpty()){delivered=eligible;eligible=false;}
    last="";until=0;
    return value;
  }
  private static synchronized boolean accept(Intent intent){
    if(intent==null||!Intent.ACTION_SEND.equals(intent.getAction())||
        !"text/plain".equals(intent.getType())||intent.hasExtra(Intent.EXTRA_STREAM))return false;
    String value=Maps116.shared(intent.getCharSequenceExtra(Intent.EXTRA_TEXT));
    if(value.isEmpty())return false;
    received=SystemClock.elapsedRealtime();
    eligible=received<armedUntil;
    armedUntil=0;delivered=false;
    last=value;until=received+90000;
    return true;
  }
  @Override public void onCreate(Bundle saved){
    super.onCreate(saved);
    boolean ok=false;
    try{if(saved==null)ok=accept(getIntent());}catch(RuntimeException invalid){}
    Toast.makeText(this,ok?"已收到地點，請查看 SR":"請分享單一 Google 地圖地點或座標",Toast.LENGTH_SHORT).show();
    finish();
  }
}
