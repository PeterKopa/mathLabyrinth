/* Optional real-browser tests: npm install; npx playwright install chromium webkit; npm run test:browser */
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
function startServer(){return new Promise(resolve=>{let server=http.createServer((req,res)=>{let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(name==='/')name='/index.html';let p=path.join(root,name);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp'};res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});server.listen(0,'127.0.0.1',()=>resolve(server));});}
for(const type of [chromium,webkit])test(`${type.name()}: compact UI, delayed wall, history, joker, reload and offline`,{timeout:60000},async()=>{
 let server=await startServer(),browser;try{browser=await type.launch({headless:true});let ctx=await browser.newContext({viewport:{width:1280,height:720}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.locator('[data-action=grade][data-value="3"]').click();await page.getByText('Aufgaben wählen').click();await page.getByText('Spieleinstellungen').click();await page.locator('#duration').selectOption('10');await page.locator('#deadEndLength').selectOption('hard');await page.getByText('Labyrinth betreten').click();assert.equal(await page.locator('#result').count(),1);assert.equal(await page.evaluate(()=>document.activeElement.id),'result');assert(await page.locator('.toolbar').boundingBox().then(b=>b.y+b.height<=720));const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));async function submit(correct){let s=await get(),n=s.nodes[s.path.at(-1)];await page.locator('#result').fill(String(n.task.answer+(correct?0:1)));if(n.task.work)await page.locator('#work').fill(n.task.q);await page.locator('#answerForm button[type=submit]').click();return get();}let s=await submit(false);assert.equal(await page.evaluate(()=>document.activeElement.id),'result');assert(!s.nodes[s.path.at(-1)].wall);let count=0;while(!s.nodes[s.path.at(-1)].wall){s=await submit(true);assert(++count<=2);}assert(count>=1);await page.locator('.wall-buttons [data-action=history]').click();assert(await page.locator('dialog').isVisible());await page.locator('[data-map=all]').click();
  await page.locator('[data-place="1"]').click();
  await page.locator('#map-place [data-action=jump][data-id=m0]').click();assert.equal((await get()).path.at(-1),'m0');assert.equal(await page.evaluate(()=>document.activeElement.id),'result');await submit(true);await page.locator('[data-action=help]').first().click();await page.getByText('Rechenhilfe (1 Joker)').click();assert.equal((await get()).jokers,2);await page.getByText('Weiterspielen').click();await page.reload();assert.equal((await get()).jokers,2);await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);await ctx.setOffline(true);await page.reload();assert(await page.locator('#result').isVisible());await ctx.setOffline(false);await page.getByText('Abbrechen',{exact:true}).click();await page.getByText('Ja, beenden').click();assert(await page.getByText('Runde beendet').isVisible());assert(!errors.length,errors.join('; '));let mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await mobile.goto(`http://127.0.0.1:${server.address().port}/`);await mobile.getByText('Aufgaben wählen').click();await mobile.getByText('Spieleinstellungen').click();await mobile.getByText('Labyrinth betreten').click();assert.equal(await mobile.evaluate(()=>document.activeElement.id),'result');assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(`${type.name()}: recover from the repeated 50 × 11 dead end`,{timeout:60000},async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(()=>{
   const E=window.MazeEngine;
   const s=E.create({...E.DEFAULT,deadEndLength:1},1);
   Object.assign(s.nodes.m0.task,{q:'6 × 9',answer:54,work:false});
   E.answer(s,42,0);
   Object.assign(s.nodes.b0.task,{q:'50 × 11',answer:550,work:true});
   E.answer(s,55,0,'50+5');
   localStorage.setItem('mathLabyrinth.session.v1',JSON.stringify(s));
  });
  await page.reload();
  const back=steps=>page.locator(`[data-action=back][data-value="${steps}"]`);
  assert.match(await back(2).innerText(),/6 × 9/);
  await back(1).click();
  await page.locator('#work').fill('500 + 50');
  await page.locator('#result').fill('550');
  await page.locator('#answerForm button[type=submit]').click();
  await page.locator('[data-action=history]').click();
  assert.equal(await page.locator('[data-place]').count(),4);
  await page.locator('.all-places > summary').click();
  assert.equal(await page.locator('.journal-row').count(),2);
  assert.equal(await page.locator('.journal-row summary').textContent(),'2 Versuche');
  assert(!/54|richtig|falsch/i.test(await page.locator('#modalContent').innerText()));
  await page.locator('dialog [data-action=jump][data-id=b0]').click();
  assert.equal(await page.locator('#answerForm').count(),0);
  await back(1).click();
  assert.equal(await page.locator('.formula').innerText(),'6 × 9');
  await page.locator('#result').fill('54');
  await page.locator('#answerForm button[type=submit]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')).path.at(-1)),'m1');
  await page.locator('[data-action=history]').click();
  await page.locator('[data-map=all]').click();
  await page.locator('[data-place="1"]').click();
  await page.locator('#map-place [data-action=jump][data-id=m0]').click();
  assert.equal(await page.locator('.formula').innerText(),'6 × 9');
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': guide, ranges, editable steps, neutral reminder and wall joker',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const button=action=>page.locator('[data-action="'+action+'"]');
  await button('guide').click();
  assert.match(await page.locator('#modalContent').innerText(),/240 . 72 = 312/);
  await button('close').click();
  await button('next').click();
  await page.locator('#mulMode').selectOption('large');
  await button('next').click();
  assert.deepEqual(await page.locator('#deadEndLength option').allTextContents(),
   ['Leicht (0 bis 1)','Mittel (0 bis 2)','Schwer (1 bis 2)','Sehr schwer (0 bis 3)']);
  await page.locator('#deadEndLength').selectOption('hard');
  await button('start').click();
  await page.locator('#work').fill('5 × 5 = 20');
  await page.locator('#bigger').click();
  assert.equal(await page.locator('#work').inputValue(),'5 × 5 = 20');
  assert.equal(await page.locator('#work').evaluate(e=>e.rows),4);
  await button('range').click();
  await page.locator('#range-mulMode').selectOption('small');
  await button('applyRange').click();
  assert.equal(await page.locator('#work').inputValue(),'5 × 5 = 20');
  const task=()=>page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('mathLabyrinth.session.v1'));
   return s.nodes[s.path.at(-1)].task;
  });
  const first=await task();
  await page.locator('#result').fill(String(first.answer+1));
  await page.locator('button[type=submit]').click();
  assert.equal(await button('checkRoute').count(),0);
  while(await task()){
   assert.equal(await button('checkRoute').count(),0);
   const next=await task();
   if(next.work)await page.locator('#work').fill(next.q);
   await page.locator('#result').fill(String(next.answer));
   await page.locator('button[type=submit]').click();
  }
  assert(await page.getByRole('heading',{name:'Sackgasse'}).isVisible());
  assert(await button('checkRoute').isVisible());
  await button('checkRoute').click();
  assert(!/falsch|richtig/i.test(await page.locator('#modalContent').innerText()));
  await page.locator('#closeModal').click();
  await button('help').click();
  await button('useHelp').click();
  assert.match(await page.locator('#modalContent').innerText(),/5 × 5 = 20/);
  await button('jump').click();
  assert.equal(await button('checkRoute').count(),0);
  assert.equal((await task()).q,first.q);
  await button('home').click();await button('close').click();
  assert.equal((await task()).q,first.q);
  await button('home').click();await button('leave').click();
  assert(await button('guide').isVisible());
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': preserve work, answer and focus at zero',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage();
  await page.clock.install();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(()=>{
   const E=window.MazeEngine;
   const s=E.create({...E.DEFAULT,duration:5,mulMode:'large'},11);
   Object.assign(s.nodes.m0.task,{q:'24 × 13',answer:312,work:true,type:'mul'});
   localStorage.setItem('mathLabyrinth.session.v1',JSON.stringify(s));
  });
  await page.reload();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'result');
  await page.locator('#result').fill('312');
  await page.locator('#work').fill('24*10=240');
  await page.clock.fastForward(302000);
  assert.equal(await page.locator('#headerTimer').innerText(),'0:00');
  assert.equal(await page.locator('#work').inputValue(),'24*10=240');
  assert.equal(await page.locator('#result').inputValue(),'312');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'work');
  assert(await page.locator('[data-action=range]').isDisabled());
  await page.locator('#work').fill('24*10=240\n24*3=72\n240+72=312');
  await page.getByRole('button',{name:'Abgeben'}).click();
  assert(await page.getByText('Die Zeit ist um').isVisible());
  assert.equal(await page.locator('#answerForm').count(),0);
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));
  assert.equal(state.attempts.length,1);
  assert(state.attempts[0].ok);
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': grade filters and live shares in setup',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:375,height:812}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const action=name=>page.locator('[data-action="'+name+'"]');
  for(const grade of [3,4,5]){
   await page.locator('[data-action=grade][data-value="'+grade+'"]').click();
   await action('guide').click();
   assert.equal((await page.locator('#modalContent').innerText()).includes('2³'),grade===5);
   await action('close').click();
   await action('next').click();
   assert.equal(await page.locator('#mulMode,#divMode').count(),grade===3?0:2);
   assert.equal(await page.locator('#weight-pow,#weight-mix').count(),grade===5?2:0);
   assert.equal(await page.locator('.weight').count(),grade===5?6:4);
   for(const field of await page.locator('.weight input[type=number]').all())await field.fill('0');
   assert(await action('next').isDisabled());
   await page.locator('#num-add').fill('20');
   await page.locator('#num-mul').fill('30');
   assert.equal(await page.locator('#share-add').innerText(),'40 %');
   assert.equal(await page.locator('#share-mul').innerText(),'60 %');
   await page.locator('#num-add').fill('80');
   await page.locator('#num-mul').fill('80');
   assert.equal(await page.locator('#share-add').innerText(),'50 %');
   assert.equal(await page.locator('#sum').innerText(),'100 %');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await action('next').click();
   await action('prev').click();
   assert.equal(await page.locator('#num-mul').inputValue(),'80');
   await action('prev').click();
  }
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': slider, live grade changes and voluntary turns',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const action=name=>page.locator('[data-action="'+name+'"]');
  await action('next').click();await action('next').click();
  const slider=page.locator('#playerShare');
  assert.equal(await slider.inputValue(),'50');
  await slider.press('ArrowRight');
  assert.equal(await page.locator('#shareSecond').textContent(),'49 %');
  await page.locator('#players').selectOption('1');assert.equal(await slider.count(),0);
  await page.locator('#players').selectOption('2');assert.equal(await slider.inputValue(),'51');
  await slider.press('ArrowLeft');
  await action('start').click();
  await action('range').click();
  await page.locator('#range-grade').selectOption('3');
  assert.equal(await page.locator('#range-mulMode,#range-divMode').count(),0);
  await page.locator('#range-grade').selectOption('4');
  assert.equal(await page.locator('#range-mulMode,#range-divMode').count(),2);
  await action('close').click();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));
  for(let i=0;i<2;i++){
   const s=await saved(),t=s.nodes[s.path.at(-1)].task;
   await page.locator('#result').fill(String(t.answer));
   if(t.work)await page.locator('#work').fill(t.q);
   await action('takeover').click();
   assert.equal(await page.locator('#result').inputValue(),String(t.answer));
   if(t.work)assert.equal(await page.locator('#work').inputValue(),t.q);
   await page.locator('#answerForm button[type=submit]').click();
   assert.equal((await saved()).attempts.at(-1).player,1-i);
  }
  await action('history').click();
  assert.equal(await page.locator('[data-place]').count(),3);
  assert(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth));
  await page.locator('[data-map=all]').click();
  await page.locator('[data-place="1"]').click();
  assert(await page.locator('#map-place [data-action=jump]').isVisible());
  await page.locator('[data-map=here]').click();
  assert.equal(await page.locator('#map-place [data-action=jump]').count(),0);
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': school notation and end-only work feedback',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for(const work of ['40*3=120\n7*3=21','120\n+21\n----\n141','120+21=141','']){
   await page.evaluate(()=>{
    const key='mathLabyrinth.session.v1',E=window.MazeEngine;
    const s=JSON.parse(localStorage.getItem(key))||E.create({...E.DEFAULT,deadEndLength:1},42);
    Object.assign(E.node(s).task,{q:'47 × 3',type:'mul',answer:141,work:true});
    localStorage.setItem(key,JSON.stringify(s));
   });
   await page.reload();
   assert.equal(await page.locator('#work').isVisible(),true);
   await page.locator('#work').fill(work);
   await page.locator('#result').fill('141');
   await page.locator('#answerForm button[type=submit]').click();
   assert.equal(await page.getByText(/Hinweise zum Rechenweg/).count(),0);
  }
  const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));
  assert.equal(s.path.at(-1),'m4');
  await page.locator('[data-action=confirmEnd]').click();
  await page.locator('[data-action=finish]').click();
  await page.locator('.result-block > summary').filter({hasText:'Rechentagebuch'}).click();
  await page.getByText('Hinweise zum Rechenweg (2)').click();
  assert(await page.getByText(/Summe noch als letzte Zeile/).isVisible());
  await page.locator('.result-block > summary').filter({hasText:'Fehleranalyse'}).click();
  assert(await page.getByText(/Keine falsche Erstantwort/).isVisible());
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': squared paper, school division and saved spacing',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(()=>{
   const E=window.MazeEngine;
   const s=E.create({...E.DEFAULT,divMode:'large',divRest:'with',weights:{add:0,sub:0,mul:0,div:100,pow:0,mix:0}},85);
   Object.assign(E.node(s).task,{q:'158 : 3',type:'div',answer:52,remainder:2,work:true});
   localStorage.setItem('mathLabyrinth.session.v1',JSON.stringify(s));
  });
  await page.reload();
  const work=page.locator('#work'),toggle=page.locator('[data-action=grid]');
  const text='158 : 3 = 52 Rest 2\n-15\n---\n  08\n  -6\n  --\n   2';
  await work.fill(text);
  const metrics=()=>work.evaluate(el=>{
   const style=getComputedStyle(el);
   const probe=document.createElement('span');
   Object.assign(probe.style,{fontFamily:style.fontFamily,fontSize:style.fontSize,letterSpacing:style.letterSpacing,whiteSpace:'pre'});
   probe.textContent='0 12-';
   document.body.append(probe);
   const width=probe.getBoundingClientRect().width/5;
   probe.remove();
   return [style.backgroundSize,style.lineHeight,el.rows,Math.abs(width-parseFloat(style.lineHeight))<0.25];
  });
  assert.deepEqual(await metrics(),['20px 20px','20px',7,true]);
  await page.locator('#bigger').click();
  assert.deepEqual(await metrics(),['24px 24px','24px',7,true]);
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.equal(await work.inputValue(),text);
  assert.equal(await work.evaluate(el=>getComputedStyle(el).backgroundImage),'none');
  await toggle.click();
  await page.locator('#result').fill('52');
  await page.locator('#remainder').fill('2');
  await page.locator('#answerForm button[type=submit]').click();
  await page.locator('[data-action=confirmEnd]').click();
  await page.locator('[data-action=finish]').click();
  await page.locator('.result-block > summary').filter({hasText:'Rechentagebuch'}).click();
  await page.getByText('Rechenschritte stimmen (1)').click();
  assert.equal(await page.locator('.work-copy.squared').textContent(),text);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': copy, replay the last joker and complete the copied steps',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:375,height:812}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.evaluate(()=>{
   const E=window.MazeEngine,s=E.create({...E.DEFAULT,jokers:1},2);
   Object.assign(E.node(s).task,{q:'249 × 13',answer:3237,type:'mul',work:true});
   localStorage.setItem('mathLabyrinth.session.v1',JSON.stringify(s));
  });
  await page.reload();
  const action=name=>page.locator('[data-action="'+name+'"]');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
   writeText:async text=>{window.copied=text;}
  }}));
  await page.locator('#work').fill('240 × 13');
  await action('help').click();
  await action('useHelp').click();
  await page.locator('#copyHelp').click();
  await page.getByText('Kopiert!',{exact:true}).waitFor();
  const copy=await page.evaluate(()=>window.copied);
  assert.equal(copy,'Zerlege 249 in 240 + 9.\n240 × 13 = 3120\n9 × 13 = 117\n3120 + 117 = ?');
  await action('close').click();
  assert.equal(await page.locator('#work').inputValue(),'240 × 13');
  await page.reload();
  await action('help').click();
  assert(await page.locator('#copyHelp').isVisible());
  assert.equal(await action('useHelp').count(),0);
  await action('close').click();
  await page.locator('#work').fill(copy.replace('?','3237'));
  await page.locator('#result').fill('3237');
  await page.locator('#answerForm button[type=submit]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));
  assert.equal(saved.helps.length,1);
  assert.equal(saved.jokers,0);
  assert(saved.attempts[0].workCheck.valid);
  assert(await action('help').isDisabled());
 }finally{await browser?.close();server.close();}
});

for(const type of [chromium,webkit])test(type.name()+': shared hints, pause and treasury on mobile',async()=>{
 const server=await startServer();
 let browser;
 try{
  browser=await type.launch({headless:true});
  const page=await browser.newPage({viewport:{width:375,height:812}});
  const action=name=>page.locator('[data-action="'+name+'"]');
  const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mathLabyrinth.session.v1')));
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.locator('#world').selectOption('pyramid');
  await page.locator('.atlas-2').waitFor();
  await page.locator('[data-action=grade][data-value="3"]').click();
  await action('next').click();await action('next').click();
  await page.locator('#teamEvery').selectOption('3');
  await action('start').click();
  for(let i=0;i<2;i++){
   const s=await get();
   await page.locator('#result').fill(String(s.nodes[s.path.at(-1)].task.answer));
   await page.locator('#answerForm button[type=submit]').click();
  }
  assert(await fits());
  const s=await get(),n=s.nodes[s.path.at(-1)];
  await page.locator('#result').fill(String(n.task.answer));
  await page.locator('#result2').fill(String(n.partner.answer));
  await action('help').click();await action('useHelp').click();
  await action('hintPart').nth(1).click();
  await page.locator('#insertHelp').click();
  const work=await page.locator('#work2').inputValue();
  assert.match(work,/\?/);
  assert.equal(await page.locator('#work').inputValue(),'');
  await action('pause').click();await page.reload();
  await page.locator('#pauseTimer').waitFor();
  assert.equal(await page.locator('#answerForm').count(),0);
  await action('resume').click();
  assert.equal(await page.locator('#work2').inputValue(),work);
  await page.locator('#answerForm button[type=submit]').click();
  assert.equal((await get()).path.at(-1),'m3');
  assert.equal((await get()).jokers,2);
  await action('confirmEnd').click();await action('finish').click();
  assert(await page.locator('.atlas-7').isVisible());
  const sections=page.locator('.result-block > summary');
  assert.equal(await sections.count(),4);
  await sections.filter({hasText:'Schatzkammer'}).click();
  assert.match(await page.locator('.treasure').innerText(),/Medaillen/);
  await sections.filter({hasText:'Spielstatistik'}).click();
  assert(await page.locator('.time-list').isVisible());
  assert(await action('practice').isEnabled());
  await action('practice').click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'result');
  assert.equal((await get()).attempts.length,0);
  assert(await fits());
 }finally{await browser?.close();server.close();}
});
