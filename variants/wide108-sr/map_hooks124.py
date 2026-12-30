"""Keep the original camera/limit and city-atlas readers. Redirect only SrTw.tile."""
from pathlib import Path
import re

def patch(path):
    path = Path(path)
    s = path.read_text()
    m = re.search(r'^\.method private tile\(II\)Lorg/json/JSONArray;\n.*?^\.end method$', s, re.M | re.S)
    if not m:
        raise ValueError('SR base tile method missing')
    old = 'invoke-virtual {v1, v2}, Landroid/content/res/AssetManager;->open(Ljava/lang/String;)Ljava/io/InputStream;'
    new = 'invoke-static {v1, v2}, Lcom/navipilot/obf/MapUpdate124;->openTile(Landroid/content/res/AssetManager;Ljava/lang/String;)Ljava/io/InputStream;'
    if m[0].count(old) != 1 or '"tw_hcop/"' not in m[0]:
        raise ValueError('SR tile reader changed')
    path.write_text(s[:m.start()] + m[0].replace(old, new) + s[m.end():])
