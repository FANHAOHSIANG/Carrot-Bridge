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
    Update116.Offer o=Update116.select(rows,114);
    if(o==null||o.version!=115||o.size!=317426210||Update116.select(rows,115)!=null)throw new AssertionError();
    release.put("draft",true);
    if(Update116.select(rows,114)!=null)throw new AssertionError();
    release.put("draft",false);
    JSONObject apk=release.getJSONArray("assets").getJSONObject(0);
    apk.put("browser_download_url","https://example.org/file.apk");
    if(Update116.select(rows,114)!=null)throw new AssertionError();
    apk.put("browser_download_url",o.url).put("digest","");
    if(Update116.select(rows,114)!=null)throw new AssertionError();
    System.out.println("PASS release metadata, newer-only, wrong origin, draft, missing digest");
  }
}
