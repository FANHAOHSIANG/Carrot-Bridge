package com.navipilot.obf;
public class CommandChecks {
  static void check(String s,String expected){if(!expected.equals(AssistantCommands.classify(s)))throw new AssertionError(s);}
  static void dest(String s,String expected){if(!java.util.Objects.equals(expected,AssistantCommands.destination(s)))throw new AssertionError(s);}
  public static void main(String[] args){
    check("開啟 GPT","gpt");check("嘿 Carrot","wake");check("打開 ChatGPT。","gpt");
    check("助理版本","version");check("使用說明","help");check("不要開啟GPT","unknown");check("向左變道","unknown");
    check("嘿 Carrot，導航到新竹高鐵站","navigate");dest("嘿 Carrot，導航到新竹高鐵站","新竹高鐵站");
    dest("帶我去 台北 101","台北 101");dest("不要導航到台北",null);dest("導航到",null);
    dest("導航到哪裡",null);dest("導航到新竹市東區光復路二段 101 號","新竹市東區光復路二段 101 號");
    dest("導航到A&B Café","A&B Café");check(null,"unknown");check("","unknown");
    System.out.println("17 command checks passed");
  }
}