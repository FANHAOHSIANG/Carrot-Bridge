package com.navipilot.obf;

import android.app.*;
import android.content.*;
import android.os.*;
import android.security.keystore.*;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;

/** App foreground discovery. Only the source IP of a matching UDP reply is considered. */
public final class Nearby111 {
  static final ExecutorService net=Executors.newSingleThreadExecutor();
  static final AtomicBoolean busy=new AtomicBoolean();
  static volatile String verified="",preview="",state="offline";
  static volatile boolean suspended=false;
  static volatile long checked;
  static Activity current;
  static volatile boolean foreground=true;
  static boolean visible(Activity a){
    return current==a&&foreground&&!a.isDestroyed()&&!a.isFinishing()&&a.getWindow().getDecorView().isShown();
  }
  static final Handler main=new Handler(Looper.getMainLooper());
  final Activity host;

  Nearby111(Activity a){host=a;attach(a);}
  static void attach(Activity a){
    if(a==null)return;
    a.runOnUiThread(()->{
      if(current==a)return;
      current=a;foreground=true;suspended=false;checked=0;Journal111.init(a);
      Application.ActivityLifecycleCallbacks lifecycle=new Application.ActivityLifecycleCallbacks(){
        public void onActivityCreated(Activity b,Bundle saved){}
        public void onActivityStarted(Activity b){}
        public void onActivityStopped(Activity b){}
        public void onActivitySaveInstanceState(Activity b,Bundle saved){}
        public void onActivityResumed(Activity b){
          if(b==a){current=a;foreground=true;Journal111.log(a,"resume");start(a);}
        }
        public void onActivityPaused(Activity b){
          if(b==a){foreground=false;Journal111.log(a,"pause");main.removeCallbacks(tick);checked=0;}
        }
        public void onActivityDestroyed(Activity b){
          if(b==a){
            if(current==a){current=null;main.removeCallbacks(tick);}
            a.getApplication().unregisterActivityLifecycleCallbacks(this);
          }
        }
      };
      a.getApplication().registerActivityLifecycleCallbacks(lifecycle);
      start(a);
    });
  }
  static void start(Activity a){
    main.removeCallbacks(tick);main.postDelayed(tick,700);
  }
  static final Runnable tick=new Runnable(){
    public void run(){
      Activity a=current;
      if(a==null||a.isFinishing()||a.isDestroyed())return;
      if(!suspended&&SystemClock.elapsedRealtime()-checked>=(verified.isEmpty()&&preview.isEmpty()?5000:20000))
        scan(a,false,"");
      else if(checked==0&&!suspended)scan(a,false,"");
      main.postDelayed(this,3000);
    }
  };
  static SharedPreferences prefs(Activity a){return a.getSharedPreferences("near111",0);}
  static boolean local(String ip){
    try{
      if(ip==null||!ip.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))return false;
      InetAddress addr=InetAddress.getByName(ip);
      return addr instanceof Inet4Address && (addr.isSiteLocalAddress()||addr.isLinkLocalAddress());
    }catch(Exception ignored){return false;}
  }
  static Set<String> discover(String last)throws Exception{
    String nonce=Pair111.nonce();
    byte[] msg=("BridgeSR111?"+nonce).getBytes("US-ASCII");
    Set<String> found=new LinkedHashSet<>();
    try(DatagramSocket udp=new DatagramSocket()){
      udp.setBroadcast(true);udp.setSoTimeout(220);
      Set<InetAddress> targets=new HashSet<>();
      targets.add(InetAddress.getByName("255.255.255.255"));
      if(local(last))targets.add(InetAddress.getByName(last));
      try{
        for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces())){
          if(!n.isUp()||n.isLoopback()||n.isPointToPoint())continue;
          for(InterfaceAddress in:n.getInterfaceAddresses())
            if(in.getBroadcast()!=null&&in.getAddress().isSiteLocalAddress())targets.add(in.getBroadcast());
        }
      }catch(Exception ignored){}
      for(int attempt=0;attempt<2;attempt++){
        for(InetAddress dst:targets)try{udp.send(new DatagramPacket(msg,msg.length,dst,37711));}catch(IOException ignored){}
        long until=SystemClock.elapsedRealtime()+575;
        while(SystemClock.elapsedRealtime()<until&&found.size()<6){
          DatagramPacket reply=new DatagramPacket(new byte[96],96);
          try{udp.receive(reply);}catch(SocketTimeoutException timeout){continue;}
          String ip=reply.getAddress().getHostAddress();
          if(reply.getPort()==37711&&local(ip)&&new String(reply.getData(),0,reply.getLength(),"US-ASCII").equals("BridgeSR111!"+nonce))found.add(ip);
        }
      }
    }
    return found;
  }
  static JSONObject post(String ip,JSONObject obj)throws Exception{
    if(!local(ip))throw new IOException();
    HttpURLConnection con=(HttpURLConnection)new URL("http://"+ip+":7000/api/sr111/pair").openConnection(Proxy.NO_PROXY);
    try{
      con.setInstanceFollowRedirects(false);con.setUseCaches(false);
      con.setConnectTimeout(1600);con.setReadTimeout(3200);
      con.setRequestMethod("POST");con.setDoOutput(true);
      con.setRequestProperty("Content-Type","application/json");con.setRequestProperty("X-SR-Pair","111");
      byte[] data=obj.toString().getBytes("UTF-8");con.setFixedLengthStreamingMode(data.length);
      try(OutputStream out=con.getOutputStream()){out.write(data);}
      if(con.getResponseCode()!=200)throw new IOException();
      try(InputStream in=con.getInputStream()){
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buf=new byte[512];
        for(int n;(n=in.read(buf))>0;){bytes.write(buf,0,n);if(bytes.size()>2048)throw new IOException();}
        return new JSONObject(bytes.toString("UTF-8"));
      }
    }finally{con.disconnect();}
  }
  static boolean known(String host,Key key){
    try{
      String nonce=Pair111.nonce();
      JSONObject r=post(host,new JSONObject().put("op","ping").put("nonce",nonce));
      return Pair111.known(key,nonce,r.getString("proof"));
    }catch(Exception ex){return false;}
  }
  static void event(Activity a,String e){
    if(!state.equals(e))Journal111.log(a,e);
    state=e;
  }
  static void success(Activity a,String ip){
    if(suspended)return;
    prefs(a).edit().putString("last",ip).apply();
    preview="";verified=ip;event(a,"verified");
  }
  static void scan(Activity a,boolean explicit,String manual){
    if(!busy.compareAndSet(false,true))return;
    net.execute(()->{
      try{
        if(verified.isEmpty()&&preview.isEmpty())event(a,"discover");
        String last=prefs(a).getString("last","");
        Key key=SrNav.store().getKey(SrNav.KEY,null);
        if((!explicit||manual.isEmpty())&&key!=null&&local(last)&&known(last,key)){success(a,last);return;}
        Set<String> ips=new LinkedHashSet<>();
        if(local(manual))ips.add(manual);
        else ips.addAll(discover(last));
        if(key!=null)
          for(String ip:ips)if(known(ip,key)){success(a,ip);return;}
        verified="";
        if(ips.isEmpty()){preview="";event(a,"offline");return;}
        // Automatic discovery can only select the existing read-only telemetry stream.
        // Never pair, send destinations, request camera frames or replace keys here.
        if(!explicit){
          preview="";
          if(key!=null){event(a,"bad_key");return;}
          if(ips.size()>1){event(a,"multiple");return;}
          String ip=ips.iterator().next();
          if(!suspended){
            preview=ip;
            if(!ip.equals(last))prefs(a).edit().putString("last",ip).apply();
            event(a,"preview");
          }
          return;
        }
        if(a.isFinishing()||a.isDestroyed()||suspended)return;
        if(ips.size()>1){
          event(a,"multiple");
          String[] items=ips.toArray(new String[0]);
          prefs(a).edit().putBoolean("asked",true).apply();
          a.runOnUiThread(()->{
            if(visible(a))new AlertDialog.Builder(a).setTitle("選擇要配對的 C4")
              .setItems(items,(d,i)->scan(a,true,items[i])).setNegativeButton("取消",null).show();
          });
        }else pair(a,ips.iterator().next());
      }catch(Exception ex){event(a,"failed");}
      finally{checked=SystemClock.elapsedRealtime();busy.set(false);}
    });
  }
  static void pair(Activity a,String ip)throws Exception{
    Pair111 session=new Pair111();
    JSONObject r=post(ip,new JSONObject().put("op","start").put("public",session.publicKey()));
    if("busy".equals(r.optString("state"))){event(a,"busy");return;}
    String token=r.getString("id");
    if(!token.matches("[0-9a-f]{32}"))throw new IOException();
    String code=session.agree(r.getString("public"));
    AtomicBoolean cancelled=new AtomicBoolean();
    AlertDialog[] dialog=new AlertDialog[1];
    CountDownLatch shown=new CountDownLatch(1);
    a.runOnUiThread(()->{
      if(a.isFinishing()||a.isDestroyed()||!visible(a)){cancelled.set(true);shown.countDown();return;}
      dialog[0]=new AlertDialog.Builder(a).setTitle("核對 C4　"+code.substring(0,4)+" "+code.substring(4))
        .setMessage("請停妥並關閉點火，回到 C4 主畫面。兩邊數字相同才按 C4 的 Allow（允許）。這會取代原有配對。")
        .setNegativeButton("取消",(d,i)->cancelled.set(true)).setOnCancelListener(d->cancelled.set(true)).show();
      shown.countDown();
    });
    if(!shown.await(3,TimeUnit.SECONDS)||cancelled.get())return;
    prefs(a).edit().putBoolean("asked",true).apply();
    event(a,"pairing");
    try{
      JSONObject check=new JSONObject().put("op","check").put("id",token).put("proof",session.proof("check/"+token));
      for(int i=0;i<60&&!cancelled.get()&&!a.isDestroyed()&&!a.isFinishing();i++){
        JSONObject result=post(ip,check);
        String outcome=result.getString("state");
        if("pending".equals(outcome)){Thread.sleep(950);continue;}
        if(!"allowed".equals(outcome)){event(a,"denied");return;}
        if(cancelled.get()||!session.proof("allowed/"+token).equals(result.getString("proof")))throw new IOException();
        KeyProtection protection=new KeyProtection.Builder(KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
          .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build();
        SrNav.store().setEntry(SrNav.KEY,new KeyStore.SecretKeyEntry(new SecretKeySpec(session.key,"AES")),protection);
        if(!known(ip,SrNav.store().getKey(SrNav.KEY,null)))throw new IOException();
        success(a,ip);return;
      }
      event(a,"expired");
    }finally{
      a.runOnUiThread(()->{
        if(dialog[0]!=null&&!a.isDestroyed())dialog[0].dismiss();
        Toast.makeText(a,verified.isEmpty()?"未配對，可在 SR 搜尋重試":"已驗證 C4",Toast.LENGTH_SHORT).show();
      });
    }
  }
  @JavascriptInterface public String address(){return suspended?"":verified.isEmpty()?preview:verified;}
  @JavascriptInterface public String status(){return state;}
  @JavascriptInterface public void retry(String ip){suspended=false;main.post(()->request(ip,20));}
  private void request(String ip,int left){
    if(!visible(host)||suspended||"pairing".equals(state))return;
    if(!busy.get()){scan(host,true,ip);return;}
    if(left>0)main.postDelayed(()->request(ip,left-1),250);
    else Toast.makeText(host,"C4 搜尋中，請稍後再試",Toast.LENGTH_SHORT).show();
  }
  @JavascriptInterface public void stop(){suspended=true;verified=preview="";event(host,"disconnect");}
  @JavascriptInterface public void export(){Journal111.export(host);}
  @JavascriptInterface public void trip(boolean started){Journal111.sample(host,started);}
  @JavascriptInterface public void rendered127(int people,int bikes,int trucks){Journal111.rendered(host,people,bikes,trucks);}
  @JavascriptInterface public void objects(int raw,int shown,int matches){Journal111.objects(host,raw,shown,matches);}
  @JavascriptInterface public void log(String event,int gap,int side,int accuracy){Journal111.log(host,event,gap,side,accuracy);}
}
