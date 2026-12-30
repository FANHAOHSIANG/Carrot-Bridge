package com.navipilot.obf;
import java.io.*;
import java.nio.file.*;
import java.util.zip.*;
import org.json.*;

final class MapPackTest124{
  private static final String REPO="FANHAOHSIANG/Carrot-Bridge", V="2026123001";
  static void require(boolean ok){if(!ok)throw new AssertionError();}
  static void put(ZipOutputStream z,String name,byte[] data)throws Exception{
    z.putNextEntry(new ZipEntry(name));z.write(data);z.closeEntry();
  }
  static JSONObject asset(String v,String digest)throws Exception{
    String name=MapPack124.PREFIX+v+".zip";
    return new JSONObject().put("name",name).put("size",100).put("state","uploaded").put("digest","sha256:"+digest)
      .put("browser_download_url","https://github.com/"+REPO+"/releases/download/"+MapPack124.TAG+"/"+name);
  }
  static MapPack124.Offer offer(File f,String v)throws Exception{return new MapPack124.Offer(v,MapPack124.sha(f),"",f.length());}
  static void fixture(File dir,boolean traversal,boolean wrongCount)throws Exception{
    byte[] db="SQLite test bytes".getBytes("UTF-8");File f=new File(dir,"db-ref");
    Files.write(f.toPath(),db);
    JSONObject manifest=new JSONObject().put("schema",1).put("country","taiwan").put("version",V)
      .put("roadsBuilt","2026-12-29").put("placesBuilt","2026-12-25").put("tiles",wrongCount?5001:5000);
    JSONObject entry=new JSONObject().put("bytes",db.length).put("sha256",MapPack124.sha(f));
    manifest.put("databases",new JSONObject().put(MapPack124.POI,entry).put(MapPack124.HOUSE,entry));
    try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(new File(dir,"map.zip")))){
      put(z,"manifest.json",manifest.toString().getBytes("UTF-8"));
      put(z,MapPack124.POI,db);put(z,MapPack124.HOUSE,db);
      for(int i=0;i<5000;i++)put(z,"tw_hcop/"+(5900+i/100)+"_"+(1100+i%100)+".json.gz",new byte[]{1,2,3});
      if(traversal)put(z,"../bad",new byte[]{1});
    }
    f.delete();
  }
  interface Check{void run()throws Exception;}
  static void fails(Check c)throws Exception{try{c.run();}catch(IOException expected){return;}throw new AssertionError("accepted bad data");}
  static void remove(File f){File[] arr=f.listFiles();if(arr!=null)for(File a:arr)remove(a);f.delete();}
  public static void main(String[] args)throws Exception{
    String hash=new String(new char[64]).replace('\0','a');
    JSONObject release=new JSONObject().put("tag_name",MapPack124.TAG).put("draft",false)
      .put("assets",new JSONArray().put(asset("2026122901",hash)).put(asset(V,hash)).put(asset("2026129901",hash))
      .put(asset("2026123002",hash).put("browser_download_url","https://example.org/evil.zip")));
    require(V.equals(MapPack124.select(release,REPO,"").version));
    require(MapPack124.select(release,REPO,V)==null);
    require(MapPack124.select(release.put("draft",true),REPO,"")==null);
    require(!MapPack124.tile("tw_hcop/../123.json.gz")&&!MapPack124.version("2026023001"));
    File temp=Files.createTempDirectory("sr-pack-test").toFile();
    try{
      File dir=new File(temp,V);require(dir.mkdir());
      fixture(dir,false,false);File zip=new File(dir,"map.zip");
      fails(()->MapPack124.stage(dir,new MapPack124.Offer(V,hash,"",zip.length())));
      require(!new File(dir,MapPack124.POI).exists());
      MapPack124.stage(dir,offer(zip,V));
      try(MapPack124 p=MapPack124.load(dir)){
        require(p.version.equals(V)&&p.openTile("tw_hcop/5900_1100.json.gz").read()==1);
        fails(()->p.openTile("tw_hcop/6100_1200.json.gz"));
      }
      remove(dir);require(dir.mkdir());fixture(dir,true,false);fails(()->MapPack124.stage(dir,offer(zip,V)));
      remove(dir);require(dir.mkdir());fixture(dir,false,true);fails(()->MapPack124.stage(dir,offer(zip,V)));
      if(args.length==1){
        File input=new File(args[0]);String name=input.getName();
        String v=name.substring(MapPack124.PREFIX.length(),name.length()-4);
        require(MapPack124.version(v));
        remove(dir);File realDir=new File(temp,v);require(realDir.mkdir());File real=new File(realDir,"map.zip");
        Files.copy(input.toPath(),real.toPath());
        MapPack124.stage(realDir,offer(real,v));try(MapPack124 p=MapPack124.load(realDir)){require(p.version.equals(v));}
      }
    }finally{remove(temp);}
    System.out.println("PASS map release filtering, monotonic version, SHA-256, staging, coverage, traversal, tile lookup"+(args.length==1?", real data":""));
  }
}
