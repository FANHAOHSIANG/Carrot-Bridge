package com.navipilot.obf;
import java.util.Locale;
import java.util.regex.*;
public final class AssistantCommands {
    private static final Pattern WAKE=Pattern.compile("^(?:嘿|嗨|hi|hey)\\s*(?:carrot(?![a-z0-9])|卡洛特|胡蘿蔔|胡萝卜|胡萝蔔|胡萝|卡罗特|卡羅特)(?:[\\s，,。.!！:：]*)",Pattern.CASE_INSENSITIVE);
    private static final Pattern NAV=Pattern.compile("^(?:請|请)?\\s*(?:導航到|導航去|导航到|导航去|帶我去|带我去|我要去|前往)\\s*(.+)$");
    public static boolean wake(String s){return s!=null&&WAKE.matcher(s.trim()).find();}
    public static String stripWake(String s){return s==null?"":WAKE.matcher(s.trim()).replaceFirst("").trim();}
    public static String destination(String s){
        String text=stripWake(s);
        Matcher m=NAV.matcher(text);
        if(!m.matches())return null;
        String d=m.group(1).trim().replaceAll("[。！？!?]+$","").trim();
        if(d.length()==0||d.length()>160||d.matches(".*[\\r\\n].*")||d.matches("^(?:哪裡|哪里|什麼|什么|怎麼|怎么|取消|不要|停止|嗎|吗).*"))return null;
        return d;
    }
    public static String classify(String input) {
        if(input==null)return "unknown";
        if(wake(input)&&stripWake(input).isEmpty())return "wake";
        if(destination(input)!=null)return "navigate";
        String s=stripWake(input).toLowerCase(Locale.ROOT).replaceAll("[\\s，。！？、,.!?]","");
        if(s.equals("開啟gpt")||s.equals("打開gpt")||s.equals("開啟chatgpt")||s.equals("打開chatgpt"))return "gpt";
        if(s.equals("版本")||s.equals("目前版本")||s.equals("助理版本"))return "version";
        if(s.equals("說明")||s.equals("幫助")||s.equals("使用說明"))return "help";
        return "unknown";
    }
}