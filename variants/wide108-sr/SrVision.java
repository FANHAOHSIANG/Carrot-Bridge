package com.navipilot.obf;

import android.content.Context;
import android.graphics.*;
import android.os.*;
import android.view.View;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

final class SrVision implements View.OnAttachStateChangeListener {
  private static final String ORIGIN="https://raw.githubusercontent.com/yuzucheng/amapnavi-sr/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets/";
  private static final String[] HASH={
    "d3761c185daf33897ff3ff5edf28115c5dc829c06c538033accb616d6c67528c",
    "902f0c1f5541d7c41b2528c91038e9ad2188b00eac52e40466148aa06e70344c",
    "3e341083b4af329b07cf94854487280320857510dffc7c592089b118ef9aca5c"};
  private static final String[] SOURCES={":7000/xiaoge/api/snapshot?stream=wide",":8888/roadrgb.jpg",":7000/xiaoge/api/snapshot?stream=road",":8888/roadgray.jpg"};
  private final File dir;
  private final Context context;
  private volatile String health="";
  private void health(String value){
    if(!value.equals(health)){health=value;Journal111.log(context,value);}
  }
  private volatile String extra="";
  private final PowerManager power;
  private volatile boolean attached,enabled;
  private volatile long lease;
  private volatile String host="",status="",packet="";
  private volatile long acquired;
  private int generation;
  private Thread worker;
  private static final Object downloads=new Object();
  private static long now(){return SystemClock.elapsedRealtime();}
  SrVision(WebView web){
    Context app=web.getContext().getApplicationContext();
    context=app;dir=new File(app.getNoBackupFilesDir(),"sr106");
    power=app.getSystemService(PowerManager.class);
    attached=web.isAttachedToWindow();
    web.addOnAttachStateChangeListener(this);
  }
  public void onViewAttachedToWindow(View v){attached=true;}
  public void onViewDetachedFromWindow(View v){attached=false;stop();}
  private static boolean local(String s){
    if(s==null||s.length()>15)return false;
    String[] a=s.split("\\.",-1);
    if(a.length!=4)return false;
    for(String n:a)if(!n.matches("0|[1-9][0-9]{0,2}")||Integer.parseInt(n)>255)return false;
    int x=Integer.parseInt(a[0]),y=Integer.parseInt(a[1]);
    return x==10||x==172&&y>=16&&y<=31||x==192&&y==168;
  }
  @JavascriptInterface public synchronized void start(){
    if(!attached||enabled)return;
    health("vision_start");enabled=true;lease=now();host="";status="準備模型";packet="";
    int id=++generation;
    worker=new Thread(()->loop(id),"SR106-CPU");
    worker.start();
  }
  @JavascriptInterface public synchronized void stop(){
    health("vision_stop");enabled=false;generation++;packet="";host="";
    if(worker!=null)worker.interrupt();
  }
  @JavascriptInterface public synchronized String poll(String ip){
    if(!enabled||!attached)return "{}";
    lease=now();
    String target=local(ip)?ip:"";
    if(!host.equals(target)){host=target;packet="";}
    long age=now()-acquired;
    return "{\"status\":"+JSONObject.quote(status+extra)+",\"age\":"+age+",\"data\":"+
      (age<1200&&!packet.isEmpty()?packet:"null")+"}";
  }
  private synchronized boolean alive(int id){return enabled&&attached&&generation==id&&now()-lease<6000;}
  private synchronized void report(int id,String msg){
    if(generation==id){status=msg;packet="";}
  }
  private synchronized void emit(int id,String ip,long start,String body,String label){
    if(alive(id)&&ip.equals(host)){packet=body;acquired=start;status=label;}
  }
  private String digest(File f) throws Exception {
    MessageDigest md=MessageDigest.getInstance("SHA-256");
    try(FileInputStream in=new FileInputStream(f)){
      byte[] b=new byte[32768];int n;
      while((n=in.read(b))!=-1)md.update(b,0,n);
    }
    StringBuilder s=new StringBuilder();
    for(byte b:md.digest())s.append(String.format(Locale.ROOT,"%02x",b&255));
    return s.toString();
  }
  private File model(int i){return new File(dir,new File(SrNet.files[i]).getName());}
  private void embedded(int id)throws Exception{
    synchronized(downloads){
      dir.mkdirs();
      for(int i=2;i>0;i--){
        if(!alive(id))return;
        File f=model(i),part=new File(dir,"embedded.part");
        if(f.exists()&&HASH[i].equals(digest(f)))continue;
        report(id,"解壓並驗證 · "+f.getName());
        try(InputStream in=context.getAssets().open("sr106/"+f.getName());FileOutputStream out=new FileOutputStream(part)){
          byte[] b=new byte[65536];int n;
          while((n=in.read(b))!=-1)out.write(b,0,n);
        }
        if(!HASH[i].equals(digest(part))||!part.renameTo(f))throw new IOException();
      }
      File lane=model(0);
      if(lane.exists()&&!HASH[0].equals(digest(lane))&&!lane.delete())throw new IOException();
    }
  }
  private void optional(int id){
    synchronized(downloads){
      if(!alive(id)||model(0).isFile())return;
      File part=new File(dir,"lane.part");
      HttpURLConnection c=null;
      try{
        extra=" · 下載額外分割模型";
        c=(HttpURLConnection)new URL(ORIGIN+SrNet.files[0]).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(6000);c.setReadTimeout(10000);
        if(c.getResponseCode()!=200)throw new IOException();
        try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(part)){
          byte[] b=new byte[65536];int size=0,n;
          while((n=in.read(b))!=-1){
            if(!alive(id))return;
            if((size+=n)>32000000)throw new IOException();
            out.write(b,0,n);
          }
        }
        if(!HASH[0].equals(digest(part))||!part.renameTo(model(0)))throw new IOException();
        extra=" · 下次開啟加入分割";
      }catch(Exception e){
        extra=" · 分割未下載";Journal111.log(context,"vision_optional");
      }finally{if(c!=null)c.disconnect();part.delete();}
    }
  }
  private Bitmap read(String ip,int i) throws Exception {
    HttpURLConnection c=(HttpURLConnection)new URL("http://"+ip+SOURCES[i]).openConnection(Proxy.NO_PROXY);
    c.setInstanceFollowRedirects(false);c.setUseCaches(false);
    c.setConnectTimeout(450);c.setReadTimeout(800);
    try{
      if(c.getResponseCode()!=200)throw new IOException();
      ByteArrayOutputStream bytes=new ByteArrayOutputStream();
      try(InputStream in=c.getInputStream()){
        byte[] b=new byte[16384];int n;
        while((n=in.read(b))!=-1){
          if(n+bytes.size()>2400000)throw new IOException();
          bytes.write(b,0,n);
        }
      }
      byte[] data=bytes.toByteArray();
      BitmapFactory.Options opt=new BitmapFactory.Options();
      opt.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(data,0,data.length,opt);
      if(!"image/jpeg".equals(opt.outMimeType)||opt.outWidth<192||opt.outWidth>2600||opt.outHeight<192||opt.outHeight>1600)throw new IOException();
      opt.inJustDecodeBounds=false;opt.inSampleSize=opt.outWidth>=1280?2:1;
      Bitmap img=BitmapFactory.decodeByteArray(data,0,data.length,opt);
      if(img==null)throw new IOException();
      return img;
    }finally{c.disconnect();}
  }
  private void loop(int id){
    android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
    int stage=0;
    try{
      extra="";embedded(id);
      if(!alive(id))return;
      stage=1;report(id,"初始化本機模型");
      try(SrNet net=new SrNet(dir)){
        stage=2;health("vision_ready");
        if(!net.segmentation()&&!model(0).exists())new Thread(()->optional(id),"SR-extra").start();
        Bitmap scaled=Bitmap.createBitmap(416,416,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(scaled);
        Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG);
        int[] square=new int[416*416],box=new int[416*416];
        int source=0,miss=0,seq=0,prev=0;
        String current="";
        while(alive(id)){
          String ip=host;
          if(ip.isEmpty()){report(id,"模型就緒 · 等待 C4");Thread.sleep(500);continue;}
          if(!current.equals(ip)){source=miss=prev=0;current=ip;}
          if(power.isPowerSaveMode()||power.getCurrentThermalStatus()>=PowerManager.THERMAL_STATUS_SEVERE){
            health("vision_heat");report(id,"省電或高溫 · 暫停辨識");Thread.sleep(2000);continue;
          }
          long start=now();
          boolean rgb=source<2;
          Bitmap img;
          try{img=read(ip,source);}
          catch(Exception unavailable){
            source=(source+1)%4;miss++;
            if(miss>=4)health("vision_none");
            report(id,miss>=4?"未取得 C4 前鏡頭 · 請確認 Xiaoge 服務":"連接前鏡頭");
            Thread.sleep(miss%4==0?4000:160);continue;
          }
          try{
            canvas.drawBitmap(img,null,new Rect(0,0,416,416),paint);
            scaled.getPixels(square,0,416,0,0,416,416);
            if(rgb){
              canvas.drawColor(Color.GRAY);
              canvas.drawBitmap(img,null,new Rect(0,78,416,338),paint);
              scaled.getPixels(box,0,416,0,0,416,416);
            }
          }finally{img.recycle();}
          int lo=255,hi=0;
          for(int i=0;i<square.length;i+=349){
            int v=(square[i]>>8)&255;lo=Math.min(lo,v);hi=Math.max(hi,v);
          }
          if(hi-lo<12){health("vision_none");report(id,"無有效影像");source=(source+1)%4;Thread.sleep(700);continue;}
          int fingerprint=Arrays.hashCode(square);
          if(fingerprint==prev){health("vision_repeat");if(++miss%3==0)source=(source+1)%4;report(id,"影像重複 · 等待更新");Thread.sleep(700);continue;}
          prev=fingerprint;miss=0;
          JSONObject frame=net.run(square,box,rgb).put("seq",++seq).put("src",source);
          long ms=now()-start;
          health(ms>=1200?"vision_slow":"vision_stream");
          if(ms>=1200)report(id,"影像逾時 · "+ms+" ms");
          else emit(id,ip,start,frame.toString(),((rgb?"彩色":"灰階")+" · 物件"+(rgb&&net.lstr()?" + LSTR":"")+(net.segmentation()?" + 分割":""))+" · "+ms+" ms");
          Thread.sleep(Math.max(power.getCurrentThermalStatus()>=2?1250:620,ms*2)-ms);
        }
      }
    }catch(InterruptedException stopped){Thread.currentThread().interrupt();}
    catch(Exception|LinkageError|OutOfMemoryError e){
      if(alive(id)){
        health(stage==0?"vision_load_error":stage==1?"vision_init_error":"vision_error");
        report(id,(stage==0?"模型解壓或校驗失敗":stage==1?"推論引擎初始化失敗":"推論異常")+" · "+e.getClass().getSimpleName());
      }
    }
  }
}
