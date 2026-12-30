from test_update_ui116 import sync_playwright, shutil, BRIDGE, Path
import os
preview=Path(os.environ.get("SR_UI_PREVIEW") or ".")
if os.environ.get("SR_UI_PREVIEW"):preview.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':1280,'height':480},device_scale_factor=1.6,timezone_id='Asia/Taipei',locale='zh-TW')
 errors=[];pg.on('pageerror',lambda error:errors.append(str(error)))
 pg.add_init_script(BRIDGE)
 pg.route('**/*',lambda r:r.fulfill(content_type='text/html',body=Path('/tmp/new.html').read_text()) if r.request.url=='http://localhost/' else r.abort())
 pg.goto('http://localhost/')
 run=pg.evaluate
 run("""()=>{
  window.setPark125=()=>{frames.carState={x:{vEgo:0,gearShifter:'park'},ts:clock()}};
  setPark125();setInterval(setPark125,100);
  srOffer116(125,'測試版 · 441 MB')
 }""")
 pg.locator('#applyApp116').click()
 assert run("!el('alertApp125').hidden&&!el('alertAppBar125').hasAttribute('value')")
 run("srAppProgress125(124,'download',70,100)")
 assert run("el('alertAppPercent125').textContent===''")
 run("srAppProgress125(125,'queued',0,440236782)")
 assert run("el('alertAppPercent125').textContent==='0%'")
 run("srAppProgress125(125,'download',272947000,440236782)")
 assert run("el('alertAppPercent125').textContent==='62%'&&el('manualAppPercent125').textContent==='62%'&&el('alertAppSize125').textContent==='272.9 / 440.2 MB'")
 if os.environ.get('SR_UI_PREVIEW'):
  pg.locator('#appNotice116').screenshot(path=preview/'download125.png')
  pg.screenshot(path=preview/'parked.png')
 for w,h in [(320,590),(750,315),(1080,480),(1280,480)]:
  pg.set_viewport_size({'width':w,'height':h})
  assert run("""()=>{let box=el('appNotice116').getBoundingClientRect();return ['alertAppBar125','alertAppLabel125','alertAppSize125','applyApp116'].every(x=>{const b=el(x).getBoundingClientRect();return b.width>0&&b.left>=box.left&&b.right<=box.right&&b.top>=box.top&&b.bottom<=box.bottom+1})}"""),(w,h,run("el('appNotice116').outerHTML.slice(0,210)"))
 run("srAppProgress125(125,'paused',272947000,440236782)")
 assert run("el('alertAppLabel125').textContent==='下載暫停'&&el('alertAppPercent125').textContent==='62%'")
 run("srAppProgress125(125,'verify',440236782,440236782)")
 assert run("el('alertAppLabel125').textContent.includes('驗證')&&el('alertAppPercent125').textContent==='100%'&&!events.includes('install')")
 run("srAppProgress125(125,'install',440236782,440236782)")
 assert run("el('alertAppLabel125').textContent==='等待系統安裝'&&!events.includes('install')")
 run("updateStatus116('請重新確認安裝權限',125)")
 assert run("el('alertApp125').hidden&&!el('app116').disabled")
 run("srAppProgress125(125,'download',30,100)")
 assert run("el('alertApp125').hidden")
 pg.click('#applyApp116')
 run("updateStatus116('下載失敗',0)")
 assert run("el('manualApp125').hidden&&!el('app116').disabled&&el('updateNote116').textContent==='下載失敗'")
 pg.click('#app116')
 run("updateStatus116('版本已確認',125)")
 pg.click('#app116')
 run("srAppProgress125(125,'download',272947000,440236782)")
 assert run("el('manualAppPercent125').textContent==='62%'")
 if os.environ.get('SR_UI_PREVIEW'):
  run("el('manualApp125').scrollIntoView({block:'center'})")
  pg.screenshot(path=preview/'manual.png')
 run("srTransfer125('roadMap','正在下載 C4 圖資',55,100);srTransfer125('localMap','SR',80,100)")
 assert run("el('roadMapPercent125').textContent==='55%'&&el('localMapPercent125').textContent==='80%'")
 assert not errors,errors
 print('PASS direct, manual, retry, download, invalid/late callback, paused, verify, installer, C4 and SR map progress, 4 sizes')
 b.close()
