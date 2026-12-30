package com.navipilot.obf;
import ai.onnxruntime.*;
import org.json.*;
import java.nio.*;
import java.io.*;
import java.util.*;

/** CPU inference. Output coordinates are unpadded SR image units in [0,416]. */
final class Detector124 implements AutoCloseable {
  private final OrtEnvironment env=OrtEnvironment.getEnvironment();
  private final OrtSession model;
  private final int side,rows,area;
  private int[] lookup=new int[0];
  private float[] predictions;
  private final FloatBuffer input;
  private final Map<Integer,List<Track>> tracks=new HashMap<>();
  private int seq=0;
  private static final int[] ids={0,1,2,3,5,7};
  static final class Track {
    int id,cls,hits; float x,y,w,h,dx,dy; long last;
    Track(float[] a,int id,long t,Track prev){
      this.id=id;cls=(int)a[5];last=t;hits=prev==null?1:prev.hits+1;
      x=(a[0]+a[2])/2;y=a[3];w=a[2]-a[0];h=a[3]-a[1];
      if(prev!=null){float dt=Math.max(1,t-prev.last);dx=.6f*(x-prev.x)/dt+.4f*prev.dx;dy=.6f*(y-prev.y)/dt+.4f*prev.dy;}
    }
  }
  Detector124(File f) throws Exception{
    try(OrtSession.SessionOptions opt=new OrtSession.SessionOptions()){
      opt.setIntraOpNumThreads(2);opt.setInterOpNumThreads(1);
      opt.addConfigEntry("session.intra_op.allow_spinning","0");
      model=env.createSession(f.getPath(),opt);
    }
    try{
      long[] shape=((TensorInfo)model.getInputInfo().get("images").getInfo()).getShape();
      side=(int)shape[3];rows=(int)shape[2];area=side*rows;
      if(!(side==640&&(rows==416||rows==640)||side==512&&rows==320||side==448&&rows==288||side==416&&rows==416))
        throw new IOException("input");
      input=ByteBuffer.allocateDirect(area*12).order(ByteOrder.nativeOrder()).asFloatBuffer();
    }catch(Exception|OutOfMemoryError failure){close();throw failure;}
  }
  void reset(){tracks.clear();}
  private static float limit(float v){return Math.max(0,Math.min(416,v));}
  private static float iou(float[] a,float[] b){
    float j=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
    return j/Math.max(1,(a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-j);
  }
  private static boolean heavy(int k){return k==2||k==5||k==7;}
  static List<float[]> decode(float[] data,int side,int px,int py,int sx,int sy){
    List<float[]> raw=new ArrayList<>(),kept=new ArrayList<>();
    boolean legacy=side==416;
    int n=legacy?48:data.length/84;
    if(data.length!=(legacy?288:n*84))throw new IllegalArgumentException("output");
    for(int i=0;i<n;i++){
      float p=0,l,t,r,b;int k=-1;
      if(legacy){
        l=data[6*i];t=data[6*i+1];r=data[6*i+2];b=data[6*i+3];p=data[6*i+4];k=(int)data[6*i+5];
      }else{
        for(int id:ids){float score=data[(4+id)*n+i];if(score>p){p=score;k=id;}}
        l=data[i]-data[2*n+i]/2;t=data[i+n]-data[3*n+i]/2;
        r=data[i]+data[2*n+i]/2;b=data[i+n]+data[3*n+i]/2;
      }
      if(!(p>=.4f&&p<=1)||!(heavy(k)||k==0||k==1||k==3))continue;
      float[] a={limit((l-px)*416/sx),limit((t-py)*416/sy),limit((r-px)*416/sx),limit((b-py)*416/sy),p,k};
      if(a[2]>a[0]+1&&a[3]>a[1]+1)raw.add(a);
    }
    raw.sort((a,b)->Float.compare(b[4],a[4]));
    outer:for(float[] a:raw){
      for(float[] b:kept)if((a[5]==b[5]||heavy((int)a[5])&&heavy((int)b[5]))&&iou(a,b)>.48f)continue outer;
      kept.add(a);if(kept.size()==48)break;
    }
    return kept;
  }
  JSONArray associate(List<float[]> rows,int source,long ms)throws Exception{
    List<Track> prev=tracks.get(source),next=new ArrayList<>();
    if(prev==null)prev=new ArrayList<>();
    Set<Integer> used=new HashSet<>();JSONArray out=new JSONArray();
    for(float[] a:rows){
      double best=1.25;Track found=null;
      for(Track b:prev){
        long dt=ms-b.last;
        if(dt<=0||dt>1100||used.contains(b.id)||b.cls!=(int)a[5])continue;
        double dx=((a[0]+a[2])/2-b.x-b.dx*dt)/Math.max(12,b.w);
        double dy=(a[3]-b.y-b.dy*dt)/Math.max(12,b.h);
        double d=Math.hypot(dx,dy)+.52*Math.abs(Math.log((a[2]-a[0])/b.w));
        if(d<best){best=d;found=b;}
      }
      Track cur=new Track(a,found==null?++seq:found.id,ms,found);
      used.add(cur.id);next.add(cur);
      JSONArray row=new JSONArray();for(float v:a)row.put(Math.round(v*100)/100.);
      out.put(row.put(cur.id).put(cur.hits));
    }
    for(Track b:prev)if(!used.contains(b.id)&&ms>b.last&&ms-b.last<=1050&&next.size()<80)next.add(b);
    tracks.put(source,next);return out;
  }
  // Bilateral bright red tail lamps are a visual cue, not proof of braking.
  private static boolean tail(int[] px,int w,int h,JSONArray b)throws Exception{
    int cls=b.getInt(5);if(!heavy(cls)||b.getInt(7)<2)return false;
    int x=(int)(b.getDouble(0)*w/416),y=(int)(b.getDouble(1)*h/416);
    int dx=(int)(b.getDouble(2)*w/416)-x,dy=(int)(b.getDouble(3)*h/416)-y;
    if(dx<24||dy<16)return false;
    for(int side:new int[]{0,2}){
      int hits=0;
      for(int v=y+dy*2/5;v<y+dy*9/10;v++)
        for(int u=x+dx*side/3;u<x+dx*(side+1)/3;u++){
          int col=px[v*w+u],r=(col>>16)&255,g=(col>>8)&255,bl=col&255;
          if(r>168&&r>g*1.65&&r>bl*1.45)hits++;
        }
      if(hits<Math.max(4,dx*dy/350))return false;
    }
    return true;
  }
  JSONObject infer(int[] pixels,int w,int h,int source,long ms)throws Exception{
    if(w<1||h<1||pixels.length!=w*h)throw new IllegalArgumentException("frame");
    // The packaged 416 model first resizes the square input to 640x480.
    // Fit in that space, then invert its resize when filling the input buffer.
    int netW=side==416?640:side,netH=side==416?480:rows;
    float scale=Math.min((float)netW/w,(float)netH/h);
    int sw=Math.max(1,Math.min(side,Math.round(scale*w*side/netW)));
    int sh=Math.max(1,Math.min(rows,Math.round(scale*h*rows/netH)));
    int px=(side-sw)/2,py=(rows-sh)/2;
    int sum=0,count=0;
    for(int y=h/6;y<h*2/3;y+=8)for(int x=w/8;x<w*7/8;x+=8){sum+=(pixels[y*w+x]>>8)&255;count++;}
    int level=sum/Math.max(1,count);
    input.clear();
    if(lookup.length!=sw)lookup=new int[sw];
    for(int j=0;j<sw;j++)lookup[j]=(int)((j+.5)*w/sw);
    final float pad=114f/255f;
    // One pass over the RGB source, reuse the direct CHW tensor.
    for(int y=0;y<rows;y++){
      final int base=((int)((y-py+.5)*h/sh))*w;
      for(int x=0;x<side;x++){
        int i=y*side+x;float r=pad,g=pad,b=pad;
        if(x>=px&&x<px+sw&&y>=py&&y<py+sh){
          int rgb=pixels[base+lookup[x-px]];
          r=((rgb>>>16)&255)/255f;g=((rgb>>>8)&255)/255f;b=(rgb&255)/255f;
        }
        input.put(i,r);input.put(i+area,g);input.put(i+2*area,b);
      }
    }
    input.rewind();
    try(OnnxTensor t=OnnxTensor.createTensor(env,input,new long[]{1,3,rows,side});
        OrtSession.Result r=model.run(Collections.singletonMap("images",t))){
      FloatBuffer f=((OnnxTensor)r.get(0)).getFloatBuffer();
      if(predictions==null||predictions.length!=f.remaining())predictions=new float[f.remaining()];
      float[] a=predictions;f.get(a);
      JSONArray boxes=associate(decode(a,side,px,py,sw,sh),source,ms);
      for(int j=0;j<boxes.length();j++){
        JSONArray row=boxes.getJSONArray(j);row.put(tail(pixels,w,h,row));
      }
      return new JSONObject().put("luma124",level).put("boxes",boxes);
    }
  }
  public void close(){try{model.close();}catch(OrtException ignored){}}
}
