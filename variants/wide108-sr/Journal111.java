package com.navipilot.obf;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.SystemClock;
import android.content.*;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import java.text.SimpleDateFormat;
import java.util.concurrent.*;
import org.json.JSONObject;

/** Local event codes only. No addresses, keys, route names, raw exception messages or images. */
final class Journal111 {
  static final ExecutorService io=Executors.newSingleThreadExecutor();
  static final Set<String> allowed=new HashSet<>(Arrays.asList((
    "vision_lite vision_lite_error vision_lanes_skip vision_start vision_ready vision_stream vision_none vision_repeat vision_slow vision_heat vision_error vision_load_error vision_init_error vision_optional vision_stop " +
    "trip_start trip_end trip_tick route_align road_align raw_fix fix_c4 fix_android preview gps_switch gps_outlier gps_weak gps_ok traffic_live traffic_offline app_open resume pause sr_open sr_close discover offline multiple pairing denied expired busy verified failed " +
    "link_lost bad_key connect disconnect search choices route replan end amap arrived waiting off_route replanning active " +
    "stale geometry invalid_v2 invalid_progress checking paired waiting_carrot waiting_gps gps_quality lateral_mismatch progress_mismatch position_jump heading_mismatch " +
    "turn_mismatch external_navigation unsupported_turn command_only unavailable changed js_error rpc_error export crash").split(" ")));
  private static volatile boolean installed;
  static void init(Context c){
    if(installed)return;
    installed=true;
    Context app=c.getApplicationContext();
    Thread.UncaughtExceptionHandler old=Thread.getDefaultUncaughtExceptionHandler();
    if(old!=null)Thread.setDefaultUncaughtExceptionHandler((t,e)->{
      try{write(app,"crash",-1,-1,-1);}catch(Throwable ignored){}
      finally{old.uncaughtException(t,e);}
    });
    log(app,"app_open");
  }
  static void log(Context c,String e){log(c,e,-1,-1,-1);}
  static void log(Context c,String e,int gap,int lateral,int accuracy){
    if(!allowed.contains(e))return;
    Context app=c.getApplicationContext();
    io.execute(()->write(app,e,gap,lateral,accuracy));
  }
  private static Trips114 trips;
  private static long beat;
  private static synchronized Trips114 trips(Context c){
    if(trips==null)trips=new Trips114(new File(c.getNoBackupFilesDir(),"drives114"));
    return trips;
  }
  static void sample(Context c,boolean on){
    Context app=c.getApplicationContext();
    long now=SystemClock.elapsedRealtime(),wall=System.currentTimeMillis();
    io.execute(()->{
      Trips114 t=trips(app);
      int edge=t.sample(on,now,wall);
      if(edge==1){write(app,"trip_start",-1,-1,-1);beat=now;}
      else if(edge==-1){write(app,"trip_end",-1,-1,-1);t.finish(true);}
      else if(on&&now-beat>=30000){write(app,"trip_tick",-1,-1,-1);beat=now;}
    });
  }
  static void objects(Context c,int raw,int shown,int matched){
    Context app=c.getApplicationContext();
    io.execute(()->write(app,"objects",raw,shown,matched));
  }
  // A sampled frame and a sampled render are independent. Store numeric
  // counts only, never boxes, coordinates, tracks, image data or IPs.
  private static final String[] FRAME={"lens","lite","wait_ms","infer_ms","age_ms","sent",
    "detections","tracked","person","motorcycle","truck"};
  private static final String[] RENDER={"person","motorcycle","truck"};
  private static int ms(long value){return (int)Math.max(0,Math.min(60000,value));}
  static void vision(Context c,int source,boolean lite,long wait,long inference,long age,boolean sent,org.json.JSONArray boxes){
    Context app=c.getApplicationContext();
    int[] stats={source,lite?1:0,ms(wait),ms(inference),ms(age),sent?1:0,boxes.length(),0,0,0,0};
    for(int i=0;i<boxes.length();i++){
      org.json.JSONArray box=boxes.optJSONArray(i);
      if(box==null)continue;
      if(box.optInt(7,0)>=2)stats[7]++;
      switch(box.optInt(5,-1)){
        case 0: stats[8]++; break;
        case 3: stats[9]++; break;
        case 7: stats[10]++; break;
      }
    }
    io.execute(()->write(app,"vision_frame",-1,-1,-1,stats));
  }
  static void rendered(Context c,int people,int bikes,int trucks){
    Context app=c.getApplicationContext();
    int[] stats={people,bikes,trucks};
    for(int n:stats)if(n<0||n>999)return;
    io.execute(()->write(app,"vision_render",-1,-1,-1,stats));
  }
  static File idle(Context c){return new File(c.getNoBackupFilesDir(),"app114.jsonl");}
  static void write(Context c,String event,int gap,int lateral,int accuracy){
    write(c,event,gap,lateral,accuracy,null);
  }
  private static synchronized void write(Context c,String event,int gap,int lateral,int accuracy,int[] stats){
    try{
      File f=trips(c).open;
      if(f==null){f=idle(c);if(f.length()>1048576)f.delete();}
      if(f.length()>8388608&&!event.equals("trip_end"))return;
      JSONObject j=new JSONObject().put("time_ms",System.currentTimeMillis()).put("sr",Integer.parseInt("@SR_VERSION@")).put("event",event);
      if(stats!=null){
        String[] fields=event.equals("vision_frame")?FRAME:RENDER;
        for(int i=0;i<fields.length;i++)j.put(fields[i],stats[i]);
      }
      boolean objects=event.equals("objects");
      if(gap>=0)j.put(objects?"candidates":event.endsWith("_align")||event.equals("raw_fix")?"display_shift_m":"gap_m",Math.min(gap,999));
      if(lateral>=0)j.put(objects?"accepted":"lateral_m",Math.min(lateral,999));
      if(accuracy>=0)j.put(objects?"image_matches":"gps_accuracy_m",Math.min(accuracy,999));
      try(FileOutputStream out=new FileOutputStream(f,true)){out.write((j.toString()+"\n").getBytes("UTF-8"));}
    }catch(Exception ignored){}
  }
  static String time(long ms,String pattern){
    return new SimpleDateFormat(pattern,Locale.US).format(new Date(ms));
  }
  static void export(Activity a){
    io.execute(()->{
      Trips114 t=trips(a);
      if(t.open!=null&&SystemClock.elapsedRealtime()-t.last>90000)t.finish(false);
      List<File> files=new ArrayList<>(Arrays.asList(t.list()));
      List<String> labels=new ArrayList<>();
      for(File f:files){
        String state=f.equals(t.open)?"記錄中":f.getName().endsWith(".done")?"已結束":"未收到結束";
        labels.add(time(Trips114.start(f),"MM/dd HH:mm")+" – "+time(f.lastModified(),"HH:mm")+"　"+state+" · "+(1+f.length()/1024)+" KB");
      }
      if(idle(a).isFile()){files.add(idle(a));labels.add("其他運作紀錄 · 含連線與配對");}
      a.runOnUiThread(()->{
        if(a.isFinishing()||a.isDestroyed())return;
        new AlertDialog.Builder(a).setTitle("行車日誌 · 最新在前")
          .setItems(labels.toArray(new String[0]),(d,i)->new AlertDialog.Builder(a).setTitle(labels.get(i))
            .setMessage("只儲存所選紀錄。包含時間、連線、導航誤差及辨識狀態，無座標與影像。分享時可選 Google 雲端硬碟。")
            .setNeutralButton("取消",null).setNegativeButton("下載",(v,k)->save(a,files.get(i),false))
            .setPositiveButton("下載並分享",(v,k)->save(a,files.get(i),true)).show())
          .setNegativeButton("關閉",null).show();
      });
    });
  }
  static void save(Activity a,File selected,boolean share){
    io.execute(()->{
      File file=selected;
      if(!file.exists()&&file.getName().endsWith(".active"))
        for(File candidate:trips(a).list())if(Trips114.start(file)==Trips114.start(candidate))file=candidate;
      boolean misc=file.equals(idle(a));
      String name="Carrot-SR@SR_VERSION@-"+(misc?"app-":"trip-")+time(misc?file.lastModified():Trips114.start(file),"yyyyMMdd-HHmmss")+".txt";
      ContentResolver cr=a.getContentResolver();
      Uri uri=null;
      try{
        ContentValues values=new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME,name);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS);
        values.put(MediaStore.MediaColumns.MIME_TYPE,"text/plain");
        values.put(MediaStore.MediaColumns.IS_PENDING,1);
        uri=cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);
        if(uri==null)throw new IOException();
        try(OutputStream out=cr.openOutputStream(uri,"w")){
          byte[] buf=new byte[8192];
          try(InputStream in=new FileInputStream(file)){
            for(int n;(n=in.read(buf))>0;)out.write(buf,0,n);
          }
        }
        values.clear();values.put(MediaStore.MediaColumns.IS_PENDING,0);
        if(cr.update(uri,values,null,null)!=1)throw new IOException();
        final Uri saved=uri;
        a.runOnUiThread(()->{
          Toast.makeText(a,"已存入下載資料夾\n"+name,Toast.LENGTH_LONG).show();
          if(share&&!a.isDestroyed()&&!a.isFinishing())try{
            Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM,saved);
            send.setClipData(ClipData.newRawUri(name,saved));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            a.startActivity(Intent.createChooser(send,"分享這段日誌"));
          }catch(RuntimeException ex){Toast.makeText(a,"請從下載資料夾分享",Toast.LENGTH_LONG).show();}
        });
      }catch(Exception ex){
        if(uri!=null)try{cr.delete(uri,null,null);}catch(Exception ignored){}
        a.runOnUiThread(()->Toast.makeText(a,"日誌匯出失敗，請確認儲存空間",Toast.LENGTH_LONG).show());
      }
    });
  }
}
