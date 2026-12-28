package com.navipilot.obf;
import java.net.URI;
public final class MapsTest116 {
  public static void main(String[] args) {
    assert Maps116.shortUrl(URI.create("https://maps.app.goo.gl/aZx7Yt?g_st=ic"));
    assert Maps116.shortUrl(URI.create("https://goo.gl/maps/aaaBaaa"));
    assert Maps116.trusted(URI.create("https://www.google.com.tw/maps/place/abc"));
    for(String link:new String[]{"http://maps.app.goo.gl/abcde","https://maps.app.goo.gl.evil.com/abcde",
       "https://maps.app.goo.gl@127.0.0.1/abcd","https://localhost/maps/test","https://google.com/url?a",
       "https://maps.app.goo.gl:8080/abcde","https://goo.gl/unrelated","https://maps.app.goo.gl/foo/bar"}){
      assert !Maps116.trusted(URI.create(link));
      assert "".equals(Maps116.expand(link));
    }
    System.out.println("PASS Maps short URL host, path, protocol, userinfo, port restrictions");
  }
}
