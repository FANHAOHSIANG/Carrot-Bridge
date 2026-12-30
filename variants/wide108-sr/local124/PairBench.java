package com.navipilot.obf;
import java.io.*;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import org.json.*;
public class PairBench{
 public static void main(String[] args)throws Exception{
  try(Detector124 a=new Detector124(new File("yolo11s.onnx"));Detector124 b=new Detector124(new File("rect640.onnx"))){
   Detector124[] nets={a,b};
   long time=0;String last="";
   for(int i=-4;i<args.length;i++){
    File file=new File(args[Math.max(0,i)]);
    BufferedImage im=ImageIO.read(file);int w=im.getWidth(),h=im.getHeight();
    int[] pixels=im.getRGB(0,0,w,h,null,0,w);time+=250;
    String seg=file.getName().split("_")[0];if(!seg.equals(last)||i==0){a.reset();b.reset();last=seg;}
    JSONObject row=new JSONObject().put("name",file.getName());
    for(int k=0;k<2;k++){
      int which=(i+k)&1;
      long before=System.nanoTime();
      JSONObject out=nets[which].infer(pixels,w,h,0,time);
      double elapsed=(System.nanoTime()-before)*.000001;
      row.put(which==0?"square":"rect",out.put("ms",elapsed));
    }
    if(i>=0)System.out.println(row);
   }
  }
 }
}
