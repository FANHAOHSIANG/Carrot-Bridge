package com.navipilot.obf;

import android.content.SharedPreferences;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;

// Keep the original click action. The collapsed grip is the actual hit area.
public final class Edge107 implements View.OnTouchListener {
  private final TextView tab;
  private final FrameLayout root;
  private final SharedPreferences prefs;
  private final int w,h,slop;
  private float fromX,fromY,dragX,dragY,level;
  private boolean left,drag;
  public static void bind(TextView tab){
    android.content.Context ctx=tab.getContext();
    while(ctx instanceof android.content.ContextWrapper){
      if(ctx instanceof android.app.Activity){Nearby111.attach((android.app.Activity)ctx);break;}
      android.content.Context base=((android.content.ContextWrapper)ctx).getBaseContext();
      if(base==ctx)break;
      ctx=base;
    }
    if(tab.getParent() instanceof FrameLayout)new Edge107(tab,(FrameLayout)tab.getParent());
  }
  private Edge107(TextView t,FrameLayout parent){
    tab=t;root=parent;
    prefs=t.getContext().getSharedPreferences("sr-tab",0);
    float d=t.getResources().getDisplayMetrics().density;
    w=Math.round(32*d);h=Math.round(44*d);
    slop=ViewConfiguration.get(t.getContext()).getScaledTouchSlop();
    level=prefs.getFloat("level",.68f);left=prefs.getBoolean("left",false);
    t.setText("SR");t.setTextSize(12);t.setTypeface(Typeface.DEFAULT_BOLD);
    t.setGravity(Gravity.CENTER);t.setPadding(0,0,0,0);t.setSingleLine(true);
    t.setContentDescription("開啟 SR 3D，拖曳可移動");
    t.setOnLongClickListener(null);t.setLongClickable(false);
    t.setOnTouchListener(this);
    parent.addOnLayoutChangeListener((v,l,y,r,b,ol,oy,or,ob)->{
      if(!drag&&(r-l!=or-ol||b-y!=ob-oy))tab.post(this::dock);
    });
    dock();
  }
  private Insets safe(){
    WindowInsets i=root.getRootWindowInsets();
    return i==null?Insets.NONE:i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
  }
  private int height(Insets inset){return Math.max(1,root.getHeight()-h-inset.top-inset.bottom);}
  private void place(int x,int y){
    FrameLayout.LayoutParams p=(FrameLayout.LayoutParams)tab.getLayoutParams();
    int g=Gravity.TOP|Gravity.LEFT;
    if(p.width==w&&p.height==h&&p.leftMargin==x&&p.topMargin==y&&p.gravity==g)return;
    p.width=w;p.height=h;p.gravity=g;p.setMargins(x,y,0,0);tab.setLayoutParams(p);
  }
  private void dock(){
    Insets i=safe();
    float r=w*.42f,a=left?0:r,b=left?r:0;
    GradientDrawable bg=new GradientDrawable();
    bg.setCornerRadii(new float[]{a,a,b,b,b,b,a,a});
    bg.setColor(0xe214485d);bg.setStroke(Math.max(1,w/32),0x998be2da);
    tab.setBackground(bg);tab.setAlpha(.84f);
    place(left?i.left:Math.max(i.left,root.getWidth()-w-i.right),i.top+Math.round(level*height(i)));
  }
  public boolean onTouch(View v,MotionEvent e){
    float x=e.getRawX(),y=e.getRawY(),dx=x-fromX,dy=y-fromY;
    switch(e.getActionMasked()){
      case MotionEvent.ACTION_DOWN:
        drag=false;fromX=x;fromY=y;dragX=tab.getLeft();dragY=tab.getTop();
        root.requestDisallowInterceptTouchEvent(true);tab.setAlpha(1f);break;
      case MotionEvent.ACTION_MOVE:
        if(Math.hypot(dx,dy)>slop)drag=true;
        if(drag){
          Insets i=safe();
          place(Math.max(i.left,Math.min(root.getWidth()-w-i.right,Math.round(dragX+dx))),
                Math.max(i.top,Math.min(i.top+height(i),Math.round(dragY+dy))));
        }
        break;
      case MotionEvent.ACTION_UP:
        root.requestDisallowInterceptTouchEvent(false);
        if(drag){
          Insets i=safe();left=dragX+dx+w*.5f<root.getWidth()*.5f;
          level=Math.min(1f,Math.max(0f,(dragY+dy-i.top)/height(i)));
          prefs.edit().putBoolean("left",left).putFloat("level",level).apply();
        }
        boolean click=!drag;drag=false;dock();if(click)tab.performClick();break;
      case MotionEvent.ACTION_CANCEL:
        root.requestDisallowInterceptTouchEvent(false);drag=false;dock();break;
    }
    return true;
  }
}
