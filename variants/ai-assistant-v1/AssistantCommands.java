package com.navipilot.obf;
import java.util.Locale;
public final class AssistantCommands {
    public static String classify(String input) {
        if (input == null) return "unknown";
        String s = input.toLowerCase(Locale.ROOT).replaceAll("[\\s，。！？、,.!?]", "");
        if (s.equals("開啟gpt") || s.equals("打開gpt") || s.equals("開啟chatgpt") || s.equals("打開chatgpt") || s.equals("嘿carrot") || s.equals("嘿胡蘿蔔")) return "gpt";
        if (s.equals("版本") || s.equals("目前版本") || s.equals("助理版本")) return "version";
        if (s.equals("說明") || s.equals("幫助") || s.equals("使用說明")) return "help";
        return "unknown";
    }
}