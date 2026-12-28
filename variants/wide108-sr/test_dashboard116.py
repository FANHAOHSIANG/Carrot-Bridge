"""Replay SR in Chromium. Fake clock and vehicle messages only. Never creates an APK."""
from test_drive116 import load_page, sync_playwright, shutil

SENSORS = """()=>{
 const advance=advance116;
 window.driveTest=(ms,opt={})=>{
   const draw=window.draw116;
   window.draw116=now=>{
     window.draw116=draw;
     const car=frames.carState.x;
     frames.deviceState={x:{started:!opt.off},ts:now};
     Object.assign(car,{vCruiseCluster:opt.unset?255:93,brakeLights:!!opt.brake,leftBlinker:!!opt.left,rightBlinker:!!opt.right});
     if(opt.stoplight)car.vEgo=0;
     if(opt.absent)delete frames.radarState;
     if(!opt.gap116)perception116.accept({status:'ok',meters:{set:opt.unset?255:93,limit:80,active:true,gap:3},
         ttl:520,lenses:['road','wide'],objects:[['person',12,-3],['car',48,0]],lamps:[['image',.5,.13,true,'red',.17]],
         lampMs:240,spaceMs:180,ground:[[9,1]],cells:[[7,1]]},now);
     draw(now)
   };
   advance(ms,{gear:opt.park?'park':'drive',force:true,stop:opt.stop});
   return [perception116.request().scene,el('front116').hidden,el('signals116').hidden,
     el('limit').textContent,el('set116').textContent,el('lead116').textContent,el('gap116').textContent,
     el('eta').textContent,el('time116').textContent,el('distance').textContent,el('speedBox').className]
 }
}"""


def test():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        page,errors=load_page(b)
        page.evaluate(SENSORS)
        def frame(ms,**flags):
            return page.evaluate('a=>driveTest(...a)',[ms,flags])
        def click(name):
            page.evaluate('id=>el(id).click()',name)
        r=frame(0,brake=True,left=True)
        assert r[:5]==[True,True,False,'80','93'] and r[5].endswith(' m') and r[6]=='3',r
        assert ':' in r[7] and r[8]=='7 分' and r[9]=='5.1 km' and 'braking116' in r[10] and 'left116' in r[10],r
        assert page.evaluate("perception116.read(clock()).depth&&el('map116').width===448&&W===832")
        assert frame(300,gap116=True)[2]
        assert not page.evaluate("perception116.read(clock()).depth")
        frame(850,gap116=True,absent=True,unset=True)
        assert page.evaluate("!perception116.read(clock()).objects && el('lead116').textContent==='—' && el('set116').textContent==='—'")
        assert frame(1200,stoplight=True,right=True)[0:3]==[True,True,False]
        assert page.evaluate("el('speedBox').classList.contains('right116')")
        assert frame(1600,park=True)[:2]==[False,True]
        assert frame(2000,off=True)[0] is False
        frame(2400)
        click('tray116');click('notify116');click('mirror116')
        page.evaluate("el('ratio116').value=45;el('ratio116').dispatchEvent(new Event('input'));el('ratio116').dispatchEvent(new Event('change'))")
        click('done116');frame(2800)
        assert page.evaluate("el('toast116').hidden&&W===704&&el('map116').getBoundingClientRect().x===0&&el('screen').getBoundingClientRect().x===576")
        click('hide116');frame(3200)
        assert page.evaluate("W===innerWidth&&!el('map116').offsetWidth")
        click('sense116')
        assert frame(3600,stop=True)[:3]==[False,True,True]
        assert page.evaluate("!el('eta').offsetWidth")
        click('dest104')
        page.evaluate("el('query104').value='https://www.google.com/maps/place/ABC/@25,121,16z/data=!3d24.8!4d121.01'")
        click('go104')
        assert page.evaluate("!el('picked104').hidden&&el('addr104').textContent.includes('24.80000, 121.01000')&&!sr108.active")
        page.evaluate("el('query104').value='https://www.google.com/maps/@25,121,16z';el('query104').dispatchEvent(new Event('input'))")
        click('go104')
        assert page.evaluate("el('picked104').hidden&&el('msg104').textContent.includes('找不到明確')")
        assert not errors,errors
        print('PASS driving auto-start, stop in D, Park, ignition, expiry, brake, both indicators, sign, cruise, gap, ETA, mirror, ratio, notices, map pins')
        b.close()


if __name__=='__main__':
    test()
