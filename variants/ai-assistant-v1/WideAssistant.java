package com.navipilot.obf;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Fragment;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.util.ArrayList;

public final class WideAssistant {
    private static final String TAG = "carrot_assistant_v1";
    private static final String GPT = "com.openai.chatgpt";
    private static final String HELP = "不需 API 金鑰或 Mac。開啟官方 ChatGPT，手動啟動語音並允許背景對話，再返回導航。系統語音支援：開啟 GPT、助理版本、使用說明。僅停車測試，不含任何車控指令。";
    public static void install(Activity a) {
        View content = a.findViewById(android.R.id.content);
        if (!(content instanceof FrameLayout)) return;
        FrameLayout root = (FrameLayout)content;
        root.post(() -> {
            if (a.isFinishing() || a.isDestroyed() || root.findViewWithTag(TAG) != null) return;
            Button b = new Button(a);
            b.setTag(TAG);
            b.setText("GPT 助理");
            b.setTextSize(13);
            b.setAllCaps(false);
            b.setContentDescription("開啟 Carrot 語音助理");
            FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.END);
            int margin = Math.round(16 * a.getResources().getDisplayMetrics().density);
            p.setMargins(margin, margin, margin, margin);
            b.setOnClickListener(v -> show(a));
            root.addView(b, p);
        });
    }
    static void show(Activity a) {
        new AlertDialog.Builder(a).setTitle("Carrot AI Assistant")
          .setItems(new String[]{"開啟 ChatGPT 官方 App","系統語音辨識（按一下說話）","使用說明"}, (d,i) -> {
            if (i == 0) openGPT(a);
            else if (i == 1) {
                Fragment f = a.getFragmentManager().findFragmentByTag(TAG);
                if (!(f instanceof Voice)) {
                    f = new Voice();
                    a.getFragmentManager().beginTransaction().add(f,TAG).commitNow();
                }
                ((Voice)f).listen();
            } else message(a, HELP);
          }).setNegativeButton("關閉",null).show();
    }
    static void message(Activity a,String text) {
        new AlertDialog.Builder(a).setTitle("Carrot 助理").setMessage(text).setPositiveButton("確定",null).show();
    }
    static void openGPT(Activity a) {
        try {
            Intent launch = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(GPT);
            a.startActivity(launch);
        } catch (ActivityNotFoundException | SecurityException e) {
            new AlertDialog.Builder(a).setTitle("找不到 ChatGPT")
              .setMessage("請先安裝或啟用 OpenAI 官方 ChatGPT App。")
              .setPositiveButton("Google Play",(d,w) -> {
                  try { a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://play.google.com/store/apps/details?id="+GPT))); }
                  catch (ActivityNotFoundException | SecurityException ex) { Toast.makeText(a,"請手動開啟 Google Play",Toast.LENGTH_LONG).show(); }
              }).setNegativeButton("取消",null).show();
        }
    }
    public static class Voice extends Fragment {
        private static final int REQUEST = 905;
        void listen() {
            Activity a = getActivity(); if (a == null) return;
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-TW")
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1)
                .putExtra(RecognizerIntent.EXTRA_PROMPT,"請說：開啟 GPT、助理版本、使用說明");
            try { startActivityForResult(i,REQUEST); }
            catch (ActivityNotFoundException | SecurityException e) { message(a,"此裝置無可用的系統語音辨識服務，請使用 ChatGPT 按鈕。"); }
        }
        @Override public void onActivityResult(int request,int result,Intent data) {
            super.onActivityResult(request,result,data);
            Activity a = getActivity(); if(request != REQUEST || result != Activity.RESULT_OK || a == null || data == null) return;
            ArrayList<String> values = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            String spoken = values == null || values.isEmpty() ? "" : values.get(0);
            switch(AssistantCommands.classify(spoken)) {
                case "gpt": openGPT(a); break;
                case "version": message(a,"Carrot AI Assistant v1（wide.93 候選）"); break;
                case "help": message(a,HELP); break;
                default: message(a,"未辨識為支援指令。"+HELP);
            }
        }
    }
}