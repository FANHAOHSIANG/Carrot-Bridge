package com.navipilot.obf;

public class CameraTest116 {
  public static void main(String[] args){
    Camera116 c=new Camera116(0);
    assert c.source()==Camera116.Source.ROAD;
    assert c.retry(403)>=2000&&c.source()==Camera116.Source.ROAD;
    assert c.retry(429)>=240&&c.source()==Camera116.Source.ROAD;
    assert c.retry(503)>=240&&c.source()==Camera116.Source.WIDE;
    c.accepted();
    assert c.retry(404)>=240&&c.source()==Camera116.Source.XWIDE;
    c.retry(503);assert c.source()==Camera116.Source.XROAD;
    c.retry(503);assert c.source()==Camera116.Source.RGB;
    c.retry(503);assert c.source()==Camera116.Source.GRAY;
    c.retry(503);assert c.source()==Camera116.Source.ROAD;
    assert c.retry(503)>=2000;
    Camera116 fixed=new Camera116(2);
    assert fixed.retry(503)>1000&&fixed.source()==Camera116.Source.WIDE;
    System.out.println("PASS camera choice, authorization, rate limit and unavailable sources");
  }
}
