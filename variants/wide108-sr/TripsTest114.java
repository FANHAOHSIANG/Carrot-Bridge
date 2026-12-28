package com.navipilot.obf;
import java.io.*;
import java.nio.file.*;
class TripsTest114{
 public static void main(String[] args)throws Exception{
  File d=Files.createTempDirectory("trips").toFile();
  Trips114 t=new Trips114(d);
  assert t.sample(false,0,0)==0;
  assert t.sample(true,100,100)==1;
  assert t.open.createNewFile();
  assert t.sample(false,300,300)==0;
  assert t.sample(true,30000,30000)==0;
  assert t.sample(false,32000,32000)==0;
  assert t.sample(false,34000,34000)==-1;
  t.finish(true);
  assert t.list()[0].getName().equals("100.done");
  assert t.sample(true,40000,40000)==1;
  assert t.open.createNewFile();
  assert t.sample(true,140000,140000)==1;
  assert t.open.createNewFile();
  t=new Trips114(d);
  assert t.list().length==3&&t.list()[0].getName().equals("140000.partial");
  assert t.list()[1].getName().equals("40000.partial");
  for(int i=0;i<72;i++)new File(d,(200000+i)+".done").createNewFile();
  t.prune();assert t.list().length==60;
  System.out.println("Trip boundaries, transient disconnect, restart, incomplete records and retention OK");
 }
}
