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
     car.canValid=!opt.badCan;car.canTimeout=!!opt.badCan;
     car.leftBlindspot=!!opt.bsmL;car.rightBlindspot=!!opt.bsmR;
     if(opt.staleBsm)frames.carState.ts=now-351;
     if(opt.stoplight||opt.park){
       car.vEgo=0;
       frames.gpsLocationExternal.x.speed=0
     }
     if(opt.gear)car.gearShifter=opt.gear;
     if(opt.noCar)delete frames.carState;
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
        assert page.evaluate("""()=>{
          const t=clock(),saved=frames.modelV2;
          frames.modelV2={ts:t,x:{roadEdges:[-5,5].map(y=>({x:[0,6,12,18],y:[y,y,y,y]})),roadEdgeStds:[.4,.6]}};
          const p={status:'ok',ttl:500,lenses:['road','wide'],wideMs:160,wideGround:[[9,3],[8,-3],[9,5],[19,2]],
            wideCells:[[8,-2]],objects:[['motorcycle',11,1]],bikes:[[0,1.4,[[11,-.2],[11,.2],[11,.6],[11,1]]]],
            bikeMs:190,lamps:[['bearing',.1,.2,true,'green',.83]],lampMs:280,trackMs:155,lampTrack:'paired'};
          perception116.accept(p,t);
          const data=perception116.read(t+10);
          perception116.status(data);
          const labels=[],original=label106;
          label106=(a,b)=>labels.push(b);
          try{perception116.actors(data,[]);perception116.paintSpace(data,{leadOne:{status:true,dRel:5,yRel:-1.6}})}
          finally{label106=original}
          if(data.side.length!==2||data.sideCells.length!==1||data.bikes.size!==1||!labels.includes('機車 右移')||
             !el('signals116').textContent.includes('雙鏡追蹤')||!el('vision116').textContent.includes('廣角取樣'))return false;
          frames.modelV2.x.roadEdgeStds[0]=3;
          if(perception116.read(t+20).side.length)return false;
          frames.modelV2=saved;
          const expired=perception116.read(t+195);
          if(expired.depth||expired.track||expired.bikes.size||expired.side.length||expired.objects.length!==1)return false;
          perception116.accept({...p,lampTrack:'handoff',lenses:['wide'],bikes:[[0,1.4,[[8,1],[8,2],[8,3],[8,4]]]]},t);
          const hand=perception116.read(t+5);
          perception116.status(hand);
          if(hand.bikes.size||!el('signals116').textContent.includes('號誌接續'))return false;
          perception116.accept({...p,lampTrack:'conflict'},t);
          const conflict=perception116.read(t+5);
          perception116.status(conflict);
          return !conflict.lamps.length&&!el('signals116').querySelector('.lit')&&
             el('signals116').textContent==='雙鏡燈色不一致'
        }""")
        assert page.evaluate("""()=>{
          const t=clock();
          perception116.accept({status:'ok',mixedMs:180,lamps:[['image',.4,.1,true,'green',.8]],lampMs:150},t);
          const data=perception116.read(t+20);
          perception116.status(data);
          return data.mixed&&!data.lamps.length&&el('signals116').textContent.includes('車道未判定')
             &&!perception116.read(t+181).mixed
        }""")
        # Check the actual renderer with both presentation modes. A matched
        # camera box may change the type but never replace lead telemetry.
        assert page.evaluate("""()=>{
          const events=[],raw=models123.draw,base=display113();
          models123.draw=(...args)=>{events.push(args);return raw(...args)};
          try{
            const lead={dRel:15,yRel:-.3,radar:true,status:true};
            const p={objects:[['truck',16,.31],['person',7,-3],['motorcycle',10,3],['bus',31,5]]};
            perception116.actors(p,[lead],lead);
            if(events.map(o=>o[0]).join()!=='bus,truck,motorcycle,person'||
               !events[1][3]||events[1][1]!==.3||events[1][2]!==15)return false;
            events.length=0;
            perception116.actors({},[lead],lead);
            if(events.length!==1||events[0][0]!=='car'||!events[0][3])return false;
            showCars=false;perception116.actors(p,[lead],lead);
            if(events.length!==1)return false;
            showCars=true;
            for(overhead of [true,false]){
              const samples=new Set();
              for(const kind of ['car','van','truck','bus','person','motorcycle','bicycle']){
                ctx.clearRect(0,0,W,H);
                if(!Number.isFinite(models123.draw(kind,0,7)))return false;
                samples.add(cv.toDataURL())
              }
              if(samples.size!==7)return false
            }
            const lamps=(leftBlinker,rightBlinker,brakeLights)=>{
              Object.assign(frames.carState.x,{leftBlinker,rightBlinker,brakeLights});
              frames.carState.ts=clock();ctx.clearRect(0,0,W,H);models123.draw('ego',0,0);
              return cv.toDataURL()
            };
            const shots=[lamps(false,false,false),lamps(true,false,false),lamps(false,true,false),
                        lamps(false,false,true),lamps(true,true,true)];
            return new Set(shots).size===5&&shots[0]===lamps(false,false,false)
          }finally{models123.draw=raw;apply113(base)}
        }""")
        print('PASS SR123 seven distinct silhouettes, radar association, orange lead, hide/show and five rear lamp states')
        assert frame(300,gap116=True)[2]
        assert not page.evaluate("perception116.read(clock()).depth")
        frame(850,gap116=True,absent=True,unset=True)
        assert page.evaluate("!perception116.read(clock()).objects && el('lead116').textContent==='—' && el('leadSpeed121').textContent==='—' && el('set116').textContent==='—'")
        assert frame(1200,stoplight=True,right=True)[0:3]==[True,True,False]
        assert page.evaluate("el('speedBox').classList.contains('right116')")
        assert frame(1600,park=True)[:3]==[True,True,True]
        assert page.evaluate("position107?.parked && document.body.classList.contains('park107') && !document.body.classList.contains('drive116') && W===innerWidth && !el('map116').offsetWidth")
        for t,flags in [(1650,dict(gear='neutral')), (1700,dict(gear='reverse')), (1800,dict(noCar=True))]:
            assert frame(t,stoplight=True,**flags)[:3]==[flags.get('gear')!='reverse',True,True]
            assert page.evaluate("!position107&&!overhead&&document.body.classList.contains('drive116')&&W===832&&el('map116').width===448")
        assert page.evaluate("!position107&&!perception116.read(clock()).objects")
        assert frame(2000,off=True)[0] is False
        assert frame(2200,gap116=True)[2]
        assert frame(2400)[:3]==[True,True,False]
        assert page.evaluate('''()=>{
          srPrefs.review116=true;
          const t=clock();
          perception116.accept({status:'disabled',meters:{selected:'vturn'}},t);
          sr108.caption();
          const ok=el('readout116').textContent==='C4 選用 vturn'&&!perception116.selected(t+360);
          srPrefs.review116=false;
          sr108.caption();
          return ok&&el('readout116').hidden
        }''')
        def sides():
            return page.evaluate("['bsmL116','bsmR116'].map(id=>el(id).classList.contains('on'))")
        frame(2450,bsmL=True)
        assert sides()==[True,False]
        frame(2500,bsmL=True,badCan=True)
        assert sides()==[False,False]
        frame(2550,bsmL=True,bsmR=True)
        assert sides()==[True,True]
        frame(2600,bsmR=True,staleBsm=True)
        assert sides()==[False,False]
        frame(2650,bsmR=True)
        assert sides()==[False,True]
        click('bsmOpt116')
        frame(2700,bsmL=True,bsmR=True)
        assert sides()==[False,False]
        click('bsmOpt116')
        frame(2750,bsmR=True,park=True)
        assert sides()==[False,False]
        frame(2800)
        click('tray116');click('notify116');click('mirror116')
        page.evaluate("el('ratio116').value=45;el('ratio116').dispatchEvent(new Event('input'));el('ratio116').dispatchEvent(new Event('change'))")
        click('done116');frame(2850)
        assert page.evaluate("el('toast116').hidden&&W===704&&el('map116').getBoundingClientRect().x===0&&el('screen').getBoundingClientRect().x===576")
        frame(2930,park=True)
        assert page.evaluate("position107?.parked && W===innerWidth && perception116.request().scene")
        frame(3070,stoplight=True)
        assert page.evaluate("!position107 && W===704 && el('screen').getBoundingClientRect().x===576 && !overhead")
        click('hide116');frame(3200)
        assert page.evaluate("W===innerWidth&&!el('map116').offsetWidth")
        click('sense116')
        assert frame(3600,stop=True)[:3]==[False,True,True]
        assert page.evaluate("!el('eta').offsetWidth")
        # The Java bridge is replaced only in this isolated UI test.
        page.evaluate("""()=>{
          window.voiceCalls=[];
          window.SpeedAlert116={sample(){return 'fixed,460,60,102,ready'},
            listen(on){window.speaking116=on},announce(m,v){voiceCalls.push([m,v]);return true}}
        }""")
        frame(3900)
        assert page.evaluate("!el('speedGlow116').hidden&&el('speedAlert116').textContent.includes('神盾 固定式')&&!voiceCalls.length")
        click('voiceOpt116')
        frame(4300)
        frame(4600)
        assert page.evaluate("speaking116&&JSON.stringify(voiceCalls)==='[[460,60]]'")
        frame(4800,park=True)
        assert page.evaluate("!speaking116&&el('speedGlow116').hidden&&el('speedAlert116').hidden")
        click('cameraOpt116')
        frame(5120)
        assert page.evaluate("!speaking116&&el('speedAlert116').hidden&&el('voiceOpt116').disabled")
        click('cameraOpt116')
        click('voiceOpt116')
        page.evaluate("delete window.SpeedAlert116")
        frame(5400)
        assert page.evaluate("el('speedAlert116').hidden&&!speaking116")
        click('dest104')
        page.evaluate("el('query104').value='https://www.google.com/maps/place/ABC/@25,121,16z/data=!3d24.8!4d121.01'")
        click('go104')
        assert page.evaluate("!el('picked104').hidden&&el('addr104').textContent.includes('24.80000, 121.01000')&&!sr108.active")
        page.evaluate("el('query104').value='https://www.google.com/maps/@25,121,16z';el('query104').dispatchEvent(new Event('input'))")
        click('go104')
        assert page.evaluate("el('picked104').hidden&&el('msg104').textContent.includes('找不到明確')")
        assert not errors,errors
        # Parking changes the left canvas only when the second map is gone.
        # Test both an attached projection and the Android split-screen callback.
        page.close()
        page,errors=load_page(b)
        page.evaluate(SENSORS)
        for i,(cast,multi) in enumerate(((True,False),(False,True))):
            page.set_viewport_size({'width':(1080,720)[i],'height':480})
            t=6000+i*34000
            page.evaluate('flags=>srDual122(...flags)',[cast,multi])
            frame(t,stoplight=True)
            assert page.evaluate("!position107&&document.body.matches('.drive116:not(.park107)')&&!el('signals116').hidden")
            for delta in (400,30400):
                frame(t+delta,park=True,bsmL=True)
                assert page.evaluate("""position107?.parked && view.fix && !overhead &&
                    document.body.matches('.drive116:not(.park107):not(.split116)') &&
                    W===innerWidth && !el('park107').offsetWidth && !el('map116').offsetWidth &&
                    el('vision116').textContent.includes('P 檔') && el('signals116').hidden &&
                    !el('bsmL116').classList.contains('on') && el('preHud121').hidden &&
                    !perception116.read(clock()).objects && !parkCache107""")
            page.evaluate("srDual122(false,false)")
            frame(t+30800,park=True)
            assert page.evaluate("""document.body.matches('.park107:not(.drive116)') &&
                el('park107').offsetWidth>0 && el('navControls116').parentElement===el('park107') &&
                !el('address107').disabled && parkCache107""")
            page.evaluate('flags=>srDual122(...flags)',[cast,multi])
            frame(t+31200,park=True)
            assert page.evaluate("position107.parked && !showPark107() && !parkCache107 && W===innerWidth")
            frame(t+31600)
            assert page.evaluate("!position107 && !el('signals116').hidden && W===innerWidth")
            page.evaluate("srDual122(false,false)")
        assert not errors,errors
        print('PASS dual navigation retains SR during stops and Park, suppresses stale detections, restores parked map')
        print('PASS driving auto-start, stop in D, Park, ignition, expiry, brake, both indicators, sign, cruise, gap, ETA, mirror, ratio, notices, map pins')
        b.close()


if __name__=='__main__':
    test()
