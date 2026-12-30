package com.navipilot.obf;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.SystemClock;
import android.view.*;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.*;
import java.lang.reflect.*;
import java.util.Locale;

/** Present the existing Google projection inside the SR dialog. No second
 * virtual display, map key, screen reading or external navigation feed. */
public final class Dual122 implements View.OnAttachStateChangeListener {
  private static final String MAPS="com.google.android.apps.maps";
  private final Activity host;
  private final WebView web;
  private FrameLayout root,body;
  private ViewGroup pane;
  private LinearLayout right;
  private TextView handle,percent;
  private View oldHandle;
  private int oldVisibility,slot,ratio,width;
  private ViewGroup.LayoutParams oldBody,oldWeb;
  private long deadline;
  private Intent pending;
  private boolean wasMulti;

  public static void bind(Activity a,WebView w){w.addJavascriptInterface(new Dual122(a,w),"Dual122");}
  Dual122(Activity a,WebView w){host=a;web=w;w.addOnAttachStateChangeListener(this);}
  private int dp(int n){return Math.round(n*web.getResources().getDisplayMetrics().density);}
  private void say(String s){Toast.makeText(host,s,Toast.LENGTH_LONG).show();}
  private boolean live(){return web.isAttachedToWindow()&&!host.isFinishing()&&!host.isDestroyed();}
  private static Object field(Object obj,String name)throws Exception{
    Field f=obj.getClass().getDeclaredField(name);f.setAccessible(true);return f.get(obj);
  }
  private static Object call(String cls,String name,Class<?>[] types,Object... args)throws Exception{
    Method m=Class.forName("com.navipilot.obf."+cls).getDeclaredMethod(name,types);
    m.setAccessible(true);return m.invoke(null,args);
  }
  private static boolean google()throws Exception{
    return MAPS.equals(call("WideVariant","packageName",new Class<?>[0]))&&
      Boolean.TRUE.equals(call("WideDirect","projectionReady",new Class<?>[0]));
  }
  private static ViewGroup mapPane(View v)throws Exception{
    if(v.getClass().getName().equals("com.navipilot.obf.WideDirect$Pane")&&
       Boolean.FALSE.equals(field(v,"shield"))&&((View)field(v,"texture")).getVisibility()==View.VISIBLE&&v.isAttachedToWindow()&&v.isShown())return (ViewGroup)v;
    if(v instanceof ViewGroup){
      ViewGroup g=(ViewGroup)v;
      for(int i=0;i<g.getChildCount();i++){ViewGroup p=mapPane(g.getChildAt(i));if(p!=null)return p;}
    }
    return null;
  }
  static String url(boolean dest,double lat,double lon){
    if(!dest)return "https://www.google.com/maps/@?api=1&map_action=map";
    if(!(lat>=21&&lat<=27&&lon>=118&&lon<=123))return "";
    return String.format(Locale.US,"https://www.google.com/maps/dir/?api=1&destination=%.6f%%2C%.6f&travelmode=driving",lat,lon);
  }
  @JavascriptInterface public String pending(){return Share122.take();}
  @JavascriptInterface public boolean automatic(){return Share122.automatic();}
  @JavascriptInterface public void open(boolean dest,double lat,double lon){
    launch(dest,lat,lon,false,false);
  }
  @JavascriptInterface public void navigate(double lat,double lon,boolean inPlace){
    launch(true,lat,lon,true,inPlace);
  }
  private void launch(boolean dest,double lat,double lon,boolean navigate,boolean inPlace){
    String url=url(dest,lat,lon);
    if(url.isEmpty())return;
    web.post(()->{
      if(!live()||!web.isShown()||web.getWindowVisibility()!=View.VISIBLE||
          (!web.hasWindowFocus()&&!host.isInMultiWindowMode()))return;
      if(inPlace&&right==null&&!host.isInMultiWindowMode())return;
      if(!dest)Share122.arm();
      pending=null;
      Intent i=new Intent(Intent.ACTION_VIEW,Uri.parse(navigate?url+"&dir_action=navigate":url)).setPackage(MAPS);
      try{
        if(!host.isInMultiWindowMode()&&google()){
          if(right==null){
            ViewGroup p=mapPane(host.getWindow().getDecorView());
            if(p!=null){
              if(web.getWidth()<dp(620)){say("請橫放裝置，預留雙導航空間");return;}
              mount(p);
            }
          }
          if(right!=null){
            if(dest){pending=i;deadline=SystemClock.elapsedRealtime()+12000;}
            return;
          }
        }
      }catch(Exception ex){restore();}
      if(inPlace&&!host.isInMultiWindowMode())return;
      if(right!=null)restore();
      try{
        host.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_LAUNCH_ADJACENT));
        if(!inPlace)say("若只看到 Google 地圖，請從最近使用的 App 選擇分割畫面，將 SR 放在左側");
      }catch(RuntimeException missing){say("無法開啟 Google 地圖，請確認已安裝。SR 仍可獨立導航");}
    });
  }
  private void update(boolean multi){
    if(live())web.evaluateJavascript("window.srDual122&&srDual122("+(right!=null)+","+multi+")",null);
  }
  private TextView label(String s,int size){
    TextView t=new TextView(host);t.setTextColor(Color.WHITE);t.setBackgroundColor(0xff11364b);
    t.setTextSize(size);t.setGravity(Gravity.CENTER);t.setText(s);return t;
  }
  private void mount(ViewGroup p)throws Exception{
    FrameLayout frame=(FrameLayout)web.getRootView().findViewById(android.R.id.content);
    FrameLayout zone=(FrameLayout)field(p,"body");
    View divider=(View)field(p,"handle");
    if(frame==null||web.getParent()!=frame||zone.getParent()!=p)throw new IllegalStateException();
    root=frame;pane=p;body=zone;slot=p.indexOfChild(zone);oldBody=body.getLayoutParams();
    oldHandle=divider;oldVisibility=divider.getVisibility();oldWeb=web.getLayoutParams();
    right=new LinearLayout(host);right.setOrientation(LinearLayout.VERTICAL);
    LinearLayout bar=new LinearLayout(host);
    TextView back=label("返回",14),close=label("收合",14);
    percent=label("",13);
    bar.addView(back,new LinearLayout.LayoutParams(dp(58),-1));
    bar.addView(percent,new LinearLayout.LayoutParams(0,-1,1));
    bar.addView(close,new LinearLayout.LayoutParams(dp(58),-1));
    back.setOnClickListener(v->{
      try{Method m=p.getClass().getDeclaredMethod("back",View.class);m.setAccessible(true);m.invoke(p,p);}
      catch(Exception e){say("請使用 Google 地圖內的返回鍵");}
    });
    close.setOnClickListener(v->restore());
    right.addView(bar,new LinearLayout.LayoutParams(-1,dp(40)));
    p.removeView(body);divider.setVisibility(View.GONE);
    right.addView(body,new LinearLayout.LayoutParams(-1,0,1));
    handle=label("Ⅱ",16);handle.setBackgroundColor(0xff153043);
    handle.setContentDescription("拖曳調整雙導航比例，輕點切換寬度");
    handle.setOnClickListener(v->{resize(ratio<40?40:ratio<50?50:35);save();});
    handle.setOnTouchListener(new View.OnTouchListener(){
      float start;int initial;boolean moved;
      public boolean onTouch(View v,MotionEvent e){
        switch(e.getActionMasked()){
          case MotionEvent.ACTION_DOWN:start=e.getRawX();initial=ratio;moved=false;break;
          case MotionEvent.ACTION_MOVE:
            float delta=start-e.getRawX();
            if(Math.abs(delta)>dp(3))moved=true;
            if(moved)resize(initial+Math.round(100*delta/Math.max(1,width)));break;
          case MotionEvent.ACTION_UP:if(moved)save();else v.performClick();break;
          case MotionEvent.ACTION_CANCEL:resize(initial);break;
        }
        return true;
      }
    });
    root.addView(right);root.addView(handle);
    resize(host.getSharedPreferences("sr_tw",0).getInt("right122",35));update(false);
  }
  private void save(){host.getSharedPreferences("sr_tw",0).edit().putInt("right122",ratio).apply();}
  private FrameLayout.LayoutParams box(int left,int w){
    FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(w,-1,Gravity.TOP|Gravity.LEFT);p.leftMargin=left;return p;
  }
  private void resize(int value){
    width=root.getWidth();int grip=dp(24),usable=width-grip;
    ratio=Math.max(30,Math.min(50,value));
    int rw=Math.min(usable-dp(320),Math.max(dp(240),Math.round(usable*ratio/100f))),left=usable-rw;
    web.setLayoutParams(box(0,left));handle.setLayoutParams(box(left,grip));right.setLayoutParams(box(left+grip,rw));
    int r=Math.round(100f*rw/usable);percent.setText("SR "+(100-r)+" · Google "+r);
  }
  private void restore(){
    pending=null;
    if(right==null)return;
    if(body.getParent()==right)right.removeView(body);
    if(body.getParent()==null)pane.addView(body,Math.min(slot,pane.getChildCount()),oldBody);
    oldHandle.setVisibility(oldVisibility);root.removeView(right);
    if(handle!=null)root.removeView(handle);
    if(web.getParent()==root)web.setLayoutParams(oldWeb);
    pane=null;right=null;handle=percent=null;body=root=null;oldHandle=null;oldWeb=oldBody=null;
    update(host.isInMultiWindowMode());
  }
  private final Runnable watch=new Runnable(){
    public void run(){
      if(!live())return;
      boolean multi=host.isInMultiWindowMode();
      if(wasMulti!=multi){wasMulti=multi;update(multi);}
      if(right!=null)try{
        if(!pane.isAttachedToWindow()||!google()||root.getWidth()<dp(620)||multi)restore();
        else{
          if(width!=root.getWidth())resize(ratio);
          if(oldHandle.getVisibility()!=View.GONE)oldHandle.setVisibility(View.GONE);
          if(pending!=null){
            Runnable failure=()->say("Google 地圖未收到終點。可從 SR 搜尋再次傳送");
            if(SystemClock.elapsedRealtime()>deadline){pending=null;failure.run();}
            else if(field(pane,"session")!=null&&Boolean.TRUE.equals(field(pane,"frameShown"))){
              Intent i=pending;pending=null;
              call("WideDirect","launchMapIntent",new Class<?>[]{Intent.class,Runnable.class},i,failure);
            }
          }
        }
      }catch(Exception bad){restore();say("投屏連線中斷，已回到 SR");}
      web.postDelayed(this,right==null?1000:250);
    }
  };
  @Override public void onViewAttachedToWindow(View v){web.postDelayed(watch,500);}
  @Override public void onViewDetachedFromWindow(View v){
    web.removeCallbacks(watch);pending=null;
    // Do not remove sibling children during dispatchDetachedFromWindow.
    if(right!=null)new android.os.Handler(android.os.Looper.getMainLooper()).post(this::restore);
  }
}
