package com.navipilot.obf;
public class DestinationChecks94 {
  static void yes(String s){if(Destination94.parse(s)==null)throw new AssertionError(s);}
  static void no(String s){if(Destination94.parse(s)!=null)throw new AssertionError(s);}
  public static void main(String[] args){
    yes("24.12345,121.12345");yes("geo:24.12345,121.12345");
    yes("https://www.google.com/maps/search/?api=1&query=24.12345%2C121.12345");
    no("https://maps.app.goo.gl/example");no("https://www.google.com/maps/@24.12345,121.12345,15z");
    no("https://www.google.com/maps/search/?query=24.12345,121.12345&query_place_id=abc");
    no("95.12345,121.12345");no("24.12345,181.12345");no("geo:0,0?q=24.12345,121.12345");
    no("https://example.com/maps/?q=24.12345,121.12345");no("24.12345,121.12345 extra");
    System.out.println("11 destination checks passed");
  }
}