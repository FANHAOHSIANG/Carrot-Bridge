package com.navipilot.obf;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.os.SystemClock;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/** Manual, signed SR updates only. Never accept a URI or a package from the page. */
final class Update116 {
  static final String REPO="FANHAOHSIANG/Carrot-Bridge";
  static final String PACKAGE="com.jixiexiaoge.drivingassist.sr96";
  static final String PIN="185631bbd55754c7448c5bb748d4a4ba0d1170cc556ff3d7b0e730696638e929";
  static final int BASE=26122700;
  private final Activity host;
  private final WebView web;
  private final AtomicBoolean busy=new AtomicBoolean();
  private volatile Offer offer;
  private volatile Uri ready;
  private volatile long readyAt;
  Update116(Activity a,WebView w){host=a;web=w;}

  static final class Offer {
    final int version;
    final long size;
    final String url,hash;
    Offer(int n,long bytes,String link,String digest){version=n;size=bytes;url=link;hash=digest;}
  }

  static Offer select(JSONArray releases,int installed)throws Exception{
    Offer best=null;
    for(int i=0;i<releases.length();i++){
      JSONObject release=releases.getJSONObject(i);
      String tag=release.optString("tag_name");
      if(release.optBoolean("draft",true)||!tag.matches("carrot-bridge-sr-tw-v[1-9][0-9]{2,4}"))continue;
      int v=Integer.parseInt(tag.substring(tag.lastIndexOf('v')+1));
      if(v<=installed||best!=null&&best.version>=v)continue;
      String filename="Carrot-Bridge-wide"+v+"-SR-TW.apk";
      String link="https://github.com/"+REPO+"/releases/download/"+tag+"/"+filename;
      JSONArray assets=release.getJSONArray("assets");
      for(int j=0;j<assets.length();j++){
        JSONObject a=assets.getJSONObject(j);
        String digest=a.optString("digest");long bytes=a.optLong("size");
        if(filename.equals(a.optString("name"))&&link.equals(a.optString("browser_download_url"))
            &&"uploaded".equals(a.optString("state"))&&digest.matches("sha256:[0-9a-f]{64}")
            &&bytes>0&&bytes<650000000L)best=new Offer(v,bytes,link,digest.substring(7));
      }
    }
    return best;
  }

  private Offer check(int version)throws Exception{
    HttpsURLConnection c=(HttpsURLConnection)URI.create("https://api.github.com/repos/"+REPO+"/releases?per_page=100").toURL().openConnection();
    c.setInstanceFollowRedirects(false);c.setConnectTimeout(8000);c.setReadTimeout(12000);
    c.setRequestProperty("User-Agent","Carrot-Bridge-SR");
    try{
      if(c.getResponseCode()!=200)throw new IOException();
      try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
        byte[] buf=new byte[16384];int n;
        while((n=in.read(buf))!=-1){
          if(out.size()+n>4000000)throw new IOException();
          out.write(buf,0,n);
        }
        return select(new JSONArray(out.toString("UTF-8")),version);
      }
    }finally{c.disconnect();}
  }
  private static String hex(byte[] bytes){
    StringBuilder s=new StringBuilder();
    for(byte b:bytes)s.append(String.format(Locale.US,"%02x",b&255));
    return s.toString();
  }
  private static boolean signed(PackageInfo info)throws Exception{
    if(info==null||!PACKAGE.equals(info.packageName)||info.signingInfo==null)return false;
    android.content.pm.Signature[] cert=info.signingInfo.getApkContentsSigners();
    return cert.length==1&&PIN.equals(hex(MessageDigest.getInstance("SHA-256").digest(cert[0].toByteArray())));
  }
  private void verify(File file,Offer candidate)throws Exception{
    if(!file.isFile()||file.length()!=candidate.size)throw new SecurityException();
    MessageDigest md=MessageDigest.getInstance("SHA-256");
    try(InputStream in=new FileInputStream(file)){
      byte[] buf=new byte[131072];int n;
      while((n=in.read(buf))!=-1)md.update(buf,0,n);
    }
    if(!candidate.hash.equals(hex(md.digest())))throw new SecurityException();
    PackageInfo pkg=host.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(!signed(pkg)||pkg.getLongVersionCode()!=BASE+candidate.version)throw new SecurityException();
  }
  private Uri download(Offer candidate)throws Exception{
    String dir=Environment.DIRECTORY_DOWNLOADS;
    File root=host.getExternalFilesDir(dir);
    if(root==null)throw new IOException();
    DownloadManager dm=host.getSystemService(DownloadManager.class);
    String name="sr-update-"+candidate.version+".apk";
    File file=new File(root,name);
    android.content.SharedPreferences prefs=host.getSharedPreferences("srUpdates",0);
    long prior=prefs.getLong("last",-1);
    if(prior>=0){
      if(file.isFile()&&prefs.getInt("version",0)==candidate.version){
        Uri cached=dm.getUriForDownloadedFile(prior);
        if(cached!=null&&"content".equals(cached.getScheme())){
          try{verify(file,candidate);return cached;}
          catch(SecurityException|IOException invalid){ /* Discard and verify a fresh download. */ }
        }
      }
      dm.remove(prior);
    }
    if(file.exists()&&!file.delete())throw new IOException();
    if(root.getUsableSpace()<2*candidate.size)throw new IOException();
    long id=dm.enqueue(new DownloadManager.Request(Uri.parse(candidate.url))
      .setDestinationInExternalFilesDir(host,dir,name).setTitle("Carrot Bridge SR"+candidate.version)
      .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE));
    prefs.edit().putLong("last",id).putInt("version",candidate.version).apply();
    long deadline=SystemClock.elapsedRealtime()+1800000;
    try{
      while(!host.isDestroyed()&&SystemClock.elapsedRealtime()<deadline){
        Thread.sleep(1000);
        try(Cursor cur=dm.query(new DownloadManager.Query().setFilterById(id))){
          if(cur==null||!cur.moveToFirst())throw new IOException();
          int state=cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
          if(state==DownloadManager.STATUS_FAILED)throw new IOException();
          if(state==DownloadManager.STATUS_SUCCESSFUL){
            verify(file,candidate);
            Uri uri=dm.getUriForDownloadedFile(id);
            if(uri==null||!"content".equals(uri.getScheme()))throw new IOException();
            return uri;
          }
        }
      }
      throw new IOException();
    }catch(Exception ex){dm.remove(id);throw ex;}
  }
  private void result(String message,int v){
    web.post(()->{if(!host.isDestroyed())web.evaluateJavascript("window.updateStatus116("+JSONObject.quote(message)+","+v+")",null);});
  }
  void start(int v){
    if(!busy.compareAndSet(false,true))return;
    new Thread(()->{
      try{
        ready=null;
        PackageInfo current=host.getPackageManager().getPackageInfo(host.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
        if(!signed(current))throw new SecurityException();
        int installed=(int)current.getLongVersionCode()-BASE;
        if(v==0){
          offer=check(installed);
          if(offer==null)result("目前未找到較新的 SR 台灣版",0);
          else result("有新版 SR"+offer.version+" · "+((offer.size+999999)/1000000)+" MB，包含測試發行版。安裝前需由你確認。",offer.version);
          return;
        }
        Offer x=offer;offer=null;
        if(x==null||x.version!=v||v<=installed)throw new SecurityException();
        if(!host.getPackageManager().canRequestPackageInstalls()){
          offer=x;
          host.runOnUiThread(()->{
            try{host.startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+PACKAGE)));}
            catch(RuntimeException ignored){}
            result("請確認系統允許安裝此來源，回來後再點一次更新。",v);
          });
          return;
        }
        readyAt=0;ready=download(x);readyAt=SystemClock.elapsedRealtime();
        web.post(()->{if(!host.isDestroyed())web.evaluateJavascript("window.installReady116()",null);});
      }catch(SecurityException e){result("版本、套件、檔案或 SR115 簽章驗證不符，已停止。",0);}
       catch(Exception e){result("無法完成更新，請檢查網路、下載管理員與儲存空間。",0);}
       finally{busy.set(false);}
    },"sr-update-check").start();
  }

  void install(){
    host.runOnUiThread(()->{
      Uri uri=ready;ready=null;
      if(uri==null||!web.isShown()||!host.hasWindowFocus()||SystemClock.elapsedRealtime()-readyAt>15000){
        result("請停車並保持更新面板開啟，再試一次。",0);return;
      }
      try{
        host.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive")
          .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        result("已交由 Android 確認安裝，若取消則繼續沿用舊版。",0);
      }catch(RuntimeException ex){result("車機未開放系統安裝程式。",0);}
    });
  }
}
