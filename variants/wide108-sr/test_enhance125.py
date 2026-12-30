from test_drive116 import load_page, sync_playwright, shutil
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 pg,errs=load_page(browser,width=1000,height=610)
 run=pg.evaluate
 run("""()=>{window.Places.scenery125=()=>{};window.GooglePanel116={available:()=>true,hide(){},update(o){
 const v=JSON.parse(o);if(v.fusion125)pose125(v.epoch125,[.3,.8,.7,.8,.42,.25,.58,.25])}};
 srPrefs.map116=false;el('enhance125').click();
 for(let t=0;t<=4400;t+=100){autoLanes('001');advance116(t,{force:true,bias:0})}}""")
 assert run("enhance125.active()&&!document.body.classList.contains('fusionLive125')")
 print('PASS enhanced selected')
 print(run("()=>[enhance125.stats(),lane105.info(clock()),view.nav===auto,view.r?.distance]"))
 assert run("""()=>{
  const test=(age,mask)=>{
    const road={nodes:[{d:19,x:0,z:19,nx:1,nz:0,src:'lane'}],width:3.6,bounds:[1,1],painted:true,near:true};
    const before=enhance125.stats().arrows||0;
    enhance125.arrows(road,clock(),auto,mask,age,{total:3,slot:1});
    return (enhance125.stats().arrows||0)-before
  };
  return test(0,'001')===1&&test(3500,'001')===0&&test(0,'01')===0&&test(0,'???')===0
 }""")
 print('PASS lane arrow, missing, outdated and mismatched guidance')
 run("""()=>{el('classic125').click();advance116(4550,{force:true,bias:0})}""")
 assert run("!enhance125.active()&&!fusion125.selected()")
 run("""()=>{el('fusion125').click();advance116(4600,{force:true,bias:0})}""")
 assert run("document.body.classList.contains('fusionLive125')&&!enhance125.active()")
 run("()=>window.fault125()")
 assert run("!document.body.classList.contains('fusionLive125')")
 run("""()=>{GooglePanel116.available=()=>false;el('fusion125').click();advance116(4650,{force:true,bias:0})}""")
 assert run("!fusion125.selected()&&!enhance125.active()")
 run("""()=>{el('enhance125').click();advance116(4750,{force:true,bias:0})}""")
 assert run("enhance125.active()")
 run("()=>{active124={mix:.5};enhance125.start(clock(),[])}")
 assert run("!enhance125.active()")
 assert run("!fusion125.fromAnchors([0,0,0,0,0,0,0,0])")
 assert not errs,errs
 print('PASS three modes, fault, missing key, tunnel priority and invalid projection')
 browser.close()
