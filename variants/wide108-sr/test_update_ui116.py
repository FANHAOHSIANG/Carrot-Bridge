"""Exercise the real SR page with an isolated Android callback harness. No download or install."""
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

BRIDGE = """
window.events=[];window.enabled=true;window.allowed=false;
window.Places={
 load:()=>'{}',save:()=>events.push('save'),
 autoUpdates116:()=>enabled,updateAlerts116:()=>allowed,
 setAutoUpdates116:v=>enabled=v,allowUpdateAlerts116:()=>events.push('permission'),
 refreshUpdates116:()=>events.push('check'),
 update116:v=>events.push('request:'+v),install116:()=>events.push('install')
};
"""
def test():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                            args=['--no-sandbox','--disable-dev-shm-usage'])
        page=b.new_page(viewport={'width':1080,'height':480},timezone_id='Asia/Taipei')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.add_init_script(BRIDGE)
        page.route('**/*', lambda route: route.fulfill(body=Path('/tmp/new.html').read_text(),
                   content_type='text/html') if route.request.url=='http://localhost/' else route.abort())
        page.goto('http://localhost/')
        page.evaluate("""()=>{
          window.gear='drive';window.have=true;
          window.car=()=>{if(have)frames.carState={x:{vEgo:0,gearShifter:gear},ts:clock()}};
          car();setInterval(car,100);
          srOffer116(125,'測試版 · 318 MB')
        }""")
        card=page.locator('#appNotice116')
        assert card.is_hidden() and page.evaluate("events.includes('check')&&events.every(x=>x==='check')")
        page.evaluate("gear='park';car()")
        card.wait_for(state='visible',timeout=2000)
        for width,height in [(320,590),(750,315),(1080,480)]:
            page.set_viewport_size({'width':width,'height':height})
            assert page.evaluate("""()=>{
              const r=el('applyApp116').getBoundingClientRect();
              return r.left>0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
                document.elementFromPoint(r.left+20,r.top+20)===el('applyApp116')
            }""")
        page.click('#laterApp116')
        page.evaluate("srOffer116(125,'測試版')")
        assert card.is_hidden()
        page.evaluate("srOffer116(126,'測試版')")
        page.click('#applyApp116')
        assert page.evaluate("events.filter(x=>x==='request:126').length===1&&!events.includes('install')")
        page.evaluate("gear='drive';car();installReady116()")
        assert page.evaluate("!events.includes('install')") and card.is_hidden()
        page.evaluate("gear='park';car();srOffer116(126,'測試版')")
        page.click('#applyApp116')
        page.evaluate("installReady116()")
        assert page.evaluate("events.filter(x=>x==='install').length===1")
        page.evaluate("updateStatus116('確認安裝',0)")
        page.locator('#updates116[open]').wait_for(state='visible')
        page.click('#allowApp116')
        assert page.evaluate("events.at(-1)==='permission'")
        page.uncheck('#autoApp116')
        page.evaluate("srOffer116(127,'測試版')")
        assert page.evaluate("!enabled") and card.is_hidden()
        page.click('#app116')
        assert page.evaluate("events.at(-1)==='request:0'")
        page.evaluate("updateStatus116('檢查完成',127)")
        page.click('#app116')
        page.evaluate("have=false;frames={};installReady116()")
        assert page.evaluate("events.filter(x=>x==='install').length===1&&!stationary116()")
        assert not errors,errors
        b.close()
        print('PASS startup metadata, driving, park, 3 sizes, defer, one tap, gear change, installer callback, notification consent, opt out, manual and disconnection')
if __name__=='__main__':
    test()
