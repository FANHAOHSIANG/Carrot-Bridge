import com.android.apksig.ApkSigner;
import java.io.*;
import java.nio.file.*;
import java.security.*;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAKey;
import java.math.BigInteger;
import java.util.*;

/** Android apksig with an offline JCA signer. No private key material on this host. */
public class ExternalSigner {
  static byte[] approved;
  static boolean requested;
  static final class OfflineKey implements PrivateKey, RSAKey {
    final BigInteger modulus;
    OfflineKey(PublicKey pub){modulus=((RSAKey)pub).getModulus();}
    public BigInteger getModulus(){return modulus;}
    public String getFormat(){return null;}
    public String getAlgorithm(){return "RSA";}
    public byte[] getEncoded(){return null;}
  }
  public static final class OfflineSignature extends SignatureSpi {
    final ByteArrayOutputStream input=new ByteArrayOutputStream();
    public OfflineSignature(){}
    protected void engineInitSign(PrivateKey key)throws InvalidKeyException{
      if(!(key instanceof OfflineKey))throw new InvalidKeyException();
      input.reset();
    }
    protected void engineInitVerify(PublicKey key)throws InvalidKeyException{throw new InvalidKeyException();}
    protected void engineUpdate(byte b){input.write(b);}
    protected void engineUpdate(byte[] buf,int off,int n){input.write(buf,off,n);}
    protected byte[] engineSign()throws SignatureException{
      if(approved!=null)return approved.clone();
      try{
        Files.write(Path.of("request.bin"),input.toByteArray());
        requested=true;
      }catch(IOException x){throw new SignatureException(x);}
      throw new SignatureException("Waiting for offline signature");
    }
    protected boolean engineVerify(byte[] b)throws SignatureException{throw new SignatureException();}
    protected void engineSetParameter(String n,Object v){throw new UnsupportedOperationException();}
    protected Object engineGetParameter(String n){throw new UnsupportedOperationException();}
  }
  public static void main(String[] args)throws Exception{
    if(args.length!=2&&args.length!=3)throw new IllegalArgumentException();
    if(args.length==3)approved=Base64.getDecoder().decode(args[2]);
    Provider external=new Provider("Offline","1","External Android signing"){};
    external.put("Signature.SHA256withRSA",OfflineSignature.class.getName());
    external.put("Signature.SHA256withRSA SupportedKeyClasses",OfflineKey.class.getName());
    Security.insertProviderAt(external,1);
    X509Certificate cert;
    try(var in=Files.newInputStream(Path.of("signer.pem"))){
      cert=(X509Certificate)CertificateFactory.getInstance("X.509").generateCertificate(in);
    }
    cert.checkValidity();
    var signer=new ApkSigner.SignerConfig.Builder("CARROT",new OfflineKey(cert.getPublicKey()),List.of(cert)).build();
    try{
      new ApkSigner.Builder(List.of(signer)).setInputApk(new File(args[0])).setOutputApk(new File(args[1]))
        .setMinSdkVersion(31).setV1SigningEnabled(false).setV2SigningEnabled(false)
        .setV3SigningEnabled(true).setV4SigningEnabled(false).build().sign();
    }catch(Exception e){
      if(!requested||approved!=null)throw e;
      Files.deleteIfExists(Path.of(args[1]));
      return;
    }
    if(approved==null)throw new IllegalStateException("unexpected signing result");
  }
}
