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
  private final Update116 updates;
  @JavascriptInterface public void refreshUpdates116(){updates.refresh();}
  @JavascriptInterface public boolean autoUpdates116(){return UpdateJob116.enabled(host);}
  @JavascriptInterface public void setAutoUpdates116(boolean enabled){updates.auto(enabled);}
  @JavascriptInterface public boolean updateAlerts116(){return UpdateJob116.allowed(host);}
  @JavascriptInterface public void allowUpdateAlerts116(){UpdateJob116.request(host);}
  @JavascriptInterface public void update116(int version){updates.start(version);}
  @JavascriptInterface public void install116(){updates.install();}
  private final WebView web;
  private final SharedPreferences prefs;
  private volatile int active;
  private static final Object lock=new Object();
  private static final String AMAP="com.autonavi.amapauto";
  private SrNav(Activity a,WebView w){
    host=a;web=w;new Shield116(w);updates=new Update116(a,w);prefs=a.getSharedPreferences("nav104",0);
  }
  public static void bind(Activity a,WebView w){w.addJavascriptInterface(new GooglePanel116(a,w),"GooglePanel116");w.addJavascriptInterface(new Nearby111(a),"Bridge111");w.addJavascriptInterface(new SrNav(a,w),"Places");w.addJavascriptInterface(new SrVision(w),"Vision");w.addJavascriptInterface(new Position107(a,w),"Position107");}
  @JavascriptInterface public String load(){return prefs.getString("prefs","{}");}
  @JavascriptInterface public void save(String json){
    if(json!=null&&json.length()<32768)prefs.edit().putString("prefs",json).apply();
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
  private File database() throws IOException {
    File f=new File(host.getNoBackupFilesDir(),"tw104.db");
    if(!f.exists()){
      File tmp=new File(f.getPath()+".tmp");
      try(InputStream in=host.getAssets().open("tw104.db"); FileOutputStream out=new FileOutputStream(tmp)){
        byte[] buf=new byte[65536];int n;
        while((n=in.read(buf))>0)out.write(buf,0,n);
      }
      if(!tmp.renameTo(f))throw new IOException();
    }
    return f;
  }
  private void report(String js){
    web.post(()->{if(!host.isDestroyed()&&web.isAttachedToWindow())web.evaluateJavascript(js,null);});
  }
  private final java.util.concurrent.atomic.AtomicBoolean resolving=new java.util.concurrent.atomic.AtomicBoolean();
  @JavascriptInterface public void resolve116(int id,String link){
    if(link==null || link.length()>2048 || !resolving.compareAndSet(false,true)){
      report("srResolved116("+id+",'')");return;
    }
    new Thread(()->{
      try{
        String resolved=Maps116.expand(link);
        report("srResolved116("+id+","+JSONObject.quote(resolved)+")");
      }finally{resolving.set(false);}
    },"sr-maps-link").start();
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
        String sql="SELECT name,addr,lat,lon,kind FROM poi WHERE instr(q,?)>0 ORDER BY "+
          "CASE WHEN replace(name,'臺','台')=? THEN 0 WHEN instr(q,?)=1 THEN 1 ELSE 2 END, "+
          "(lat-?)*(lat-?)+0.83*(lon-?)*(lon-?) LIMIT 30";
        String a=Double.toString(lat),b=Double.toString(lon);
        try(SQLiteDatabase db=SQLiteDatabase.openDatabase(database().getPath(),null,SQLiteDatabase.OPEN_READONLY);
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
