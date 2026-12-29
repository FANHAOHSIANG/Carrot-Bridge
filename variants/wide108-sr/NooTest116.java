package com.navipilot.obf;

import com.navipilot.google.GoogleKeyGate;
import java.io.File;
import java.nio.file.Files;

/** Run against the original NOO process gate. No Android device or Google calls. */
public final class NooTest116 {
  private static final GoogleKeyGate gate=new GoogleKeyGate();
  private static int edits, installs;
  private static String fixture="";
  private static boolean failed;
  public static void show(Object host){edits++;}
  public static GoogleKeyGate.Result initialize(Object host){
    if(failed)throw new IllegalStateException();
    return gate.initialize(fixture,k->installs++);
  }
  public static void main(String[] args)throws Exception{
    File dir=Files.createTempDirectory("sr-noo-").toFile();
    File saved=new File(dir,"google-key-v1.bin");
    Object host=new Object();
    try{
      Noo116 n=new Noo116(dir,NooTest116.class,Object.class,Object.class);
      assert !n.available()&&!n.activate(host)&&"empty".equals(n.state());
      n.edit(host);assert edits==1;
      assert saved.createNewFile();
      fixture="first";n.refresh(host);
      assert n.available()&&installs==0&&"stored".equals(n.state());
      failed=true;assert !n.activate(host)&&"error".equals(n.state());
      failed=false;n.refresh(host);
      assert n.activate(host)&&n.activate(host)&&installs==1;
      n.edit(host);n.refresh(host);
      assert n.available()&&edits==2&&installs==1;
      fixture="replacement";n.refresh(host);
      assert !n.available()&&"restart".equals(n.state())&&installs==1;
      Noo116 again=new Noo116(dir,NooTest116.class,Object.class,Object.class);
      assert !again.activate(host)&&"restart".equals(again.state());
      assert saved.delete();fixture="";n.refresh(host);
      assert !n.available()&&!n.activate(host)&&"empty".equals(n.state());
      assert saved.createNewFile();fixture="first";n.refresh(host);
      assert n.available()&&n.activate(host)&&installs==1;
      System.out.println("PASS shared NOO editor, first use, existing key, error, cancel, replace, re-entry and clear");
    }finally{saved.delete();dir.delete();}
  }
}
