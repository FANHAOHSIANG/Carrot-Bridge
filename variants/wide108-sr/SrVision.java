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
    "3e341083b4af329b07cf94854487280320857510dffc7c592089b118ef9aca5c",
    "4c7240cfa5312597983ccd675df00ab320535fd20c31c442aa985b05ec4e613b"};
  private final File dir;
  private final Context context;
  private volatile String health="";
  private void health(String value){
    if(!value.equals(health)){health=value;Journal111.log(context,value);}
  }
  private volatile String extra="";
  private final PowerManager power;
  private volatile boolean attached,enabled,allowWide127;
  private volatile long lease;
  private volatile String host="",status="",packet="";
  private volatile long acquired;
  private int generation;
  private long retryAt;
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
  public synchronized void onViewDetachedFromWindow(View v){attached=false;configure("",-1);stop();}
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
    retryAt=0;health("vision_start");allowWide127=false;enabled=true;lease=now();host="";status="準備模型";packet="";
    int id=++generation;
    launch(id,false);
  }
  private void launch(int id,boolean lite){
    worker=new Thread(()->loop(id,lite),"SR106-CPU");
    worker.start();
  }
  @JavascriptInterface public synchronized void stop(){
    health("vision_stop");enabled=false;generation++;packet="";host="";
    if(worker!=null)worker.interrupt();
    if(!previewing())configure("",-1);
  }
  @JavascriptInterface public synchronized String poll(String ip){
    if(enabled&&now()-lease>=6000){stop();start();}
    if(!enabled||!attached)return "{}";
    lease=now();
    String target=trusted(ip)?ip:"";
    if(!host.equals(target)){host=target;packet="";}
    if(!previewing())configure(target,-1);
    if(retryAt!=0&&now()>=retryAt&&trusted(host)&&!worker.isAlive()){
      retryAt=0;allowWide127=false;packet="";status="重新啟動輕量辨識";
      launch(++generation,true);
    }
    long age=now()-acquired;
    return "{\"status\":"+JSONObject.quote(status+extra)+",\"age\":"+age+",\"data\":"+
      (VisionBudget127.current(age)&&!packet.isEmpty()?packet:"null")+"}";
  }
  private synchronized boolean alive(int id){return enabled&&attached&&generation==id&&now()-lease<6000;}
  private synchronized void report(int id,String msg){
    if(generation==id){status=msg;packet="";}
  }
  private synchronized boolean current(int id,int token,String ip){
    return token==revision&&alive(id)&&trusted(ip)&&ip.equals(host)&&route.equals(ip);
  }
  private synchronized void clearIfCurrent(int id,int token,String ip,String event,String msg){
    if(current(id,token,ip)){health(event);report(id,msg);}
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
      for(int i:new int[]{3,2,1}){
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
  private String route="",cameraStatus="";
  private int mode=-1,revision,serial;
  private long previewLease;
  private Thread capture;
  private Snapshot last;
  private static final class Snapshot {
    final int seq;final long at;final Camera116.Source source;
    final byte[] bytes;
    Snapshot(int seq,long at,Camera116.Source source,byte[] bytes){
      this.seq=seq;this.at=at;this.source=source;this.bytes=bytes;
    }
  }
  private boolean trusted(String addr){
    return attached&&local(addr)&&addr.equals(Nearby111.verified)&&"verified".equals(Nearby111.state);
  }
  private boolean previewing(){return mode>=0&&now()-previewLease<1500;}
  private synchronized boolean wanted(){
    return trusted(route)&&(previewing()||enabled&&retryAt==0&&now()-lease<1600&&route.equals(host));
  }
  private synchronized void configure(String addr,int choice){
    if(!route.equals(addr)||choice!=mode){
      route=addr;mode=choice;last=null;packet="";revision++;cameraStatus="連接前鏡頭";
    }
    if(capture==null&&wanted()){
      capture=new Thread(this::captureLoop,"SR-front");
      capture.start();
    }
  }
  @JavascriptInterface public synchronized String preview116(String addr,int choice,int shown){
    if(choice<0||choice>2||!trusted(addr)){
      if(mode>=0)configure(enabled&&trusted(host)?host:"",-1);
      return "{}";
    }
    previewLease=now();
    configure(addr,choice);
    Snapshot f=last;
    long age=f==null?-1:now()-f.at;
    String label=JSONObject.quote(cameraStatus);
    if(f==null||age<0||age>=1200)return "{\"status\":"+label+"}";
    String body=shown==f.seq?"null":"\""+android.util.Base64.encodeToString(f.bytes,android.util.Base64.NO_WRAP)+"\"";
    return "{\"status\":"+label+",\"seq\":"+f.seq+",\"age\":"+age+",\"jpeg\":"+body+"}";
  }
  private static Bitmap decode(byte[] data)throws IOException{
    BitmapFactory.Options opt=new BitmapFactory.Options();
    opt.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(data,0,data.length,opt);
    if(!"image/jpeg".equals(opt.outMimeType)||opt.outWidth<192||opt.outWidth>2600||opt.outHeight<192||opt.outHeight>1600)throw new IOException();
    opt.inJustDecodeBounds=false;opt.inSampleSize=opt.outWidth>=1280?2:1;
    Bitmap img=BitmapFactory.decodeByteArray(data,0,data.length,opt);
    if(img==null)throw new IOException();
    return img;
  }
  private void captureLoop(){
    android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
    Camera116 selector=null;
    int previous=-1,cycle=0; long wideAfter=0;
    int[] hash=new int[Camera116.Source.values().length],repeats=new int[hash.length];
    try{
      for(;;){
        String addr;int token;boolean visible;
        synchronized(this){
          if(!wanted())return;
          visible=previewing();
          if(!visible&&mode>=0)configure(route,-1);
          token=revision;addr=route;
          if(previous!=token){previous=token;selector=new Camera116(mode);Arrays.fill(hash,0);Arrays.fill(repeats,0);cycle=0;}
        }
        long start=now(),delay=visible?310:405;
        Snapshot next=null;
        Camera116.Source source=selector.source();
        // Only the local observation worker alternates. The manual preview stays locked.
        boolean useWide=!visible&&allowWide127&&source==Camera116.Source.ROAD&&start>=wideAfter&&++cycle%3==0;
        if(useWide)source=Camera116.Source.WIDE;
        if(power.isPowerSaveMode()||power.getCurrentThermalStatus()>=PowerManager.THERMAL_STATUS_SEVERE){
          selector.status="省電或高溫 · 暫停影像";delay=1800;
        }else try{
          byte[] data=Camera116.read(addr,source);
          Bitmap img=decode(data);
          try{
            int lo=255,hi=0;
            for(int y=4;y<img.getHeight();y+=23)for(int x=5;x<img.getWidth();x+=23){
              int v=(img.getPixel(x,y)>>8)&255;lo=Math.min(lo,v);hi=Math.max(hi,v);
            }
            if(hi-lo<12||now()-start>=1100)throw new IOException();
            int fingerprint=Arrays.hashCode(data);
            int lens=source.ordinal();
            if(fingerprint==hash[lens]){
              if(++repeats[lens]<3){selector.status="等待新影像";}
              else throw new IOException();
            }else{
              if(data.length>280000){
                ByteArrayOutputStream smaller=new ByteArrayOutputStream();
                if(!img.compress(Bitmap.CompressFormat.JPEG,76,smaller)||smaller.size()>500000)throw new IOException();
                data=smaller.toByteArray();
              }
              selector.accepted();hash[lens]=fingerprint;repeats[lens]=0;
              next=new Snapshot(++serial,start,source,data);
            }
          }finally{img.recycle();}
        }catch(IOException|RuntimeException e){
          int code=e instanceof Camera116.Unavailable?((Camera116.Unavailable)e).code:0;
          if(useWide){wideAfter=now()+30000;Thread.sleep(240);continue;}
          delay=selector.retry(code);
        }
        synchronized(this){
          if(token!=revision||!wanted())continue;
          cameraStatus=selector.status;last=next;
        }
        // No overlapping requests. Stop promptly even during a slow retry.
        long until=!visible&&next!=null?Math.max(start+VisionBudget127.interval(allowWide127||useWide),now()+70):now()+delay;
        do{
          Thread.sleep(Math.min(100,Math.max(1,until-now())));
          synchronized(this){if(token!=revision||!wanted())break;}
        }while(now()<until);
      }
    }catch(InterruptedException e){Thread.currentThread().interrupt();}
    finally{synchronized(this){capture=null;last=null;}}
  }
  private void loop(int id,boolean small){
    android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
    int stage=0;Detector124 detector=null;SrNet net=null;
    try{
      extra="";embedded(id);
      if(!alive(id))return;
      stage=1;report(id,"初始化本機模型");
      VisionBudget127 budget=new VisionBudget127();
      small=small||power.getCurrentThermalStatus()>=PowerManager.THERMAL_STATUS_MODERATE;
      if(!small){
        try{detector=new Detector124(model(3));}
        catch(Exception|OutOfMemoryError unavailable){small=true;}
      }
      if(small){
        budget.forceLite();
        detector=new Detector124(model(2));
      }else{
        try{net=new SrNet(dir,true);}
        catch(Exception|OutOfMemoryError unavailable){Journal111.log(context,"vision_lanes_skip");}
      }
      long logged=-1;
      stage=2;
      synchronized(this){
        if(!alive(id))return;
        health("vision_ready");
        if(small)health("vision_lite");
      }
      if(net!=null&&!net.segmentation()&&!model(0).exists())new Thread(()->optional(id),"SR-extra").start();
      Bitmap scaled=Bitmap.createBitmap(416,416,Bitmap.Config.ARGB_8888);
      Canvas canvas=new Canvas(scaled);
      Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG);
      int[] square=new int[416*416],box=new int[416*416];
      int seq=0,consumed=-1,trackToken=-1;int[] pixels=null;
      while(alive(id)){
        String ip=host;
        if(ip.isEmpty()){report(id,"模型就緒 · 等待 C4");Thread.sleep(500);continue;}
        if(power.isPowerSaveMode()||power.getCurrentThermalStatus()>=PowerManager.THERMAL_STATUS_SEVERE){
          synchronized(this){if(!alive(id))return;health("vision_heat");report(id,"省電或高溫 · 暫停辨識");}Thread.sleep(2000);continue;
        }
        if(budget.lite()&&!small){
          // Release native sessions first: two detector arenas can exceed
          // the memory budget on Android head units.
          if(net!=null){net.close();net=null;}
          detector.close();detector=null;
          synchronized(this){if(!alive(id))return;packet="";health("vision_lite");}
          try{
            detector=new Detector124(model(2));small=true;
          }catch(Exception|OutOfMemoryError unavailable){
            Journal111.log(context,"vision_lite_error");
            throw unavailable;
          }
        }
        Snapshot snap;int token;String message;
        synchronized(this){
          snap=host.equals(route)&&wanted()?last:null;token=revision;message=cameraStatus;
        }
        if(snap==null||!VisionBudget127.current(now()-snap.at)){
          clearIfCurrent(id,token,ip,"vision_none",message);Thread.sleep(110);continue;
        }
        if(consumed==snap.seq){Thread.sleep(45);continue;}
        consumed=snap.seq;
        long start=snap.at,began=now();
        int source=snap.source.ordinal();
        boolean rgb=snap.source.rgb;
        if(token!=trackToken){detector.reset();trackToken=token;}
        Bitmap img=decode(snap.bytes);
        try{
          int width=img.getWidth(),height=img.getHeight();
          if(pixels==null||pixels.length!=width*height)pixels=new int[width*height];
          img.getPixels(pixels,0,width,0,0,width,height);
          long inferAt=now();
          JSONObject frame=detector.infer(pixels,width,height,source,start);
          long inference=now()-inferAt;
          String engine=small?"YOLO11n 416":"YOLO11s 640×416";
          frame.put("seq",++seq).put("src",source).put("rgb",rgb)
            .put("width124",width).put("height124",height).put("engine124",engine)
            .put("lines",new JSONArray()).put("curves",new JSONArray());
          String body=frame.toString();
          long age=now()-start;
          int heat=power.getCurrentThermalStatus();
          boolean warm=heat>=PowerManager.THERMAL_STATUS_MODERATE;
          boolean sent=VisionBudget127.current(age);
          synchronized(this){
            if(!current(id,token,ip))continue;
            if(power.isPowerSaveMode()||heat>=PowerManager.THERMAL_STATUS_SEVERE){
              allowWide127=false;health("vision_heat");report(id,"省電或高溫 · 暫停辨識");continue;
            }
            budget.observe(age,inference,warm);
            allowWide127=budget.allowWide();
            if(sent){
              // Publish immediately. An optional lane pass must never block the objects.
              acquired=start;packet=body;
              status=snap.source.label+" · "+engine+" · "+age+" ms";
              health("vision_stream");
            }else{
              health("vision_slow");report(id,"辨識逾時 · "+engine+" · "+age+" ms");
            }
            if(logged<0||now()-logged>=5000){
              logged=now();
              Journal111.vision(context,source,small,began-start,inference,age,sent,frame.getJSONArray("boxes"));
            }
          }
          if(net!=null&&sent&&budget.allowLanes(now(),age)&&snap.source==Camera116.Source.ROAD){
            long before=now();
            try{
              canvas.drawBitmap(img,null,new Rect(0,0,416,416),paint);
              scaled.getPixels(square,0,416,0,0,416,416);
              canvas.drawColor(Color.GRAY);
              canvas.drawBitmap(img,null,new Rect(0,78,416,338),paint);
              scaled.getPixels(box,0,416,0,0,416,416);
              JSONObject lanes=net.run(square,box,rgb);
              String enriched=frame.put("lines",lanes.getJSONArray("lines"))
                .put("curves",lanes.getJSONArray("curves")).put("lanePass127",true).toString();
              synchronized(this){
                if(current(id,token,ip)&&acquired==start&&VisionBudget127.current(now()-start))
                  packet=enriched;
              }
            }catch(Exception optionalFailure){Journal111.log(context,"vision_lanes_skip");}
            budget.lanesDone(now(),now()-before);
          }
        }finally{img.recycle();}
        Thread.sleep(VisionBudget127.rest(now()-began,
          power.getCurrentThermalStatus()>=PowerManager.THERMAL_STATUS_MODERATE,allowWide127));
      }
    }catch(InterruptedException stopped){Thread.currentThread().interrupt();}
    catch(Exception|LinkageError|OutOfMemoryError e){
      synchronized(this){
        if(!alive(id))return;
        retryAt=now()+30000;allowWide127=false;last=null;
        health(stage==0?"vision_load_error":stage==1?"vision_init_error":"vision_error");
        report(id,(stage==0?"模型解壓或校驗失敗":stage==1?"推論引擎初始化失敗":"推論異常")+" · "+e.getClass().getSimpleName());
      }
    }finally{
      if(detector!=null)detector.close();
      if(net!=null)net.close();
    }
  }
}
