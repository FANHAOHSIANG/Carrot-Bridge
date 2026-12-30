package com.navipilot.obf;

import android.app.Activity;
import android.content.res.AssetManager;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.webkit.WebView;
import android.util.AtomicFile;
import java.io.*;
import java.net.URI;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** SR drawing and address indexes. Never installs APKs or sends data to C4. */
final class MapUpdate124 {
  private static final String REPO=Update116.REPO;
  private static final AtomicBoolean busy=new AtomicBoolean();
  private static File root;
  private static volatile MapPack124 active;
  private static boolean initialized;
  private final Activity host;private final WebView web;
  private volatile MapPack124.Offer offer;
  private volatile File staged;
  MapUpdate124(Activity a,WebView w){host=a;web=w;init(a);}
  private static AtomicFile pointer(){return new AtomicFile(new File(root,"current"));}
  private static String[] selection(){
    try{
      String[] s=new String(pointer().readFully(),"US-ASCII").split("\n",-1);
      if(s.length==2&&(s[0].isEmpty()||MapPack124.version(s[0]))&&(s[1].isEmpty()||MapPack124.version(s[1])))return s;
    }catch(Exception ignored){}
    return new String[]{"",""};
  }
  private static String selected(){return selection()[0];}
  private static synchronized void init(Activity a){
    if(initialized)return;
    root=new File(a.getNoBackupFilesDir(),"sr-map124");
    root.mkdirs();initialized=true;
    String[] versions=selection();String v=versions[0],previous=versions[1];
    if(!v.isEmpty()){
      try{active=MapPack124.load(new File(root,v));}
      catch(Exception ignored){if(!previous.isEmpty())try{active=MapPack124.load(new File(root,previous));}catch(Exception ignored2){}}
    }
    // Remove abandoned staging only on a fresh process. Keep the active and
    // selected generations untouched for the lifetime of every reader.
    File[] files=root.listFiles();
    if(files!=null)for(File f:files)if(f.isDirectory()&&
      (f.getName().equals("staging")||MapPack124.version(f.getName())&&!f.getName().equals(v)&&!f.getName().equals(previous)))remove(f);
  }
  static InputStream openTile(AssetManager a,String name)throws IOException{
    MapPack124 pack=active;
    return pack==null?a.open(name):pack.openTile(name);
  }
  static String tunnelData(){
    MapPack124 pack=active;
    return pack==null?"":pack.tunnelJson;
  }
  static File database(String name){
    MapPack124 pack=active;
    return pack!=null&&(MapPack124.POI.equals(name)||MapPack124.HOUSE.equals(name))?new File(pack.dir,name):null;
  }
  String status(){
    String next=selected();
    String v=active==null?"":active.version;
    if(!next.equals(v)){
      if(next.isEmpty())return "已選內建圖資，重新啟動 App 後生效";
      try(MapPack124 p=MapPack124.load(new File(root,next))){
        return "已下載 "+p.version+"，重新啟動 App 後生效";
      }catch(Exception ex){return "下載圖資不完整，目前使用"+(active==null?"內建圖資":"上一版 "+active.version);}
    }
    return active==null?"內建圖資 · 道路、車道、隧道與門牌":
      "SR 圖資 "+active.version+"　OSM "+active.roadsBuilt+"　門牌 "+active.placesBuilt+(active.tunnelCount>0?"　隧道 "+active.tunnelCount+" 段":"　隧道使用內建版");
  }
  private static void remove(File f){
    File[] children=f.listFiles();if(children!=null)for(File k:children)remove(k);f.delete();
  }
  private void result(String phase,String msg){result(phase,msg,0,0);}
  private void result(String phase,String msg,long done,long total){
    web.post(()->{if(!host.isDestroyed()&&web.isAttachedToWindow())
      web.evaluateJavascript("window.srMapStatus124?.("+JSONObject.quote(phase)+","+JSONObject.quote(msg)+","+done+","+total+")",null);});
  }
  private static HttpsURLConnection connect(String url)throws Exception{
    HttpsURLConnection c=(HttpsURLConnection)URI.create(url).toURL().openConnection();
    c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(20000);c.setUseCaches(false);
    c.setRequestProperty("User-Agent","Carrot-Bridge-SR-map");return c;
  }
  private static MapPack124.Offer check(String installed)throws Exception{
    HttpsURLConnection c=connect("https://api.github.com/repos/"+REPO+"/releases/tags/"+MapPack124.TAG);
    try{
      if(c.getResponseCode()==404)return null;
      if(c.getResponseCode()!=200)throw new IOException("release");
      return MapPack124.select(new JSONObject(new String(MapPack124.bounded(c.getInputStream(),4000000),"UTF-8")),REPO,installed);
    }finally{c.disconnect();}
  }
  private static boolean trusted(URI u){
    String h=u.getHost();
    return "https".equals(u.getScheme())&&u.getUserInfo()==null&&u.getPort()==-1&&
      ("github.com".equals(h)||"release-assets.githubusercontent.com".equals(h)||"objects.githubusercontent.com".equals(h));
  }
  private void download(MapPack124.Offer o,File f)throws Exception{
    URI url=URI.create(o.url);
    for(int hop=0;hop<5;hop++){
      if(!trusted(url))throw new IOException("redirect");
      HttpsURLConnection c=connect(url.toString());
      try{
        int code=c.getResponseCode();
        if(code==301||code==302||code==303||code==307||code==308){url=url.resolve(c.getHeaderField("Location"));continue;}
        if(code!=200)throw new IOException("download");
        long total=0,last=0;byte[] buf=new byte[131072];
        try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(f)){
          int n;while((n=in.read(buf))!=-1){
            if(host.isDestroyed())throw new IOException("closed");
            total+=n;if(total>o.size)throw new IOException("size");out.write(buf,0,n);
            if(total==o.size||total-last>=Math.max(500000L,o.size/100)){last=total;result("progress","下載 SR 圖資…",total,o.size);}
          }
          out.getFD().sync();
        }
        if(total!=o.size)throw new IOException("incomplete");
        return;
      }finally{c.disconnect();}
    }
    throw new IOException("redirect");
  }
  private static void validateDb(File dir,String name,String table,String cols)throws Exception{
    try(SQLiteDatabase db=SQLiteDatabase.openDatabase(new File(dir,name).getPath(),null,SQLiteDatabase.OPEN_READONLY);
        Cursor quick=db.rawQuery("PRAGMA quick_check",null);
        Cursor row=db.rawQuery("SELECT "+cols+" FROM "+table+" LIMIT 1",null)){
      if(!quick.moveToFirst()||!"ok".equals(quick.getString(0))||!row.moveToFirst())throw new IOException("index");
    }
  }
  void request(boolean confirmed){
    host.runOnUiThread(()->{
      if(!Update116.foreground(host,web)||!busy.compareAndSet(false,true)){
        result("idle","請回到 SR 更新畫面，或等待另一項 SR 圖資更新完成");return;
      }
      if(!confirmed)offer=null;
      new Thread(()->{
        File work=new File(root,"staging");
        boolean ready=false;
        try{
          String latest=selected();
          // Allow a corrupt selected generation to be downloaded again.
          if(!latest.isEmpty())try(MapPack124 ignored=MapPack124.load(new File(root,latest))){}catch(Exception e){latest="";}
          if(active!=null&&active.version.compareTo(latest)>0)latest=active.version;
          MapPack124.Offer o=check(latest);
          if(o==null){offer=null;result("idle","目前沒有較新的 SR 圖資。"+status());return;}
          if(!confirmed||offer==null||!o.version.equals(offer.version)||!o.hash.equals(offer.hash)){
            offer=o;result("offer",o.version+" · "+((o.size+999999)/1000000)+" MB，確認後下載");return;
          }
          offer=null;
          if(root.getUsableSpace()<o.size+2*MapPack124.MAX_DB+32000000L)throw new IOException("space");
          remove(work);if(!work.mkdir())throw new IOException("staging");
          result("progress","正在下載 SR 圖資…");download(o,new File(work,"map.zip"));
          result("progress","核對 SHA-256、隧道與搜尋索引…");
          MapPack124.stage(work,o);
          validateDb(work,MapPack124.POI,"poi","name,addr,lat,lon,q,kind");
          validateDb(work,MapPack124.HOUSE,"house","road,area,name,lat,lon,numbers");
          File finalDir=new File(root,o.version);
          if(finalDir.exists()){
            if(active!=null&&active.dir.equals(finalDir))throw new IOException("active");
            // A never-active generation can be replaced after its new copy is validated.
            remove(finalDir);
          }
          if(!work.renameTo(finalDir))throw new IOException("rename");
          try(MapPack124 candidate=MapPack124.load(finalDir)){
            if(active!=null&&(candidate.roadsBuilt.compareTo(active.roadsBuilt)<0||
                 candidate.placesBuilt.compareTo(active.placesBuilt)<0))throw new IOException("older sources");
            String persisted=selected();
            if(!persisted.isEmpty()&&!persisted.equals(candidate.version)){
              MapPack124 prior=null;try{prior=MapPack124.load(new File(root,persisted));}catch(Exception ignored){}
              if(prior!=null)try(MapPack124 p=prior){
                if(candidate.roadsBuilt.compareTo(p.roadsBuilt)<0||candidate.placesBuilt.compareTo(p.placesBuilt)<0)
                  throw new IOException("older sources");
              }
            }
          }
          staged=finalDir;ready=true;
          // Recheck park state by JS. If the view closes or no callback arrives,
          // the request expires without altering the selected generation.
          host.runOnUiThread(()->{
            if(!Update116.foreground(host,web)){confirm(false);return;}
            result("ready","下載與核對完成");
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(()->{
              if(staged==finalDir)confirm(false);
            },30000);
          });
        }catch(Exception ex){remove(work);result("idle","SR 圖資更新失敗，保留原有資料");}
        finally{if(!ready)busy.set(false);}
      },"sr-map-download").start();
    });
  }
  void confirm(boolean allow){
    host.runOnUiThread(()->{
      File f=staged;staged=null;if(f==null)return;
      try{
        if(!allow||!Update116.foreground(host,web)){result("idle","尚未啟用新圖資，請停妥後再更新");return;}
        writePointer(f.getName());
        result("idle","SR 圖資已更新，請關閉並重新開啟 App。"+status());
      }catch(Exception ex){result("idle","無法啟用圖資，保留原有資料");}
      finally{busy.set(false);}
    });
  }
  private static void writePointer(String s)throws Exception{
    AtomicFile af=pointer();FileOutputStream out=null;
    try{out=af.startWrite();out.write((s+"\n"+(active==null?"":active.version)).getBytes("US-ASCII"));af.finishWrite(out);}
    catch(Exception e){if(out!=null)af.failWrite(out);throw e;}
  }
  void restore(){
    host.runOnUiThread(()->{
      if(!Update116.foreground(host,web)||!busy.compareAndSet(false,true)){
        result("idle","請回到 SR 更新畫面，或等待另一項 SR 圖資更新完成");return;
      }
      try{offer=null;writePointer("");result("idle","已選內建圖資，重新啟動 App 後生效");}
      catch(Exception e){result("idle","無法切回內建圖資");}finally{busy.set(false);}
    });
  }
}
