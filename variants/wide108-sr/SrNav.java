package com.navipilot.obf;
import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.Uri;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.text.Normalizer;
import java.util.Locale;

public final class SrNav {
  private final Activity host;
  private final Scenery125 surround125=new Scenery125();
  private final java.util.concurrent.ThreadPoolExecutor worker125=Maps116.resolver();
  @JavascriptInterface public void scenery125(int id,double lon,double lat){
    if(!(lon>=118&&lon<123&&lat>=21&&lat<27))return;
    worker125.execute(()->{
      String items="[]";
      try(android.content.res.AssetFileDescriptor fd=host.getAssets().openFd("scenery125.pack");
          RandomAccessFile file=new RandomAccessFile(host.getPackageCodePath(),"r")){
        items=surround125.read(file,fd.getStartOffset(),lon,lat);
      }catch(Exception ignored){}
      report("window.receive125?.("+id+","+items+")");
    });
  }
  private final Update116 updates;
  private final MapUpdate124 maps124;
  @JavascriptInterface public String tunnelData124(){return MapUpdate124.tunnelData();}
  @JavascriptInterface public String mapVersion124(){return maps124.status();}
  @JavascriptInterface public void mapRequest124(boolean confirmed){maps124.request(confirmed);}
  @JavascriptInterface public void mapConfirm124(boolean allow){maps124.confirm(allow);}
  @JavascriptInterface public void mapRestore124(){maps124.restore();}
  @JavascriptInterface public void refreshUpdates116(){updates.refresh();}
  @JavascriptInterface public boolean autoUpdates116(){return UpdateJob116.enabled(host);}
  @JavascriptInterface public void setAutoUpdates116(boolean enabled){updates.auto(enabled);}
  @JavascriptInterface public boolean updateAlerts116(){return UpdateJob116.allowed(host);}
  @JavascriptInterface public void allowUpdateAlerts116(){UpdateJob116.request(host,web);}
  @JavascriptInterface public void update116(int version){updates.start(version);}
  @JavascriptInterface public void install116(){updates.install();}
  private final WebView web;
  private final SharedPreferences prefs;
  private volatile int active;
  private static final Object lock=new Object();
  private static final String AMAP="com.autonavi.amapauto";
  SrNav(Activity a,WebView w){
    host=a;web=w;new Shield116(w);updates=new Update116(a,w);maps124=new MapUpdate124(a,w);prefs=a.getSharedPreferences("nav104",0);
  }
  public static void bind(Activity a,WebView w){
    w.addJavascriptInterface(new Guidance120.Bridge(a,w),"Nav120");
    w.addJavascriptInterface(new Nearby111(a),"Bridge111");
    w.addJavascriptInterface(new SrNav(a,w),"Places");
    w.addJavascriptInterface(new SrVision(w),"Vision");
    w.addJavascriptInterface(new Position107(a,w),"Position107");
  }
  @JavascriptInterface public String pending122(){return Share122.take();}
  @JavascriptInterface public String load(){return prefs.getString("prefs","{}");}
  @JavascriptInterface public void save(String json){
    if(json!=null&&json.length()<32768)prefs.edit().putString("prefs",json).apply();
  }
  // One short-lived destination in private, non-backed-up storage. No route history.
  private android.util.AtomicFile checkpoint(){
    return new android.util.AtomicFile(new File(host.getNoBackupFilesDir(),"resume119.json"));
  }
  @JavascriptInterface public void navCheckpoint119(String json){
    synchronized(lock){
      android.util.AtomicFile file=checkpoint();
      if(json==null||json.isEmpty()){file.delete();return;}
      if(json.length()>512)return;
      FileOutputStream out=null;
      try{
        out=file.startWrite();
        out.write(json.getBytes("UTF-8"));
        file.finishWrite(out);
      }catch(IOException e){if(out!=null)file.failWrite(out);}
    }
  }
  @JavascriptInterface public String navPending119(){
    synchronized(lock){
      android.util.AtomicFile file=checkpoint();
      try{
        if(!file.getBaseFile().exists())return "";
        String data=new String(file.readFully(),"UTF-8");
        long age=System.currentTimeMillis()-new JSONObject(data).getLong("time");
        if(age>=0&&age<7200000L&&data.length()<=512)return data;
      }catch(Exception ignored){}
      file.delete();return "";
    }
  }
  static final String KEY="bridge.sr110";
  static java.security.KeyStore store() throws Exception {
    java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
    ks.load(null);
    return ks;
  }
  @JavascriptInterface public boolean paired110(){
    try{return store().containsAlias(KEY);}catch(Exception ex){return false;}
  }
  @JavascriptInterface public String frame110(String aad,String data){
    if(aad==null||data==null||!aad.matches("sr110/[a-f0-9]{32}/[a-f0-9]{32}/[cs]/[0-9]{1,12}"))return "";
    boolean send=aad.contains("/c/");
    if(data.length()>(send?4096:9500000))return "";
    if(send&&data.contains("restoreTDX120")){
      try{
        JSONObject req=new JSONObject(data);
        if(!"traffic_settings".equals(req.getString("op"))||!"tdx".equals(req.getString("mode")))return "";
        JSONObject saved=localTDX120(req.getString("restoreTDX120"));
        req.remove("restoreTDX120");
        data=req.put("client_id",saved.getString("id")).put("client_secret",saved.getString("secret")).toString();
      }catch(Exception e){return "";}
    }
    return seal120(aad,data,send);
  }
  // Only paired protocol frames can leave the bridge. The vault has a distinct
  // authenticated context, never accepted as a JS frame or returned to the UI.
  private File vault120(){return new File(host.getNoBackupFilesDir(),"tdx120.bin");}
  private JSONObject localTDX120(String addr)throws Exception{
    if(!Nearby111.local(addr)||!addr.equals(Nearby111.verified))throw new IOException();
    String data=new String(new android.util.AtomicFile(vault120()).readFully(),"US-ASCII");
    return new JSONObject(seal120("local/tdx/120",data,false));
  }
  @JavascriptInterface public boolean kept120(String addr){
    try{return localTDX120(addr).has("secret");}catch(Exception e){return false;}
  }
  @JavascriptInterface public boolean store120(String addr,String id,String secret){
    if(!Nearby111.local(addr)||!addr.equals(Nearby111.verified)||id==null||secret==null||
       id.isEmpty()||id.length()>256||secret.isEmpty()||secret.length()>256)return false;
    android.util.AtomicFile f=new android.util.AtomicFile(vault120());
    FileOutputStream out=null;
    try{
      String raw=new JSONObject().put("id",id).put("secret",secret).toString();
      String sealed=seal120("local/tdx/120",raw,true);
      if(sealed.isEmpty())return false;
      out=f.startWrite();out.write(sealed.getBytes("US-ASCII"));f.finishWrite(out);out=null;
      JSONObject check=localTDX120(addr);
      return id.equals(check.getString("id"))&&secret.equals(check.getString("secret"));
    }catch(Exception e){if(out!=null)f.failWrite(out);return false;}
  }
  @JavascriptInterface public void forgetTDX120(){new android.util.AtomicFile(vault120()).delete();}
  static String seal120(String aad,String data,boolean send){
    try{
      java.security.Key key=store().getKey(KEY,null);
      javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
      if(send)cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,key);
      byte[] raw=send?data.getBytes("UTF-8"):android.util.Base64.decode(data,android.util.Base64.NO_WRAP);
      if(!send){
        if(raw.length<28)return "";
        cipher.init(javax.crypto.Cipher.DECRYPT_MODE,key,new javax.crypto.spec.GCMParameterSpec(128,raw,0,12));
      }
      cipher.updateAAD(aad.getBytes("US-ASCII"));
      if(!send)return new String(cipher.doFinal(raw,12,raw.length-12),"UTF-8");
      byte[] iv=cipher.getIV(),out=cipher.doFinal(raw);
      if(iv.length!=12)return "";
      byte[] frame=new byte[12+out.length];
      System.arraycopy(iv,0,frame,0,12);
      System.arraycopy(out,0,frame,12,out.length);
      return android.util.Base64.encodeToString(frame,android.util.Base64.NO_WRAP);
    }catch(Exception ex){return "";}
  }
  private File database(String asset) throws IOException {
    File downloaded=MapUpdate124.database(asset);if(downloaded!=null)return downloaded;
    boolean houses="houses116.db".equals(asset);
    File dir=houses?host.getCacheDir():host.getNoBackupFilesDir();
    // Refresh the disposable address cache on package replacement.
    File f=new File(dir, houses?"sr-houses-"+new File(host.getPackageCodePath()).lastModified()+".db":asset);
    if(!f.exists()){
      File tmp=new File(f.getPath()+".tmp");
      try(InputStream in=host.getAssets().open(asset); FileOutputStream out=new FileOutputStream(tmp)){
        byte[] buf=new byte[65536];int n;
        while((n=in.read(buf))>0)out.write(buf,0,n);
      }
      if(!tmp.renameTo(f))throw new IOException();
      if(houses){
        File[] old=dir.listFiles((d,n)->n.matches("sr-houses-[0-9]+[.]db"));
        if(old!=null)for(File file:old)if(!file.equals(f))file.delete();
      }
    }
    return f;
  }
  private JSONArray addresses(String query,double lat,double lon) throws Exception {
    JSONArray out=new JSONArray();
    House116 target=House116.parse(query);
    if(target==null)return out;
    String sql="SELECT area,name,lat,lon,numbers FROM house WHERE road=? "+
      "ORDER BY (lat-?)*(lat-?)+0.83*(lon-?)*(lon-?)";
    String a=Double.toString(lat),b=Double.toString(lon);
    try(SQLiteDatabase db=SQLiteDatabase.openDatabase(database("houses116.db").getPath(),null,SQLiteDatabase.OPEN_READONLY);
        Cursor c=db.rawQuery(sql,new String[]{target.road,a,a,b,b})){
      while(out.length()<16&&c.moveToNext()){
        if(!target.accepts(c.getString(0)))continue;
        double[] point=target.exact(c.getDouble(2),c.getDouble(3),c.getBlob(4));
        if(point==null)continue;
        String address=c.getString(0)+c.getString(1)+target.label;
        out.put(new JSONObject().put("name",address).put("addr",address).put("lat",point[0])
          .put("lon",point[1]).put("kind","台灣離線門牌"));
      }
    }
    return out;
  }
  private void report(String js){
    web.post(()->{if(!host.isDestroyed()&&web.isAttachedToWindow())web.evaluateJavascript(js,null);});
  }
  // JS drops replies from old searches. Keep only the newest pending link.
  private final java.util.concurrent.ThreadPoolExecutor links=Maps116.resolver();
  @JavascriptInterface public void resolve116(int id,String link){
    if(link==null||link.length()>4096){
      report("srResolved116("+id+",'')");return;
    }
    links.execute(()->{
      String resolved=Maps116.expand(link);
      report("srResolved116("+id+","+JSONObject.quote(resolved)+")");
    });
  }
  @JavascriptInterface public void openMapLink116(String text){
    String safe=Maps116.pasted(text);
    if(!safe.startsWith("https://"))return;
    host.runOnUiThread(()->{
      try{
        host.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(safe)).setPackage("com.google.android.apps.maps"));
      }catch(RuntimeException e){report("srNotice('無法開啟 Google 地圖，請貼上目的地座標')");}
    });
  }
  // Only copy the selected coordinate pair in response to an explicit tap.
  @JavascriptInterface public void copyCoords119(double lat,double lon){
    host.runOnUiThread(()->{
      boolean ok=false;
      try{
        if(Update116.foreground(host,web)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180){
          ClipData clip=ClipData.newPlainText("SR",String.format(Locale.US,"%.5f, %.5f",lat,lon));
          android.os.PersistableBundle flags=new android.os.PersistableBundle();
          flags.putBoolean(ClipDescription.EXTRA_IS_SENSITIVE,true);
          clip.getDescription().setExtras(flags);
          host.getSystemService(ClipboardManager.class).setPrimaryClip(clip);
          ok=true;
        }
      }catch(RuntimeException ignored){}
      report("window.srCopied119("+ok+")");
    });
  }
  // Explicit paste only. Never read the clipboard on resume or in the background.
  @JavascriptInterface public void paste116(int request){
    host.runOnUiThread(()->{
      String value="";
      try{
        if(web.isShown()&&web.hasWindowFocus()){
          ClipboardManager manager=(ClipboardManager)host.getSystemService(Context.CLIPBOARD_SERVICE);
          ClipData clip=manager.getPrimaryClip();
          if(clip!=null&&clip.getItemCount()>0){
            CharSequence raw=clip.getItemAt(0).getText();
            value=Maps116.pasted(raw);
          }
        }
      }catch(RuntimeException ignored){}
      report("srPaste116("+request+","+JSONObject.quote(value)+")");
    });
  }
  @JavascriptInterface public void google116(String text){
    if(text==null||text.length()>80)return;
    host.runOnUiThread(()->{
      try{
        Uri uri=Uri.parse("https://www.google.com/maps/search/").buildUpon()
          .appendQueryParameter("api","1").appendQueryParameter("query",text.isEmpty()?"台灣":text).build();
        host.startActivity(new Intent(Intent.ACTION_VIEW,uri).setPackage("com.google.android.apps.maps"));
      }catch(RuntimeException e){report("srNotice('無法開啟 Google 地圖，請貼上地點連結或緯度、經度')");}
    });
  }
  @JavascriptInterface public void find(int id,String query,double lat,double lon){
    if(query==null||query.length()>80)return;
    active=id;
    new Thread(()->{
      synchronized(lock){
        if(active!=id)return;
        String q=Normalizer.normalize(query,Normalizer.Form.NFKC).toLowerCase(Locale.ROOT).replace('臺','台').replaceAll("[\\s,，.．·-]","");
        if(q.isEmpty()){report("srFound("+id+",[])");return;}
        try{
          JSONArray doors=addresses(query,lat,lon);
          if(active!=id)return;
          if(doors.length()>0){
            report("srFound("+id+",JSON.parse("+JSONObject.quote(doors.toString())+"))");
            return;
          }
        }catch(Exception ignored){/* Keep the original POI fallback on storage errors. */}
        String sql="SELECT name,addr,lat,lon,kind FROM poi WHERE instr(q,?)>0 ORDER BY "+
          "CASE WHEN replace(name,'臺','台')=? THEN 0 WHEN instr(q,?)=1 THEN 1 ELSE 2 END, "+
          "(lat-?)*(lat-?)+0.83*(lon-?)*(lon-?) LIMIT 30";
        String a=Double.toString(lat),b=Double.toString(lon);
        try(SQLiteDatabase db=SQLiteDatabase.openDatabase(database("tw104.db").getPath(),null,SQLiteDatabase.OPEN_READONLY);
            Cursor c=db.rawQuery(sql,new String[]{q,q,q,a,a,b,b})){
          JSONArray list=new JSONArray();
          while(c.moveToNext())list.put(new JSONObject().put("name",c.getString(0)).put("addr",c.getString(1))
            .put("lat",c.getDouble(2)).put("lon",c.getDouble(3)).put("kind",c.getString(4)));
          if(id==active)report("srFound("+id+",JSON.parse("+JSONObject.quote(list.toString())+"))");
        }catch(Exception e){report("srFound("+id+",null)");}
      }
    },"tw-places").start();
  }
  @JavascriptInterface public void send(String action,String name,double lat,double lon,int style){
    if(name==null||name.length()>150||!(lat>=21&&lat<=27&&lon>=118&&lon<=123)||style<0||style>4)return;
    boolean route="route".equals(action),stop="stop".equals(action);
    if(!route&&!stop&&!"start".equals(action))return;
    host.runOnUiThread(()->{
      try{
        if(route){
          Uri uri=Uri.parse("androidauto://route").buildUpon().appendQueryParameter("sourceApplication","CarrotBridge")
            .appendQueryParameter("dlat",Double.toString(lat)).appendQueryParameter("dlon",Double.toString(lon))
            .appendQueryParameter("dname",name).appendQueryParameter("dev","0").appendQueryParameter("m",String.valueOf(style)).build();
          host.startActivity(new Intent(Intent.ACTION_VIEW,uri).setPackage(AMAP));
          report("srNotice('已開啟高德，請在高德確認路線')");
        }else{
          Intent i=new Intent("AUTONAVI_STANDARD_BROADCAST_RECV").setPackage(AMAP)
            .putExtra("SOURCE_APP","Carrot Bridge").putExtra("KEY_TYPE",stop?10010:10038);
          if(!stop)i.putExtra("POINAME",name).putExtra("LAT",lat).putExtra("LON",lon).putExtra("DEV",0).putExtra("STYLE",style);
          host.sendBroadcast(i);
          report("srNotice('已送出"+(stop?"結束":"導航")+"請求，請核對高德狀態')");
        }
      }catch(RuntimeException e){report("srNotice('無法呼叫高德車機版，請檢查安裝與版本')");}
    });
  }
}
