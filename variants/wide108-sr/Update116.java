package com.navipilot.obf;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.Context;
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

/** Automatic checks, manual signed SR installs only. Never accept a URI or a package from the page. */
final class Update116 {
  static final String REPO="FANHAOHSIANG/Carrot-Bridge";
  static final String PACKAGE="com.jixiexiaoge.drivingassist.srtw";
  static final String PIN="f98ebf831b2e746d4ca20d911abcca85228f5c11116c394145c7e87b7c97e7cb";
  static final int BASE=26122700;
  private final Activity host;
  private final WebView web;
  private final AtomicBoolean busy=new AtomicBoolean();
  private volatile Offer offer;
  private volatile Pending ready;
  private static final class Pending {
    final Offer offer;
    final Uri uri;
    final long verifiedAt=SystemClock.elapsedRealtime();
    Pending(Offer offer,Uri uri){this.offer=offer;this.uri=uri;}
  }
  Update116(Activity a,WebView w){
    host=a;web=w;UpdateJob116.configure(a,UpdateJob116.enabled(a));
  }
  void auto(boolean enabled){
    UpdateJob116.configure(host,enabled);
    if(!enabled)offer=null;
  }
  // The WebView calls this on entry, resume and occasionally while visible.
  void refresh(){
    if(!UpdateJob116.enabled(host)||!busy.compareAndSet(false,true))return;
    new Thread(()->{
      try{
        Offer found=UpdateJob116.poll(host,installed(host),true);
        if(!UpdateJob116.enabled(host))return;
        offer=found;
        int v=found==null?0:found.version;
        String detail=found==null?"":found.label();
        web.post(()->{
          if(!host.isDestroyed()&&web.isAttachedToWindow()&&UpdateJob116.enabled(host))
            web.evaluateJavascript("window.srOffer116?.("+v+","+JSONObject.quote(detail)+")",null);
        });
      }catch(Exception ignored){ /* Do not interrupt driving for network failures. */ }
      finally{busy.set(false);}
    },"sr-auto-check").start();
  }

  static final class Offer {
    final int version;
    final long size;
    final String url,hash;
    final boolean preview;
    Offer(int n,long bytes,String link,String digest,boolean test){version=n;size=bytes;url=link;hash=digest;preview=test;}
    String label(){return (preview?"測試版":"正式版")+" · "+((size+999999)/1000000)+" MB";}
  }
  static String link(int v){
    return "https://github.com/"+REPO+"/releases/download/carrot-bridge-sr-tw-v"+v+"/Carrot-Bridge-wide"+v+"-SR-TW.apk";
  }
  static Offer cached(int v,long bytes,String digest,boolean test,int installed){
    if(v<=installed||v<116||v>999||bytes<=0||bytes>=650000000L||digest==null||!digest.matches("[0-9a-f]{64}"))return null;
    return new Offer(v,bytes,link(v),digest,test);
  }

  static Offer select(JSONArray releases,int installed)throws Exception{
    Offer best=null;
    for(int i=0;i<releases.length();i++){
      JSONObject release=releases.getJSONObject(i);
      String tag=release.optString("tag_name");
      if(release.optBoolean("draft",true)||!tag.matches("carrot-bridge-sr-tw-v[1-9][0-9]{2}"))continue;
      int v=Integer.parseInt(tag.substring(tag.lastIndexOf('v')+1));
      if(v<116||v<=installed||best!=null&&best.version>=v)continue;
      String filename="Carrot-Bridge-wide"+v+"-SR-TW.apk";
      String link=link(v);
      JSONArray assets=release.getJSONArray("assets");
      for(int j=0;j<assets.length();j++){
        JSONObject a=assets.getJSONObject(j);
        String digest=a.optString("digest");long bytes=a.optLong("size");
        if(filename.equals(a.optString("name"))&&link.equals(a.optString("browser_download_url"))
            &&"uploaded".equals(a.optString("state"))&&digest.matches("sha256:[0-9a-f]{64}")
            &&bytes>0&&bytes<650000000L)best=new Offer(v,bytes,link,digest.substring(7),release.optBoolean("prerelease",true));
      }
    }
    return best;
  }

  static Offer check(int version)throws Exception{
    HttpsURLConnection c=(HttpsURLConnection)URI.create("https://api.github.com/repos/"+REPO+"/releases?per_page=100").toURL().openConnection();
    c.setUseCaches(false);c.setInstanceFollowRedirects(false);c.setConnectTimeout(8000);c.setReadTimeout(12000);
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
  static int installed(Context c)throws Exception{
    PackageInfo app=c.getPackageManager().getPackageInfo(c.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(!signed(app)||app.getLongVersionCode()<BASE+116||app.getLongVersionCode()>BASE+999)throw new SecurityException();
    return (int)(app.getLongVersionCode()-BASE);
  }
  // Byte counts are informational only. The release size remains authoritative
  // when DownloadManager has no Content-Length or reports an unexpected size.
  static String progressScript(Offer candidate,String phase,long bytes){
    long done=Math.max(0L,Math.min(bytes,candidate.size));
    return "window.srAppProgress125?.("+candidate.version+","+JSONObject.quote(phase)+","+done+","+candidate.size+")";
  }
  private void progress(Offer candidate,String phase,long bytes){
    String js=progressScript(candidate,phase,bytes);
    web.post(()->{
      if(!host.isDestroyed()&&web.isAttachedToWindow())web.evaluateJavascript(js,null);
    });
  }
  private void verify(File file,Offer candidate)throws Exception{
    if(!file.isFile()||file.length()!=candidate.size)throw new SecurityException();
    progress(candidate,"verify",candidate.size);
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
    progress(candidate,"queued",0);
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
          int column=cur.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR);
          long bytes=column<0||cur.isNull(column)?0L:cur.getLong(column);
          if(state==DownloadManager.STATUS_RUNNING)progress(candidate,"download",bytes);
          else if(state==DownloadManager.STATUS_PAUSED)progress(candidate,"paused",bytes);
          else if(state==DownloadManager.STATUS_PENDING)progress(candidate,"queued",bytes);
        }
      }
      throw new IOException();
    }catch(Exception ex){dm.remove(id);throw ex;}
  }
  private void result(String message,int v){
    web.post(()->{if(!host.isDestroyed())web.evaluateJavascript("window.updateStatus116("+JSONObject.quote(message)+","+v+")",null);});
  }
  // SrTw displays the WebView in a Dialog. The Activity's own window loses
  // focus precisely when that dialog becomes the active input window.
  static boolean foreground(Activity host,WebView web){
    return !host.isDestroyed()&&!host.isFinishing()&&web.isAttachedToWindow()
      &&web.isShown()&&web.getWindowVisibility()==android.view.View.VISIBLE&&web.hasWindowFocus();
  }
  void prepareInstall(Offer candidate)throws Exception{
    Pending confirmed=new Pending(candidate,download(candidate));
    ready=confirmed;
    progress(candidate,"install",candidate.size);
    web.post(()->{
      if(ready==confirmed&&!host.isDestroyed())web.evaluateJavascript("window.installReady116()",null);
    });
  }
  void start(int v){
    if(!busy.compareAndSet(false,true)){result("正在檢查版本，請稍候再試。",0);return;}
    new Thread(()->{
      try{
        ready=null;
        int installed=installed(host);
        if(v==0){
          offer=UpdateJob116.poll(host,installed,false);
          if(offer==null)result("目前未找到較新的 SR 台灣版",0);
          else result("有新版 SR"+offer.version+" · "+offer.label()+"，更新會保留原有設定。",offer.version);
          return;
        }
        Offer x=offer;offer=null;
        if(x==null||x.version!=v||v<=installed)throw new SecurityException();
        if(!host.getPackageManager().canRequestPackageInstalls()){
          offer=x;
          host.runOnUiThread(()->{
            if(!foreground(host,web)){result("請回到 SR 更新畫面，再按一次更新以確認安裝權限。",v);return;}
            try{host.startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+PACKAGE)));}
            catch(RuntimeException ignored){}
            result("請確認系統允許安裝此來源，回來後再點一次更新。",v);
          });
          return;
        }
        // Recheck before downloading. A withdrawn or replaced release needs a fresh decision.
        Offer latest=UpdateJob116.poll(host,installed,false);
        if(latest==null||latest.version!=v||!latest.hash.equals(x.hash)||latest.size!=x.size){
          offer=latest;
          result(latest==null?"此版本已撤回，已停止更新。":"版本資料已變更，請重新確認 SR"+latest.version+" · "+latest.label(),latest==null?0:latest.version);
          return;
        }
        prepareInstall(x);
      }catch(SecurityException e){result("版本、套件、檔案或 SR116 系列簽章驗證不符，已停止。",0);}
       catch(Exception e){result("無法完成更新，請檢查網路、下載管理員與儲存空間。",0);}
       finally{busy.set(false);}
    },"sr-update-check").start();
  }

  void install(){
    host.runOnUiThread(()->{
      Pending p=ready;ready=null;
      if(p==null){result("沒有待安裝的更新，請重新檢查版本。",0);return;}
      boolean expired=SystemClock.elapsedRealtime()-p.verifiedAt>15000;
      if(expired||!foreground(host,web)){
        // Restore only the offer. A new tap must recheck the release and APK.
        offer=p.offer;
        result(expired?"安裝確認已逾時，請再按更新重新驗證。":
          "已驗證下載檔。請回到 SR 畫面，關閉遮住畫面的視窗後再按更新。",p.offer.version);
        return;
      }
      try{
        host.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(p.uri,"application/vnd.android.package-archive")
          .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        result("已交由 Android 確認安裝，若取消則繼續沿用舊版。",0);
      }catch(RuntimeException ex){result("車機未開放系統安裝程式。",0);}
    });
  }
}
