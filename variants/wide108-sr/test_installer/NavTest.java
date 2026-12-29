package com.navipilot.obf;
import android.app.Activity;
import android.os.*;
import android.location.*;
import android.security.keystore.*;
import android.util.Log;
import android.webkit.WebView;
import java.io.*;
import java.util.*;
import javax.crypto.spec.SecretKeySpec;
import org.json.*;

/** Only linked into an isolated Android emulator harness. */
public final class NavTest extends Activity {
  private final Handler main=new Handler(Looper.getMainLooper());
  private WebView web;
  private Guidance120.Bridge bridge;
  private String trip,plan;
  private LocationManager gps;
  private int n;
  private boolean hidden,complete;
  private static final String TAG="SrNavTest";
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    web=new WebView(this);setContentView(web);
    bridge=new Guidance120.Bridge(this,web);
    main.postDelayed(this::launch,500);
  }
  private void launch(){
    if(!hasWindowFocus()){main.postDelayed(this::launch,300);return;}
    try{
      String host="10.0.2.15";
      Nearby111.verified=host;
      byte[] sample=new byte[16];new java.security.SecureRandom().nextBytes(sample);
      KeyProtection protection=new KeyProtection.Builder(KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build();
      SrNav.store().setEntry(SrNav.KEY,new java.security.KeyStore.SecretKeyEntry(new SecretKeySpec(sample,"AES")),protection);
      SrNav sr=new SrNav(this,web);
      String dummy=UUID.randomUUID().toString();
      if(!sr.store120(host,"fixture",dummy)||sr.kept120("10.0.2.2"))throw new AssertionError("pair isolation");
      byte[] data=new android.util.AtomicFile(new File(getNoBackupFilesDir(),"tdx120.bin")).readFully();
      if(new String(data,"UTF-8").contains(dummy))throw new AssertionError("plaintext");
      String aad="sr110/"+Pair111.nonce()+"/"+Pair111.nonce()+"/c/1";
      String req=new JSONObject().put("op","traffic_settings").put("mode","tdx").put("restoreTDX120",host).toString();
      JSONObject restored=new JSONObject(SrNav.seal120(aad,sr.frame110(aad,req),false));
      if(!dummy.equals(restored.getString("client_secret"))||restored.has("restoreTDX120"))throw new AssertionError("restore");
      sr.forgetTDX120();if(sr.kept120(host))throw new AssertionError("forget");
      Log.i(TAG,"PASS Android Keystore TDX restore, peer isolation and removal");
      gps=getSystemService(LocationManager.class);
      gps.addTestProvider("gps",false,true,false,false,true,true,true,3,1);
      gps.setTestProviderEnabled("gps",true);
      plan=GuideTest120.example();
      trip=bridge.start(plan,true);
      if(trip.isEmpty())throw new AssertionError("no session");
      main.postDelayed(this::background,1500);
    }catch(Exception e){throw new AssertionError(e);}
  }
  private void background(){
    JSONObject t=state();
    if(!t.optBoolean("live"))throw new AssertionError("not live: "+t.optString("error"));
    bridge.away(trip);
    if(!moveTaskToBack(true))throw new AssertionError("background refused");
    main.postDelayed(this::fix,1300);
  }
  @Override public void onStop(){super.onStop();hidden=true;}
  private JSONObject state(){try{return new JSONObject(bridge.state());}catch(Exception e){throw new AssertionError(e);}}
  private void fix(){
    if(!hidden||hasWindowFocus())throw new AssertionError("host still visible");
    if(n<10){
      Location p=new Location("gps");
      p.setLatitude(25+.0001*n++);p.setLongitude(121);p.setSpeed(11);p.setBearing(0);
      p.setAccuracy(4);p.setTime(System.currentTimeMillis());p.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
      gps.setTestProviderLocation("gps",p);
      main.postDelayed(this::fix,1050);return;
    }
    JSONObject s=state();
    if(!s.optBoolean("live")||s.optDouble("at",0)<75||s.optInt("revision")!=0)throw new AssertionError("no progress "+s.optDouble("at",0));
    Log.i(TAG,"PASS foreground location service advanced while Activity stopped, metres="+s.optDouble("at")+" TTS ready="+s.optBoolean("ready"));
    gps.removeTestProvider("gps");complete=true;
  }
  @Override public void onResume(){
    super.onResume();
    if(!complete)return;
    complete=false;
    if(!plan.equals(bridge.route(trip))||!trip.equals(state().optString("id")))throw new AssertionError("route replaced");
    bridge.here(trip);bridge.stop(trip);
    main.postDelayed(()->{
      if(state().has("id")||!"stop".equals(state().optString("error")))throw new AssertionError("still running");
      Log.i(TAG,"PASS same plan and session on resume, end released trip");finish();
    },900);
  }
}
// The updater/navigation harness never opens cameras.
final class SrVision {SrVision(WebView web){}}
