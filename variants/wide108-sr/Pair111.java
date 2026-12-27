package com.navipilot.obf;
import java.security.*;
import java.security.spec.*;
import java.security.interfaces.ECPublicKey;
import java.util.*;
import java.nio.charset.StandardCharsets;
import javax.crypto.*;
import javax.crypto.spec.*;

final class Pair111 {
  static final SecureRandom random=new SecureRandom();
  final KeyPair keys;
  byte[] key,confirmation;
  Pair111()throws Exception{
    KeyPairGenerator gen=KeyPairGenerator.getInstance("EC");
    gen.initialize(new ECGenParameterSpec("secp256r1"));
    keys=gen.generateKeyPair();
  }
  String publicKey(){return Base64.getEncoder().encodeToString(keys.getPublic().getEncoded());}
  static String hex(byte[] v){
    StringBuilder out=new StringBuilder();
    for(byte b:v)out.append(Integer.toHexString(256+(b&255)).substring(1));
    return out.toString();
  }
  static String nonce(){byte[] n=new byte[16];random.nextBytes(n);return hex(n);}
  static byte[] hmac(byte[] k,byte[] msg)throws Exception{
    Mac m=Mac.getInstance("HmacSHA256");
    m.init(new SecretKeySpec(k,"HmacSHA256"));return m.doFinal(msg);
  }
  String proof(String purpose)throws Exception{
    return hex(hmac(confirmation,purpose.getBytes(StandardCharsets.US_ASCII)));
  }
  String agree(String encoded)throws Exception{
    byte[] remote=Base64.getDecoder().decode(encoded);
    if(remote.length!=91)throw new InvalidKeyException();
    ECPublicKey peer=(ECPublicKey)KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(remote));
    KeyAgreement dh=KeyAgreement.getInstance("ECDH");
    dh.init(keys.getPrivate());dh.doPhase(peer,true);
    MessageDigest sha=MessageDigest.getInstance("SHA-256");
    sha.update(keys.getPublic().getEncoded());
    byte[] prk=hmac(sha.digest(remote),dh.generateSecret());
    byte[] out=hmac(prk,"CarrotBridge/SR111\001".getBytes(StandardCharsets.US_ASCII));
    key=Arrays.copyOf(out,16);confirmation=Arrays.copyOfRange(out,16,32);
    return String.format(Locale.ROOT,"%08d",Long.parseLong(proof("display").substring(0,8),16)%100000000);
  }
  static boolean known(Key key,String nonce,String encoded)throws Exception{
    byte[] frame=Base64.getDecoder().decode(encoded);
    if(frame.length!=30)return false;
    Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,frame,0,12));
    c.updateAAD(("sr111/verify/"+nonce).getBytes(StandardCharsets.US_ASCII));
    return Arrays.equals(c.doFinal(frame,12,frame.length-12),new byte[]{67,52});
  }
}
