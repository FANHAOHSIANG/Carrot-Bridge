package com.navipilot.obf;
import java.io.*;
import java.util.*;
import java.util.zip.GZIPInputStream;
import org.json.JSONArray;
// Each grid square has one independently compressed member. Never load the entire map.
final class Scenery125 {
 private int[] keys,offsets,sizes;
 synchronized String read(RandomAccessFile src,long base,double lon,double lat)throws Exception{
  if(keys==null){
   src.seek(base);
   if(src.readInt()!=0x53313235)throw new IOException();
   int n=src.readInt();if(n<1||n>500000)throw new IOException();
   byte[] bytes=new byte[12*n];src.readFully(bytes);
   java.nio.ByteBuffer b=java.nio.ByteBuffer.wrap(bytes);
   int[] k=new int[n],o=new int[n],s=new int[n];
   for(int i=0;i<n;i++){
    k[i]=b.getInt();o[i]=b.getInt();s[i]=b.getInt();
    if(s[i]<=0||s[i]>524288||o[i]<8+n*12||(i>0&&k[i]<=k[i-1]))throw new IOException();
   }
   keys=k;offsets=o;sizes=s;
  }
  PriorityQueue<Feature> list=new PriorityQueue<>(Comparator.comparingDouble((Feature f)->-f.d));
  int a=(int)(lon*400),b=(int)(lat*400);
  for(int x=a-2;x<=a+2;x++)for(int y=b-2;y<=b+2;y++){
   int j=Arrays.binarySearch(keys,x*20000+y);if(j<0)continue;
   src.seek(base+offsets[j]);byte[] raw=new byte[sizes[j]];src.readFully(raw);
   ByteArrayOutputStream plain=new ByteArrayOutputStream();
   try(InputStream in=new GZIPInputStream(new ByteArrayInputStream(raw))){
    byte[] buf=new byte[8192];int l;
    while((l=in.read(buf))>0){plain.write(buf,0,l);if(plain.size()>4000000)throw new IOException();}
   }
   JSONArray group=new JSONArray(plain.toString("UTF-8"));
   for(int i=0;i<group.length();i++){
    JSONArray row=group.getJSONArray(i);
    double d=Math.hypot((row.getDouble(1)-lon)*101000,(row.getDouble(2)-lat)*111000);
    if(d>490)continue;
    list.add(new Feature(row,d*("block".equals(row.getString(0))?1:.32)));if(list.size()>540)list.poll();
   }
  }
  JSONArray out=new JSONArray();
  while(!list.isEmpty())out.put(list.poll().data);
  return out.toString();
 }
 static final class Feature{
  final double d;final JSONArray data;
  Feature(JSONArray data,double d){this.d=d;this.data=data;}
 }
}
