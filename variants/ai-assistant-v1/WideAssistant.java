package com.navipilot.obf;
import android.Manifest;
import android.content.Context;
import android.content.IntentSender;
import android.media.AudioManager;
import android.os.Bundle;
import android.speech.SpeechRecognizer;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import java.util.ArrayList;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Fragment;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;

public final class WideAssistant {
    private static java.lang.ref.WeakReference<Activity> visible=new java.lang.ref.WeakReference<>(null);
    static Activity visibleActivity(){Activity a=visible.get();return a!=null&&!a.isFinishing()&&!a.isDestroyed()&&a.hasWindowFocus()?a:null;}
    private static final String TAG="carrot_assistant_v1";
    private static final String GPT="com.openai.chatgpt";
    private static final String HELP="停車測試。原生語音使用 Android 語音服務；地圖語音請使用目前地圖自己的麥克風。ChatGPT 使用官方 App（語音需在官方 App 啟動）。Vosk 仍可選用，不自動開啟。";
    public static void install(Activity a) {
        visible=new java.lang.ref.WeakReference<>(a);
        // No overlay, floating view, or home-screen touch target.
    }
    private static Activity findActivity(Context c) {
        for(int i=0;i<16&&c!=null;i++){
            if(c instanceof Activity)return (Activity)c;
            if(!(c instanceof android.content.ContextWrapper))break;
            Context next=((android.content.ContextWrapper)c).getBaseContext();
            if(next==c)break;c=next;
        }
        return null;
    }
    public static void addSettingsEntry(View root) {
        if(!(root instanceof android.widget.ScrollView))return;
        android.widget.ScrollView scroll=(android.widget.ScrollView)root;
        if(scroll.getChildCount()!=1||!(scroll.getChildAt(0) instanceof android.widget.LinearLayout))return;
        android.widget.LinearLayout panel=(android.widget.LinearLayout)scroll.getChildAt(0);
        if(panel.findViewWithTag("carrot_assistant_settings_entry")!=null)return;
        Activity a=findActivity(panel.getContext());
        if(a==null)a=visible.get();
        if(a==null||a.isFinishing()||a.isDestroyed())return;
        final Activity host=a;
        Button button=new Button(panel.getContext());
        button.setTag("carrot_assistant_settings_entry");
        button.setText("語音與 GPT 助理");
        button.setAllCaps(false);
        button.setOnClickListener(v->show(host));
        android.widget.LinearLayout.LayoutParams lp=new android.widget.LinearLayout.LayoutParams(-1,-2);
        int margin=Math.round(3*panel.getResources().getDisplayMetrics().density);
        lp.setMargins(0,margin,0,margin);
        int position=panel.getChildCount();
        if(position>0&&panel.getChildAt(position-1) instanceof android.widget.TextView){
            CharSequence text=((android.widget.TextView)panel.getChildAt(position-1)).getText();
            if("關閉".contentEquals(text))position--;
        }
        panel.addView(button,position,lp);
    }
    static Voice voice(Activity a){
        Fragment f=a.getFragmentManager().findFragmentByTag(TAG);
        if(!(f instanceof Voice)){f=new Voice();a.getFragmentManager().beginTransaction().add(f,TAG).commitNow();}
        return (Voice)f;
    }
    static void show(Activity a){
        new AlertDialog.Builder(a).setTitle("Carrot AI Assistant").setItems(new String[]{
          "原生語音導航（Android API）","開啟 ChatGPT 官方 App","使用目前地圖原生語音","輸入導航目的地","Vosk 離線按鍵語音（測試）","開啟 Vosk 全時聆聽（測試）","停止聆聽","輸入確認座標","語音與 App 診斷","使用說明"
        },(d,i)->{
            if(i==0)voice(a).nativeListen();
            else if(i==1)openGPT(a);
            else if(i==2){voice(a).stopNative();a.stopService(new Intent(a,WakeService94.class));message(a,"請關閉此視窗，使用目前投屏地圖畫面內的原生麥克風按鈕。不切換導航來源。");}
            else if(i==3){EditText q=new EditText(a);new AlertDialog.Builder(a).setTitle("搜尋目的地").setView(q).setPositiveButton("搜尋",(x,y)->{String s=q.getText().toString().trim();if(!s.isEmpty())DestinationShare94.search(a,s);}).setNegativeButton("取消",null).show();}
            else if(i==4)voice(a).listen();
            else if(i==5)voice(a).arm();
            else if(i==6){voice(a).stopNative();a.stopService(new Intent(a,WakeService94.class));}
            else if(i==7)DestinationShare94.edit(a,"",false);
            else if(i==8)diagnose(a);
            else message(a,HELP);
        }).setNegativeButton("關閉",null).show();
    }
    static void message(Activity a,String text){if(!a.isFinishing())new AlertDialog.Builder(a).setTitle("Carrot 助理").setMessage(text).setPositiveButton("確定",null).show();}
    static boolean inCall(Activity a){
        AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
        int mode=am==null?AudioManager.MODE_NORMAL:am.getMode();
        return mode==AudioManager.MODE_IN_CALL||mode==AudioManager.MODE_IN_COMMUNICATION;
    }
    static void openUrl(Activity a,String url){
        try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}
        catch(RuntimeException e){message(a,"無法開啟瀏覽器："+e.getClass().getSimpleName());}
    }
    static void openGPT(Activity a){
        voice(a).stopNative();a.stopService(new Intent(a,WakeService94.class));
        PackageManager pm=a.getPackageManager();
        String result="找不到可啟動的官方 App";
        try {
            Intent launch=pm.getLaunchIntentForPackage(GPT);
            if(launch!=null){a.startActivity(launch);return;}
            if(android.os.Build.VERSION.SDK_INT>=33){
                IntentSender sender=pm.getLaunchIntentSenderForPackage(GPT);
                a.startIntentSender(sender,null,0,0,0);return;
            }
            a.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(GPT));return;
        }catch(IntentSender.SendIntentException|RuntimeException e){result=e.getClass().getSimpleName();}
        boolean installed=false;
        try{pm.getPackageInfo(GPT,0);installed=true;}catch(PackageManager.NameNotFoundException|SecurityException ignored){}
        new AlertDialog.Builder(a).setTitle("ChatGPT 啟動診斷")
          .setMessage((installed?"已偵測到 ChatGPT，但無法啟動。":"此 Android 裝置未偵測到 ChatGPT 或套件不可見。")+"\n結果："+result+"\n請確認安裝在執行 Carrot Bridge 的同一台 Android 裝置。若正在通話，請先結束通話再啟動語音。")
          .setPositiveButton("官方網頁",(d,w)->openUrl(a,"https://chatgpt.com/"))
          .setNeutralButton("Google Play",(d,w)->openUrl(a,"https://play.google.com/store/apps/details?id=com.openai.chatgpt"))
          .setNegativeButton("關閉",null).show();
    }
    static void diagnose(Activity a){
        String installed;
        try{installed=a.getPackageManager().getPackageInfo(GPT,0).versionName;}
        catch(PackageManager.NameNotFoundException|SecurityException e){installed="未偵測到";}
        AudioManager am=(AudioManager)a.getSystemService(Context.AUDIO_SERVICE);
        message(a,"Android API "+android.os.Build.VERSION.SDK_INT+"\nChatGPT："+installed+
          "\n系統語音服務："+(SpeechRecognizer.isRecognitionAvailable(a)?"可用":"未偵測到")+
          "\n麥克風權限："+(a.checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED?"允許":"未允許")+
          "\n音訊模式："+(am==null?"未知":String.valueOf(am.getMode()))+
          "\nVosk："+(WakeService94.running()?"執行中":"未執行")+
          "\n目前導航來源："+DestinationShare94.selected());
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
            case "version":message(a,"Carrot AI Assistant wide.98 候選");break;
            case "help":message(a,HELP);break;
            default:if(!fromWake)message(a,"未辨識到支援指令。"+HELP);
        }
    }
    public static class Voice extends Fragment {
        private static final int MIC=906,NOTIFY=907,NATIVE_MIC=908;
        private SpeechRecognizer nativeRecognizer;
        private AlertDialog nativeDialog;
        private final Handler nativeHandler=new Handler(Looper.getMainLooper());
        private long nativeGeneration;
        private String action="arm";
        void nativeListen(){
            Activity a=getActivity();if(a==null||!isResumed())return;
            stopNative();a.stopService(new Intent(a,WakeService94.class));
            if(inCall(a)){message(a,"偵測到通話或通訊音訊模式，請先結束通話／語音聊天，再啟動語音。");return;}
            if(a.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},NATIVE_MIC);return;}
            if(!SpeechRecognizer.isRecognitionAvailable(a)){message(a,"未偵測到 Android 語音辨識服務。請使用目前地圖原生麥克風或輸入目的地。");return;}
            long g=++nativeGeneration;
            nativeHandler.postDelayed(()->{if(g==nativeGeneration&&isResumed())startNative(a,g);},600);
        }
        void startNative(Activity a,long g){
            try{
                nativeRecognizer=SpeechRecognizer.createSpeechRecognizer(a);
                nativeDialog=new AlertDialog.Builder(a).setTitle("原生語音導航").setMessage("正在啟動 Android 語音服務…").setNegativeButton("取消",(d,w)->stopNative()).create();
                nativeDialog.setOnCancelListener(d->stopNative());nativeDialog.show();
                nativeRecognizer.setRecognitionListener(new RecognitionListener(){
                    public void onReadyForSpeech(Bundle b){if(g==nativeGeneration&&nativeDialog!=null)nativeDialog.setMessage("請說：導航到新竹高鐵站");}
                    public void onBeginningOfSpeech(){}
                    public void onRmsChanged(float rms){}
                    public void onBufferReceived(byte[] b){}
                    public void onEndOfSpeech(){if(g==nativeGeneration&&nativeDialog!=null)nativeDialog.setMessage("辨識中…");}
                    public void onPartialResults(Bundle b){}
                    public void onEvent(int t,Bundle b){}
                    public void onError(int e){if(g!=nativeGeneration)return;stopNative();message(a,"Android 語音辨識失敗（錯誤碼 "+e+"）。請檢查網路、Google 語音服務及麥克風，或使用地圖原生語音。");}
                    public void onResults(Bundle b){
                        if(g!=nativeGeneration)return;
                        ArrayList<String> values=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String s=values==null||values.isEmpty()?"":values.get(0);
                        stopNative();
                        if(s.trim().isEmpty()){message(a,"未辨識到語音");return;}
                        if(AssistantCommands.classify(s).equals("unknown")){
                            new AlertDialog.Builder(a).setTitle("確認是否為目的地").setMessage(s)
                              .setPositiveButton("搜尋",(d,w)->DestinationShare94.search(a,s)).setNegativeButton("取消",null).show();
                        }else process(a,s,false);
                    }
                });
                Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                   .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                   .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-TW").putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,3);
                nativeRecognizer.startListening(i);
                nativeHandler.postDelayed(()->{if(g==nativeGeneration){stopNative();message(a,"原生語音逾時，請再試一次。");}},20000);
            }catch(RuntimeException e){stopNative();message(a,"原生語音啟動失敗："+e.getClass().getSimpleName());}
        }
        void stopNative(){
            nativeGeneration++;nativeHandler.removeCallbacksAndMessages(null);
            if(nativeRecognizer!=null){SpeechRecognizer r=nativeRecognizer;nativeRecognizer=null;try{r.destroy();}catch(RuntimeException ignored){}}
            if(nativeDialog!=null){AlertDialog d=nativeDialog;nativeDialog=null;d.dismiss();}
        }
        @Override public void onPause(){stopNative();super.onPause();}
        @Override public void onDestroy(){stopNative();super.onDestroy();}
        void listen(){stopNative();request("once");}
        void arm(){stopNative();request("arm");}
        void stopWake(){}
        void request(String mode){
            action=mode;Activity a=getActivity();if(a==null)return;
            if(a.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},MIC);return;
            }
            startWake();
        }
        void startWake(){
            Activity a=getActivity();if(a==null||!isResumed())return;
            if(android.os.Build.VERSION.SDK_INT>=33&&a.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=PackageManager.PERMISSION_GRANTED){
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},NOTIFY);return;
            }
            try{
                a.startForegroundService(new Intent(a,WakeService94.class).setAction(action));
                Toast.makeText(a,action.equals("once")?"離線語音準備中，請說導航到某地":"啟動本機全時聆聽",Toast.LENGTH_LONG).show();
            }catch(RuntimeException e){message(a,"無法啟動本機麥克風，請檢查權限與車機音訊。");}
        }
        @Override public void onRequestPermissionsResult(int req,String[] perms,int[] grants){
            super.onRequestPermissionsResult(req,perms,grants);
            if(req==NATIVE_MIC){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)nativeListen();else if(getActivity()!=null)message(getActivity(),"請允許麥克風權限");return;}
            if(req!=MIC&&req!=NOTIFY)return;
            if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)startWake();
            else if(getActivity()!=null)message(getActivity(),"語音需要麥克風及通知權限。請在系統設定允許 Carrot Bridge。");
        }
    }
}