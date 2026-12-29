package com.navipilot.obf;

import java.io.*;
import java.net.*;
import java.util.*;
import java.security.*;
import org.json.*;

/** Small paired SR110 client for measured fixes and, only on confirmed deviation,
 * offline directions. No control or progress publishing. One outstanding request. */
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
    out=new DataOutputStream(socket.getOutputStream());
    out.writeBytes("GET /ws/sr110 HTTP/1.1\r\nHost: "+host+":7000\r\nOrigin: http://localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"+
      "Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: "+ws+"\r\nSec-WebSocket-Protocol: carrot-sr110\r\n\r\n");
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
    socket.setSoTimeout(route?16000:2000);
    req.put("id",++seq);
    String payload=SrNav.seal120(prefix+"c/"+seq,req.toString(),true);
    if(payload.isEmpty())throw new IOException();
    write(1,payload.getBytes("US-ASCII"));
    JSONObject result=new JSONObject(SrNav.seal120(prefix+"s/"+seq,read(route?9500000:8192),false));
    if(result.getInt("id")!=seq||result.has("error"))throw new IOException();
    return result;
  }
  public void close()throws IOException{socket.close();}
}
