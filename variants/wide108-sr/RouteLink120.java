package com.navipilot.obf;

import java.io.*;
import java.net.*;
import java.util.*;
import java.security.*;
import org.json.*;

/** Paired route and measured-fix sockets. A plan owns one ordered progress stream.
 * No speed targets, steering commands or map-derived positions are transmitted. */
final class RouteLink120 implements Closeable {
  final Socket socket=new Socket(Proxy.NO_PROXY);
  DataInputStream in;
  DataOutputStream out;
  String prefix;
  int seq;
  static final SecureRandom rng=new SecureRandom();
  void open(String host)throws Exception{
    if(!Nearby111.local(host))throw new IOException();
    socket.connect(new InetSocketAddress(host,7000),2000);
    socket.setSoTimeout(3000);
    byte[] nonce=new byte[16];rng.nextBytes(nonce);
    String ws=Base64.getEncoder().encodeToString(nonce);
    in=new DataInputStream(new BufferedInputStream(socket.getInputStream()));
    out=new DataOutputStream(new BufferedOutputStream(socket.getOutputStream()));
    out.writeBytes("GET /ws/sr110 HTTP/1.1\r\nHost: "+host+":7000\r\nOrigin: http://localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"+
      "Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: "+ws+"\r\nSec-WebSocket-Protocol: carrot-sr110\r\n\r\n");
    out.flush();
    StringBuilder h=new StringBuilder();
    while(h.length()<8192){
      h.append((char)in.readUnsignedByte());
      if(h.length()>=4&&h.substring(h.length()-4).equals("\r\n\r\n"))break;
    }
    String accept=Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1")
      .digest((ws+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes("US-ASCII")));
    boolean accepted=false,protocol=false;
    for(String line:h.toString().split("\r\n")){
      String[] pair=line.split(":",2);
      if(pair.length==2){
        if(pair[0].equalsIgnoreCase("Sec-WebSocket-Accept"))accepted=pair[1].trim().equals(accept);
        if(pair[0].equalsIgnoreCase("Sec-WebSocket-Protocol"))protocol=pair[1].trim().equals("carrot-sr110");
      }
    }
    if(!h.toString().startsWith("HTTP/1.1 101 ")||!accepted||!protocol)throw new IOException();
    String challenge=read(64),client=Pair111.nonce();
    if(!challenge.matches("[0-9a-f]{32}"))throw new IOException();
    write(1,client.getBytes("US-ASCII"));prefix="sr110/"+challenge+"/"+client+"/";
  }
  private void write(int op,byte[] data)throws Exception{
    int n=data.length;
    if(n>5600)throw new IOException();
    byte[] mask=new byte[4];rng.nextBytes(mask);
    out.writeByte(128|op);out.writeByte(128|minLen(n));
    if(n>=126)out.writeShort(n);
    out.write(mask);for(int i=0;i<n;i++)data[i]^=mask[i%4];
    out.write(data);out.flush();
  }
  static int minLen(int n){return Math.min(n,126);}
  private String read(int limit)throws Exception{
    for(int i=0;i<4;i++){
      int op=in.readUnsignedByte(),n=in.readUnsignedByte();
      if(n>127||op!=129&&op!=137&&op!=138)throw new IOException();
      long sz=n==126?in.readUnsignedShort():n==127?in.readLong():n;
      if(sz<0||sz>limit||op!=129&&sz>125)throw new IOException();
      byte[] bytes=new byte[(int)sz];in.readFully(bytes);
      if(op==129)return new String(bytes,"UTF-8");
      if(op==137)write(10,bytes);
    }
    throw new IOException();
  }
  JSONObject call(JSONObject req,boolean route)throws Exception{
    return exchange(req,route,route?9500000:8192);
  }
  JSONObject exchange(JSONObject req,boolean route,int limit)throws Exception{
    socket.setSoTimeout(route?16000:2000);
    req.put("id",++seq);
    String payload=SrNav.seal120(prefix+"c/"+seq,req.toString(),true);
    if(payload.isEmpty())throw new IOException();
    write(1,payload.getBytes("US-ASCII"));
    JSONObject result=new JSONObject(SrNav.seal120(prefix+"s/"+seq,read(limit),false));
    if(result.getInt("id")!=seq||result.has("error"))throw new IOException();
    return result;
  }
  public void close()throws IOException{socket.close();}

  /** Exactly one writer and one pending sample, including across pause/resume.
   * The queue holds measurement times, never a renewable age. */
  static final class Session implements Closeable {
    final String host,key=Pair111.nonce();
    final java.util.function.LongSupplier clock;
    final java.util.concurrent.ExecutorService writer=java.util.concurrent.Executors.newSingleThreadExecutor();
    volatile RouteLink120 link;
    volatile boolean closed;
    volatile long syncedUntil;
    volatile String ack="",initial="";
    private long generation,sequence,retry;
    private String request,shape;
    private boolean sending;
    private Sample pending;
    static final class Sample {
      final String state;
      final int segment;
      final double fraction;
      final long stamp;
      Sample(String s,int i,double f,long t){state=s;segment=i;fraction=f;stamp=t;}
    }
    Session(String address,java.util.function.LongSupplier timer){host=address;clock=timer;}
    private JSONObject openPlan()throws Exception{
      RouteLink120 next=new RouteLink120();
      link=next;
      if(closed){next.close();throw new IOException();}
      next.open(host);
      JSONObject result=next.call(new JSONObject(request),true);
      if(closed||result.optInt("sync")!=1||result.getLong("generation")<=0)throw new IOException();
      String geometry=result.getJSONArray("path").toString()+result.getJSONArray("steps").toString()+result.optString("profile");
      if(shape!=null&&!shape.equals(geometry))throw new IOException("route changed");
      shape=geometry;generation=result.getLong("generation");sequence=0;
      result.remove("profile");
      return result;
    }
    JSONObject start(JSONObject args)throws Exception{
      if(!"route".equals(args.getString("op"))||request!=null)throw new IOException();
      request=new JSONObject().put("op","route").put("sync",1).put("traffic",true)
        .put("start",args.getJSONArray("start")).put("end",args.getJSONArray("end"))
        .put("style",args.getString("style")).put("heading",args.opt("heading")).toString();
      return openPlan();
    }
    // A projected UI position or Android fallback is never a new C4 sample.
    void measured(Guide120 g,long ts,double accuracy,double speed,double bearing,boolean fromC4){
      if(fromC4&&g.measured(ts)&&accuracy<=12&&(speed<2||Double.isFinite(bearing))){
        send("active",g.measuredIndex,g.measuredFraction,ts);
      }else if(fromC4||g.arrived||g.off>=0){
        send(g.off>=0?"off_route":"waiting",-1,0,ts);
      }
    }
    synchronized void send(String state,int i,double fraction,long stamp){
      if(closed)return;
      if(!"active".equals(state)){syncedUntil=0;ack="";}
      pending=new Sample(state,i,fraction,stamp);
      if(!sending){sending=true;writer.execute(this::drain);}
    }
    private void drain(){
      for(;;){
        Sample s;
        synchronized(this){
          s=pending;pending=null;
          if(s==null||closed){sending=false;return;}
        }
        try{publish(s);}catch(Exception err){
          syncedUntil=0;ack="";disconnect();retry=clock.getAsLong()+1200;
        }
      }
    }
    private void publish(Sample s)throws Exception{
      if(link==null){
        if(clock.getAsLong()<retry||!"active".equals(s.state))return;
        openPlan();
      }
      long now=clock.getAsLong(),age=now-s.stamp;
      String state=s.state;
      if(!"off_route".equals(state)&&!"replanning".equals(state)&&!"active".equals(state))state="waiting";
      if("active".equals(state)&&(age<0||age>=1200||s.segment<0||!(s.fraction>=0&&s.fraction<=1)))state="waiting";
      JSONObject req=new JSONObject().put("op","progress").put("state",state).put("generation",generation).put("sequence",++sequence);
      if("active".equals(state))req.put("segment",s.segment).put("fraction",s.fraction).put("ageMs",age);
      JSONObject r=link.exchange(req,false,1600000);
      if(closed||r.optLong("generation")!=generation||r.optLong("sequence")!=sequence)throw new IOException();
      long until=s.stamp+1200;
      boolean live="active".equals(state)&&"active".equals(r.optString("state"))&&clock.getAsLong()<until;
      synchronized(this){
        if(closed||pending!=null&&!"active".equals(pending.state))return;
        ack=live?r.toString():"";syncedUntil=live?until:0;
      }
    }
    String read(){return !closed&&clock.getAsLong()<syncedUntil?ack:"";}
    private void disconnect(){
      RouteLink120 w=link;link=null;
      if(w!=null)try{w.close();}catch(IOException ignored){}
    }
    public synchronized void close(){
      closed=true;pending=null;syncedUntil=0;ack="";
      writer.shutdownNow();disconnect();
    }
  }
}
