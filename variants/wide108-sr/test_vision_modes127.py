"""Real SR WebView scripts with synthetic C4 packets, Android bridge and clock."""
import json
from pathlib import Path
from test_drive116 import DRIVE, INIT
from test_dashboard116 import SENSORS, sync_playwright, shutil

FIXTURE = """
window.Places={load:()=>sessionStorage.prefs||'{}',save:s=>sessionStorage.prefs=s};
window.count={start:0,stop:0,poll:0};
window.Vision={
 start(){count.start++},stop(){count.stop++},
 poll(){count.poll++;return JSON.stringify({status:'ready'})}
};
"""
MODES = """()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const choose=m=>el('sense116').querySelector('[data-mode='+m+']').click();
 const selected=m=>{
   if(m==='auto'||m==='mac')check(el('modeNote127').textContent.includes(m==='auto'?'6 組':'2 組'),'warmup '+m);
   const req=perception116.request(),local=['dual','android'].includes(m),scene=!['android','off'].includes(m);
   check(req.instruments&&req.scene===scene&&req.space===scene&&req.visionMode===m,'request '+m);
   check(using106===local&&el('depth116').disabled===!scene,'workers '+m);
   check(el('depth116').getAttribute('aria-pressed')===String(scene),'depth '+m);
   check(el('start106').value===m&&el('sense116').querySelector('[aria-pressed=true]').dataset.mode===m,'selectors '+m)
 };
 const sample=(extra={},dt=0)=>{
   const t=clock();
   perception116.accept({status:'ok',meters:{set:88},ttl:410,lenses:['road'],objects:[['truck',8,1]],...extra},t);
   const data=perception116.read(t+dt);perception116.status(data);
   return [el('vision116').textContent,data]
 };
 const mac={visionSource:'mac',macState:'active',macResultMs:113};
 driveTest(0);
 selected('auto');poll106();
 check(sample()[0].startsWith('C4 · 貨車'),'legacy C4');
 check(sample(mac)[0].startsWith('Mac · 貨車'),'auto Mac');
 check(el('source127').textContent.includes('113 ms'),'Mac time');
 sample({...mac,macResultMs:2000});
 check(!el('source127').textContent.includes('ms'),'invalid Mac time');
 check(!sample(mac,410)[0].includes('Mac'),'expired Mac');
 for(const mode of ['c4','mac','auto','mac']){
   choose(mode);selected(mode);poll106();
   if(mode==='c4'){
     check(!sample(mac)[1].objects,'wrong source');
     continue
   }
   for(const state of ['stale','warming','off','waiting','busy','unavailable']){
     check(!sample({...mac,macState:state})[1].objects,'Mac should be ignored '+state);
     check(sample({visionSource:'c4',macState:state})[0].startsWith('C4 ·'),'fallback '+state)
   }
   check(sample(mac)[0].startsWith('Mac ·'),'Mac recovered')
 }
 check(!count.start&&!count.poll,'unrequested Android');
 choose('android');selected('android');
 const [,a]=sample();
 check(!a.objects&&a.meters.set===88&&count.start===1&&count.poll===1,'Android only');
 vision124.set(false,{at:clock(),boxes:[]});
 check(sample()[0].startsWith('Android ·'),'local badge');
 choose('dual');selected('dual');
 vision124.set(false,{at:clock(),boxes:[]});
 check(sample()[0].startsWith('C4 + Android ·'),'dual');
 el('start106').value='mac';el('start106').dispatchEvent(new Event('change'));selected('mac');
 check(count.stop===1&&!live106&&!vision124.size,'worker stopped');
 const polls=count.poll;
 choose('off');selected('off');poll106();
 const [badge,d]=sample(mac);
 check(!d.objects&&d.meters.set===88&&badge==='辨識已關'&&count.poll===polls,'off');
 check(!JSON.parse(sessionStorage.prefs).vision116,'legacy opt-out');
 return count
}"""


def test():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        page=b.new_page(viewport={'width':1100,'height':475})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(INIT+FIXTURE)
        page.route('http://localhost/',lambda r:r.fulfill(content_type='text/html',body=Path('/tmp/new.html').read_text()))
        page.goto('http://localhost/')
        page.evaluate(DRIVE)
        page.evaluate("Places.save=s=>sessionStorage.prefs=s")
        page.evaluate(SENSORS)
        page.evaluate(MODES)
        for prefs,expected in [(None,'off'),({'vision116':False,'local124':True},'off'),
                               ({'local124':False},'c4'),({'local124':True},'auto'),
                               ({'visionMode':'dual','local124':False},'c4'),
                               ({'visionMode':'unknown'},'auto'),({'visionMode':'mac','local124':False},'mac')]:
            if prefs is not None:
                page.evaluate('value=>sessionStorage.prefs=value',json.dumps(prefs))
            page.reload()
            assert page.evaluate('visionMode127()')==expected
            assert page.evaluate('!using106 && !count.poll && !count.start')
        assert not errors,errors
        print('PASS six modes, two settings controls, legacy opt-outs, restart, source TTL, Mac recovery, meter isolation and Android lifecycle')
        b.close()


if __name__=='__main__':
    test()
