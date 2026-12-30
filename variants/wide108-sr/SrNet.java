package com.navipilot.obf;

import ai.onnxruntime.*;
import org.json.*;
import java.nio.*;
import java.util.*;
import java.io.*;

// All coordinates sent to the display are image measurements, never control messages.
final class SrNet implements AutoCloseable {
  private final OrtEnvironment env=OrtEnvironment.getEnvironment();
  private final OrtSession[] net=new OrtSession[3];
  private final FloatBuffer buffer=ByteBuffer.allocateDirect(416*416*12).order(ByteOrder.nativeOrder()).asFloatBuffer();
  private static final int N=3549, S=104;
  static final String[] files={"lane.onnx","vision/lstr.onnx","vision/vehicle.onnx","vision/yolo11s.onnx"};
  SrNet(File dir) throws Exception {this(dir,false);}
  SrNet(File dir,boolean upgraded) throws Exception {
    try(OrtSession.SessionOptions setup=new OrtSession.SessionOptions()){
      setup.setIntraOpNumThreads(1);
      setup.setInterOpNumThreads(1);
      setup.addConfigEntry("session.intra_op.allow_spinning","0");
      for(int i=upgraded?1:2;i>=0;i--){
        File file=new File(dir,new File(files[i]).getName());
        if(i==0&&!file.exists())continue;
        try{net[i]=env.createSession(file.getPath(),setup);}
        catch(OrtException failure){if(i==2)throw failure;}
      }
    }catch(Exception|OutOfMemoryError e){close();throw e;}
  }
  boolean segmentation(){return net[0]!=null;}
  boolean lstr(){return net[1]!=null;}
  public void close(){for(OrtSession n:net)if(n!=null)try{n.close();}catch(Exception ignored){}}
  private OnnxTensor rgb(int[] image) throws OrtException {
    buffer.clear();
    for(int ch=16;ch>=0;ch-=8)for(int c:image)buffer.put(((c>>>ch)&255)*(1f/255f));
    buffer.rewind();
    return OnnxTensor.createTensor(env,buffer,new long[]{1,3,416,416});
  }
  private static FloatBuffer out(OrtSession.Result r,int i,int size){
    FloatBuffer f=((OnnxTensor)r.get(i)).getFloatBuffer();
    if(f.remaining()!=size)throw new IllegalStateException("incompatible output");
    return f;
  }
  // Decode sparse scan lines directly from mask prototypes. Cap work on noisy frames.
  static JSONArray segments(FloatBuffer p,FloatBuffer masks) throws Exception {
    List<float[]> raw=new ArrayList<>(),kept=new ArrayList<>();
    for(int i=0;i<N;i++){
      int type=-1;float best=.41f;
      for(int k=0;k<6;k++){
        float score=p.get((4+k)*N+i);
        if(score>best){best=score;type=k;}
      }
      if(type<0||type==3||type==4)continue;
      float w=p.get(2*N+i)/4,h=p.get(3*N+i)/4,x=p.get(i)/4-w/2,y=p.get(N+i)/4-h/2;
      if(w>0&&h>=3&&y+h>=50&&x+w>0&&x<S)raw.add(new float[]{x,y,x+w,y+h,best,type,i,w*h});
    }
    raw.sort((a,b)->Float.compare(b[4],a[4]));
    JSONArray lines=new JSONArray();
    outer:for(float[] a:raw){
      if(kept.size()>=20)break;
      for(float[] b:kept){
        float u=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]));
        float v=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
        if(u*v*3>a[7]+b[7])continue outer;
      }
      kept.add(a);
      JSONArray line=new JSONArray().put((int)a[5]).put((int)(a[4]*100));
      int valid=0;
      for(int y=50;y<=100;y+=2){
        int count=0,sum=0;
        if(y>=a[1]-1&&y<=a[3])
          for(int x=Math.max(0,(int)a[0]);x<=Math.min(103,(int)a[2]);x++){
            float logit=0;
            for(int k=0;k<32;k++)logit+=p.get((10+k)*N+(int)a[6])*masks.get(k*S*S+y*S+x);
            if(logit>0){sum+=x;count++;}
          }
        if(count>=1&&count<=12){line.put(sum/(double)count);valid++;}
        else line.put(-1);
      }
      if(valid>=3)lines.put(line);
    }
    return lines;
  }
  JSONObject run(int[] square,int[] letterbox,boolean color) throws Exception {
    JSONObject frame=new JSONObject();
    frame.put("lines",new JSONArray());
    if(segmentation())try(OnnxTensor t=rgb(square); OrtSession.Result result=net[0].run(Collections.singletonMap("images",t))){
      frame.put("lines",segments(out(result,0,42*N),out(result,1,32*S*S)));
    }
    JSONArray curves=new JSONArray(),boxes=new JSONArray();
    try(OnnxTensor t=rgb(color?letterbox:square)){
      Map<String,OnnxTensor> input=Collections.singletonMap("images",t);
      if(color&&lstr())try(OrtSession.Result result=net[1].run(input)){
        FloatBuffer prob=out(result,0,14),coef=out(result,1,56);
        for(int i=0;i<7;i++)if(prob.get(2*i+1)-prob.get(2*i)>=1.4){
          JSONArray c=new JSONArray();
          for(int j=0;j<8;j++)c.put((double)coef.get(8*i+j));
          curves.put(c);
        }
      }
      if(net[2]!=null)try(OrtSession.Result result=net[2].run(input)){
        FloatBuffer f=out(result,0,48*6);
        for(int i=0;i<f.limit();i+=6){
          if(!(f.get(i+4)>=.4f))continue;
          JSONArray b=new JSONArray();
          for(int j=0;j<6;j++){
            double v=f.get(i+j);
            if(color&&(j==1||j==3))v=(v-78)*1.6;
            b.put(Math.round(v*100)/100.);
          }
          boxes.put(b);
        }
      }
    }
    return frame.put("curves",curves).put("boxes",boxes).put("rgb",color);
  }
}
