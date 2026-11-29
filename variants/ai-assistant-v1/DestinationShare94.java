package com.navipilot.obf;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.widget.EditText;
import android.widget.Toast;
public class DestinationShare94 extends Activity {
  public static final String VOICE="com.navipilot.obf.VOICE94";
  static String selected(){
    try{return (String)Class.forName("com.navipilot.obf.WideVariant").getMethod("packageName").invoke(null);}
    catch(Exception e){return "";}
  }
  static boolean launch(Activity a,Intent i){
    try{a.startActivity(i);return true;}
    catch(ActivityNotFoundException|SecurityException e){Toast.makeText(a,"指定地圖未安裝或不支援",Toast.LENGTH_LONG).show();return false;}
  }
  static void googleSearch(Activity a,String dest) {
    Uri u=Uri.parse("https://www.google.com/maps/search/").buildUpon().appendQueryParameter("api","1").appendQueryParameter("query",dest).build();
    launch(a,new Intent(Intent.ACTION_VIEW,u).setPackage(Destination94.GOOGLE));
  }
  static void search(Activity a,String dest){
    String mode=selected();
    if(Destination94.GOOGLE.equals(mode)){
      new AlertDialog.Builder(a).setTitle("確認 Google Maps 目的地").setMessage(dest)
      .setPositiveButton("開啟導航",(d,w)->launch(a,new Intent(Intent.ACTION_VIEW,Uri.parse("google.navigation:q="+Uri.encode(dest)+"&mode=d")).setPackage(Destination94.GOOGLE))).setNegativeButton("取消",null).show();
    }else if(Destination94.PHONE.equals(mode)||Destination94.CAR.equals(mode)){
      LocalPoi95.search(a,dest,mode);
    }else{
      new AlertDialog.Builder(a).setMessage("請先選擇支援的導航地圖").setPositiveButton("確定",null).show();
    }
  }
  static Intent amap(Destination94 p,boolean route){return amap(p,route,"");}
  static Intent amap(Destination94 p,boolean route,String name){
    Uri.Builder u=Uri.parse(route?"amapuri://route/plan/":"androidamap://navi").buildUpon()
      .appendQueryParameter("sourceApplication","Carrot Bridge").appendQueryParameter("dev","1").appendQueryParameter("style","0");
    u.appendQueryParameter(route?"dlat":"lat",Double.toString(p.lat)).appendQueryParameter(route?"dlon":"lon",Double.toString(p.lon));
    if(route)u.appendQueryParameter("t","0").appendQueryParameter("m","0");
    if(!name.isEmpty())u.appendQueryParameter(route?"dname":"poiname",name);
    return new Intent(Intent.ACTION_VIEW,u.build()).setPackage(Destination94.PHONE);
  }
  static void confirmPoi(Activity a,Destination94 p,String name,String address,String mode){
    boolean car=Destination94.CAR.equals(mode);
    new AlertDialog.Builder(a).setTitle("確認目的地").setMessage(name+"\n"+address+"\n"+p.coordinates()+"\n"+(car?"高德一般版規劃 → 原生自動發送（車機接收尚待確認）":"高德一般版座標導航"))
      .setPositiveButton("導航",(d,w)->{
        if(!mode.equals(selected())){Toast.makeText(a,"地圖已切換，請重新搜尋",Toast.LENGTH_LONG).show();return;}
        if(launch(a,amap(p,car,name))&&car)Toast.makeText(a,"已開啟一般版路線規劃，請確認車機收到原生發送",Toast.LENGTH_LONG).show();
      }).setNegativeButton("取消",null).show();
  }
  static void edit(Activity a,String value,boolean close){
    String mode=selected();EditText input=new EditText(a);input.setSingleLine(true);input.setHint("緯度,經度（WGS84）");input.setText(value);
    String target=Destination94.CAR.equals(mode)?"高德一般版 → 手車互聯 → 車機版":Destination94.PHONE.equals(mode)?"高德一般版":"Google Maps";
    AlertDialog d=new AlertDialog.Builder(a).setTitle("確認座標 · "+target).setMessage("只接受明確目的地座標，不使用地圖畫面中心、短網址或猜測位置。車機版由高德原生自動發送；請確認車機收到正確目的地。").setView(input)
       .setPositiveButton("確認轉送",null).setNegativeButton("取消",null).create();
    if(close)d.setOnDismissListener(x->a.finish());
    d.setOnShowListener(x->d.getButton(-1).setOnClickListener(v->{
      Destination94 p=Destination94.parse(input.getText().toString());
      if(p==null){input.setError("沒有明確目的地座標，請貼上緯度,經度");return;}
      if(!mode.equals(selected())){input.setError("地圖來源已變更，請重新開啟");return;}
      Intent i;
      if(Destination94.CAR.equals(mode))i=amap(p,true);
      else if(Destination94.PHONE.equals(mode))i=amap(p,false);
      else if(Destination94.GOOGLE.equals(mode))i=new Intent(Intent.ACTION_VIEW,Uri.parse("google.navigation:q="+Uri.encode(p.coordinates())+"&mode=d")).setPackage(Destination94.GOOGLE);
      else{input.setError("請先在 Carrot Bridge 選擇支援的地圖");return;}
      if(launch(a,i))d.dismiss();
    }));d.show();
  }
  @Override public void onCreate(Bundle b){super.onCreate(b);
    Intent i=getIntent();String action=i.getAction();
    if(VOICE.equals(action)){
      String cmd=WakeService94.consume();
      if(cmd==null){finish();return;}
      WideAssistant.process(this,cmd,false);return;
    }
    String s=Intent.ACTION_SEND.equals(action)&&"text/plain".equals(i.getType())?i.getStringExtra(Intent.EXTRA_TEXT):"";
    Destination94 p=Destination94.parse(s);edit(this,p==null?"":p.coordinates(),true);
  }
}