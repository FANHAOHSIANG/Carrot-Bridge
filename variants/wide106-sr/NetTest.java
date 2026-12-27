package com.navipilot.obf;
import java.io.*;
import java.nio.*;
import org.json.*;

public class NetTest {
  public static void main(String[] arg)throws Exception{
    int[] input=new int[416*416];
    for(int i=0;i<input.length;i++)input[i]=0xff000000|((i%416)*255/416)*65793;
    try(SrNet n=new SrNet(new File("/tmp"))){
      for(boolean rgb:new boolean[]{true,false}){
        JSONObject result=n.run(input,input,rgb);
        System.out.println("Java ORT original models RGB="+rgb+" output "+result.toString().substring(0,Math.min(150,result.toString().length())));
        if(!result.has("lines")||!result.has("curves")||!result.has("boxes"))throw new AssertionError();
      }
    }
    int count=3549;
    FloatBuffer p=FloatBuffer.allocate(count*42),m=FloatBuffer.allocate(32*104*104);
    for(int i=0;i<2;i++){
      p.put(i,120);p.put(count+i,300);p.put(2*count+i,80);p.put(3*count+i,200);
      p.put(5*count+i,.9f);p.put(10*count+i,1f);
    }
    for(int i=50;i<101;i++)m.put(i*104+30,1f);
    JSONArray lines=SrNet.segments(p,m);
    if(lines.length()!=1||lines.getJSONArray(0).getInt(4)!=30)throw new AssertionError();
    System.out.println("Segmentation mask and NMS OK");
  }
}
