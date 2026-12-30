"""Synthetic positioning, using the real display page in an offline browser."""
import shutil
import sys

from test_drive116 import DRIVE, load_page, sync_playwright


def test(path='/tmp/new.html'):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                    args=['--no-sandbox'])
        page, errors = load_page(browser, path, width=1280, height=480)
        # 1 Hz measurements at 30 m/s. Every second fix is nine metres ahead.
        # The source route is unchanged, but the eased eye falls >7 m behind.
        drive = DRIVE.replace('Math.floor(ms/400)*400', 'Math.floor(ms/1000)*1000')
        drive = drive.replace('ms%400', 'ms%1000').replace('forward=tick*.020', 'forward=tick*.030+(tick%2000?9:0)')
        drive = drive.replace('speed:20', 'speed:30').replace('vEgo:20', 'vEgo:30').replace('z=dt*20', 'z=dt*30')
        page.evaluate(drive)
        state = page.evaluate("""()=>{
          el('enhance125').click();
          let count=0,gaps=0,ribbons=0,starts=0,visible=0;
          const draw=drawBlue114;
          drawBlue114=pts=>{
            if(pts[0].z>7)starts++;
            if(pts.some(p=>{const [x,y]=project(p.x,p.z);return x>=0&&x<W&&y>=0&&y<H}))visible++;
            draw(pts)
          };
          for(let ms=0;ms<6200;ms+=50){
            const q=advance116(ms,{bias:0});
            if(q.route)count++;
            if(!q.blue)gaps++;
            if(q.ribbon>20)ribbons++
          }
          if(!document.body.matches('.split116')||!enhance125.active())throw Error('split');
          const off=advance116(6200,{off:true,force:true});
          const cancelled=advance116(6400,{stop:true,force:true});
          return {count,gaps,ribbons,starts,visible,withdrawn:!off.blue&&!cancelled.blue}
        }""")
        assert state['starts'] >= 3, state
        assert state['count'] == state['ribbons'] == state['visible'] == 124, state
        assert not state['gaps'] and state['withdrawn'], state
        print('PASS 124 projected frames, true start, independent rainbow, immediate withdrawal', state)
        page.evaluate("""()=>{
          const check=(ok,reason)=>{if(!ok)throw Error(reason)};
          const road={end:26,nodes:Array.from({length:14},(_,i)=>({d:i*2,x:0,z:i*2}))};
          const camera={x:0,z:-8.3,c:1,s:0};
          const q=underlay114([[0,0],[0,4.5]],camera,road,false,true);
          check(q&&Math.abs(q.pts[0].z-8.3)<1e-6&&Math.abs(q.pts.at(-1).z-12.8)<1e-6,'short line extended');
          check(!underlay114([[0,0],[0,4.5]],{...camera,z:5},road,false,true),'passed route');
          check(!underlay114([[0,0],[0,4.5]],null,road,false,true),'no camera');
          check(!underlay114([[0,0],[NaN,30]],camera,road,false,true),'bad vertex');
          check(!underlay114([[0,0],[0,4.5]],camera,road,false,false),'unconfirmed origin');
          const nav={remaining:150},fix={ts:1000,speed:27,accuracy:7},model=[[0,0],[0,30]];
          const valid=(r,m,f=fix,p=model,t=1001,n=nav)=>blueRoute126(m,r,f,n,p,t);
          for(const offset of [9.95,10,10.05]){
            const path=[[offset,0],[offset,30]],r={paired116:true,distance:offset,path,index:2};
            const m={align:{angle:0,x:offset},path};
            check(valid(r,m),'corroborated offset');
            check(underlay114(path,{...camera,x:-.5},road,false,true),'camera lateral lag');
            check(!valid({...r,held:true},m),'held large offset');
            check(!valid({...r,paired116:false},m),'unpaired offset');
            check(!valid(r,{...m,path:[[offset,0],[offset+3,18]]}),'divergent road');
            check(!valid(r,m,fix,[[0,0],[5,18]]),'divergent prediction');
          }
          const r={distance:.2,path:[[.2,0],[.2,30]],index:3};
          for(const reason of ['高架／平面不明','分岔待確認','路口待確認'])
            check(!valid(r,{reason}),'ambiguous road');
          const fork={reason:'分岔待確認',align:{x:0},path:[[0,0],[0,12],[0,27]]};
          const prefix=valid(r,fork);
          check(prefix&&prefix.path.at(-1)[1]===27,'lost common approach');
          check(r.path.at(-1)[1]===30&&prefix.path!==r.path,'mutated right route');
          const branch=valid({...r,path:[[0,0],[0,10],[14,22]]},fork);
          check(branch&&branch.path.at(-1)[1]<=10,'followed uncertain branch');
          check(!valid({...r,held:true},fork),'uncertain held line');
          check(!valid(r,{...fork,reason:'高架／平面不明'}),'ambiguous elevation');
          check(!valid(r,{...fork,path:[[5,0],[5,60]]}),'parallel road');
          check(!valid(r,{},fix,model,2500),'offline fix expired');
          check(!valid(r,{},fix,model,999),'future fix');
          check(!valid(r,{},fix,model,1001,null)&&!valid(null,{}),'cancelled');
          check(!valid(r,{},fix,model,1001,{remaining:0}),'finished');
        }""")
        assert not errors, errors
        print('PASS measured endpoint, camera lag, alignment, fork, expiry, cancellation')
        browser.close()


if __name__ == '__main__':
    test(*sys.argv[1:])
