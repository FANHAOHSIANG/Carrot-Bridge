package com.navipilot.obf;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicLong;
final class LocalPoi95 {
  private static final ExecutorService WORK=Executors.newSingleThreadExecutor();
  private static final AtomicLong request=new AtomicLong();
  private static volatile List<Poi> rows;
  static String normalize(String s){return Normalizer.normalize(s,Normalizer.Form.NFKC).toLowerCase(Locale.ROOT).replace('臺','台').replaceAll("[\\s\\p{Punct}，。！？、－]+","");}
  static final class Poi {
    final String name,address,kind,key;final Destination94 p;
    Poi(String[] fields){
      name=fields[0];address=fields[1];p=Destination94.parse(fields[2]+","+fields[3]);kind=fields[4];key=normalize(name);
    }
    String label(){return name+(address.isEmpty()?"":"\n"+address)+" · "+kind;}
  }
  static int rank(String query,String name,String address){
    String q=normalize(query),n=normalize(name),a=normalize(address);
    if(q.length()<2)return 0;
    if(n.equals(q))return 100;
    if(n.contains(q))return 80;
    if((a+n).contains(q)||(n+a).contains(q))return 70;
    if(q.length()>=4&&a.contains(q))return 55;
    return 0;
  }
  static List<Poi> load(Activity a)throws IOException{
    List<Poi> cached=rows;if(cached!=null)return cached;
    ArrayList<Poi> data=new ArrayList<>();
    try(BufferedReader in=new BufferedReader(new InputStreamReader(a.getAssets().open("carrot-poi95.tsv"),StandardCharsets.UTF_8))){
      String line;while((line=in.readLine())!=null){
        if(data.size()>=150000)throw new IOException("POI limit");
        String[] f=line.split("\\t",-1);
        if(f.length==5){Poi p=new Poi(f);if(p.p!=null&&!p.key.isEmpty())data.add(p);}
      }
    }
    rows=Collections.unmodifiableList(data);return rows;
  }
  static void search(Activity a,String dest,String mode){
    long generation=request.incrementAndGet();
    Toast.makeText(a,"搜尋台灣離線地點",Toast.LENGTH_SHORT).show();
    WORK.execute(()->{
      ArrayList<Poi> matches=new ArrayList<>();boolean ok=true;
      try{
        for(Poi p:load(a)){if(rank(dest,p.name,p.address)>0)matches.add(p);}
        matches.sort((x,y)->{int cmp=Integer.compare(rank(dest,y.name,y.address),rank(dest,x.name,x.address));return cmp!=0?cmp:x.name.compareTo(y.name);});
      }catch(Exception e){ok=false;}
      final boolean loaded=ok;
      new Handler(Looper.getMainLooper()).post(()->{
        if(generation!=request.get()||a.isFinishing()||a.isDestroyed()||!a.hasWindowFocus()||!mode.equals(DestinationShare94.selected()))return;
        if(matches.isEmpty()){
          new AlertDialog.Builder(a).setTitle(loaded?"離線資料無相符地點":"離線資料尚未就緒").setMessage(dest+"\n改用 Google Maps 搜尋，確認後分享或貼上座標。")
          .setPositiveButton("Google 搜尋",(d,w)->DestinationShare94.googleSearch(a,dest))
          .setNeutralButton("輸入座標",(d,w)->DestinationShare94.edit(a,"",false)).setNegativeButton("取消",null).show();return;
        }
        int count=Math.min(matches.size(),12);String[] labels=new String[count];
        for(int i=0;i<count;i++)labels[i]=matches.get(i).label();
        new AlertDialog.Builder(a).setTitle("確認地點 · 觀光署開放資料").setItems(labels,(d,w)->{
          if(!mode.equals(DestinationShare94.selected())){Toast.makeText(a,"地圖已切換，請重新搜尋",Toast.LENGTH_LONG).show();return;}
          Poi p=matches.get(w);
          DestinationShare94.confirmPoi(a,p.p,p.name,p.address,mode);
        }).setNeutralButton("Google 搜尋",(d,w)->DestinationShare94.googleSearch(a,dest)).setNegativeButton("取消",null).show();
      });
    });
  }
}
