package com.navipilot.obf;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.zip.DeflaterOutputStream;
import java.util.concurrent.*;

public final class HouseTest116 {
  public static void main(String[] args)throws Exception {
    House116 door=House116.parse("新竹市東區測試街12巷3弄9");
    assert door.road.equals("測試街12巷3弄")&&door.accepts("新竹市東區")&&!door.accepts("嘉義市東區");
    assert door.first==9&&door.second==0;
    assert House116.parse("台中市西屯區測試路二段1之2號").road.equals("測試路2段");
    assert House116.parse("測試路二段")==null;
    assert House116.parse("測試路12巷3弄")==null;
    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
    try(DeflaterOutputStream out=new DeflaterOutputStream(bytes)){
      ByteBuffer data=ByteBuffer.allocate(24).order(ByteOrder.LITTLE_ENDIAN);
      for(int n:new int[]{9,0,-20,15,9,2,3,-14,90,0,5,2})data.putShort((short)n);
      out.write(data.array());
    }
    byte[] blob=bytes.toByteArray();
    double[] p=door.exact(24.8,121.,blob);
    assert Math.abs(p[0]-24.7998)<1e-8&&Math.abs(p[1]-121.00015)<1e-8;
    assert House116.parse("測試街9之2").exact(24.8,121.,blob)[1]<121;
    assert House116.parse("測試街9之3").exact(24.8,121.,blob)==null;
    assert House116.parse("測試街10").exact(24.8,121.,blob)==null;
    ThreadPoolExecutor resolver=Maps116.resolver();
    CountDownLatch busy=new CountDownLatch(1),release=new CountDownLatch(1);
    StringBuilder seen=new StringBuilder();
    resolver.execute(()->{
      busy.countDown();
      try{release.await(3,TimeUnit.SECONDS);}catch(InterruptedException e){throw new RuntimeException(e);}
      seen.append("1");
    });
    assert busy.await(2,TimeUnit.SECONDS);
    resolver.execute(()->seen.append("2"));
    resolver.execute(()->seen.append("3"));
    release.countDown();resolver.shutdown();
    assert resolver.awaitTermination(4,TimeUnit.SECONDS)&&"13".equals(seen.toString());
    System.out.println("PASS exact house, nested address, suffix, district, latest pending link");
  }
}
