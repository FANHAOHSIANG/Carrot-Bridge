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
    assert "24.81,121.04".equals(Maps116.pasted(" 24.81，121.04 "));
    assert "https://maps.app.goo.gl/aZx7Yt".equals(Maps116.pasted("地點 https://maps.app.goo.gl/aZx7Yt 更多"));
    assert Maps116.pasted("not a Maps location").isEmpty();
    assert Maps116.pasted("https://maps.app.goo.gl.example.org/hello").isEmpty();
    assert Maps116.pasted(null).isEmpty();
    String link="https://maps.app.goo.gl/n1BJsdKp9Fd8gAGt8?g_st=ic";
    assert Maps116.shared("地點 "+link).equals(link);
    assert Maps116.shared("25,121").equals("25,121");
    assert Maps116.shared(link+" "+link).isEmpty();
    assert Maps116.shared("file:///sdcard/1").isEmpty();
    assert Maps116.shared(new String(new char[4097])).isEmpty();
    System.out.println("PASS Maps short URL host, path, protocol, userinfo, port restrictions");
  }
}
