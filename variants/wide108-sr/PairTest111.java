package com.navipilot.obf;
import java.io.*;
import javax.crypto.spec.SecretKeySpec;
public class PairTest111 {
  public static void main(String[] args)throws Exception{
    BufferedReader r=new BufferedReader(new InputStreamReader(System.in));
    Pair111 pair=new Pair111();
    System.out.println(pair.publicKey());
    System.out.println(pair.agree(r.readLine()));
    String id=r.readLine();
    System.out.println(pair.proof("check/"+id));
    if(!pair.proof("allowed/"+id).equals(r.readLine()))throw new AssertionError();
    if(!Pair111.known(new SecretKeySpec(pair.key,"AES"),r.readLine(),r.readLine()))throw new AssertionError();
    System.out.println("verified");
  }
}
