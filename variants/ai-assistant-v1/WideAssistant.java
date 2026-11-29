package com.navipilot.obf;
import android.Manifest;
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
    private static final String HELP="不需 Mac 或 GPT API。停車開啟全時離線聆聽，說嘿胡蘿蔔，再說導航到某地。先查台灣離線地點，找不到再用 Google 搜尋，確認座標後由高德手車互聯發送。通知可停止聆聽。按鍵語音也使用本機 Vosk，開啟 GPT 才停止離線麥克風。";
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
          "語音指令／目的地（離線）","開啟全時離線聆聽","停止全時聆聽","輸入導航目的地","開啟 ChatGPT 官方 App","輸入確認座標","使用說明"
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
            case "version":message(a,"Carrot AI Assistant wide.96 候選");break;
            case "help":message(a,HELP);break;
            default:if(!fromWake)message(a,"未辨識到支援指令。"+HELP);
        }
    }
    public static class Voice extends Fragment {
        private static final int MIC=906,NOTIFY=907;
        private String action="arm";
        void listen(){request("once");}
        void arm(){request("arm");}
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
            if(req!=MIC&&req!=NOTIFY)return;
            if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)startWake();
            else if(getActivity()!=null)message(getActivity(),"語音需要麥克風及通知權限。請在系統設定允許 Carrot Bridge。");
        }
    }
}