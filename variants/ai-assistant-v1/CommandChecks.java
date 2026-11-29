package com.navipilot.obf;
public class CommandChecks {
  static void check(String s,String expected) {
    if(!expected.equals(AssistantCommands.classify(s))) throw new AssertionError(s);
  }
  public static void main(String[] args) {
    check("開啟 GPT","gpt"); check("嘿 Carrot","gpt"); check("打開 ChatGPT。","gpt");
    check("助理版本","version"); check("使用說明","help");
    check("不要開啟GPT","unknown"); check("調整速度","unknown"); check("向左變道","unknown");
    check(null,"unknown"); check("","unknown"); System.out.println("10 command checks passed");
  }
}