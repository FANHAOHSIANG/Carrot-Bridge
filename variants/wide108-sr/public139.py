"""Public distribution changes for the exact base APK pinned by build.py."""
import re
import struct

def public_manifest(m):
    """Remove embedded map Activities and services, preserving external intents."""
    kind, header, size, count, _, flags, start = struct.unpack_from('<HHIIIII', m, 8)
    assert (kind, header, flags, start) == (1, 28, 0, 28 + 4 * count)
    m = bytearray(m)
    offsets = [8 + start + struct.unpack_from('<I', m, 8 + header + 4*i)[0] for i in range(count)]
    def string(index):
        pos = offsets[index]
        size = struct.unpack_from('<H', m, pos)[0]
        return m[pos+2:pos+2+2*size].decode('utf-16le')
    old = {i for i in range(count) if string(i).startswith(('com.navdashn.', 'com.google.android.libraries.'))}
    at = 8 + size
    skip = 0
    chunks = []
    removed = set()
    while at < len(m):
        typ, _, n = struct.unpack_from('<HHI', m, at)
        assert 8 <= n <= len(m)-at
        drop = bool(skip)
        if typ == 0x102:
            if skip:
                skip += 1
            else:
                attr, width, number = struct.unpack_from('<HHH', m, at + 24)
                assert width == 20
                for pos in range(at+16+attr, at+16+attr+width*number, width):
                    if m[pos+15] != 3: continue
                    key, value = (struct.unpack_from('<I',m,pos+i)[0] for i in (4,16))
                    if value in old and string(key) == 'name':
                        removed.add(value)
                        skip = 1
                        drop = True
                        break
        elif typ == 0x103 and skip:
            skip -= 1
        if not drop: chunks.append(m[at:at+n])
        at += n
    assert not skip and len(removed) == 7 and old == removed, [string(i) for i in old]
    for i in removed:
        pos = offsets[i] + 2
        length = len(string(i))
        m[pos:pos+length*2] = (' ' * length).encode('utf-16le')
    result = m[:8+size] + b''.join(chunks)
    struct.pack_into('<I',result,4,len(result))
    return bytes(result)


def public_primary(primary, package):
    # Preserve only the signatures used by the older dashboard classes.
    root = primary/'com/navipilot/obf'
    old = list(root.glob('WideGoogle*.smali'))
    assert len(old) == 9, old
    for f in old:
        f.unlink()
    (root/'ExternalMaps139.smali').write_text(""".class public final Lcom/navipilot/obf/ExternalMaps139;
.super Ljava/lang/Object;

.method public static init(Landroid/content/Context;)V
    .locals 0
    return-void
.end method

.method public static selected()Z
    .locals 1
    const/4 v0, 0x0
    return v0
.end method

.method public static select(Ljava/lang/String;)V
    .locals 0
    return-void
.end method

.method public static status()Ljava/lang/String;
    .locals 1
    const-string v0, "僅支援外部地圖"
    return-object v0
.end method

.method public static guidance()Lorg/json/JSONObject;
    .locals 1
    const/4 v0, 0x0
    return-object v0
.end method

.method public static filter(Ljava/lang/String;Lorg/json/JSONObject;Ljava/util/Map;)Lorg/json/JSONObject;
    .locals 0
    return-object p1
.end method

.method public static show(Landroid/app/Activity;)V
    .locals 2
    :try_start
    invoke-virtual {p0}, Landroid/app/Activity;->getPackageManager()Landroid/content/pm/PackageManager;
    move-result-object v0
    const-string v1, "com.google.android.apps.maps"
    invoke-virtual {v0, v1}, Landroid/content/pm/PackageManager;->getLaunchIntentForPackage(Ljava/lang/String;)Landroid/content/Intent;
    move-result-object v0
    if-eqz v0, :missing
    invoke-virtual {p0, v0}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :try_end
    .catch Ljava/lang/RuntimeException; {:try_start .. :try_end} :failed
    return-void
    :failed
    move-exception v0
    :missing
    const-string v0, "無法開啟 Google 地圖，請先安裝地圖 App"
    const/4 v1, 0x0
    invoke-static {p0, v0, v1}, Landroid/widget/Toast;->makeText(Landroid/content/Context;Ljava/lang/CharSequence;I)Landroid/widget/Toast;
    move-result-object v0
    invoke-virtual {v0}, Landroid/widget/Toast;->show()V
    return-void
.end method
""")
    settings = dialog = report = enum = False
    for f in (primary/'com/navipilot').rglob('*.smali'):
        s = orig = f.read_text()
        # Baksmali can escape non-ASCII text as Unicode sequences. Only
        # normalize these known UI literals, preserving all other strings.
        if '\\u' in s:
            for label in ('輸入服務商的 API Key','sk-…','SDK 狀態','Google 導航串接與金鑰',
                          'Google 導航 NOO','Google 導航資料','還沒填 API Key','API Key 無效，檢查是否複製完整'):
                s=s.replace(label.encode('unicode_escape').decode(),label)
        if 'Lcom/navdashn/navigation/NavController;' in s:
            assert f.stem == 'WideDiagnosticActions'
            s,n = re.subn(r'(?ms)^\s*sget-object v1, Lcom/navdashn/navigation/NavController;->INSTANCE:.*?^\s*move-result-object v1\s*$',
                          '\n    const-string v1, "使用外部地圖"\n', s)
            assert n == 1
            s=s.replace('SDK 狀態','地圖來源')
            report=True
        if 'ai-key-value' in s:
            # This is the credential configuration composable, not the chat UI.
            # Keep the same call signature and show a read-only explanation.
            sig=r'(?ms)^(\.method [^\n]* static [^\n]*\bc\(Lcom/navipilot/obf/w2;Lcom/navipilot/obf/o3;Lcom/navipilot/obf/tr;Lcom/navipilot/obf/Hh;I\)V)\n.*?^\.end method'
            s,n=re.subn(sig,r'''\1
    .locals 2
    const-string v0, "公開版不提供服務商帳戶設定"
    const/4 v1, 0x0
    invoke-static {v0, p3, v1}, Lcom/navipilot/obf/m3;->f(Ljava/lang/String;Lcom/navipilot/obf/Hh;I)V
    return-void
.end method''',s)
            assert n == 1
            settings=True
        if '輸入服務商的 API Key' in s:
            s,n=re.subn(r'(?ms)^\s*const-string v3, "輸入服務商的 API Key".*?^\s*invoke-static [^\n]*Lcom/navipilot/obf/m3;->o\([^\n]*$', '\n    nop', s)
            assert n == 1
            s=s.replace('sk-…','')
            dialog=True
        if f.stem=='WideVariant$Navigation':
            assert 'WideGoogleSdk' in s and package in s
            s=s.replace('"'+package+'"','"com.google.android.apps.maps"')
            # Retain ordinal 3 only for previously persisted preferences.
            s,n=re.subn(r'filled-new-array \{v0, v1, v2, v3\}, \[Lcom/navipilot/obf/WideVariant\$Navigation;',
                       'filled-new-array {v0, v1, v2}, [Lcom/navipilot/obf/WideVariant$Navigation;',s)
            assert n==1
            enum=True
        s=s.replace('Lcom/navipilot/obf/WideGoogleNav;', 'Lcom/navipilot/obf/ExternalMaps139;')
        s=s.replace('Google 導航串接與金鑰','另開 Google 地圖').replace('Google 導航 NOO','外部地圖')
        s=s.replace('Google 導航資料','外部地圖').replace('WideGoogleSdk','WideGoogleMaps').replace('google_noo','external_maps')
        s=s.replace(package+'/com.navdashn.KeyEntryActivity','com.google.android.apps.maps/com.google.android.maps.MapsActivity')
        s=s.replace('com.navdashn.KeyEntryActivity','com.google.android.maps.MapsActivity')
        s=s.replace('還沒填 API Key','此服務尚未設定').replace('API Key 無效，檢查是否複製完整','服務商驗證失敗')
        if s != orig: f.write_text(s)
    assert settings and dialog and report and enum


def verify_public(z):
    assert not any(n.endswith('/libgmm-jni.so') for n in z.namelist())
    forbidden = (b'Lcom/navdashn/', b'com.navdashn.', b'Lcom/navipilot/google/', b'GoogleKeySettings',
                 b'GoogleKeyGate', b'google-key-v1', b'GooglePanel116', b'com/google/android/gms/maps/',
                 b'com/google/android/apps/gmm/', b'com/google/android/libraries/places/',
                 b'com/google/android/libraries/geo/', b'com/google/android/libraries/mapsplatform/',
                 b'ai-paste-key', b'ai-key-value', b'ai-get-key', b'API Key', b'restoreTDX120',
                 b'WideGoogleSdk', b'WideGoogleNav;', b'GoogleKeySettings;', 'Google 導航 NOO'.encode())
    for name in z.namelist():
        if re.fullmatch(r'classes\d*\.dex', name):
            data=z.read(name)
            for value in forbidden:
                assert value not in data, (name,value)
            # The only permitted reference is the Kotlin atomic-array backport.
            assert b'com/google/android/libraries/navigation/' not in data.replace(
                b'com/google/android/libraries/navigation/internal/abt/ba$$ExternalSyntheticBackportWithForwarding0;', b'')
    html=z.read('assets/sr103.html')
    for value in (b'secret112',b'id112',b'client_secret',b'kept120',b'setting112',b'restoreTDX120',b'type="password"'):
        assert value not in html, value
    assert b'links139' in html and b'diag139' in html
