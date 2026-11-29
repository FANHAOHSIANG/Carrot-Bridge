package com.navipilot.obf;
import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Fragment;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.util.ArrayList;

public final class WideAssistant {
    private static java.lang.ref.WeakReference<Activity> visible=new java.lang.ref.WeakReference<>(null);
    static Activity visibleActivity(){Activity a=visible.get();return a!=null&&!a.isFinishing()&&!a.isDestroyed()&&a.hasWindowFocus()?a:null;}
    private static final String TAG="carrot_assistant_v1";
    private static final String GPT="com.openai.chatgpt";
    private static final String HELP="不需 Mac 或 GPT API。停車開啟全時離線聆聽，說嘿胡蘿蔔，再說導航到某地。先查台灣離線地點，找不到再用 Google 搜尋，確認座標後由高德手車互聯發送。通知可停止聆聽。開啟 GPT 或按鍵語音會停止離線麥克風。";
    public static void install(Activity a) {
        visible=new java.lang.ref.WeakReference<>(a);
        View content=a.findViewById(android.R.id.content);
        if(!(content instanceof FrameLayout))return;
        FrameLayout root=(FrameLayout)content;
        root.post(()->{
            if(a.isFinishing()||a.isDestroyed()||root.findViewWithTag(TAG)!=null)return;
            Button b=new Button(a);
            b.setTag(TAG);b.setText("GPT 助理");b.setTextSize(13);b.setAllCaps(false);
            b.setContentDescription("開啟 Carrot 語音助理");
            FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.END);
            int margin=Math.round(16*a.getResources().getDisplayMetrics().density);
            p.setMargins(margin,margin,margin,margin);
            b.setOnClickListener(v->show(a));root.addView(b,p);
        });
    }
    static Voice voice(Activity a){
        Fragment f=a.getFragmentManager().findFragmentByTag(TAG);
        if(!(f instanceof Voice)){f=new Voice();a.getFragmentManager().beginTransaction().add(f,TAG).commitNow();}
        return (Voice)f;
    }
    static void show(Activity a){
        new AlertDialog.Builder(a).setTitle("Carrot AI Assistant").setItems(new String[]{
          "語音指令／目的地","開啟全時離線聆聽","停止全時聆聽","輸入導航目的地","開啟 ChatGPT 官方 App","輸入確認座標","使用說明"
        },(d,i)->{
            if(i==0)voice(a).listen();
            else if(i==1)voice(a).arm();
            else if(i==2){voice(a).stopWake();a.stopService(new Intent(a,WakeService94.class));}
            else if(i==3){EditText q=new EditText(a);new AlertDialog.Builder(a).setTitle("Google 地點搜尋").setView(q).setPositiveButton("搜尋",(x,y)->{String s=q.getText().toString().trim();if(!s.isEmpty())DestinationShare94.search(a,s);}).setNegativeButton("取消",null).show();}
            else if(i==4)openGPT(a);
            else if(i==5)DestinationShare94.edit(a,"",false);
            else message(a,HELP);
        }).setNegativeButton("關閉",null).show();
    }
    static void message(Activity a,String text){if(!a.isFinishing())new AlertDialog.Builder(a).setTitle("Carrot 助理").setMessage(text).setPositiveButton("確定",null).show();}
    static void openGPT(Activity a){
        a.stopService(new Intent(a,WakeService94.class));
        try{a.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(GPT));}
        catch(ActivityNotFoundException|SecurityException e){message(a,"請先安裝 OpenAI 官方 ChatGPT App 並登入，再啟動語音與背景對話。");}
    }
    static void destinationDialog(Activity a,String dest){
        EditText input=new EditText(a);input.setSingleLine(true);input.setHint("地點或地址");input.setText(dest);
        AlertDialog d=new AlertDialog.Builder(a).setTitle("確認導航目的地").setView(input)
            .setPositiveButton("Google Maps",null).setNeutralButton("高德一般版",null).setNegativeButton("取消",null).create();
        d.setOnShowListener(v->{
            d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(w->sendNavigation(a,d,input,false));
            d.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(w->sendNavigation(a,d,input,true));
        });d.show();
    }
    static void sendNavigation(Activity a,AlertDialog d,EditText input,boolean amap){
        String dest=input.getText().toString().trim();
        if(dest.isEmpty()||dest.length()>160){input.setError("請輸入有效目的地");return;}
        Uri uri=amap?Uri.parse("androidamap://keywordNavi").buildUpon().appendQueryParameter("sourceApplication","Carrot Bridge").appendQueryParameter("keyword",dest).appendQueryParameter("style","0").build():
          Uri.parse("google.navigation:q="+Uri.encode(dest)+"&mode=d");
        try{a.startActivity(new Intent(Intent.ACTION_VIEW,uri).setPackage(amap?"com.autonavi.minimap":"com.google.android.apps.maps"));d.dismiss();}
        catch(ActivityNotFoundException|SecurityException e){input.setError("指定地圖未安裝或不支援，請改選另一地圖");}
    }
    static void process(Activity a,String spoken,boolean fromWake){
        switch(AssistantCommands.classify(spoken)){
            case "wake":voice(a).listen();break;
            case "navigate":DestinationShare94.search(a,AssistantCommands.destination(spoken));break;
            case "gpt":openGPT(a);break;
            case "version":message(a,"Carrot AI Assistant wide.95 候選");break;
            case "help":message(a,HELP);break;
            default:if(!fromWake)message(a,"未辨識到支援指令。"+HELP);
        }
    }
    public static class Voice extends Fragment {
        private static final int REQUEST=905, MIC=906;
        private final Handler handler=new Handler(Looper.getMainLooper());
        private SpeechRecognizer recognizer;
        private boolean armed;
        private int attempts;
        private long generation;
        private final Runnable timeout=()->stopWake();
        void listen(){
            stopWake();Activity a=getActivity();if(a==null)return;
            a.stopService(new Intent(a,WakeService94.class));
            Intent i=recognitionIntent().putExtra(RecognizerIntent.EXTRA_PROMPT,"請說：導航到某地、開啟 GPT、使用說明");
            try{startActivityForResult(i,REQUEST);}catch(ActivityNotFoundException|SecurityException e){message(a,"沒有可用語音辨識服務，請使用輸入目的地。");}
        }
        static Intent recognitionIntent(){
            return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
              .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-TW").putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,3);
        }
        void arm(){
            stopWake();Activity a=getActivity();if(a==null)return;
            if(a.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},MIC);return;
            }
            startWake();
        }
        void startWake(){
            Activity a=getActivity();if(a==null||!isResumed())return;
            if(android.os.Build.VERSION.SDK_INT>=33&&a.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED){
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},907);return;
            }
            try{a.startForegroundService(new Intent(a,WakeService94.class));}
            catch(RuntimeException e){message(a,"無法啟動前景麥克風服務，請在車機 App 前景重試。");}
        }
        void window(long g){
            Activity a=getActivity();if(!armed||generation!=g||a==null||!isResumed())return;
            if(++attempts>5){stopWake();return;}
            clearRecognizer();
            try{
                recognizer=SpeechRecognizer.createOnDeviceSpeechRecognizer(a);
                recognizer.setRecognitionListener(new RecognitionListener(){
                    public void onReadyForSpeech(Bundle b){}
                    public void onBeginningOfSpeech(){}
                    public void onRmsChanged(float rms){}
                    public void onBufferReceived(byte[] b){}
                    public void onEndOfSpeech(){}
                    public void onPartialResults(Bundle b){}
                    public void onEvent(int t,Bundle b){}
                    public void onError(int e){
                        if(!armed||g!=generation)return;
                        if(e==SpeechRecognizer.ERROR_NO_MATCH||e==SpeechRecognizer.ERROR_SPEECH_TIMEOUT)retry(g);
                        else{stopWake();message(a,"本機辨識不可用（"+e+"），請使用按鍵語音。");}
                    }
                    public void onResults(Bundle b){
                        if(!armed||g!=generation)return;
                        ArrayList<String> list=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String s=list==null||list.isEmpty()?"":list.get(0);
                        if(AssistantCommands.wake(s)){stopWake();process(a,s,true);}else retry(g);
                    }
                });
                recognizer.startListening(recognitionIntent());
            }catch(RuntimeException e){stopWake();message(a,"本機喚醒啟動失敗，請使用按鍵語音。");}
        }
        void retry(long g){handler.postDelayed(()->window(g),750);}
        void clearRecognizer(){if(recognizer!=null){SpeechRecognizer old=recognizer;recognizer=null;try{old.destroy();}catch(RuntimeException ignored){}}}
        void stopWake(){armed=false;generation++;handler.removeCallbacksAndMessages(null);clearRecognizer();}
        @Override public void onPause(){stopWake();super.onPause();}
        @Override public void onDestroy(){stopWake();super.onDestroy();}
        @Override public void onRequestPermissionsResult(int req,String[] perms,int[] grants){
            super.onRequestPermissionsResult(req,perms,grants);
            if((req==MIC||req==907)&&grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)startWake();
        }
        @Override public void onActivityResult(int request,int result,Intent data){
            super.onActivityResult(request,result,data);Activity a=getActivity();
            if(request!=REQUEST||result!=Activity.RESULT_OK||a==null||data==null)return;
            ArrayList<String> values=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            process(a,values==null||values.isEmpty()?"":values.get(0),false);
        }
    }
}