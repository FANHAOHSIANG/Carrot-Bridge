package com.navipilot.obf;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Proxy;
import java.net.URL;

/** A single, demand-driven reader for the preview and local recognition. */
final class Camera116 {
  enum Source {
    ROAD("C4 前鏡頭",":7000/api/cockpit/camera/road",true,true),
    WIDE("C4 廣角",":7000/api/cockpit/camera/wide",true,true),
    XWIDE("Xiaoge 廣角",":7000/xiaoge/api/snapshot?stream=wide",false,true),
    XROAD("Xiaoge 前鏡頭",":7000/xiaoge/api/snapshot?stream=road",false,false),
    RGB("前鏡頭 RGB",":8888/roadrgb.jpg",false,true),
    GRAY("前鏡頭灰階",":8888/roadgray.jpg",false,false);
    final String label,path;
    final boolean cockpit,rgb;
    Source(String label,String path,boolean cockpit,boolean rgb){
      this.label=label;this.path=path;this.cockpit=cockpit;this.rgb=rgb;
    }
  }
  private static final Source[] AUTO=Source.values();
  final boolean automatic;
  private int index,misses;
  String status="連接前鏡頭";
  Camera116(int mode){automatic=mode==0;index=mode==2?1:0;}
  Source source(){return AUTO[index];}
  void accepted(){misses=0;status=source().label;}
  long retry(int code){
    if(code==401||code==403){
      status="請在 C4 開啟鏡頭影像";
      return 4000;
    }
    if(code==429){status="C4 忙碌，等待影像";return 650;}
    if(automatic)index=(index+1)%AUTO.length;
    if(!automatic||++misses>=AUTO.length){
      misses=0;status="未取得影像，請確認 C4 鏡頭服務";return 2500;
    }
    status="切換至 "+source().label;return 320;
  }
  static class Unavailable extends IOException {
    final int code;
    Unavailable(int code){this.code=code;}
  }
  static byte[] read(String ip,Source source)throws IOException{
    HttpURLConnection c=(HttpURLConnection)new URL("http://"+ip+source.path).openConnection(Proxy.NO_PROXY);
    c.setInstanceFollowRedirects(false);c.setUseCaches(false);
    c.setConnectTimeout(450);c.setReadTimeout(800);
    if(source.cockpit)c.setRequestProperty("X-Cockpit-Preview","1");
    try{
      int code=c.getResponseCode();
      if(code!=200)throw new Unavailable(code);
      ByteArrayOutputStream bytes=new ByteArrayOutputStream();
      try(InputStream in=c.getInputStream()){
        byte[] b=new byte[16384];int n;
        while((n=in.read(b))!=-1){
          if(n+bytes.size()>2400000)throw new IOException();
          bytes.write(b,0,n);
        }
      }
      byte[] data=bytes.toByteArray();
      if(data.length<4||(data[0]&255)!=255||(data[1]&255)!=216)throw new IOException();
      return data;
    }finally{c.disconnect();}
  }
}
