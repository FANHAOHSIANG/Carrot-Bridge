package com.navipilot.obf;

import java.io.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.*;
import org.json.*;

/** Display and lookup data only. A published map generation is immutable. */
final class MapPack124 implements Closeable {
  static final String TAG="sr-tw-map-data";
  static final String PREFIX="taiwan-sr-map-";
  static final long MAX_ZIP=650000000L, MAX_DB=240000000L;
  static final String POI="tw104.db", HOUSE="houses116.db";
  final File dir;
  final ZipFile zip;
  final String version, roadsBuilt, placesBuilt;
  private MapPack124(File dir,ZipFile zip,JSONObject m)throws Exception{
    this.dir=dir;this.zip=zip;version=m.getString("version");
    roadsBuilt=m.getString("roadsBuilt");placesBuilt=m.getString("placesBuilt");
  }
  static boolean version(String s){
    return s!=null&&s.matches("20[0-9]{8}")&&date(s.substring(0,4)+"-"+s.substring(4,6)+"-"+s.substring(6,8));
  }
  static boolean date(String s){
    try{return s!=null&&java.time.LocalDate.parse(s).toString().equals(s);}
    catch(RuntimeException ex){return false;}
  }
  static boolean tile(String s){
    return s!=null&&s.matches("tw_hcop/(59[0-9]{2}|60[0-9]{2}|61[0-4][0-9])_(10[5-9][0-9]|1[12][0-9]{2}|13[0-4][0-9]|1350)[.]json[.]gz");
  }
  static final class Offer {
    final String version, hash, url; final long size;
    Offer(String v,String h,String u,long n){version=v;hash=h;url=u;size=n;}
  }
  static Offer select(JSONObject release,String repo,String installed)throws Exception{
    if(!TAG.equals(release.optString("tag_name"))||release.optBoolean("draft",true))return null;
    JSONArray assets=release.getJSONArray("assets");
    Offer best=null;
    for(int i=0;i<assets.length();i++){
      JSONObject a=assets.getJSONObject(i);
      String name=a.optString("name");
      if(!name.matches(PREFIX+"20[0-9]{8}[.]zip"))continue;
      String v=name.substring(PREFIX.length(),name.length()-4);
      String url="https://github.com/"+repo+"/releases/download/"+TAG+"/"+name;
      String hash=a.optString("digest");long n=a.optLong("size");
      if(!version(v)||v.compareTo(installed)<=0||best!=null&&v.compareTo(best.version)<=0||
         !"uploaded".equals(a.optString("state"))||!url.equals(a.optString("browser_download_url"))||
         !hash.matches("sha256:[a-f0-9]{64}")||n<=0||n>MAX_ZIP)continue;
      best=new Offer(v,hash.substring(7),url,n);
    }
    return best;
  }
  static byte[] bounded(InputStream input,int max)throws IOException{
    try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] b=new byte[16384];int n;
      while((n=in.read(b))!=-1){if(out.size()+n>max)throw new IOException("size");out.write(b,0,n);}
      return out.toByteArray();
    }
  }
  static String hex(byte[] b){
    StringBuilder s=new StringBuilder();for(byte x:b)s.append(String.format(Locale.US,"%02x",x&255));return s.toString();
  }
  static String sha(File f)throws Exception{
    MessageDigest d=MessageDigest.getInstance("SHA-256");
    try(InputStream in=new FileInputStream(f)){
      byte[] b=new byte[131072];int n;while((n=in.read(b))!=-1)d.update(b,0,n);
    }
    return hex(d.digest());
  }
  private static ZipEntry entry(ZipFile z,String name,long max)throws IOException{
    ZipEntry e=z.getEntry(name);
    if(e==null||e.isDirectory()||e.getSize()<=0||e.getSize()>max)throw new IOException(name);
    return e;
  }
  private static JSONObject manifest(ZipFile z)throws Exception{
    JSONObject m=new JSONObject(new String(bounded(z.getInputStream(entry(z,"manifest.json",4096)),4096),"UTF-8"));
    if(m.getInt("schema")!=1||!"taiwan".equals(m.getString("country"))||!version(m.getString("version"))||
       !date(m.getString("roadsBuilt"))||!date(m.getString("placesBuilt"))||
       m.getString("roadsBuilt").compareTo("2026-12-26")<0||m.getString("placesBuilt").compareTo("2026-12-25")<0)
      throw new IOException("format");
    return m;
  }
  private static void layout(ZipFile z,JSONObject m)throws Exception{
    Set<String> names=new HashSet<>();int count=0;
    Enumeration<? extends ZipEntry> entries=z.entries();
    while(entries.hasMoreElements()){
      ZipEntry e=entries.nextElement();String name=e.getName();
      if(!names.add(name)||names.size()>16000)throw new IOException("entries");
      if(tile(name)){entry(z,name,3200000);count++;}
      else if(name.equals(POI)||name.equals(HOUSE))entry(z,name,MAX_DB);
      else if(!name.equals("manifest.json"))throw new IOException("unexpected entry");
    }
    if(count!=m.getInt("tiles")||count<5000||count>15000)throw new IOException("coverage");
    for(String name:new String[]{POI,HOUSE}){
      ZipEntry e=entry(z,name,MAX_DB);
      if(e.getSize()!=m.getJSONObject("databases").getJSONObject(name).getLong("bytes")||
         !m.getJSONObject("databases").getJSONObject(name).getString("sha256").matches("[a-f0-9]{64}"))
        throw new IOException("database size");
    }
  }
  static MapPack124 load(File dir)throws Exception{
    File archive=new File(dir,"map.zip");
    if(!archive.isFile()||archive.length()>MAX_ZIP)throw new IOException("archive");
    ZipFile z=new ZipFile(archive);
    try{
      JSONObject m=manifest(z);layout(z,m);
      if(!dir.getName().equals(m.getString("version")))throw new IOException("version");
      for(String name:new String[]{POI,HOUSE}){
        File f=new File(dir,name);
        if(!f.isFile()||f.length()!=z.getEntry(name).getSize())throw new IOException("database");
      }
      return new MapPack124(dir,z,m);
    }catch(Exception ex){z.close();throw ex;}
  }
  static void stage(File dir,Offer offer)throws Exception{
    File archive=new File(dir,"map.zip");
    if(archive.length()!=offer.size||!sha(archive).equals(offer.hash))throw new IOException("SHA-256");
    try(ZipFile z=new ZipFile(archive)){
      JSONObject m=manifest(z);layout(z,m);
      if(!offer.version.equals(m.getString("version")))throw new IOException("version");
      // Both SQLite files must match the manifest before a generation is eligible.
      for(String name:new String[]{POI,HOUSE}){
        ZipEntry e=z.getEntry(name);File f=new File(dir,name);long total=0;
        byte[] b=new byte[131072];
        try(InputStream in=z.getInputStream(e);FileOutputStream out=new FileOutputStream(f)){
          int n;while((n=in.read(b))!=-1){total+=n;if(total>e.getSize())throw new IOException("size");out.write(b,0,n);}
          out.getFD().sync();
        }
        if(total!=e.getSize()||!sha(f).equals(m.getJSONObject("databases").getJSONObject(name).getString("sha256")))
          throw new IOException("database hash");
      }
    }
  }
  InputStream openTile(String name)throws IOException{
    if(!tile(name))throw new FileNotFoundException();
    ZipEntry e=zip.getEntry(name);
    if(e==null)throw new FileNotFoundException(name); // No stale geometry from another generation.
    return zip.getInputStream(e);
  }
  @Override public void close()throws IOException{zip.close();}
}
