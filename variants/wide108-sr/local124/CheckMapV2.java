package com.navipilot.obf;
import java.io.*;
import java.nio.file.*;
import org.json.*;
public class CheckMapV2 {
 public static void main(String[] args)throws Exception {
   String v="2026123002";File dir=Files.createTempDirectory("mapv2").toFile();
   try{
    for(int i=0;i<args.length;i++){
     File src=new File(args[i]),dest=new File(dir,"map.zip");
     Files.copy(src.toPath(),dest.toPath(),StandardCopyOption.REPLACE_EXISTING);
     MapPack124.Offer offer=new MapPack124.Offer(v,MapPack124.sha(dest),"https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/sr-tw-map-data/"+MapPack124.PREFIX+v+".zip",dest.length());
     try{MapPack124.stage(dir,offer);throw new AssertionError("unexpectedly accepted "+src);}
     catch(IOException e){System.out.println("Rejected "+src+" "+e.getMessage());}
     if(new File(dir,MapPack124.POI).exists())throw new AssertionError("partially replaced");
    }
   }finally{MapPackTest124.remove(dir);}
 }
}
