"""Browser regression. Synthetic sensors, real SR page, no Android build or network."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

INIT = """
window.t116=10000;
window.requestAnimationFrame=fn=>{window.draw116=fn;return 1};
performance.now=()=>t116;
Date.now=()=>1798462800000+t116
"""
DRIVE = """()=>{
 window.Local={roads(){},save(){},exit(){}};
 window.Places={save(){}};
 boot('');
 apply113({light:false,lanes113:true,showCars:true,stable:true,road106:true,showPrediction:true});
 const base=24.8,meters=111320*Math.cos(base*rad),xy=(x,y)=>[121+x/meters,base+y/110900];
 const bend=d=>22*(1-Math.cos(d/135));
 const xs=Array.from({length:96},(_,j)=>j*10-100);
 const geo=xs.map(y=>xy(bend(y),y));
 const other=xs.map(y=>xy(bend(y)+18+6*Math.sin(y/120),y));
 const rows=[[1,['快速道路'],1,'0',0,0,geo,1,2,[3,0]],[2,[],1,'0',0,0,other,3,4]];
 for(let i=0;i<6;i++){
    const y=i*125+30;
    rows.push([i+3,[],1,'0',0,0,[xy(-140,y),xy(165,y+32)],0,0])
 }
 mapRows(121,base,rows,'');
 const routePath=xs.filter(y=>y>=-20&&y<590).map(y=>xy(bend(y)+Math.max(0,y-322)*.54,y));
 const stamp=(name,x,at)=>frames[name]={name,x,ts:at,changed:at};
 window.advance116=(ms,opt={})=>{
   t116=10000+ms;
   const dt=ms/1000,now=t116,z=dt*20;
   const tick=Math.floor(ms/400)*400,forward=tick*.020;
   const bias=opt.bias??(ms<2000?0:ms<5600?-6.2:ms<9300?0:ms<11300?5.8:0);
   const h=Math.atan(22/135*Math.sin(forward/135));
   const heading=(h/rad+360)%360;
   const [longitude,latitude]=xy(bend(forward)+bias,forward);
   const nav={gen:opt.gen??1,road:'快速道路',next:'交流道出口',distance:322-z,remaining:5120-z,total:5500,icon:3,seconds:380-dt};
   if(ms%400===0||opt.force){
     autoNav(opt.stop?'':JSON.stringify(nav),0);
     if(!opt.noGPS)stamp('gpsLocationExternal',{latitude,longitude,hasFix:true,unixTimestampMillis:Date.now(),
        speed:20,horizontalAccuracy:opt.accuracy||7,bearingAccuracyDeg:3,bearingDeg:heading},now);
     if(ms>=5600&&ms<9200&&!opt.noGPS){
       phoneFix({lat:latitude,lon:longitude-6.5/meters,heading,speed:20,accuracy:2,age:0})
     }
     if(!opt.stop&&!(ms>=6400&&ms<8800)&&!opt.gap){
       stamp('carrotNavi',{connected:true,generation:1,sessionId:'test',
        navigationStatus:{routePresent:true,guidanceActive:true,offRoute:!!opt.off},
        vehicle:{present:true,roadName:nav.road},laneCurrent:{present:false},route:{
          present:true,remainingDistanceM:nav.remaining,totalDistanceM:nav.total,polyline:routePath}},now)
     }
   }
   const xx=Array.from({length:46},(_,i)=>i*2);
   const curve=p=>(bend(z+p)-bend(z))*Math.cos(h)-p*Math.sin(h);
   const stripe=offset=>({x:xx,y:xx.map(p=>curve(p)+offset)});
   stamp('carState',{vEgo:20,gearShifter:opt.gear||'drive'},now);
   stamp('livePose',{inputsOK:true,sensorsOK:true,angularVelocityDevice:{z:20*22/135/135*Math.cos(z/135),valid:true,zStd:.04}},now);
   if(!opt.noModel)stamp('modelV2',{frameId:now,frameAge:1,laneLines:[-5.4,-1.8,1.8,5.4].map(stripe),
     laneLineProbs:[.91,.97,.97,.91],roadEdges:[stripe(-6.1),stripe(6.1)],roadEdgeStds:[.2,.2],position:stripe(0)},now);
   const lead=(d,y,id)=>({status:true,dRel:d,yRel:-curve(d)-y,radar:true,vRel:0,vLead:20,radarTrackId:id,modelProb:.98});
   stamp('radarState',{leadOne:lead(48+6*Math.sin(dt),0,1),leadsLeft:[lead(18+.8*dt,-3.6,2)],
     leadsRight:[lead(65-dt*2,3.6,3)],leadsCenter:[]},now);
   draw116(now);
   return {source:el('sync').textContent,blue:road106?.blue,ribbon:road106?.ribbon,held:!!view.r?.held,
     route:!!view.r,accuracy:view.fix?.accuracy,step:view.nav?.distance}
 }
}"""

def load_page(browser, path='/tmp/new.html', width=1280, height=480):
    page=browser.new_page(viewport={'width':width,'height':height},timezone_id='Asia/Taipei')
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.add_init_script(INIT)
    page.route('http://localhost/',lambda r:r.fulfill(content_type='text/html',body=Path(path).read_text()))
    page.goto('http://localhost/')
    page.evaluate(DRIVE)
    return page,errors


def test():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
        page,errors=load_page(browser)
        held=0
        for ms in range(0,15000,50):
            result=page.evaluate('ms=>advance116(ms)',ms)
            assert result['blue'] and result['ribbon']>22,(ms,result)
            assert 'C4 GPS' in result['source'],(ms,result)
            held+=int(result['held'])
        assert held>0
        print('PASS 300 display frames, C4 priority, lateral jumps, packet gap and fork',held)
        for t,opts in ((15000,{'force':True,'off':True}),(15400,{'force':True,'gen':2,'gap':True}),
                       (15800,{'force':True,'stop':True}),(16200,{'force':True,'accuracy':26})):
            state=page.evaluate('args=>advance116(...args)',[t,opts])
            assert not state['blue'] and state['ribbon']>20,(t,state)
        for ms in range(16400,18000,50):
            state=page.evaluate('ms=>advance116(ms,{noModel:true})',ms)
        assert not state['ribbon'],state
        for ms in range(18000,21400,50):
            state=page.evaluate('ms=>advance116(ms,{noGPS:true})',ms)
        assert not state['blue'] and not state['route'],state
        assert not errors,errors
        print('PASS off-route, changed generation, stop, poor accuracy, model/GPS expiry')
        browser.close()


if __name__=='__main__':
    test()
