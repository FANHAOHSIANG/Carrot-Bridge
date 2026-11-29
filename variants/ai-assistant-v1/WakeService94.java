package com.navipilot.obf;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.*;
import android.os.*;
import org.vosk.Model;
import org.vosk.Recognizer;
import org.json.JSONObject;
import java.io.*;
import java.util.zip.*;
public final class WakeService94 extends Service {
  private static final String CHANNEL="carrot_wake_94";
  private static volatile String pending;
  private static volatile long pendingAt;
  private static volatile boolean running;
  private volatile boolean active,continuous;
  private volatile long manualRequest;
  private volatile AudioRecord audio;
  private Thread worker;
  private final Handler main=new Handler(Looper.getMainLooper());
  static boolean running(){return running;}
  static synchronized String consume(){String s=pending;pending=null;return SystemClock.elapsedRealtime()-pendingAt<30000?s:null;}
  @Override public IBinder onBind(Intent i){return null;}
  @Override public int onStartCommand(Intent i,int flags,int id){
    if(i==null||"stop".equals(i.getAction())){stopSelf();return START_NOT_STICKY;}
    if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){stopSelf();return START_NOT_STICKY;}
    if("once".equals(i.getAction()))manualRequest++;
    else continuous=true;
    if(active)return START_NOT_STICKY;
    NotificationManager n=getSystemService(NotificationManager.class);
    n.createNotificationChannel(new NotificationChannel(CHANNEL,"Carrot 本機語音喚醒",NotificationManager.IMPORTANCE_LOW));
    try{startForeground(94,notice("正在載入離線語音模型",false),ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);}
    catch(RuntimeException e){stopSelf();return START_NOT_STICKY;}
    active=true;running=true;worker=new Thread(this::listen,"CarrotWake94");worker.start();return START_NOT_STICKY;
  }
  Notification notice(String status,boolean command){
    Intent stop=new Intent(this,WakeService94.class).setAction("stop");
    PendingIntent off=PendingIntent.getService(this,94,stop,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    Intent open=new Intent(this,DestinationShare94.class).setAction(DestinationShare94.VOICE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    PendingIntent click=PendingIntent.getActivity(this,95,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setContentTitle("Carrot 語音助理").setContentText(status).setOngoing(true).setVisibility(Notification.VISIBILITY_PRIVATE)
      .addAction(new Notification.Action.Builder(null,"停止聆聽",off).build());
    if(command)b.setContentIntent(click).addAction(new Notification.Action.Builder(null,"確認指令",click).build());
    return b.build();
  }
  void status(String s,boolean cmd){main.post(()->{if(active)getSystemService(NotificationManager.class).notify(94,notice(s,cmd));});}
  File model()throws IOException{
    File dir=new File(getFilesDir(),"vosk-cn94"),ready=new File(dir,".complete");
    if(ready.isFile())return new File(dir,"vosk-model-small-cn-0.22");
    if(!dir.exists()&&!dir.mkdirs())throw new IOException("model directory");
    long total=0;int count=0;byte[] buf=new byte[16384];
    try(ZipInputStream z=new ZipInputStream(getAssets().open("carrot-vosk-cn94.zip"))){
      ZipEntry e;while((e=z.getNextEntry())!=null){
        if(!active)throw new IOException("cancelled");
        if(++count>2000)throw new IOException("too many entries");
        File f=new File(dir,e.getName());
        if(!f.getCanonicalPath().startsWith(dir.getCanonicalPath()+File.separator))throw new IOException("unsafe model entry");
        if(e.isDirectory()){if(!f.isDirectory()&&!f.mkdirs())throw new IOException("mkdir");continue;}
        File parent=f.getParentFile();if(!parent.isDirectory()&&!parent.mkdirs())throw new IOException("mkdir");
        try(FileOutputStream out=new FileOutputStream(f)){int n;while((n=z.read(buf))!=-1){if(!active||((total+=n)>200L*1024*1024))throw new IOException("model limit");out.write(buf,0,n);}}
      }
    }
    if(!ready.createNewFile()&&!ready.isFile())throw new IOException("marker");
    return new File(dir,"vosk-model-small-cn-0.22");
  }
  void listen(){
    AudioRecord rec=null;
    try(Model m=new Model(model().getAbsolutePath());Recognizer r=new Recognizer(m,16000f)){
      int min=AudioRecord.getMinBufferSize(16000,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
      if(min<=0||!active)throw new IOException("audio unavailable");
      rec=new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT,Math.max(min,6400));
      audio=rec;if(rec.getState()!=AudioRecord.STATE_INITIALIZED)throw new IOException("audio init");
      rec.startRecording();short[] data=new short[1600];long armedUntil=0, manualUntil=0, seen=0, pendingStopAt=0;
      status("離線聆聽中 · 嘿胡蘿蔔",false);
      while(active&&!Thread.currentThread().isInterrupted()){
        long tick=SystemClock.elapsedRealtime();
        if(seen!=manualRequest){
          seen=manualRequest;manualUntil=tick+15000;pendingStopAt=0;armedUntil=0;r.reset();
          status("離線語音 · 請說導航到某地",false);
          main.post(()->{if(active)android.widget.Toast.makeText(this,"請說：導航到某地",android.widget.Toast.LENGTH_SHORT).show();});
        }
        if(manualUntil!=0&&tick>manualUntil){
          manualUntil=0;
          main.post(()->{if(active)android.widget.Toast.makeText(this,"沒有辨識到指令，請再試一次",android.widget.Toast.LENGTH_LONG).show();});
          if(!continuous){main.post(this::stopSelf);break;}
          status("離線聆聽中 · 嘿胡蘿蔔",false);
        }
        if(!continuous&&pendingStopAt!=0&&tick>pendingStopAt){main.post(this::stopSelf);break;}
        int n=rec.read(data,0,data.length);if(n<=0)throw new IOException("microphone unavailable");
        if(!continuous&&manualUntil==0)continue;
        if(!r.acceptWaveForm(data,n))continue;
        String s=new JSONObject(r.getResult()).optString("text","").replace(" ","").replace("导航","導航").replace("带我去","帶我去").replace("打开","打開").replace("开启","開啟");
        long now=SystemClock.elapsedRealtime();
        if(AssistantCommands.wake(s)){armedUntil=now+12000;s=AssistantCommands.stripWake(s);status("已喚醒 · 請說目的地",false);}
        else if(now>armedUntil&&now>manualUntil)continue;
        if(s.isEmpty())continue;
        String type=AssistantCommands.classify(s);
        if(type.equals("navigate")||type.equals("gpt")||type.equals("help")||type.equals("version")){
          armedUntil=0;manualUntil=0;
          final boolean single=!continuous;
          if(single)pendingStopAt=now+30000;
          synchronized(WakeService94.class){pending=s;pendingAt=now;}
          final String command=s;main.post(()->{
            if(!active)return;
            Activity a=WideAssistant.visibleActivity();
            if(a!=null){synchronized(WakeService94.class){pending=null;}WideAssistant.process(a,command,false);if(single&&!continuous)stopSelf();else status("離線聆聽中 · 嘿胡蘿蔔",false);}
            else status("收到語音指令 · 點選確認",true);
          });
        }
      }
    }catch(Exception|LinkageError e){if(active)main.post(()->{android.widget.Toast.makeText(this,"本機語音服務停止，請檢查模型與麥克風",android.widget.Toast.LENGTH_LONG).show();stopSelf();});}
    finally{audio=null;if(rec!=null){try{rec.stop();}catch(RuntimeException ignored){}rec.release();}if(active)main.post(this::stopSelf);}
  }
  @Override public void onDestroy(){active=false;running=false;pending=null;main.removeCallbacksAndMessages(null);AudioRecord rec=audio;if(rec!=null)try{rec.stop();}catch(RuntimeException ignored){}if(worker!=null)worker.interrupt();stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();}
}