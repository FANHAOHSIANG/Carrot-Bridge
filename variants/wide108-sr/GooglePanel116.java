package com.navipilot.obf;

import android.app.Activity;
import android.app.Application;
import android.content.Context;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.lang.reflect.*;
import java.util.ArrayList;
import java.util.List;

/** Optional MapView in the existing Android window. The pinned base already
 * has the Google Maps SDK. Never send a key, destination or HTML to a WebView
 * from Maps. A user pick returns just the selected latitude and longitude. */
public final class GooglePanel116 implements Application.ActivityLifecycleCallbacks {
  private static final String PREFIX="com.google.android.gms.maps.";
  private final Activity host;
  private final WebView web;
  private final Noo116 noo;
  private final ViewTreeObserver.OnWindowFocusChangeListener focus=this::focusChanged;
  private boolean editing;
  private boolean resumed=true, started=true, running, ready;
  private long last, serial;
  private FrameLayout box;
  private View mapView;
  private Object map, line, marker, ring;
  private View gestures;
  private boolean explored;
  private int fixKind=-1, padding=-1;
  private double lastLat=Double.NaN,lastLon=Double.NaN;
  private int centered=-1;
  private double appliedZoom;
  private boolean parking, fusion;
  private long pose125;
  private boolean positioned125;
  private Boolean dark;
  private JSONObject frame;

  GooglePanel116(Activity a,WebView w){
    host=a;web=w;
    Noo116 shared=null;
    try{
      shared=new Noo116(a.getNoBackupFilesDir(),Class.forName("com.navipilot.google.GoogleKeySettings"),
        Activity.class,Context.class);
    }catch(Exception|LinkageError ignored){}
    noo=shared;
    if(noo!=null){
      a.getApplication().registerActivityLifecycleCallbacks(this);
      w.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener(){
        public void onViewAttachedToWindow(View v){v.getViewTreeObserver().addOnWindowFocusChangeListener(focus);}
        public void onViewDetachedFromWindow(View v){
          v.getViewTreeObserver().removeOnWindowFocusChangeListener(focus);close();
        }
      });
      if(w.isAttachedToWindow())w.getViewTreeObserver().addOnWindowFocusChangeListener(focus);
    }
  }

  private void focusChanged(boolean focused){
    if(!focused||host.isDestroyed()||!web.isAttachedToWindow())return;
    editing=false;
    noo.refresh(host);
    if(!noo.available())close();
    web.evaluateJavascript("window.srKeyChanged116?.()",null);
  }
  @JavascriptInterface public String keyState(){return noo==null?"unsupported":noo.state();}
  @JavascriptInterface public boolean available(){return noo!=null&&noo.available();}
  // No key values cross the JS interface, including when changing or deleting one.
  @JavascriptInterface public void editKey(){
    web.post(()->{
      if(noo==null||editing||!resumed||!started||!web.isShown()||!web.hasWindowFocus()
          ||host.isFinishing()||host.isDestroyed())return;
      close();
      try{editing=true;noo.edit(host);}
      catch(Exception|LinkageError ignored){
        editing=false;
        Toast.makeText(host,"無法開啟 Google NOO 金鑰設定",Toast.LENGTH_LONG).show();
      }
    });
  }
  @JavascriptInterface public void hide(){web.post(this::close);}
  @JavascriptInterface public void update(String data){
    if(!available()||data==null||data.length()>16384)return;
    web.post(()->{
      if(editing||!available()||!started||!resumed||!web.isShown()||!web.isAttachedToWindow()||host.isDestroyed()){close();return;}
      try{
        JSONObject next=new JSONObject(data);
        boolean park=next.optBoolean("park");
        boolean blend=next.optBoolean("fusion125")&&!park;
        if(box!=null&&(park!=parking||blend!=fusion))close();
        fusion=blend;
        parking=park;
        frame=next;
        last=SystemClock.uptimeMillis();
        if(box==null){
          if(!noo.activate(host)){failed();return;}
          open();
        }
        layout();
        if(map!=null)paint();
      }catch(Exception|LinkageError e){failed();}
    });
  }

  private static Class<?> type(String name)throws Exception{return Class.forName(PREFIX+name);}
  private static Object call(Object o,String name,Class<?> arg,Object value)throws Exception{
    return o.getClass().getMethod(name,arg).invoke(o,value);
  }
  private static Object call(Object o,String name)throws Exception{return o.getClass().getMethod(name).invoke(o);}
  interface Listener {void receive(Object value)throws Exception;}
  private void listen(Object target,String method,String kind,Listener handler)throws Exception{
    Class<?> listener=type(kind);
    final long id=serial;
    Object proxy=Proxy.newProxyInstance(listener.getClassLoader(),new Class<?>[]{listener},(o,m,args)->{
      if(m.getDeclaringClass()==Object.class){
        if("hashCode".equals(m.getName()))return System.identityHashCode(o);
        if("equals".equals(m.getName()))return o==args[0];
        return kind;
      }
      try{
        if(id==serial&&box!=null)handler.receive(args==null?null:args[0]);
      }catch(Exception|LinkageError e){failed();}
      return null;
    });
    call(target,method,listener,proxy);
  }
  private final Runnable watchdog=new Runnable(){
    public void run(){
      if(box==null)return;
      if(!web.isShown()||SystemClock.uptimeMillis()-last>1400){close();return;}
      web.postDelayed(this,600);
    }
  };
  private void open()throws Exception{
    final long id=++serial;
    box=new FrameLayout(host);
    mapView=(View)type("MapView").getConstructor(Context.class).newInstance(host);
    box.addView(mapView,new FrameLayout.LayoutParams(-1,-1));
    // Leave all attribution and controls unobscured. Load behind the local map.
    box.setAlpha(0);
    // SrTw is a Dialog above the Activity. Its content owns the MapView too.
    FrameLayout root=web.getRootView().findViewById(android.R.id.content);
    if(root==null||root.getWindowToken()!=web.getWindowToken())throw new IllegalStateException();
    // The MapView is below SR. An invisible, non-focusable touch surface dispatches
    // only touches that start on the exposed map, preserving the whole gesture.
    root.addView(box,0,new FrameLayout.LayoutParams(1,1));
    gestures=new View(host);
    gestures.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
    gestures.setOnTouchListener((v,e)->{
      if(!ready||box==null||!web.isShown())return false;
      if(e.getActionMasked()==MotionEvent.ACTION_DOWN){
        double x=frame.optDouble("x")+e.getX()/web.getWidth();
        double y=frame.optDouble("y")+e.getY()/web.getHeight();
        if(blocked(frame.optJSONArray("controls"),x,y))return false;
      }
      MotionEvent copy=MotionEvent.obtain(e);
      try{box.dispatchTouchEvent(copy);}finally{copy.recycle();}
      return true;
    });
    if(!fusion)root.addView(gestures,new FrameLayout.LayoutParams(1,1));
    call(mapView,"onCreate",Bundle.class,null);
    call(mapView,"onStart");call(mapView,"onResume");running=true;
    listen(mapView,"getMapAsync","OnMapReadyCallback",g->{
      map=g;
      Object settings=call(g,"getUiSettings");
      for(String name:new String[]{"setAllGesturesEnabled","setMapToolbarEnabled","setCompassEnabled"})
        call(settings,name,boolean.class,false);
      if(parking){
        listen(g,"setOnCameraMoveStartedListener","GoogleMap$OnCameraMoveStartedListener",reason->{
          if(Integer.valueOf(1).equals(reason))explored=true;
        });
        call(settings,"setScrollGesturesEnabled",boolean.class,true);
        call(settings,"setZoomGesturesEnabled",boolean.class,true);
      }
      if(!fusion)listen(g,"setOnMapLongClickListener","GoogleMap$OnMapLongClickListener",this::pick);
      if(!fusion)listen(g,"setOnPoiClickListener","GoogleMap$OnPoiClickListener",p->pick(p.getClass().getField("latLng").get(p)));
      listen(g,"setOnMapLoadedCallback","GoogleMap$OnMapLoadedCallback",x->{
        // The page keeps its opaque offline canvas until the native map loaded.
        web.setBackgroundColor(android.graphics.Color.TRANSPARENT);
        ready=true;box.setAlpha(1);
        if(fusion){paint();}else web.evaluateJavascript("window.srMapLoaded119?.()",null);
      });
      Object options=type("model.PolylineOptions").getConstructor().newInstance();
      call(options,"color",int.class,0xff007bf5);
      call(options,"width",float.class,5f*web.getResources().getDisplayMetrics().density);
      line=call(g,"addPolyline",type("model.PolylineOptions"),options);
      paint();
    });
    web.postDelayed(()->{if(serial==id&&!ready)failed();},12000);
    web.postDelayed(watchdog,600);
  }
  static boolean blocked(JSONArray controls,double x,double y){
    if(controls==null||controls.length()==0||controls.length()>96||!(x>=0&&x<=1&&y>=0&&y<=1))return true;
    for(int i=0;i<controls.length();i++){
      JSONArray r=controls.optJSONArray(i);
      if(r==null||r.length()!=4)return true;
      if(x>=r.optDouble(0)-.002&&x<=r.optDouble(2)+.002&&
         y>=r.optDouble(1)-.004&&y<=r.optDouble(3)+.004)return true;
    }
    return false;
  }
  private void layout()throws Exception{
    int w=web.getWidth(),h=web.getHeight();
    int x=(int)Math.round(frame.getDouble("x")*w), y=(int)Math.round(frame.getDouble("y")*h);
    int a=(int)Math.round(frame.getDouble("w")*w), b=(int)Math.round(frame.getDouble("h")*h);
    if(x<0||y<0||x+a>w+1||y+b>h+1||a<100||b<96||(!parking&&!fusion&&a>w*.51))throw new IllegalArgumentException();
    int[] pos=new int[2],root=new int[2];
    web.getLocationInWindow(pos);((View)box.getParent()).getLocationInWindow(root);
    FrameLayout.LayoutParams p=(FrameLayout.LayoutParams)box.getLayoutParams();
    int left=pos[0]-root[0]+x,top=pos[1]-root[1]+y;
    if(p.leftMargin!=left||p.topMargin!=top||p.width!=a||p.height!=b){
      p.gravity=Gravity.TOP|Gravity.LEFT;p.width=a;p.height=b;p.leftMargin=left;p.topMargin=top;box.setLayoutParams(p);
      gestures.setLayoutParams(new FrameLayout.LayoutParams(p));
    }
  }
  private static Object point(double lat,double lon)throws Exception{
    if(!(lat>=21&&lat<=27&&lon>=118&&lon<=123))throw new IllegalArgumentException();
    return type("model.LatLng").getConstructor(double.class,double.class).newInstance(lat,lon);
  }
  private void paint()throws Exception{
    boolean night=frame.optBoolean("dark");
    if(dark==null||night!=dark){
      dark=night;
      try{
        Class<?> style=type("model.MapStyleOptions");
        String json="[{\"elementType\":\"geometry\",\"stylers\":[{\"color\":\"#20394d\"}]},"+
          "{\"elementType\":\"labels.text.fill\",\"stylers\":[{\"color\":\"#d6e6f5\"}]},"+
          "{\"elementType\":\"labels.text.stroke\",\"stylers\":[{\"color\":\"#102638\"}]},"+
          "{\"featureType\":\"road\",\"elementType\":\"geometry\",\"stylers\":[{\"color\":\"#4a647e\"}]},"+
          "{\"featureType\":\"water\",\"elementType\":\"geometry\",\"stylers\":[{\"color\":\"#115273\"}]}]";
        call(map,"setMapStyle",style,night?style.getConstructor(String.class).newInstance(json):null);
      }catch(Exception|LinkageError ignored){}
    }
    if(fusion){paintFusion125();return;}
    // Keep Google's attribution above the dock without leaving empty bands.
    int pad=(int)(web.getHeight()*Math.min(.31,Math.max(0,frame.optDouble("inset",0))));
    if(padding!=pad){
      map.getClass().getMethod("setPadding",int.class,int.class,int.class,int.class).invoke(map,0,pad,0,pad);
      padding=pad;
    }
    double lat=frame.getDouble("lat"),lon=frame.getDouble("lon");
    Object center=point(lat,lon);
    double zoom=parking?Math.max(.65,Math.min(2.4,frame.optDouble("zoom",1))):1;
    int request=frame.optInt("center",0);
    // A parked map may be explored. Do not snap it back on every heartbeat.
    if(centered!=request||appliedZoom!=zoom)explored=false;
    if(!parking||centered!=request||appliedZoom!=zoom||(!explored&&(lat!=lastLat||lon!=lastLon))){
      Object camera=type("model.CameraPosition").getConstructor(type("model.LatLng"),float.class,float.class,float.class)
          .newInstance(center,(float)(16.7+Math.log(zoom)/Math.log(2)),0f,(float)frame.getDouble("bearing"));
      Object update=type("CameraUpdateFactory").getMethod("newCameraPosition",camera.getClass()).invoke(null,camera);
      call(map,"moveCamera",type("CameraUpdate"),update);
      appliedZoom=zoom;centered=request;lastLat=lat;lastLon=lon;
    }
    if(parking){
      if(marker==null){
        Object options=type("model.MarkerOptions").getConstructor().newInstance();
        call(options,"position",type("model.LatLng"),center);
        marker=call(map,"addMarker",type("model.MarkerOptions"),options);
      }else call(marker,"setPosition",type("model.LatLng"),center);
      // Approximate and last-known points remain visible but can never promote a
      // fix to valid navigation. SR owns location quality; Maps is display-only.
      double accuracy=frame.getDouble("accuracy");
      if(!(accuracy>0&&accuracy<=250))throw new IllegalArgumentException();
      if(ring==null){
        Object options=type("model.CircleOptions").getConstructor().newInstance();
        call(options,"center",type("model.LatLng"),center);
        call(options,"strokeWidth",float.class,2f*web.getResources().getDisplayMetrics().density);
        ring=call(map,"addCircle",type("model.CircleOptions"),options);
      }
      call(ring,"setCenter",type("model.LatLng"),center);
      call(ring,"setRadius",double.class,accuracy);
      int kind=frame.optBoolean("lastFix")?2:accuracy>25?1:0;
      if(kind!=fixKind){
        int color=kind==0?0x128aff:kind==1?0xffac13:0xff8736;
        Object icon=type("model.BitmapDescriptorFactory").getMethod("defaultMarker",float.class)
            .invoke(null,kind==0?210f:kind==1?42f:24f);
        call(marker,"setIcon",type("model.BitmapDescriptor"),icon);
        call(marker,"setAlpha",float.class,kind==2?.72f:1f);
        call(marker,"setTitle",String.class,kind==2?"上次位置":kind==1?"概略位置":"目前位置");
        call(ring,"setStrokeColor",int.class,0xc0000000|color);
        call(ring,"setFillColor",int.class,0x32000000|color);
        fixKind=kind;
      }
    }
    JSONArray path=frame.getJSONArray("path");
    List<Object> points=new ArrayList<>();
    for(int i=0;i<Math.min(path.length(),100);i++){
      JSONArray p=path.getJSONArray(i);points.add(point(p.getDouble(0),p.getDouble(1)));
    }
    call(line,"setPoints",List.class,points);
    if(!parking&&box.getChildCount()==1){
      TextView pin=new TextView(host);pin.setGravity(Gravity.CENTER);pin.setText("▲");
      pin.setTextColor(0xff0074dc);pin.setShadowLayer(5,0,0,0xffffffff);pin.setTextSize(25);
      box.addView(pin,new FrameLayout.LayoutParams(-2,-2,Gravity.CENTER));
    }
  }
  // Query the real, rendered projection after each camera change. Never read pixels.
  private Object offset125(double lat,double lon,double bearing,double right,double ahead)throws Exception{
    double h=Math.toRadians(bearing),c=Math.cos(h),s=Math.sin(h);
    return point(lat+(ahead*c-right*s)/110900.,lon+(right*c+ahead*s)/(111320.*Math.cos(Math.toRadians(lat))));
  }
  private void paintFusion125()throws Exception{
    if(box.getWidth()<100||box.getHeight()<96||(!ready&&positioned125))return;
    final double lat=frame.getDouble("lat"),lon=frame.getDouble("lon"),heading=frame.getDouble("bearing");
    if(!(heading>=0&&heading<=360))throw new IllegalArgumentException();
    final int key=frame.getInt("epoch125");
    final long token=++pose125,id=serial;
    final Object target=offset125(lat,lon,heading,0,8);
    float zoom=(float)Math.max(19.6,Math.min(21.4,20.8+Math.log(box.getHeight()/web.getResources().getDisplayMetrics().density/440.)/Math.log(2)));
    Object camera=type("model.CameraPosition").getConstructor(type("model.LatLng"),float.class,float.class,float.class)
       .newInstance(target,zoom,54f,(float)heading);
    Object update=type("CameraUpdateFactory").getMethod("newCameraPosition",camera.getClass()).invoke(null,camera);
    call(map,"moveCamera",type("CameraUpdate"),update);
    positioned125=true;
    if(!ready)return;
    web.postOnAnimation(()->{
      if(serial!=id||!ready||!fusion||token!=pose125||map==null)return;
      try{
        Object p=call(map,"getProjection");
        JSONArray points=new JSONArray();
        for(int z:new int[]{0,32})for(int x:new int[]{-8,8}){
          android.graphics.Point v=(android.graphics.Point)call(p,"toScreenLocation",type("model.LatLng"),offset125(lat,lon,heading,x,z));
          points.put(v.x/(double)box.getWidth());points.put(v.y/(double)box.getHeight());
        }
        web.evaluateJavascript("window.pose125?.("+key+","+points.toString()+")",null);
      }catch(Exception|LinkageError e){failed();}
    });
  }
  private void pick(Object pos)throws Exception{
    if(!ready||!web.isShown())return;
    double lat=pos.getClass().getField("latitude").getDouble(pos),lon=pos.getClass().getField("longitude").getDouble(pos);
    if(!Double.isFinite(lat)||!Double.isFinite(lon))return;
    close();
    web.evaluateJavascript("srPick116("+lat+","+lon+")",null);
  }
  private void failed(){
    boolean wasFusion=fusion;
    int failedEpoch=frame!=null?frame.optInt("epoch125"):-1;
    if(wasFusion)ready=false;
    close();
    if(web.isAttachedToWindow())web.evaluateJavascript(wasFusion?"window.fault125?.("+failedEpoch+")":"srMapFailed116()",null);
  }
  private void close(){
    if(fusion&&ready&&box!=null&&web.isAttachedToWindow())web.evaluateJavascript("window.lost125?.("+frame.optInt("epoch125")+")",null);
    if(ready&&web.isAttachedToWindow())web.evaluateJavascript("document.body.classList.remove('nativeReady120')",null);
    ++serial;web.removeCallbacks(watchdog);
    if(mapView!=null){
      if(running)for(String op:new String[]{"onPause","onStop"})try{call(mapView,op);}catch(Exception|LinkageError ignored){}
      try{call(mapView,"onDestroy");}catch(Exception|LinkageError ignored){}
    }
    if(gestures!=null&&gestures.getParent() instanceof ViewGroup)((ViewGroup)gestures.getParent()).removeView(gestures);
    gestures=null;ring=null;fixKind=padding=-1;explored=false;
    if(box!=null&&box.getParent() instanceof ViewGroup)((ViewGroup)box.getParent()).removeView(box);
    positioned125=false;fusion=false;box=null;mapView=null;map=null;marker=null;dark=null;centered=-1;line=null;frame=null;running=ready=false;
  }
  public void onActivityStarted(Activity a){if(a==host)started=true;}
  public void onActivityResumed(Activity a){if(a==host)resumed=true;}
  public void onActivityPaused(Activity a){if(a==host){resumed=false;close();}}
  public void onActivityStopped(Activity a){if(a==host){started=false;close();}}
  public void onActivityCreated(Activity a,Bundle b){}
  public void onActivitySaveInstanceState(Activity a,Bundle b){}
  public void onActivityDestroyed(Activity a){
    if(a==host){
      close();
      if(web.isAttachedToWindow())web.getViewTreeObserver().removeOnWindowFocusChangeListener(focus);
      a.getApplication().unregisterActivityLifecycleCallbacks(this);
    }
  }
}
