package com.navipilot.obf;
import org.json.JSONArray;
import org.json.JSONObject;
import java.nio.file.Files;
import java.nio.file.Paths;

/** JVM-only checks with the published v115 release metadata. No application install. */
public final class UpdateTest116 {
  public static void main(String[] args)throws Exception{
    JSONObject release=new JSONObject(new String(Files.readAllBytes(Paths.get(args[0])),"UTF-8"));
    JSONArray rows=new JSONArray().put(release);
    if(Update116.select(rows,114)!=null||Update116.select(rows,116)!=null)throw new AssertionError();
    // Exercise the new family with the published asset shape, using the stable update URL.
    release.put("tag_name","carrot-bridge-sr-tw-v117");
    release.getJSONArray("assets").getJSONObject(0)
           .put("name","Carrot-Bridge-wide117-SR-TW.apk").put("browser_download_url",Update116.link(117));
    Update116.Offer o=Update116.select(rows,116);
    if(o==null||o.version!=117||o.size!=317426210||Update116.select(rows,117)!=null)throw new AssertionError();
    if(!o.preview||!o.label().equals("測試版 · 318 MB")||!o.url.equals(Update116.link(117)))throw new AssertionError();
    Update116.Offer cache=Update116.cached(117,o.size,o.hash,true,116);
    if(cache==null||!cache.url.equals("https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/carrot-bridge-sr-tw-v117/Carrot-Bridge-wide117-SR-TW.apk")
       ||Update116.cached(117,o.size,o.hash,true,117)!=null||Update116.cached(117,-1,o.hash,true,116)!=null
       ||Update116.cached(117,o.size,"invalid",true,116)!=null)throw new AssertionError();
    if(!UpdateJob116.shouldNotify(116,117,0,true)||UpdateJob116.shouldNotify(116,117,117,true)
       ||UpdateJob116.shouldNotify(117,117,0,true)||UpdateJob116.shouldNotify(116,117,0,false)
       ||!UpdateJob116.shouldNotify(116,118,117,true))throw new AssertionError();
    if(UpdateJob116.fresh(1,2,5)||UpdateJob116.fresh(9,4,5)||!UpdateJob116.fresh(8,4,5))throw new AssertionError();
    System.out.println("PASS version pin, cached offer, check interval, opt out and one alert per release");
    release.put("draft",true);
    if(Update116.select(rows,116)!=null)throw new AssertionError();
    release.put("draft",false);
    JSONObject apk=release.getJSONArray("assets").getJSONObject(0);
    apk.put("browser_download_url","https://example.org/file.apk");
    if(Update116.select(rows,116)!=null)throw new AssertionError();
    apk.put("browser_download_url",o.url).put("digest","");
    if(Update116.select(rows,116)!=null)throw new AssertionError();
    System.out.println("PASS release metadata, newer-only, wrong origin, draft, missing digest");
  }
}
