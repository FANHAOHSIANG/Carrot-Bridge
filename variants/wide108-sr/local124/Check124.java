package com.navipilot.obf;
import java.io.*;
import java.util.*;
import org.json.*;
public class Check124 {
 static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] a)throws Exception{
  try(Detector124 d=new Detector124(new File("yolo11s.onnx"));SrNet lanes=new SrNet(new File("."),true)){
    int[] pixels=new int[416*416];
    JSONObject x=lanes.run(pixels,pixels,true);
    check(x.has("lines")&&x.has("curves")&&x.getJSONArray("boxes").length()==0);
    check(d.infer(pixels,416,416,0,100).has("boxes"));
    float[] box={123,144,190,220,.8f,3};
    List<float[]> boxes=Collections.singletonList(box);
    int id=d.associate(boxes,0,200).getJSONArray(0).getInt(6);
    check(d.associate(boxes,1,400).getJSONArray(0).getInt(6)!=id);
    check(d.associate(boxes,0,720).getJSONArray(0).getInt(6)==id);
    check(d.associate(Collections.emptyList(),0,820).length()==0);
    check(d.associate(boxes,0,2120).getJSONArray(0).getInt(6)!=id);
    d.reset();check(d.associate(boxes,0,2220).getJSONArray(0).getInt(7)==1);
    System.out.println("PASS Java ONNX, LSTR, independent camera IDs, no missing objects held, TTL and resets");
  }
 }
}
