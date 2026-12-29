package com.navipilot.obf;

import java.io.File;
import java.lang.reflect.Method;

/** The fixed SR base contains the original Google NOO editor and process gate.
 * SR observes only file presence and gate status, never the API key itself. */
final class Noo116 {
  private final Method show, initialize;
  private final File saved;
  private volatile String state;
  private boolean installed;

  Noo116(File privateDir, Class<?> settings, Class<?> activity, Class<?> context)
      throws NoSuchMethodException {
    show=settings.getMethod("show",activity);
    initialize=settings.getMethod("initialize",context);
    saved=new File(privateDir,"google-key-v1.bin");
    state=saved.isFile()?"stored":"empty";
  }

  String state(){return state;}
  boolean available(){return "stored".equals(state)||"active".equals(state);}
  void edit(Object host)throws ReflectiveOperationException{show.invoke(null,host);}

  // Merely opening settings must not activate a Google SDK or check a billable API.
  void refresh(Object host){
    if(!saved.isFile()){state="empty";return;}
    if(installed)activate(host);
    else state="stored";
  }

  // UI thread, immediately before MapView construction. The original shared gate
  // also handles the case where NOO initialized the SDK before the SR screen.
  boolean activate(Object host){
    if(!saved.isFile()){state="empty";return false;}
    try{
      String result=((Enum<?>)initialize.invoke(null,host)).name();
      switch(result){
        case "INSTALLED": case "UNCHANGED":
          installed=true;state="active";return true;
        case "RESTART_REQUIRED":
          installed=true;state="restart";return false;
        case "DISABLED":state="empty";return false;
        default:state="error";return false;
      }
    }catch(Exception|LinkageError ignored){state="error";return false;}
  }
}
