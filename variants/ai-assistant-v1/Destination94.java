package com.navipilot.obf;
import java.util.regex.*;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
public final class Destination94 {
  public static final String GOOGLE="com.google.android.apps.maps", PHONE="com.autonavi.minimap", CAR="com.autonavi.amapauto";
  static final Pattern PAIR=Pattern.compile("^([+-]?\\d{1,2}\\.\\d{3,})\\s*[,，]\\s*([+-]?\\d{1,3}\\.\\d{3,})$");
  public final double lat,lon;
  private Destination94(double a,double b){lat=a;lon=b;}
  public static Destination94 parse(String text) {
    if(text==null||text.length()>4096)return null;
    String s=text.trim();
    if(s.startsWith("geo:")) {
      String v=s.substring(4);
      if(v.contains("?")) return null; // geo:0,0?q=... can be a viewport or ambiguous
      return pair(v);
    }
    Destination94 raw=pair(s);if(raw!=null)return raw;
    try {
      URI u=new URI(s);
      String host=u.getHost();
      if(!"https".equals(u.getScheme())||host==null||
          !(host.equals("www.google.com")||host.equals("maps.google.com")||host.equals("www.google.com.tw")))return null;
      if(u.getUserInfo()!=null||u.getPort()!=-1)return null;
      if(!u.getPath().equals("/maps")&&!u.getPath().startsWith("/maps/")&&!host.equals("maps.google.com"))return null;
      if(u.getRawQuery()==null)return null;
      Destination94 found=null;
      for(String part:u.getRawQuery().split("&")){
        String[] kv=part.split("=",2);if(kv.length!=2)continue;
        if(kv[0].equals("query_place_id")||kv[0].equals("place_id")||kv[0].equals("destination_place_id"))return null;
        if(kv[0].equals("query")||kv[0].equals("q")||kv[0].equals("destination")){
          Destination94 next=pair(URLDecoder.decode(kv[1],"UTF-8"));
          if(next==null||found!=null)return null;found=next;
        }
      }return found;
    } catch(Exception e){return null;}
  }
  static Destination94 pair(String s){
    Matcher m=PAIR.matcher(s);if(!m.matches())return null;
    try{double a=Double.parseDouble(m.group(1)),b=Double.parseDouble(m.group(2));
      if(!Double.isFinite(a)||!Double.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180||(a==0&&b==0))return null;
      return new Destination94(a,b);
    }catch(NumberFormatException e){return null;}
  }
  public String coordinates(){return String.format(Locale.US,"%.7f,%.7f",lat,lon);}
}