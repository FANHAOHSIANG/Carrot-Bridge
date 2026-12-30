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
  private static final int MAP_TYPE_HYBRID=4; // GoogleMap SDK constant, inlined in optimized builds.
  private final Activity host;
  private final WebView web;
  private final Noo116 noo;
  private final ViewTreeObserver.OnWindowFocusChangeListener focus=this::focusChanged;
  private boolean editing;
  private boolean resumed=true, started=true, running, ready;
  private long last, serial;
  private FrameLayout box;
  private View mapView;
  private Object map, line, outline, marker, ring;
  // The horizon and the route map share a key, but never a camera, a
  // lifecycle token or a touch surface. The parking map owns the route slot.
  private GooglePanel116 horizon;
  private boolean satellite;
  private int paddingTop=-1;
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

  private GooglePanel116(GooglePanel116 parent){
    host=parent.host;web=parent.web;noo=parent.noo;
  }
  private void closeBoth(){
    close();
    if(horizon!=null){horizon.close();horizon=null;}
  }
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
          v.getViewTreeObserver().removeOnWindowFocusChangeListener(focus);closeBoth();
        }
      });
      if(w.isAttachedToWindow())w.getViewTreeObserver().addOnWindowFocusChangeListener(focus);
    }
  }

  private void focusChanged(boolean focused){
    if(!focused||host.isDestroyed()||!web.isAttachedToWindow())return;
    editing=false;
    noo.refresh(host);
    if(!noo.available())closeBoth();
    web.evaluateJavascript("window.srKeyChanged116?.()",null);
  }
  @JavascriptInterface public String keyState(){return noo==null?"unsupported":noo.state();}
  @JavascriptInterface public boolean available(){return noo!=null&&noo.available();}
  // No key values cross the JS interface, including when changing or deleting one.
  @JavascriptInterface public void editKey(){
    web.post(()->{
      if(noo==null||editing||!resumed||!started||!web.isShown()||!web.hasWindowFocus()
          ||host.isFinishing()||host.isDestroyed())return;
      closeBoth();
      try{editing=true;noo.edit(host);}
      catch(Exception|LinkageError ignored){
        editing=false;
        Toast.makeText(host,"無法開啟 Google NOO 金鑰設定",Toast.LENGTH_LONG).show();
      }
    });
  }
  @JavascriptInterface public void hide(){web.post(this::close);}
  @JavascriptInterface public void hideFusion125(){
    web.post(()->{if(horizon!=null)horizon.close();});
  }
  @JavascriptInterface public void update(String data){
    if(!available()||data==null||data.length()>16384)return;
    web.post(()->{
      if(editing||!available()||!started||!resumed||!web.isShown()||!web.isAttachedToWindow()||host.isDestroyed()){closeBoth();return;}
      try{
        JSONObject next=new JSONObject(data);
        boolean park=next.optBoolean("park");
        if(next.optBoolean("fusion125")&&!park){
          if(horizon==null)horizon=new GooglePanel116(this);
          horizon.present(next,false,true);
        }else{
          if(park&&horizon!=null)horizon.close();
          present(next,park,false);
        }
      }catch(JSONException invalid){return;}
    });
  }
  private void present(JSONObject next,boolean park,boolean blend){
      try{
        boolean tilt=!park&&!blend&&next.optBoolean("tilted126");
        if(box!=null&&(park!=parking||blend!=fusion||tilt!=satellite))close();
        fusion=blend;
        parking=park;
        satellite=tilt;
        frame=next;
        last=SystemClock.uptimeMillis();
        if(box==null){
          if(!noo.activate(host)){failed();return;}
          open();
        }
        layout();
        if(map!=null)paint();
      }catch(Exception|LinkageError e){failed();}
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
      if(satellite)call(g,"setMapType",int.class,MAP_TYPE_HYBRID);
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
        paint();
        if(!fusion)web.evaluateJavascript("window.srMapLoaded119?.()",null);
      });
      if(!fusion){
        if(satellite)outline=routeLine(g,0xff221659,10f,0f);
        line=routeLine(g,satellite?0xff6943ff:0xff007bf5,satellite?6.5f:5f,1f);
      }
      paint();
    });
    web.postDelayed(()->{if(serial==id&&!ready)failed();},12000);
    web.postDelayed(watchdog,600);
  }
  private Object routeLine(Object g,int color,float width,float z)throws Exception{
    Object options=type("model.PolylineOptions").getConstructor().newInstance();
    call(options,"color",int.class,color);
    call(options,"width",float.class,width*web.getResources().getDisplayMetrics().density);
    call(options,"zIndex",float.class,z);
    return call(g,"addPolyline",type("model.PolylineOptions"),options);
  }
  // Draw a screen-facing car. The camera bearing already follows the vehicle.
  private Object vehicle(Object center)throws Exception{
    float density=Math.max(1f,web.getResources().getDisplayMetrics().density);
    android.graphics.Bitmap image=android.graphics.Bitmap.createBitmap(
        Math.round(34*density),Math.round(48*density),android.graphics.Bitmap.Config.ARGB_8888);
    android.graphics.Canvas c=new android.graphics.Canvas(image);c.scale(density,density);
    android.graphics.Paint p=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
    p.setColor(0x88061728);c.drawRoundRect(4,3,30,47,8,8,p);
    p.setColor(0xfff7fafc);c.drawRoundRect(6,3,28,44,6,6,p);
    p.setColor(0xff13334b);c.drawRoundRect(8,10,26,35,4,4,p);
    p.setColor(0xfff6fbff);c.drawRoundRect(10,18,24,29,2,2,p);
    p.setColor(0xffe42c3d);c.drawRect(7,38,13,41,p);c.drawRect(21,38,27,41,p);
    Object icon=type("model.BitmapDescriptorFactory").getMethod("fromBitmap",android.graphics.Bitmap.class).invoke(null,image);
    Object opt=type("model.MarkerOptions").getConstructor().newInstance();
    call(opt,"position",type("model.LatLng"),center);call(opt,"icon",type("model.BitmapDescriptor"),icon);
    opt.getClass().getMethod("anchor",float.class,float.class).invoke(opt,.5f,.5f);
    call(opt,"flat",boolean.class,false);
    return call(map,"addMarker",type("model.MarkerOptions"),opt);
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
    if(!satellite&&(dark==null||night!=dark)){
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
    int topPad=satellite?Math.min((int)(web.getHeight()*.55),pad+(int)(web.getHeight()*.42)):pad;
    if(padding!=pad||paddingTop!=topPad){
      map.getClass().getMethod("setPadding",int.class,int.class,int.class,int.class).invoke(map,0,topPad,0,pad);
      padding=pad;paddingTop=topPad;
    }
    // Do not keep restarting a tile load on every incoming fix.
    if(!ready&&centered!=-1)return;
    double lat=frame.getDouble("lat"),lon=frame.getDouble("lon");
    Object center=point(lat,lon);
    double zoom=parking?Math.max(.65,Math.min(2.4,frame.optDouble("zoom",1))):1;
    int request=frame.optInt("center",0);
    // A parked map may be explored. Do not snap it back on every heartbeat.
    if(centered!=request||appliedZoom!=zoom)explored=false;
    if(!parking||centered!=request||appliedZoom!=zoom||(!explored&&(lat!=lastLat||lon!=lastLon))){
      Object camera=type("model.CameraPosition").getConstructor(type("model.LatLng"),float.class,float.class,float.class)
          .newInstance(center,satellite?navigationZoom(frame.optDouble("speed126",0)):
              (float)(16.7+Math.log(zoom)/Math.log(2)),satellite?54f:0f,(float)frame.getDouble("bearing"));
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
    if(satellite){
      call(outline,"setPoints",List.class,points);
      call(line,"setColor",int.class,frame.optBoolean("held126")?0xff99abc0:0xff6943ff);
      if(marker==null)marker=vehicle(center);
      else call(marker,"setPosition",type("model.LatLng"),center);
    }else if(!parking&&box.getChildCount()==1){
      TextView pin=new TextView(host);pin.setGravity(Gravity.CENTER);pin.setText("▲");
      pin.setTextColor(0xff0074dc);pin.setShadowLayer(5,0,0,0xffffffff);pin.setTextSize(25);
      box.addView(pin,new FrameLayout.LayoutParams(-2,-2,Gravity.CENTER));
    }
  }
  static float navigationZoom(double metresPerSecond){
    double speed=Double.isFinite(metresPerSecond)?Math.max(0,Math.min(36,metresPerSecond)):0;
    return (float)(17.05-1.55*speed/36);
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
    // Display an independent, forward-looking SDK camera. Keep the SDK logo and
    // notices in the clear upper region, above the start of the SR fade.
    int pad=(int)Math.ceil(box.getHeight()*.65);
    if(padding!=pad){
      map.getClass().getMethod("setPadding",int.class,int.class,int.class,int.class).invoke(map,0,0,0,pad);
      padding=pad;
    }
    final Object target=offset125(lat,lon,heading,0,196);
    float zoom=(float)Math.max(15.0,Math.min(19.5,17.15+Math.log(box.getHeight()/web.getResources().getDisplayMetrics().density/277.)/Math.log(2)));
    Object camera=type("model.CameraPosition").getConstructor(type("model.LatLng"),float.class,float.class,float.class)
       .newInstance(target,zoom,43f,(float)heading);
    Object update=type("CameraUpdateFactory").getMethod("newCameraPosition",camera.getClass()).invoke(null,camera);
    call(map,"moveCamera",type("CameraUpdate"),update);
    positioned125=true;
    if(!ready)return;
    web.postOnAnimation(()->{
      if(serial!=id||!ready||!fusion||token!=pose125||map==null)return;
      try{
        Object p=call(map,"getProjection");
        JSONArray points=new JSONArray();
        for(int z:new int[]{80,150})for(int x:new int[]{-32,32}){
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
    if(!fusion&&ready&&web.isAttachedToWindow())web.evaluateJavascript("document.body.classList.remove('nativeReady120')",null);
    ++serial;web.removeCallbacks(watchdog);
    if(mapView!=null){
      if(running)for(String op:new String[]{"onPause","onStop"})try{call(mapView,op);}catch(Exception|LinkageError ignored){}
      try{call(mapView,"onDestroy");}catch(Exception|LinkageError ignored){}
    }
    if(gestures!=null&&gestures.getParent() instanceof ViewGroup)((ViewGroup)gestures.getParent()).removeView(gestures);
    gestures=null;ring=null;outline=null;fixKind=padding=paddingTop=-1;explored=false;satellite=false;
    if(box!=null&&box.getParent() instanceof ViewGroup)((ViewGroup)box.getParent()).removeView(box);
    positioned125=false;fusion=false;box=null;mapView=null;map=null;marker=null;dark=null;centered=-1;line=null;frame=null;running=ready=false;
  }
  public void onActivityStarted(Activity a){if(a==host)started=true;}
  public void onActivityResumed(Activity a){if(a==host)resumed=true;}
  public void onActivityPaused(Activity a){if(a==host){resumed=false;closeBoth();}}
  public void onActivityStopped(Activity a){if(a==host){started=false;closeBoth();}}
  public void onActivityCreated(Activity a,Bundle b){}
  public void onActivitySaveInstanceState(Activity a,Bundle b){}
  public void onActivityDestroyed(Activity a){
    if(a==host){
      closeBoth();
      if(web.isAttachedToWindow())web.getViewTreeObserver().removeOnWindowFocusChangeListener(focus);
      a.getApplication().unregisterActivityLifecycleCallbacks(this);
    }
  }
}
