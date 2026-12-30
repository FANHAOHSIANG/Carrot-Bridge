from test_dashboard116 import load_page, sync_playwright,shutil, SENSORS
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),args=["--no-sandbox"])
 pg,errors=load_page(b,width=1280,height=480)
 pg.evaluate(SENSORS.replace("meters:{set:", "meters:{steer:opt.steer,selected:opt.selected,selectedMs:opt.life,steerMs:opt.life,set:"))
 run=pg.evaluate
 print(run("""()=>{
    srPrefs.map116=true;srPrefs.split116=35;
    const rows=[];
    for(const [ms,selected,steer] of [[0,'vturn','model'],[200,'route','lane'],[400,'gas','model'],[600,'pre','lane'],[800,'weird','???']]){
     driveTest(ms,{selected,steer});
     rows.push([el('pace125').textContent,el('mode116').textContent]);
    }
    driveTest(1000,{selected:'gas',steer:'lane',life:80});
    driveTest(1100,{gap116:true});rows.push([el('pace125').textContent,el('mode116').textContent]);
    driveTest(1400,{selected:'vturn',steer:'lane',badCan:true});rows.push([el('pace125').textContent,el('mode116').textContent]);
    window.readings125=rows;return rows
 }"""))
 assert run('readings125')==[['Vturn','MODEL'],['Route','LANE'],['Gas','MODEL'],['PRE','LANE'],['—',''],['—',''],['—','']]
 assert not errors,errors
 for w,h in [(1440,720),(1280,480),(1200,450),(1024,480),(960,412),(912,410),(820,360)]:
  pg.set_viewport_size({'width':w,'height':h})
  failures=run("""()=>{
   const issues=[],get=id=>el(id).getBoundingClientRect(),overlap=(a,b)=>a.width&&b.width&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   let ts=t116-10000+200;
   for(const mirror of [false,true])for(const split of [25,35,40,50]){
    srPrefs.split116=split;srPrefs.mirror116=mirror;
    driveTest(ts,{selected:'vturn',steer:'model'});ts+=200;
    driveTest(ts,{selected:'route',steer:'lane'});ts+=200;
    for(const [one,two] of [['actions','trip'],['trip','zoom'],['trip','title'],['c4Sources125','speedBox'],['actions','vision116']]){
      if(overlap(get(one),get(two)))issues.push([split,mirror,one,two])
    }
    el('time116').textContent='12 時 34 分';el('distance').textContent='321.6 km';
    if(overlap(get('actions'),get('trip')))issues.push([split,mirror,'long trip'])
    const x=mirror?get('trip').left:get('trip').right;
    if(Math.abs(x-(mirror?innerWidth-W:W))>24||get('trip').top>20)issues.push([split,mirror,'misaligned',x,W]);
    if(!['theme','leave','dest104','more127','setup'].every((e,i,a)=>!i||get(e).top>get(a[i-1]).top+10||get(e).left>get(a[i-1]).left))issues.push([split,mirror,'order'])
   }return issues
  }""")
  print(w,h,failures);assert not failures
 assert not errors,errors
 b.close()
