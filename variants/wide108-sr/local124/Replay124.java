package com.navipilot.obf;
import java.io.*;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import org.json.*;
public class Replay124 {
 public static void main(String[] args)throws Exception{
  for(String f:args[1].split(","))try(Detector124 net=new Detector124(new File(f+".onnx"));PrintWriter w=new PrintWriter(args[0]+"-"+f+".jsonl")){
   long at=0;String last="";
   for(int i=2;i<args.length;i++){
    File file=new File(args[i]);String key=file.getName().split("_")[0];if(!key.equals(last)||!key.startsWith("h"))net.reset();last=key;
    BufferedImage im=ImageIO.read(file);int a=im.getWidth(),b=im.getHeight();int[] pixels=im.getRGB(0,0,a,b,null,0,a);
    long start=System.nanoTime();JSONObject row=net.infer(pixels,a,b,0,at+=250);
    w.println(row.put("ms",(System.nanoTime()-start)/1000000.).put("name",file.getName()));w.flush();
   }
  }
 }
}
