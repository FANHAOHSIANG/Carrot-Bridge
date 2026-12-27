from playwright.sync_api import sync_playwright
from pathlib import Path
import json
html=Path('view.html').read_text().replace('/*SR_CODE*/','\n'.join(Path(n+'.js').read_text() for n in ('schema','engine','view')))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':912,'height':500})
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.on('console',lambda m:print(m.text[:100]) if m.type=='error' else None)
 page.set_content(html)
 page.evaluate("""window.Local={roads(){},save(){}};boot('')""")
 page.wait_for_timeout(300)
 print(page.locator('#diag').inner_text())
 page.click('#close')
 sample=Path("sample.b64").read_text().strip()
 page.evaluate("""sample=>{
 window.showData=()=>{
 const xy=(x,y)=>[121+x/101000,25+y/110900];
 phoneFix({lat:25,lon:121,speed:10,heading:0,accuracy:6,age:0});
 mapRows(121,25,[[1,['中山路'],1,'0',0,0,[xy(0,-12),xy(0,40),xy(5,70),xy(38,130)],1,2],[2,['和平路'],0,'0',0,0,[xy(-66,40),xy(0,40),xy(55,40)],2,3]]);
 autoNav(JSON.stringify({road:'中山路',next:'和平路',distance:40,remaining:800}),0);
 for(const f of unpack(Uint8Array.from(atob(sample),c=>c.charCodeAt(0)).buffer))frames[f.name]={...f,ts:clock()}
 };showData()}""",sample)
 page.wait_for_timeout(200)
 page.screenshot(path='test.png')
 assert 'OSM' in page.inner_text('#source')
 page.click('#top')
 page.wait_for_timeout(830)
 assert '等待 C4' in page.inner_text('#sync')
 page.set_viewport_size({'width':360,'height':720})
 page.click('#setup')
 assert page.locator('#diag').is_visible()
 page.wait_for_timeout(3800)
 assert '等待高德' in page.inner_text('#next')
 print('expiry',page.inner_text('#sync'),page.inner_text('#next'))
 assert not errors,errors
 print('SR UI smoke passed')
