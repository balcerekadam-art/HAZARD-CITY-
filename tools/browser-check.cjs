// Run from the repository root. Browser fixtures only affect intercepted requests.
const {chromium,webkit}=require('playwright-core');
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
  const browser=process.env.QA_WEBKIT?await webkit.launch():await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())});
    await page.route('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js',route=>route.fulfill({path:require.resolve('phaser/dist/phaser.min.js'),contentType:'text/javascript'}));
    const boot=async(menuOnly=false)=>{
      await page.goto('http://127.0.0.1:'+server.address().port+'/');
      await page.waitForFunction(()=>window.hazardCity?.snapshot().ready);
      await page.locator('#alpha-menu').waitFor();
      if(menuOnly)return;
      await page.locator('#alpha-continue').tap();
      if(await page.locator('#alpha-guide').isVisible())await page.locator('#alpha-guide-back').tap();
      await page.locator('#alpha-menu').waitFor({state:'hidden'});
    };
    const tap=id=>page.locator(id).tap();
    const pace='[data-control="run"]';
    const waitFoot=()=>page.waitForFunction(()=>window.hazardCity.snapshot().mode==='on-foot'&&!window.hazardCity.snapshot().transition);
    async function move(key,condition){
      await page.keyboard.down(key);
      try{await page.waitForFunction(condition);}finally{await page.keyboard.up(key);}
    }
    await boot(true);
    for(const [width,height] of [[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      await tap('#alpha-how');
      assert.match(await page.locator('#alpha-lesson-title').innerText(),/Drive and walk/);
      await tap('#alpha-next');
      assert.match(await page.locator('#alpha-lesson-title').innerText(),/Prepare at the station/);
      await tap('#alpha-guide-back');
    }
    await tap('#alpha-show-credits');
    assert.match(await page.locator('#alpha-credits').innerText(),/Graphics Studio/);
    await tap('#alpha-credits-back');
    page.once('dialog',dialog=>dialog.dismiss());
    await tap('#alpha-new');
    assert.ok(await page.locator('#alpha-options').isVisible());
    await page.locator('#alpha-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});
    await page.waitForFunction(()=>document.querySelector('#alpha-status').textContent.includes('Invalid'));
    await page.setViewportSize({width:1180,height:820});
    await tap('#alpha-continue');await tap('#alpha-guide-back');
    console.log('PASS: alpha menu, tutorial, credits, invalid import and touch layouts');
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
    // Place the truck and hydrant beside the south-west corner of a real block for this isolated UI check.
    for(const [file,change] of [
      ['maps/the-heart',m=>Object.assign(m.spawn,{x:1650,y:823})],
      ['missions/first-fire',m=>{m.required=[];m.target.x=1650;m.fire.hydrant.x=1590;}],
      ['missions/courtyard-rescue',m=>{m.target.x=1650;m.rescue.casualty.x=1620;Object.assign(m.rescue.safe,{x:1570,y:m.rescue.casualty.y});}],
      ['traffic/the-heart',m=>m.civilianVehicles=[]]
    ]){
      await page.route('**/data/'+file+'.json*',async route=>{
        const json=JSON.parse(fs.readFileSync('data/'+file+'.json'));change(json);await route.fulfill({json});
      });
    }
    // Seed the equipment compartment only in this isolated browser fixture.
    await page.route('**/engine/main.js*',route=>{
      const body=fs.readFileSync('engine/main.js','utf8').replace('const loadoutUI=',
        "for(const item of loadoutConfig.items)shared.loadout.transfer(item.id,'station','truck');const loadoutUI=");
      return route.fulfill({body,contentType:'text/javascript'});
    });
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
    await page.setViewportSize({width:1180,height:820});
    await move('ArrowRight',()=>window.hazardCity.snapshot().pedestrian.x>=1630);
    await tap('#inventory');
    await page.locator('.item-row').filter({hasText:'Fire hose'}).getByRole('button',{name:'TAKE'}).tap();
    await tap('#close-loadout');
    await page.waitForFunction(()=>document.querySelector('#fire-action').textContent==='CONNECT HOSE');
    await tap('#fire-action');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.fire.connected);
    const spray=page.locator('#fire-action');
    await page.waitForFunction(()=>document.querySelector('#fire-action').textContent==='HOLD TO SPRAY');
    const box=await spray.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    try{
      await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.fire.jet!==null);
      assert.match(await page.locator('#fire-info').innerText(),/HOT SPOTS/);
    }catch(error){console.error(await page.evaluate(()=>({p:window.hazardCity.snapshot().pedestrian,fire:window.hazardCity.snapshot().dispatch.fire,hint:document.querySelector('#fire-action').textContent})));throw error;}finally{await page.mouse.up();}
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.fire.jet===null);
    await spray.focus();
    await page.keyboard.down('Enter');
    try{await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.fire.jet!==null);}
    finally{await page.keyboard.up('Enter');}
    await move('ArrowLeft',()=>window.hazardCity.snapshot().pedestrian.x<=1575);
    await move('ArrowUp',()=>window.hazardCity.snapshot().dispatch.fire.taut);
    const line=await page.evaluate(()=>window.hazardCity.snapshot().dispatch.fire.attack);
    assert.ok(line.points.length>=3&&line.length<=line.limit);
    await move('ArrowDown',()=>window.hazardCity.snapshot().dispatch.fire.attack.points.length===2);
    await tap('#detach-line');
    await page.waitForFunction(()=>!window.hazardCity.snapshot().dispatch.fire.connected);
    console.log('PASS: compartment, corner, taut line, retracing and disconnection');
    await tap('#reset');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.phase==='available'&&document.querySelector('#fire-panel').hidden);
    await boot();
    await tap('#dispatch-open');
    await page.locator('#dispatch-mission').selectOption('courtyard-rescue');
    await tap('#dispatch-action');
    await tap('#dispatch-open');await tap('#dispatch-action');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.rescue==='searching');
    await tap('#interact');await waitFoot();
    await move('ArrowLeft',()=>window.hazardCity.snapshot().pedestrian.x<=1622);
    await move('ArrowUp',()=>document.querySelector('#interact-label').textContent==='PICK UP CASUALTY');
    await tap('#interact');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.rescue==='carrying');
    await move('ArrowLeft',()=>document.querySelector('#interact-label').textContent==='PLACE IN SAFE AREA');
    await page.keyboard.press('KeyE');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.phase==='reporting');
    await tap('#dispatch-open');await tap('#dispatch-action');
    assert.match(await page.locator('#dispatch-brief').innerText(),/One casualty moved/);
    await tap('#dispatch-action');
    assert.equal(await page.locator('#dispatch-mission').inputValue(),'courtyard-rescue');
    console.log('PASS: select rescue, respond, carry casualty, submit report and replay');
    await tap('#dispatch-close');
    await tap('#reset');
    await boot();
    await tap('#career-open');
    assert.match(await page.locator('#career-stats').innerText(),/Level 2 · 100 XP · 350 PLN/);
    await page.locator('#career-name').fill('Ada');
    await tap('#career-save');
    const downloadReady=page.waitForEvent('download');
    await tap('#career-export');
    const download=await downloadReady;
    assert.equal(download.suggestedFilename(),'hazard-city-career.json');
    const exported=fs.readFileSync(await download.path());
    page.once('dialog',dialog=>dialog.dismiss());
    await tap('#career-new');
    assert.equal(await page.locator('#career-name').inputValue(),'Ada');
    page.once('dialog',dialog=>dialog.accept());
    await tap('#career-new');
    assert.match(await page.locator('#career-stats').innerText(),/Level 1 · 0 XP/);
    const importFile=page.locator('#career-file');
    await importFile.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});
    await page.waitForFunction(()=>document.querySelector('#career-status').textContent.includes('Invalid'));
    page.once('dialog',dialog=>dialog.accept());
    await importFile.setInputFiles({name:'career.json',mimeType:'application/json',buffer:exported});
    await page.waitForFunction(()=>document.querySelector('#career-name').value==='Ada');
    page.once('dialog',dialog=>dialog.accept());
    await tap('#career-load');
    assert.match(await page.locator('#career-stats').innerText(),/Level 2 · 100 XP · 350 PLN/);
    await tap('#career-close');
    console.log('PASS: career rewards, reset, reload, export, confirmation and import');
    await page.route('**/data/maps/the-heart.json*',async route=>{
      const json=JSON.parse(fs.readFileSync('data/maps/the-heart.json'));
      Object.assign(json.spawn,{x:2160,y:923,angle:0});
      await route.fulfill({json});
    });
    await boot();
    assert.equal(await page.locator('#location-name').innerText(),'THE HEART');
    await move('ArrowUp',()=>document.querySelector('#location-name').textContent==='THE VILLAINOV');
    assert.ok(await page.evaluate(()=>window.hazardCity.snapshot().x>=2200));
    await move('Space',()=>Math.abs(window.hazardCity.snapshot().speed)<=2);
    await tap('#dispatch-open');
    assert.equal(await page.locator('#dispatch-mission option').count(),7);
    await page.locator('#dispatch-mission').selectOption('villainov-call');
    assert.match(await page.locator('#dispatch-title').innerText(),/Estate rescue/);
    await tap('#dispatch-close');
    console.log('PASS: drive across district seam and select an expansion mission');
    await page.unroute('**/data/maps/the-heart.json*');
    await page.evaluate(()=>{
      localStorage.setItem('hazard-city-career-v1',JSON.stringify({version:1,name:'Ada',history:[{
        id:'hq-fixture',mission:'first-fire',title:'First fire',outcome:'complete',
        date:'2027-01-01T00:00:00Z',xp:500,pln:9000
      }]}));
    });
    await boot();
    assert.ok(!await page.locator('#station-open').isVisible());
    await tap('#interact');await waitFoot();
    await move('ArrowUp',()=>document.querySelector('#interact-label').textContent==='ENTER STATION');
    await tap('#interact');
    await page.waitForFunction(()=>window.hazardCity.snapshot().interior?.id==='station-01');
    await tap('#station-open');
    assert.ok(await page.locator('#station-buy-reserve').isDisabled());
    await tap('#station-buy-garage');
    await tap('#station-buy-reserve');
    await tap('#station-buy-tank');
    assert.ok(await page.locator('#station-buy-tank').isDisabled());
    assert.ok(await page.locator('#station-buy-pump').isDisabled());
    await page.locator('#station-vehicle').selectOption('Unit 02');
    assert.match(await page.locator('#station-garage').innerText(),/2 \/ 2 bays · Unit 02/);
    await tap('#station-close');
    await tap('#reset');
    await page.waitForFunction(()=>!window.hazardCity.snapshot().interior);
    await boot();
    const hq=await page.evaluate(()=>window.hazardCity.snapshot());
    assert.equal(hq.unit,'Unit 02');
    assert.equal(hq.career.pln,700);
    assert.equal(hq.career.spentPLN,8300);
    assert.equal(hq.career.history[0].pln,9000);
    console.log('PASS: station access, migration, purchases, garage, vehicle selection and reload');
    await page.route('**/data/city/live-incidents.json*',async route=>{
      const json=JSON.parse(fs.readFileSync('data/city/live-incidents.json'));
      json.intervalSeconds=[.2,.2];
      await route.fulfill({json});
    });
    await boot();
    await page.waitForFunction(()=>document.querySelector('#dispatch-status').textContent==='INCOMING CALL');
    await tap('#dispatch-open');await tap('#dispatch-review');
    assert.match(await page.locator('#dispatch-detail').innerText(),/Minor|Moderate|Major/);
    await tap('#dispatch-decline');
    await page.waitForFunction(()=>window.hazardCity.snapshot().incoming!==null);
    await tap('#dispatch-review');await tap('#dispatch-action');
    await page.waitForFunction(()=>window.hazardCity.snapshot().dispatch.phase==='accepted');
    assert.match(await page.evaluate(()=>window.hazardCity.snapshot().dispatch.missionId),/^live-/);
    assert.equal(await page.evaluate(()=>window.hazardCity.snapshot().incoming),null);
    await tap('#career-open');await tap('#journal-open');
    assert.match(await page.locator('#journal-entries').innerText(),/fire station.*remiza strażacka/);
    await tap('#journal-close');await tap('#career-close');
    console.log('PASS: incoming notification, decline, accept and persistent location vocabulary');
    assert.deepEqual(errors,[]);
    console.log('PASS: hydrant proximity, three touch layouts, attachment, reset');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
