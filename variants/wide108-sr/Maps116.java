package com.navipilot.obf;

import java.net.URI;
import javax.net.ssl.HttpsURLConnection;

// Resolve Google Maps short URLs on an explicit search only. Read the location
// header, never page content, never a generic redirect or a WebView navigation.
final class Maps116 {
  static boolean trusted(URI u) {
    if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost()==null || u.getUserInfo()!=null ||
        u.getPort()!=-1 || u.getRawPath()==null || u.toString().length()>8192) return false;
    String host=u.getHost().toLowerCase(java.util.Locale.ROOT), p=u.getRawPath();
    if ("maps.app.goo.gl".equals(host)) return p.matches("/[A-Za-z0-9_-]{4,128}/?");
    if ("goo.gl".equals(host)) return p.matches("/maps/[A-Za-z0-9_-]{4,128}/?");
    return host.matches("(?:(?:maps|www)\\.)?google\\.(?:com|com\\.tw)") &&
      (host.startsWith("maps.") || "/maps".equals(p) || p.startsWith("/maps/"));
  }
  static boolean shortUrl(URI u) {
    return trusted(u) && ("maps.app.goo.gl".equalsIgnoreCase(u.getHost()) || "goo.gl".equalsIgnoreCase(u.getHost()));
  }
  static String expand(String link) {
    try {
      URI u=new URI(link);
      for (int i=0;i<3 && shortUrl(u);++i) {
        HttpsURLConnection c=(HttpsURLConnection)u.toURL().openConnection();
        try {
          c.setInstanceFollowRedirects(false);
          c.setConnectTimeout(3200);c.setReadTimeout(3500);
          c.setUseCaches(false);c.setRequestProperty("Accept","text/html");
          int code=c.getResponseCode();
          if(code!=301 && code!=302 && code!=303 && code!=307 && code!=308)return "";
          String next=c.getHeaderField("Location");
          if(next==null || next.length()>8192)return "";
          u=u.resolve(next);
          if(!trusted(u))return "";
          if(!shortUrl(u))return u.toASCIIString();
        } finally { c.disconnect(); }
      }
    }catch(Exception ignored){}
    return "";
  }
}
