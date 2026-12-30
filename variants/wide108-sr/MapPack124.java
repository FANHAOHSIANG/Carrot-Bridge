package com.navipilot.obf;

import java.io.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.*;
import org.json.*;

/** Display and lookup data only. A published map generation is immutable. */
final class MapPack124 implements Closeable {
  static final String TAG="sr-tw-map-data";
  static final String PREFIX="taiwan-sr-map-v2-";
  static final long MAX_ZIP=650000000L, MAX_DB=240000000L;
  static final String POI="tw104.db", HOUSE="houses116.db";
  final File dir;
  final ZipFile zip;
  final String version, roadsBuilt, placesBuilt, tunnelJson;
  final int tunnelCount;
  private MapPack124(File dir,ZipFile zip,JSONObject m)throws Exception{
    this.dir=dir;this.zip=zip;version=m.getString("version");
    roadsBuilt=m.getString("roadsBuilt");placesBuilt=m.getString("placesBuilt");
    tunnelJson=tunnels(zip,m);
    tunnelCount=tunnelJson.isEmpty()?0:m.getJSONObject("tunnels").getInt("segments");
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
    if((m.getInt("schema")!=1&&m.getInt("schema")!=2)||!"taiwan".equals(m.getString("country"))||!version(m.getString("version"))||
       !date(m.getString("roadsBuilt"))||!date(m.getString("placesBuilt"))||
       m.getString("roadsBuilt").compareTo("2026-12-26")<0||m.getString("placesBuilt").compareTo("2026-12-25")<0)
      throw new IOException("format");
    return m;
  }
  private static void point(JSONArray p)throws Exception{
    if(p.length()!=2||!(p.get(0) instanceof Number)||!(p.get(1) instanceof Number)||
       !(p.getDouble(0)>=118&&p.getDouble(0)<=123&&p.getDouble(1)>=21&&p.getDouble(1)<=27))throw new IOException("coordinates");
  }
  private static String tunnels(ZipFile z,JSONObject m)throws Exception{
    if(m.getInt("schema")==1)return "";
    JSONObject t=m.getJSONObject("tunnels");
    byte[] data=bounded(z.getInputStream(entry(z,"tunnels.json",4000000)),4000000);
    if(t.getInt("bytes")!=data.length||!t.getString("built").equals(m.getString("roadsBuilt"))||
      !t.getString("source").matches("[a-f0-9]{64}")||!t.getString("source").equals(m.getString("osmSha256"))||
      !t.getString("sha256").equals(hex(MessageDigest.getInstance("SHA-256").digest(data))))throw new IOException("tunnel integrity");
    String raw=new String(data,"UTF-8");JSONObject g=new JSONObject(raw);
    JSONArray roads=g.getJSONArray("roads"),exits=g.getJSONArray("exits");
    if(roads.length()!=t.getInt("segments")||roads.length()<1||roads.length()>15000||exits.length()>5000)throw new IOException("coverage");
    int total=0;
    for(int i=0;i<roads.length();i++){
      JSONArray r=roads.getJSONArray(i),p=r.getJSONArray(1);
      if(r.length()!=2||!(r.get(0) instanceof Number)||!(r.getDouble(0)==0||r.getDouble(0)==1)||
         p.length()<2||p.length()>4096||(total+=p.length())>125000)throw new IOException("tunnel shape");
      for(int j=0;j<p.length();j++){
        JSONArray v=p.getJSONArray(j);point(v);
        if(j>0){JSONArray prev=p.getJSONArray(j-1);
          if(Math.hypot(v.getDouble(0)-prev.getDouble(0),v.getDouble(1)-prev.getDouble(1))>.1)throw new IOException("segment length");}
      }
    }
    for(int i=0;i<exits.length();i++)point(exits.getJSONArray(i));
    return g.toString();
  }
  private static void layout(ZipFile z,JSONObject m)throws Exception{
    Set<String> names=new HashSet<>();int count=0;
    Enumeration<? extends ZipEntry> entries=z.entries();
    while(entries.hasMoreElements()){
      ZipEntry e=entries.nextElement();String name=e.getName();
      if(!names.add(name)||names.size()>16000)throw new IOException("entries");
      if(tile(name)){entry(z,name,3200000);count++;}
      else if(name.equals(POI)||name.equals(HOUSE))entry(z,name,MAX_DB);
      else if(name.equals("tunnels.json")&&m.getInt("schema")==2)entry(z,name,4000000);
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
      if(offer.url.contains("/"+PREFIX)&&m.getInt("schema")!=2)throw new IOException("tunnels missing");
      tunnels(z,m);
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
