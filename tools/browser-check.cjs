// Run from the repository root. Browser fixtures only affect intercepted requests.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  const file=path.resolve(name);
  if(!file.startsWith(process.cwd()+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404);res.end();return;
  }
  res.setHeader('Content-Type',({js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',png:'image/png'})[name.split('.').pop()]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
    await page.route('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js',route=>route.fulfill({path:require.resolve('phaser/dist/phaser.min.js'),contentType:'text/javascript'}));
    const boot=async()=>{
      await page.goto('http://127.0.0.1:'+server.address().port+'/');
      await page.waitForFunction(()=>window.hazardCity?.snapshot().ready);
    };
    const tap=id=>page.locator(id).tap();
    const pace='[data-control="run"]';
    const waitFoot=()=>page.waitForFunction(()=>window.hazardCity.snapshot().mode==='on-foot'&&!window.hazardCity.snapshot().transition);
    async function move(key,condition){
      await page.keyboard.down(key);
      try{await page.waitForFunction(condition);}finally{await page.keyboard.up(key);}
    }
    await boot();
    await tap('#dispatch-open');await tap('#dispatch-action');await tap('#dispatch-open');
    assert.ok(await page.locator('#dispatch-action').isDisabled());
    await tap('#dispatch-close');await tap('#interact');await waitFoot();
    assert.equal(await page.locator(pace+' small').innerText(),'BRISK');
    for(const mode of ['SPRINT','WALK','BRISK','SPRINT']){
      await tap(pace);
      assert.equal(await page.locator(pace+' small').innerText(),mode);
    }
    await move('ArrowUp',()=>document.querySelector('#interact-label').textContent==='ENTER STATION');
    await tap('#interact');
    await page.waitForFunction(()=>window.hazardCity.snapshot().interior?.id==='station-01');
    await move('ArrowDown',()=>window.hazardCity.snapshot().interior.player.running&&document.querySelector('#interact-label').textContent==='EXIT STATION');
    await tap('#interact');await page.waitForFunction(()=>!window.hazardCity.snapshot().interior);
    assert.equal(await page.locator(pace+' small').innerText(),'SPRINT');
    console.log('PASS: loadout gate, pace cycle, station entry, sprint and return');
    // Keep the real incident coordinates. Start the truck in the arrival ring and waive kit for this isolated UI check.
    for(const [file,change] of [
      ['maps/the-heart',m=>Object.assign(m.spawn,{x:1540,y:823})],
      ['missions/first-fire',m=>m.required=[]],
      ['traffic/the-heart',m=>m.civilianVehicles=[]]
    ]){
      await page.route('**/data/'+file+'.json*',async route=>{
        const json=JSON.parse(fs.readFileSync('data/'+file+'.json'));change(json);await route.fulfill({json});
      });
    }
    await boot();
    for(let i=0;i<2;i++){await tap('#dispatch-open');await tap('#dispatch-action');}
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.phase==='onscene');
    await tap('#interact');await waitFoot();
    assert.ok(!await page.locator('#supply').isVisible());
    await move('ArrowLeft',()=>!document.querySelector('#supply').hidden);
    for(const [width,height] of [[1180,820],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const selector of ['#supply','#interact','#inventory',pace,'#dispatch-open']){
        const reachable=await page.locator(selector).evaluate(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
        assert.ok(reachable,selector+' obscured at '+width+'x'+height);
      }
    }
    await tap('#supply');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.fire.supply);
    await tap('#reset');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.phase==='available'&&document.querySelector('#fire-panel').hidden);
    assert.deepEqual(errors,[]);
    console.log('PASS: hydrant proximity, three touch layouts, attachment, reset');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
