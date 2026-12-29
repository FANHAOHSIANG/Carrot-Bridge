package com.navipilot.obf;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.InflaterInputStream;

/** Taiwan places v2. Exact number and suffix only, no nearest-house guessing. */
final class House116 {
  private static final Pattern DOOR=Pattern.compile("^(.+[路街道段巷弄])([0-9]{1,5})(?:之([0-9]{1,5}))?號?$");
  private static final Pattern AREA=Pattern.compile("^([^0-9縣市]{2}[縣市])?([^0-9路街道段巷弄號]{1,4}?[區鄉鎮市])?(?=.+[路街道段巷弄]$)");
  private static final Pattern SECTION=Pattern.compile("([〇零一二三四五六七八九十]+)段");
  final String area, road, label;
  final int first, second;
  private House116(String area,String road,int a,int b){
    this.area=area;this.road=road;first=a;second=b;label=a+(b==0?"":"之"+b)+"號";
  }
  static String normalize(String q){
    return q.replace('臺','台').replace('郷','鄉').replace('县','縣').replace('区','區')
      .replace('号','號').replace('-','之').replaceAll("[\\s,，·]","");
  }
  static House116 parse(String text){
    String q=normalize(text);
    Matcher door=DOOR.matcher(q);
    if(!door.matches())return null;
    int a=Integer.parseInt(door.group(2)),b=door.group(3)==null?0:Integer.parseInt(door.group(3));
    if(a<=0||a>65535||b>65535)return null;
    String street=door.group(1);
    Matcher area=AREA.matcher(street);
    if(!area.find())return null;
    String prefix=area.group();
    street=street.substring(prefix.length());
    Matcher section=SECTION.matcher(street);
    if(section.find()){
      String chars=section.group(1).replace('零','〇');
      int value=0,tens=0;
      for(char c:chars.toCharArray()){
        if(c=='十'){tens=Math.max(value,1)*10;value=0;}
        else value=value*10+"〇一二三四五六七八九".indexOf(c);
      }
      street=section.replaceFirst((tens+value)+"段");
    }
    return new House116(prefix,street,a,b);
  }
  boolean accepts(String district){
    String full=normalize(district);
    return area.isEmpty()||area.equals(full)||full.length()>3&&
      (area.equals(full.substring(0,3))||area.equals(full.substring(3)));
  }
  private static int word(byte[] row,int i){return (row[i]&255)|((row[i+1]&255)<<8);}
  double[] exact(double lat,double lon,byte[] compressed)throws IOException{
    if(compressed==null||compressed.length>600000)return null;
    try(InflaterInputStream in=new InflaterInputStream(new ByteArrayInputStream(compressed))){
      byte[] row=new byte[8];
      for(int n=0;n<65536;n++){
        for(int offset=0;offset<8;){
          int read=in.read(row,offset,8-offset);
          if(read<=0)return null;
          offset+=read;
        }
        if(word(row,0)>first)return null;
        if(word(row,0)!=first||word(row,2)!=second)continue;
        double y=lat+(short)word(row,4)*1e-5,x=lon+(short)word(row,6)*1e-5;
        return y>=21&&y<=27&&x>=118&&x<=123?new double[]{y,x}:null;
      }
    }
    return null;
  }
}
