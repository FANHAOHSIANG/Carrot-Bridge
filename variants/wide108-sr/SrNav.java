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
  private final WebView web;
  private final SharedPreferences prefs;
  private volatile int active;
  private static final Object lock=new Object();
  private static final String AMAP="com.autonavi.amapauto";
  private SrNav(Activity a,WebView w){
    host=a;web=w;prefs=a.getSharedPreferences("nav104",0);
  }
  public static void bind(Activity a,WebView w){w.addJavascriptInterface(new SrNav(a,w),"Places");w.addJavascriptInterface(new SrVision(w),"Vision");w.addJavascriptInterface(new Position107(a,w),"Position107");}
  @JavascriptInterface public String load(){return prefs.getString("prefs","{}");}
  @JavascriptInterface public void save(String json){
    if(json!=null&&json.length()<32768)prefs.edit().putString("prefs",json).apply();
  }
  private static final String KEY="bridge.sr110";
  private static java.security.KeyStore store() throws Exception {
    java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
    ks.load(null);
    return ks;
  }
  @JavascriptInterface public boolean paired110(){
    try{return store().containsAlias(KEY);}catch(Exception ex){return false;}
  }
  @JavascriptInterface public void pair110(){
    host.runOnUiThread(()->{
      if(host.isFinishing()||host.isDestroyed())return;
      android.widget.EditText input=new android.widget.EditText(host);
      input.setHint("32 位英數碼（0–9、A–F）");
      input.setSingleLine(true);
      input.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);
      input.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
      android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(host)
        .setTitle("配對 C4 · Bridge SR").setMessage("請停車並關閉點火，在 C4 的 Device → Bridge SR new key 產生新碼。請勿分享此碼。")
        .setView(input).setPositiveButton("配對",null).setNegativeButton("取消",null).create();
      dialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
      dialog.show();
      dialog.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
        String value=input.getText().toString().replaceAll("[\\s-]","");
        if(!value.matches("[0-9a-fA-F]{32}")){input.setError("請輸入 32 位配對碼");return;}
        byte[] key=new byte[16];
        try{
          for(int i=0;i<16;i++)key[i]=(byte)Integer.parseInt(value.substring(2*i,2*i+2),16);
          android.security.keystore.KeyProtection protection=new android.security.keystore.KeyProtection.Builder(
            android.security.keystore.KeyProperties.PURPOSE_ENCRYPT|android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build();
          store().setEntry(KEY,new java.security.KeyStore.SecretKeyEntry(new javax.crypto.spec.SecretKeySpec(key,"AES")),protection);
          input.setText("");dialog.dismiss();
          web.evaluateJavascript("window.refreshPair110 && window.refreshPair110()",null);
        }catch(Exception ex){input.setError("無法儲存至 Android Keystore");}
        finally{java.util.Arrays.fill(key,(byte)0);}
      });
    });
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
