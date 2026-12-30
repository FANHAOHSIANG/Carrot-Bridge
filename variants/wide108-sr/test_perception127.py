"""Synthetic Android poll through the actual SR page. No device, images or GPS."""
from test_dashboard116 import load_page, sync_playwright, shutil, SENSORS


def test():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        page,errors=load_page(b)
        page.evaluate(SENSORS.replace("objects:[['person',12,-3],['car',48,0]]","objects:[]"))
        result=page.evaluate("""()=>{
          const renders=[],calls=[],labels=[];
          const original=onDetector124,oldLabel=label106;
          onDetector124=(d,at)=>{calls.push([d.seq,at]);original(d,at)};
          label106=(a,name,roof)=>{if(Number.isFinite(roof))labels.push(name);oldLabel(a,name,roof)};
          driveTest(0,{absent:true});
          window.Bridge111={rendered127:(...a)=>renders.push(a),address:()=>ip,objects(){},trip(){},log(){},status:()=>'verified'};
          lease=clock();socket={readyState:1,close(){}};
          ip='192.168.1.9';
          const frame={seq:1,src:0,width124:526,height124:330,rgb:true,luma124:90,engine124:'test',
            lines:[],curves:[],boxes:[[106,182,124,263,.91,0,1,2],[259,194,280,250,.93,3,2,2],[195,160,224,228,.97,7,3,4]]};
          let age=160;
          window.Vision={start(){},stop(){},poll(target){
            if(target!==ip)throw Error('missing target');
            return JSON.stringify({age,data:frame})
          }};
          el('sense116').querySelector('[data-mode=dual]').click();
          if(!pairs124.has(0))throw Error('missing camera sample');
          driveTest(100,{absent:true});
          const badge=el('vision116').textContent,first=pairs124.get(0).at;
          frame.lanePass127=true;age=260;
          poll106();poll106();
          if(!pairs124.get(0).lane||pairs124.get(0).at!==first||calls.length!==1)throw Error('late duplicate');
          const count=roadObjects124.read(clock()).length;
          age=950;poll106();
          if(roadObjects124.read(clock()).length||pairs124.size||vision124.size)throw Error('expired');
          age=-1;poll106();
          if(calls.length!==1)throw Error('future sample');
          age=130;frame.seq=2;frame.src=1;
          poll106();
          if(roadObjects124.read(clock()).length)throw Error('wide was projected as road');
          frame.src=0;frame.seq=3;frame.engine124='lite';
          frame.boxes.forEach(a=>a[7]=1);
          poll106();
          if(roadObjects124.read(clock()).length)throw Error('single hit');
          driveTest(5100,{absent:true});
          return {renders,badge,labels,count}
        }""")
        assert result['count']==3 and set(result['labels'])=={'行人','貨車','機車'},result
        assert result['renders']==[[1,1,1],[0,0,0]],result
        assert result['badge']=='C4 + Android · 行人 1 · 機車 1 · 貨車 1',result
        assert not errors,errors
        print('PASS synthetic poll, three classes, render samples, same-frame lane update, expiry, wrong lens and single-hit rejection')
        b.close()


if __name__=='__main__':
    test()
