package com.navipilot.obf;
import android.app.Activity;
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
    "preview gps_switch gps_outlier gps_weak gps_ok traffic_live traffic_offline app_open resume pause sr_open sr_close discover offline multiple pairing denied expired busy verified failed " +
    "link_lost bad_key connect disconnect search choices route replan end amap arrived waiting off_route replanning active " +
    "checking paired waiting_carrot waiting_gps gps_quality lateral_mismatch progress_mismatch position_jump heading_mismatch " +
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
  private static File file(Context c,int index){return new File(c.getNoBackupFilesDir(),"sr111-"+index+".jsonl");}
  static synchronized void write(Context c,String event,int gap,int lateral,int accuracy){
    try{
      File f=file(c,0);
      if(f.length()>524288){
        file(c,3).delete();
        for(int i=2;i>=0;i--)if(file(c,i).exists())file(c,i).renameTo(file(c,i+1));
        if(f.length()>524288)f.delete();
      }
      JSONObject j=new JSONObject().put("time_ms",System.currentTimeMillis()).put("sr",112).put("event",event);
      if(gap>=0)j.put("gap_m",Math.min(gap,999));
      if(lateral>=0)j.put("lateral_m",Math.min(lateral,999));
      if(accuracy>=0)j.put("gps_accuracy_m",Math.min(accuracy,999));
      try(FileOutputStream out=new FileOutputStream(f,true)){out.write((j.toString()+"\n").getBytes("UTF-8"));}
    }catch(Exception ignored){}
  }
  static void export(Activity a){
    log(a,"export");
    io.execute(()->{
      ContentResolver cr=a.getContentResolver();
      Uri uri=null;
      String name="Carrot-Bridge-SR112-"+new SimpleDateFormat("yyyyMMdd-HHmmss",Locale.US).format(new Date())+".txt";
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
          for(int i=3;i>=0;i--)if(file(a,i).exists()){
            try(InputStream in=new FileInputStream(file(a,i))){
              for(int n;(n=in.read(buf))>0;)out.write(buf,0,n);
            }
          }
        }
        values.clear();values.put(MediaStore.MediaColumns.IS_PENDING,0);
        if(cr.update(uri,values,null,null)!=1)throw new IOException();
        a.runOnUiThread(()->Toast.makeText(a,"已存入下載資料夾\n"+name,Toast.LENGTH_LONG).show());
      }catch(Exception ex){
        if(uri!=null)try{cr.delete(uri,null,null);}catch(Exception ignored){}
        a.runOnUiThread(()->Toast.makeText(a,"日誌匯出失敗，請確認儲存空間",Toast.LENGTH_LONG).show());
      }
    });
  }
}
