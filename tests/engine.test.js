const test=require('node:test'),assert=require('node:assert/strict'),E=require('../engine.js');
const cfg=overrides=>({...JSON.parse(JSON.stringify(E.DEFAULT)),teamEvery:0,...overrides});
const solve=(s,correct=true,now=1001)=>{let n=E.node(s);return E.answer(s,n.task.answer+(correct?0:1),s.assigned[n.id],n.task.q,now);};
test('all category weights and bounds are validated',()=>{assert.throws(()=>E.validate(cfg({duration:41})));assert.throws(()=>E.validate(cfg({duration:4})));assert.throws(()=>E.validate(cfg({weights:{...E.DEFAULT.weights,add:101}})));assert.throws(()=>E.validate(cfg({jokers:4})));assert.throws(()=>E.validate(cfg({players:3})));for(let g of [3,4,5])assert(E.validate(cfg({grade:g,weights:E.PRESETS[g]})));});
test('each difficulty produces all and only its specified distances',()=>{
 const ranges={easy:[0,1],medium:[0,1,2],hard:[1,2],veryHard:[0,1,2,3]};
 assert.deepEqual(Object.keys(E.DEAD_ENDS),Object.keys(ranges));
 for(const [key,allowed] of Object.entries(ranges)){
  const c=cfg({deadEndLength:key}),seen=new Set();
  for(let seed=1;seed<=60;seed++){
   const g=E.build(c,seed);
   function traverse(id,d){
    const n=g.nodes[id];
    if(n.wall){assert(allowed.includes(d));return;}
    traverse(n.yes,d+1);traverse(n.no,d+1);
   }
   for(let i=0;i<g.length;i++)traverse(g.nodes['m'+i].no,0);
   const s=E.create(c,seed,1000);
   solve(s,false);
   let count=0;
   while(!E.node(s).wall){assert(count<3);solve(s,count++%2===0);}
   seen.add(count);
   assert.equal(E.help(s).id,'m0');
   E.back(s,count+1);solve(s,true);
   assert.equal(E.node(s).id,'m1');
  }
  assert.deepEqual([...seen].sort(),allowed);
 }
});
test('backtracking restores exact question and direction, and a correction opens a different route',()=>{let s=E.create(cfg({duration:10}),7,1000);let q=E.node(s).task.q;solve(s,false);let bad=s.lastDirection;let steps=1;while(!E.node(s).wall){solve(s,true);steps++;}assert(steps>=1&&steps<=3);let previous=steps;E.back(s,previous);assert.equal(E.node(s).task.q,q);solve(s,false);assert.equal(s.lastDirection,bad);E.back(s,1);solve(s,true);assert.notEqual(s.lastDirection,bad);assert.equal(E.node(s).id,'m1');assert.equal(E.stats(s).corrected,1);});
test('correct uninterrupted route reaches real exit; solo and 50:50 assignment',()=>{for(let count of [1,2]){let s=E.create(cfg({players:count,duration:40}),9,1000);let i=0;while(!E.node(s).exit&&i<80){assert.equal(s.assigned[E.node(s).id],i%count);solve(s,true,1000+(i+1)*30000);i++;}assert.equal(s.reason,'exit');assert.equal(i,79);assert.equal(E.stats(s).right,i);}});
test('takeover does not change original assignment and retries keep it',()=>{let s=E.create(cfg({duration:20}),4,1000);for(let i=0;i<3;i++)solve(s);let n=E.node(s);assert.equal(s.assigned[n.id],1);E.answer(s,n.task.answer,0,n.task.q,1001);assert.equal(E.stats(s).takeovers,1);E.back(s);assert.equal(E.node(s).id,n.id);assert.equal(s.assigned[n.id],1);});
test('zero weights never occur; subtraction nonnegative, division exact, modes and digit limits observed',()=>{for(let g of [3,4,5])for(let t of E.typesFor(g))for(let mode of ['small','large','both']){let c=cfg({grade:g,mulMode:mode,divMode:mode,addDigits:2,subDigits:2,weights:Object.fromEntries(E.TYPES.map(k=>[k,k===t?100:0]))});let m=E.build(c,17);for(let n of Object.values(m.nodes)){if(!n.task)continue;let q=n.task;assert.equal(q.type,t);assert(Number.isSafeInteger(q.answer)&&q.answer>=0);if(t==='sub'||t==='add')assert(q.q.split(/\D+/).filter(Boolean).every(v=>Number(v)<100));if(t==='div'){let [a,b]=q.q.split(' : ').map(Number);assert.equal(a/b,q.answer);assert.equal(a%b,0);if(mode==='small')assert(a<=100&&b<=10);}if(t==='mul'&&mode==='small')assert(q.q.split(' × ').map(Number).every(x=>x<=10));}}});
test('requested weight mix approximated on direct route, zero means zero, deterministic seed',()=>{let c=cfg({duration:40}),a=E.build(c,42),b=E.build(c,42);assert.deepEqual(a,b);for(let k of E.TYPES){let count=Object.values(a.nodes).filter(n=>n.id.startsWith('m')&&n.task?.type===k).length;assert(Math.abs(count-a.length*c.weights[k]/100)<=1.1);}});
test('a shared joker is charged once per task, even after reloading or going back',()=>{
 let s=E.create(cfg({jokers:2}),8,1000);
 const first=E.help(s);
 assert.equal(s.jokers,1);
 assert.deepEqual(E.help(s),first);
 assert.equal(s.jokers,1);
 solve(s);
 assert.equal(E.helpStatus(s).unlocked,false);
 E.help(s,'orientation');
 assert.equal(s.jokers,0);
 assert.throws(()=>E.help(s));
 E.back(s);
 s=JSON.parse(JSON.stringify(s));
 assert(E.helpStatus(s).available);
 assert.deepEqual(E.help(s),first);
 assert.equal(s.jokers,0);
 assert.equal(s.helps.length,2);
 assert.equal(E.stats(s).jokers,2);
 E.finish(s,'manual');
 assert.throws(()=>E.help(s));
 assert.throws(()=>E.help(E.create(cfg({jokers:0}),8)));
});
test('at zero the current task stays open until one valid submission',()=>{
 let s=E.create(cfg({duration:5}),2,1000);
 assert.equal(E.remaining(s,1000),300);
 E.checkTime(s,300999);assert(!s.finalTaskId);
 E.checkTime(s,301000);
 assert.equal(s.reason,null);assert.equal(s.finalTaskId,'m0');
 assert.equal(E.remaining(s,301001),0);
 assert.throws(()=>E.answer(s,'',0,'',302000));
 assert.equal(s.endedAt,null);assert.equal(s.attempts.length,0);
 s=JSON.parse(JSON.stringify(s));
 E.checkTime(s,310000);assert.equal(s.finalTaskId,'m0');
 E.help(s,'math',311000);
 solve(s,true,327000);
 assert.equal(s.reason,'time');
 assert.equal(E.stats(s).seconds,326);
 assert.equal(E.stats(s).right,1);
 assert.equal(E.node(s).id,'m0');
 assert.equal(s.attempts[0].helped,true);
 assert.throws(()=>solve(s,true,328000));
 assert.equal(s.attempts.length,1);
});
test('a late answer is accepted even before the next timer tick, without starting a new task',()=>{
 const s=E.create(cfg({duration:5}),42,0);
 solve(s,false,300050);
 assert.equal(s.reason,'time');
 assert.equal(E.stats(s).right,0);
 assert.equal(E.stats(s).attempts,1);
 assert.deepEqual(s.path,['m0']);
 assert.equal(s.edges.length,0);
});
test('timeout at a wall or an exhausted fork ends immediately even after a delayed tick',()=>{
 const s=screenshotRound();
 const expiry=s.startedAt+s.config.duration*60000;
 const wall=JSON.parse(JSON.stringify(s));
 E.checkTime(wall,expiry+5000);
 assert.equal(wall.reason,'time');assert.equal(wall.endedAt,expiry);
 E.back(s);solve(s,true,2000);E.back(s);
 assert(E.exploredEnds(s).has(E.node(s).id));
 E.checkTime(s,expiry);
 assert.equal(s.reason,'time');assert.equal(s.endedAt,expiry);
});
test('the last task requires a numeric answer but accepts unreadable notes',()=>{
 const s=E.create(cfg({duration:5,mulMode:'large',weights:{mul:100,add:0,sub:0,pow:0,div:0,mix:0}}),42,0);
 solve(s,true,5000);
 E.checkTime(s,300000);
 E.back(s);E.jump(s,'m0');
 assert.equal(E.node(s).id,'m1');
 assert(!E.canReplace(s));assert.throws(()=>E.changeRange(s,{mulMode:'small'},true));
 const t=E.node(s).task;
 assert.throws(()=>E.answer(s,'',0,'1 +',303000));
 assert.equal(s.reason,null);
 E.answer(s,t.answer,0,'1 +',304000);
 assert.equal(s.attempts.at(-1).workCheck.issue,'format');
 assert.equal(s.reason,'time');assert.equal(E.stats(s).right,2);
});
test('work is optional even for complex tasks, but a malformed answer cannot move the team',()=>{
 const s=E.create(cfg({weights:{mul:100,add:0,sub:0,pow:0,div:0,mix:0},mulMode:'large'}),12,1000);
 assert.throws(()=>E.answer(s,'1e2',0,'work',1001));
 assert.equal(s.path.length,1);assert.equal(s.attempts.length,0);
 E.answer(s,E.node(s).task.answer,0,'',1001);
 assert.equal(s.attempts[0].workCheck.issue,'missing');
 assert.equal(E.node(s).id,'m1');
 assert.equal(M.reviewWork({work:false},' ',10),null);
});

function screenshotRound(){
 const s=E.create(cfg({duration:10,deadEndLength:1}),1,1000);
 Object.assign(s.nodes.m0.task,{q:'6 × 9',answer:54,work:false});
 E.answer(s,42,0,'',1100);
 Object.assign(s.nodes.b0.task,{q:'50 × 11',answer:550,work:true});
 assert(s.nodes.b0a.wall&&s.nodes.b0b.wall);
 E.answer(s,55,0,'50 × 10 + 50',1200);
 return s;
}
test('screenshot: one journal row per location, both known walls stop the loop',()=>{
 let s=screenshotRound();
 assert.equal(E.knownWall(s),false);
 assert.deepEqual(E.returnOptions(s,4).map(x=>[x.steps,x.task]),[[1,'50 × 11'],[2,'6 × 9']]);
 E.back(s,1);
 assert(!E.exploredEnds(s).has('b0'));
 E.answer(s,55,0,'50 × 10 + 50',1300);
 assert(E.knownWall(s));
 E.back(s);
 E.answer(s,550,0,'500 + 50',1400);
 assert(E.node(s).wall);
 assert(!E.knownWall(s));
 s=JSON.parse(JSON.stringify(s));
 const {route,archive}=E.journal(s);
 assert.equal(archive.length,0);
 assert.equal(route.length,2);
 assert.deepEqual(route[1].visits.map(a=>a.value),[55,55,550]);
 assert(!JSON.stringify(route).includes('expected'));
 assert(!JSON.stringify(route).includes('"ok"'));
 E.back(s,1);
 assert(E.exploredEnds(s).has('b0'));
 assert(!E.exploredEnds(s).has('m0'));
 assert.throws(()=>E.answer(s,550,0,'500 + 50',1500));
 assert.equal(s.attempts.length,4);
 E.jump(s,'m0');
 assert.equal(E.node(s).task.q,'6 × 9');
 assert.equal(s.jokers,3);
 E.answer(s,54,0,'',1600);
 assert.equal(E.node(s).id,'m1');
 assert.equal(E.journal(s).archive.length,1);
 assert.throws(()=>E.jump(s,'b0'));
 assert.equal(E.stats(s).corrected,2);
 assert.equal(E.stats(s).attempts,5);
});
test('a return step counts places, never the number of attempts or matching texts',()=>{
 const s=screenshotRound();
 E.back(s,2);
 E.answer(s,54,0,'',1300);
 Object.assign(E.node(s).task,{q:'6 × 9',answer:54,work:false});
 E.answer(s,54,0,'',1400);
 const route=E.journal(s).route;
 assert.equal(route.length,2);
 assert.deepEqual(route.map(row=>row.steps),[2,1]);
 assert.equal(route[0].task,route[1].task);
 assert.notEqual(route[0].id,route[1].id);
 assert(!E.journal(s).archive[0].steps);
});
test('all delayed walls offer the full return distance without using a joker',()=>{
 const depths=new Set();
 for(let seed=0;seed<70;seed++){
  const s=E.create(cfg({duration:40,deadEndLength:'veryHard'}),seed,1000);
  solve(s,true);solve(s,true);solve(s,false);
  while(!E.node(s).wall)solve(s,true);
  const steps=s.path.length-1-2;
  depths.add(steps);
  assert(E.returnOptions(s,4).some(o=>o.steps===steps&&o.id==='m2'));
  assert.equal(E.exploredEnds(s).size,1);
  E.back(s,steps);
  assert.equal(E.node(s).id,'m2');
  solve(s,true);
  assert.equal(E.node(s).id,'m3');
  assert.equal(s.jokers,3);
 }
 assert.deepEqual([...depths].sort(),[1,2,3,4]);
});

test('legacy fixed detours last exactly 1–5 additional answers, including errors',()=>{
 for(const bad of [-1,6,1.5,'1'])assert.throws(()=>E.validate(cfg({deadEndLength:bad})));
 for(let d=1;d<=5;d++){
  const s=E.create(cfg({deadEndLength:d}),9,1000);
  solve(s,false);
  for(let i=0;i<d;i++){assert(!E.node(s).wall);solve(s,i%2===0);}
  assert(E.node(s).wall);
  const hint=E.help(s);
  assert.equal(hint.type,'detour');
  assert.equal(hint.id,'m0');
  assert.equal(hint.value,s.attempts[0].value);
  assert.equal(hint.task,s.attempts[0].task);
  assert(!('expected' in hint));
  assert.equal(s.jokers,2);
  E.jump(s,hint.id);
  solve(s);assert.equal(E.node(s).id,'m1');
  assert.equal(s.attempts.at(-1).helped,true);
 }
});
test('the first open mistake stays available to the wall joker across player turns',()=>{
 const s=E.create(cfg({deadEndLength:3}),11,1000);
 solve(s);solve(s);solve(s);
 solve(s,false);
 assert.equal(s.attempts.at(-1).player,1);
 solve(s,true);
 assert.equal(s.attempts.at(-1).player,0);
 assert.equal(s.jokers,3);
 assert.equal(E.openMistake(s).id,'m3');
 solve(s,false);
 solve(s,true);
 assert(E.node(s).wall);
 assert.equal(E.help(s).id,'m3');
 E.jump(s,'m3');
 solve(s);solve(s);
 assert.equal(E.openMistake(s),null);
 assert.equal(E.node(s).id,'m5');
});
test('fast and slow rounds depend on the clock, never a fixed number of tasks',()=>{
 const fast=E.create(cfg({duration:5}),41,0);
 for(let i=1;i<=57;i++)solve(fast,true,i*5000);
 assert.equal(fast.reason,null);assert.equal(E.exitWindow(fast),12000);
 assert.equal(E.node(fast).task.level,5);
 solve(fast,true,290000);assert.equal(fast.reason,'exit');
 const slow=E.create(cfg({duration:5}),41,0);
 solve(slow,true,135000);assert.equal(E.exitWindow(slow),30000);
 solve(slow,true,275000);
 assert.equal(slow.reason,'exit');assert.equal(E.stats(slow).attempts,2);
});
test('no win on a detour, a replay or an answer after the deadline',()=>{
 const s=E.create(cfg({duration:5,deadEndLength:2}),42,0);
 solve(s,true,10000);E.back(s);
 solve(s,true,295000);assert.equal(E.node(s).id,'m1');
 solve(s,false,297000);solve(s,true,299000);
 assert.equal(s.reason,null);
 const path=s.path.slice();
 solve(s,true,300000);
 assert.equal(s.reason,'time');assert.equal(E.stats(s).attempts,5);
 assert.equal(E.stats(s).seconds,300);assert.deepEqual(s.path,path);
 assert(!E.node(s).exit);
});
test('range changes apply to unseen tasks, with optional replacement and immutable retries',()=>{
 const weights={mul:100,add:0,sub:0,pow:0,div:0,mix:0};
 const s=E.create(cfg({weights,mulMode:'small'}),123,0);
 const start=E.node(s).task.q;
 assert(!E.changeRange(s,{mulMode:'large'}));
 assert.equal(E.node(s).task.q,start);
 solve(s);assert.equal(E.node(s).task.kind,'mul-large');
 assert(E.changeRange(s,{mulMode:'small'},true));
 assert.equal(E.node(s).task.kind,'mul-small');
 E.help(s);
 assert(!E.changeRange(s,{mulMode:'large'},true));
 E.back(s);assert(!E.changeRange(s,{grade:3},true));
 assert.equal(E.node(s).task.q,start);
 solve(s);assert.equal(E.node(s).task.kind,'mul-small');
 solve(s);assert.equal(E.node(s).task.kind,'mul-small');
});
const M=require('../math.js');
test('work checker supports powers, precedence, decomposition, inverse division and rejects unsafe input',()=>{
 const t={q:'24 × 13',type:'mul',work:true};
 assert(M.checkWork(t,'24 * 10=240\n24 × 3=72\n240+72=312',312).valid);
 assert(!M.checkWork(t,'24 × 10 = 240',312).consistent);
 assert.deepEqual(M.checkWork(t,'24 * 10 = 250\n240+72=312',312).errors,[1]);
 assert(M.checkWork({type:'div',q:'63 : 9'},'9 × 7 = 63',7).valid);
 assert.equal(M.evaluate('(2⁵ + 4) × 3 - 10 : 2').value,103);
 for(const input of ['123','2 / 0','5-6','2^99','x()','alert(1)','2+','2=3','2.1','2*2='])assert.throws(()=>M.checkWork(t,input,312));
});
test('incorrect work is recorded silently even if the numeric answer is right',()=>{
 const s=E.create(cfg({deadEndLength:1}),34,0),n=E.node(s);
 Object.assign(n.task,{q:'2^5',answer:32,type:'pow',work:true});
 const hint=E.help(s);
 assert(hint.lines.includes('2 × 2 × 2 × 2 × 2 = ?'));
 E.answer(s,32,0,'2^5=10\n16*2=32',1000);
 assert.equal(s.attempts[0].ok,true);
 assert.deepEqual(s.attempts[0].workCheck.errors,[1]);
 assert.equal(E.node(s).id,'m1');
 assert.equal(E.openMistake(s),null);
 assert.equal(E.stats(s).firstRight,1);
});
test('47 × 3 followed by 39 × 3 stays on the main path even without a written sum',()=>{
 const s=E.create(cfg({deadEndLength:1,players:2}),42,0);
 Object.assign(E.node(s).task,{q:'47 × 3',type:'mul',answer:141,work:true});
 E.answer(s,141,1,'40*3=120\n7*3=21',1000);
 assert.equal(s.attempts[0].workCheck.issue,'sum');
 Object.assign(E.node(s).task,{q:'39 × 3',type:'mul',answer:117,work:true});
 E.answer(s,117,0,'40*3-3=117\n90+27=117',2000);
 assert(s.attempts[1].workCheck.valid);
 assert.deepEqual(s.path,['m0','m1','m2']);
 assert.equal(E.openMistake(s),null);
 assert.equal(E.stats(s).right,2);
 assert.equal(E.stats(s).walls,0);
 assert.deepEqual(E.stats(s).per.map(p=>p.right),[1,1]);
});
test('vertical addition and subtraction work alone or below partial products',()=>{
 const t={q:'47 × 3',type:'mul',answer:141,work:true};
 const parts='40*3=120\n7*3=21\n';
 for(const column of ['120\n+21\n----\n141',' 120\r\n+ 21\r\n____\r\n 141','120\n+20\n+1\n——\n141','150\n− 9\n────\n141']){
  assert(M.checkWork(t,column,141).valid);
  assert(M.checkWork(t,parts+column,141).valid);
 }
 assert.deepEqual(M.checkWork(t,parts+'120\n+21\n----\n140',141).errors,[6]);
 assert.equal(M.reviewWork(t,'120\n+21\n----',141).issue,'format');
 assert.equal(M.reviewWork(t,parts+'120+21=141',141).valid,true);
 assert(M.checkWork(t,parts+'Ergebnis: 141',141).valid);
});
test('a wrong number still takes a detour even with correct column work',()=>{
 const s=E.create(cfg({deadEndLength:1}),17,0);
 Object.assign(E.node(s).task,{q:'47 × 3',type:'mul',answer:141,work:true});
 E.answer(s,140,0,'120\n+21\n----\n141',1000);
 solve(s,true,1500);
 assert(E.node(s).wall);
 assert.equal(E.help(s).id,'m0');
 E.back(s,2);E.answer(s,141,0,'120\n+21\n----\n140',2000);
 assert.equal(E.node(s).id,'m1');
 assert.equal(E.stats(s).corrected,1);
 assert.equal(E.detour(s),null);
});
test('math joker steps end with the actual final calculation across all task families',()=>{
 const rand=E.rnd(121);
 for(const type of E.TYPES)for(let i=0;i<100;i++){
  const t=E.task(type,i%5+1,E.DEFAULT,rand);
  const lines=M.steps(t);
  assert.match(lines.at(-1),/ = \?$/);
  assert.equal(M.evaluate(lines.at(-1).split('=')[0]).value,t.answer);
  for(const line of lines.filter(l=>l.includes(' = ')&&!l.includes('?'))){
   const [q,a]=line.split(' = ');assert.equal(M.evaluate(q).value,Number(a));
  }
 }
});

const mix=overrides=>({mul:0,add:0,sub:0,pow:0,div:0,mix:0,...overrides});
test('proportional shares scale up and down and retain zeros',()=>{
 for(const [a,b] of [[20,30],[60,90],[40,60]]){
  const weights=mix({add:a,sub:b});
  assert(E.validate(cfg({weights})));
  assert.deepEqual(E.percentages(weights),mix({add:40,sub:60}));
  const s=E.create(cfg({weights}),53,0);
  for(let i=0;i<100;i++)solve(s,true,i*1000);
  assert.equal(s.attempts.filter(x=>x.type==='add').length,40);
  assert.equal(s.attempts.filter(x=>x.type==='sub').length,60);
 }
 assert.deepEqual(E.percentages(mix({pow:3})),mix({pow:100}));
 assert.deepEqual(E.percentages(mix({add:80,sub:80})),mix({add:50,sub:50}));
 assert.equal(E.percentages(mix()),null);
 assert.throws(()=>E.validate(cfg({weights:mix()})),/mindestens eine/);
 for(const value of [-1,0.5,NaN,'20',101])assert.throws(()=>E.validate(cfg({weights:mix({mul:4,div:value})})));
});
test('rounded percentages total 100 and small shares are never dropped',()=>{
 const r=E.rnd(393);
 for(let i=0;i<1000;i++){
  const weights=Object.fromEntries(E.TYPES.map(k=>[k,Math.floor(r()*101)]));
  const shares=E.percentages(weights);
  assert.equal(Object.values(shares).reduce((sum,v)=>sum+Math.round(v*10),0),1000);
  for(const k of E.TYPES)assert.equal(shares[k]>0,weights[k]>0);
 }
 const weights=mix({mul:1,add:100,sub:100,div:100,pow:100,mix:100});
 const s=E.create(cfg({weights}),9,0);
 for(let i=0;i<501;i++)solve(s,true,i*1000);
 for(const k of E.TYPES)assert.equal(s.attempts.filter(a=>a.type===k).length,weights[k]);
});
test('primary school grades use only the four basic operations, including side paths',()=>{
 for(const grade of [3,4]){
  assert.deepEqual(E.typesFor(grade).sort(),['add','div','mul','sub']);
  const c=cfg({grade,weights:mix({pow:80,mix:60,add:5,sub:5,mul:5,div:5}),divMode:'large',deadEndLength:'hard'});
  const g=E.build(c,12);
  for(const n of Object.values(g.nodes))if(n.task)assert(E.typesFor(grade).includes(n.task.type));
  const s=E.create(c,12,0);
  assert.deepEqual(E.percentages(s.config.weights),mix({mul:25,add:25,sub:25,div:25}));
  for(let i=0;i<40;i++){
   const id=E.node(s).id;
   solve(s,false);
   while(!E.node(s).wall)solve(s);
   E.jump(s,id);solve(s);
  }
  for(const a of s.attempts)assert(E.typesFor(grade).includes(a.type));
  const r=E.rnd(53);
  for(let i=0;i<100;i++){
   assert(Number(E.task('div',5,c,r).q.split(' : ')[1])<=10);
   if(grade===3)assert(E.task('add',5,c,r).answer<=1000);
  }
  for(const k of ['pow','mix'])assert.throws(()=>E.task(k,1,c,r));
 }
 assert.deepEqual(E.typesFor(5),E.TYPES);
});
test('switching from grade 5 filters planned tasks and preserves completed ones',()=>{
 for(const weights of [mix({pow:50,mix:50}),mix({pow:95,add:1,div:3})]){
  const s=E.create(cfg({weights}),123,0);
  solve(s);const previous=s.nodes.m0.task.q;
  assert(E.changeRange(s,{grade:4},true));
  assert.equal(s.nodes.m0.task.q,previous);
  assert.equal(s.config.weights.pow,0);
  assert.equal(s.config.weights.mix,0);
  if(weights.add)assert.deepEqual(E.percentages(s.config.weights),mix({add:25,div:75}));
  else assert.deepEqual(s.config.weights,E.PRESETS[4]);
  for(let i=0;i<45;i++){
   assert(E.typesFor(4).includes(E.node(s).task.type));
   solve(s,true,10000+i*500);
  }
 }
});

test('grade 3 always uses the small multiplication table and its inverses',()=>{
 const r=E.rnd(2026);
 for(const type of ['mul','div']){
  const c=cfg({grade:3,weights:mix({[type]:100}),mulMode:'large',divMode:'both'});
  const s=E.create(c,12,1000);
  assert.equal(s.config.mulMode,'small');assert.equal(s.config.divMode,'small');
  for(let i=0;i<80;i++){
   const t=E.task(type,5,c,r);
   assert.equal(t.kind,type+'-small');
   assert(t.answer<=100);
   const other=E.task(type,5,{...c,grade:4,divMode:'large'},r);
   assert.equal(other.kind,type+'-large');
   if(type==='div')assert(Number(other.q.split(' : ')[1])<=10);
  }
  E.changeRange(s,{grade:4,mulMode:'large',divMode:'large'},true);
  assert.equal(E.node(s).task.kind,type+'-large');
  E.changeRange(s,{grade:3},true);
  assert.equal(E.node(s).task.kind,type+'-small');
 }
});
test('both players can take over, without shifting the next turn or earning credit for someone else',()=>{
 const s=E.create(cfg({players:2}),42,0);
 for(let i=0;i<8;i++){
  const n=E.node(s);
  assert.equal(s.assigned[n.id],i%2);
  E.answer(s,n.task.answer,i<2?1-i:i%2,n.task.q,1000+i);
 }
 assert.equal(E.stats(s).takeovers,2);
 assert.deepEqual(E.stats(s).per.map(p=>p.right),[4,4]);
 assert.deepEqual(s.attempts.slice(0,2).map(a=>[a.assigned,a.player]),[[0,1],[1,0]]);
 const solo=E.create(cfg({players:1}),44,0);
 assert.throws(()=>E.answer(solo,3,1,E.node(solo).task.q,1000));
});
const MapView=require('../map.js');
test('directions include straight ahead on either route, are distinct and persist on replay',()=>{
 const directions=[new Set(),new Set()];
 for(let seed=1;seed<60;seed++){
  const s=E.create(cfg({deadEndLength:1}),seed,1000);
  solve(s,false);const first=s.lastDirection;directions[0].add(first);
  E.back(s);solve(s,false);assert.equal(s.lastDirection,first);
  E.back(s);solve(s);assert.notEqual(s.lastDirection,first);
  directions[1].add(s.lastDirection);
  assert.equal(s.edges.length,2);
 }
 for(const set of directions)assert.deepEqual([...set].sort(),['geradeaus','links','rechts']);
});
test('old saves keep their original fork directions',()=>{
 const s=E.create(cfg({deadEndLength:1}),23,1000);
 delete E.node(s).wrongDir;
 E.node(s).correctDir='links';
 s.edges.push({from:'m0',to:'b0',dir:'rechts'});
 solve(s,false);assert.equal(s.lastDirection,'rechts');
 E.back(s);solve(s);assert.equal(s.lastDirection,'links');
});
test('map shows only explored places, preserves abandoned walls and never exposes a solution',()=>{
 const s=E.create(cfg({deadEndLength:1}),45,1000);
 const start=MapView.layout(s);
 assert.equal(start.places.length,1);assert.equal(start.links.length,0);
 solve(s,false);solve(s);
 const wall=E.node(s).id;
 E.back(s,2);solve(s);
 const map=MapView.layout(s);
 assert.equal(map.here.id,'m1');
 assert.equal(map.places.length,4);
 assert.equal(map.links.length,3);
 assert.deepEqual(map.places.filter(p=>p.active).map(p=>p.id),s.path);
 assert(map.places.some(p=>p.id===wall&&p.wall&&!p.active));
 assert(!map.places.some(p=>p.id==='exit'));
 const markup=MapView.markup(map);
 assert.equal(markup.match(/data-place="/g).length,4);
 assert(!/expected|correctDir|wrongDir|richtig|falsch|data-id="b/.test(markup));
 assert.deepEqual(MapView.layout(JSON.parse(JSON.stringify(s))),map);
});
test('corridors match each heading and do not cross other stations on fully explored branches',()=>{
 for(let seed=1;seed<=12;seed++){
  const s=E.create(cfg({deadEndLength:3}),seed,1000);
  function visit(){
   if(E.node(s).wall)return;
   for(const correct of [true,false]){
    solve(s,correct);visit();E.back(s);
   }
  }
  for(let i=0;i<5;i++){solve(s,false);visit();E.back(s);solve(s);}
  const model=MapView.layout(s);
  const taken=new Set();
  for(const p of model.places){
   const key=p.x+','+p.y;
   assert(!taken.has(key));taken.add(key);
  }
  const spans=new Map();
  for(const {from,to} of model.links){
   const edge=s.edges.find(e=>e.to===to.id);
   assert.equal(Math.sign(to.x-from.x),{links:-1,geradeaus:0,rechts:1}[edge.dir]);
   assert(to.y<from.y);
   const row=spans.get(from.y)||[];
   const low=Math.min(from.x,to.x),high=Math.max(from.x,to.x);
   for(const prev of row)if(prev.id!==from.id)assert(prev.high<low||prev.low>high);
   row.push({id:from.id,low,high});spans.set(from.y,row);
   for(const p of model.places)if(p.y===from.y&&p.id!==from.id)assert(p.x<low||p.x>high);
  }
 }
});

test('player slider assigns every ratio from 0 to 100 and keeps manual swaps separate',()=>{
 assert.equal(E.DEFAULT.playerShare,50);
 for(const bad of [-1,101,2.5,'51'])assert.throws(()=>E.validate(cfg({playerShare:bad})));
 for(let share=0;share<=100;share++){
  const s=E.create(cfg({playerShare:share}),27,0);
  let count=0;
  for(let i=0;i<100;i++){
   const n=E.node(s),assigned=s.assigned[n.id];
   if(assigned===0)count++;
   assert(Math.abs(count-(i+1)*share/100)<=0.5);
   E.answer(s,n.task.answer,1-assigned,n.task.q,i*1000);
  }
  assert.equal(count,share);
  assert.equal(E.stats(s).takeovers,100);
  assert.equal(E.stats(s).per[0].total,100-share);
 }
});
test('detours count once, walls and retries do not consume a turn',()=>{
 const s=E.create(cfg({playerShare:75,deadEndLength:1}),8,0);
 solve(s,false);solve(s);
 assert(E.node(s).wall);
 E.back(s,2);solve(s);solve(s);
 assert.deepEqual(Object.values(s.assigned),[0,0,1,0]);
 assert.deepEqual(s.attempts.map(a=>a.assigned),[0,0,0,1]);
});

test('the review banner only appears at a wall, including on revisits and older saves',()=>{
 const vm=require('node:vm');
 const script=new vm.Script(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 function renderSaved(s){
  const app={};
  const document={addEventListener(){},getElementById(id){
   return id==='app'?app:{addEventListener(){}};
  }};
  script.runInNewContext({
   document,navigator:{},setInterval(){},
   window:{MazeEngine:E,matchMedia:()=>({matches:false})},
   localStorage:{getItem:k=>k==='mathLabyrinth.session.v1'?JSON.stringify(s):null}
  });
  return app.innerHTML;
 }
 const s=E.create(cfg({deadEndLength:3}),11);
 const banner=/data-action="checkRoute"/;
 solve(s,false);
 Object.assign(E.node(s).task,{q:'15 − 15',answer:0,work:false});
 solve(s);
 Object.assign(E.node(s).task,{q:'6 × 6',answer:36,work:false});
 assert.doesNotMatch(renderSaved(s),banner);
 solve(s);
 E.back(s,2);
 solve(s);
 const replay=renderSaved({...s,reviewEarlier:true});
 assert.match(replay,/6 × 6/);
 assert.match(replay,/Bisherige Antwort: 36/);
 assert.doesNotMatch(replay,banner);
 solve(s);
 assert.doesNotMatch(renderSaved(s),banner);
 solve(s,false);
 assert(E.node(s).wall);
 assert.match(renderSaved(s),banner);
 E.back(s);
 assert.doesNotMatch(renderSaved(s),banner);
 solve(s);
 assert.match(renderSaved(s),banner);
 E.jump(s,'m0');
 assert.doesNotMatch(renderSaved(s),banner);
 assert.equal(s.jokers,3);
});

test('work feedback appears only in the summary and copyable report',()=>{
 const vm=require('node:vm');
 const script=new vm.Script(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 const app={},handlers={},document={addEventListener(type,fn){handlers[type]=fn;},getElementById(id){
  return id==='app'?app:{addEventListener(){}};
 }};
 let report='';
 const s=E.create(cfg({deadEndLength:0}),20);
 const task={q:'47 × 3',type:'mul',answer:141,work:true};
 Object.assign(E.node(s).task,task);
 E.answer(s,141,0,'40*3=120\n7*3=21');
 Object.assign(E.node(s).task,task);
 const render=()=>script.runInNewContext({
  document,navigator:{clipboard:{writeText(text){report=text;}}},setInterval(){},
  window:{MazeEngine:E,matchMedia:()=>({matches:false})},
  localStorage:{getItem:k=>k==='mathLabyrinth.session.v1'?JSON.stringify(s):null}
 });
 render();
 assert.doesNotMatch(app.innerHTML,/Hinweise zum Rechenweg|Teilergebnisse|<textarea[^>]*required/);
 E.answer(s,141,0,'120\n+21\n----\n141');
 E.answer(s,E.node(s).task.answer,0,'<b>Notiz</b>');
 E.finish(s,'manual');
 render();
 assert.match(app.innerHTML,/Hinweise zum Rechenweg \(2\)/);
 assert.match(app.innerHTML,/Summe noch als letzte Zeile/);
 assert.match(app.innerHTML,/Keine falsche Erstantwort/);
 assert.match(app.innerHTML,/&lt;b&gt;Notiz/);
 handlers.click({target:{closest:()=>({dataset:{action:'copy'}})}});
 assert.match(report,/Antworten: 3\/3 richtig/);
 assert.match(report,/141 \| 141 \| Richtig .*Summe noch als letzte Zeile/);
 assert.match(report,/`{3}text\n120\n\+21\n----\n141\n`{3}/);
 assert.match(report,/Rechenschritte stimmen/);
 assert.match(report,/konnte den Rechenweg nicht lesen/);
});
test('school notation and standard notation give equivalent work checks',()=>{
 for(const [type,q,result,examples] of [
  ['mul','24 × 13',312,['24 * 10=240\n24*3=72\n240+72=312','24 × 13 = 240 + 72 = 312','24 · 13\n------\n240\n 72\n----\n312','24 ⋅ 13 =\n240\n+ 72\n____\n312']],
  ['mul','47 × 3',141,['47 · 3\n= 40 · 3 + 7 · 3\n= 120 + 21\n= 141','47x3=141','47 · 3\n----\n141','47\n× 3\n----\n141','47*3=\n141','120\n+21\n=141']],
  ['sub','56 − 19',37,['56-19=37','56\n-19\n---\n37','56 − 19 = 37']],
  ['add','1250 + 450',1700,['1.250 + 450 = 1.700','1.250\n+ 450\n-----\n1.700']],
  ['add','7200 + 2343',9543,['+7.200\n+0.343\n+2.000=\n 9.543']],
  ['pow','2^5',32,['2^5=32','2⁵=2·2·2·2·2=32']],
  ['div','84 : 7',12,['84:7=12','84 ÷ 7 = 12','7*12=84']]
 ]){
  for(const work of examples)assert(M.checkWork({type,q,work:true},work,result).valid,work);
 }
});

const divisionExample='156 : 3 = 52\n-15\n---\n  06\n  -6\n  --\n   0';
test('standard and shifted partial products work in both directions and flag an incorrect row',()=>{
 const t={q:'24 × 13',type:'mul',work:true};
 for(const text of ['24 · 13\n-------\n    24\n     72\n-------\n    312',
  '   24\n × 13\n-----\n   72\n  240\n-----\n  312','24\n*13\n---\n 72\n+24\n---\n312']){
  assert(M.checkWork(t,text,312).valid,text);
 }
 assert.deepEqual(M.checkWork(t,'24 · 13\n---\n250\n72\n---\n312',312).errors,[3]);
 assert.deepEqual(M.checkWork(t,'24 · 13\n---\n240\n72\n---\n311',312).errors,[6]);
});
test('written long division checks subtraction, brought-down digits, zeros and the remainder',()=>{
 const t={q:'156 : 3',type:'div',work:true};
 assert(M.checkWork(t,divisionExample,52).valid);
 assert(M.checkWork(t,divisionExample+'\nProbe: 52 · 3 = 156',52).valid);
 assert.deepEqual(M.checkWork(t,divisionExample.replace('-15','-12'),52).errors,[2]);
 assert.deepEqual(M.checkWork(t,divisionExample.replace('06','07'),52).errors,[4]);
 assert.deepEqual(M.checkWork(t,divisionExample.replace(/0$/,'1'),52).errors,[7]);
 assert.equal(M.reviewWork(t,divisionExample.slice(0,-1),52).issue,'format');
 assert(M.checkWork({...t,q:'812 : 4'},'812 : 4 = 203\n-8\n--\n01\n-0\n--\n12\n-12\n---\n0',203).valid);
 assert(M.checkWork({...t,q:'936 : 12'},'936 : 12 = 78\n-84\n---\n9\n96\n-96\n---\n0',78).valid);
 const rest={...t,q:'158 : 3',remainder:2};
 for(const text of ['158 : 3 = 52 Rest 2','158 ÷ 3 = 52 R 2','158 : 3 = 52 R. 2\n-15\n---\n08\n-6\n--\n2\nProbe: 52*3+2=158']){
  assert(M.checkWork(rest,text,52).valid,text);
 }
 assert.deepEqual(M.checkWork(rest,'158 : 3 = 52 Rest 1',52).errors,[1]);
 assert.deepEqual(M.checkWork(rest,'158 : 3 = 51 Rest 5',52).errors,[1]);
 assert.deepEqual(M.checkWork(rest,'158 : 3 = 52 Rest 2\nProbe: 52*3+2=157',52).errors,[2]);
});
test('addition carries, subtraction borrowing, a probe and a separate result',()=>{
 const add={type:'add',q:'68 + 57',work:true},sub={type:'sub',q:'83 − 47',work:true};
 for(const w of [' 11\n 68\n+57\n---\n125',' 68\n+57\nÜ: 1 1\n---\n125',' 68\n+57\n---\nÜbertrag: 11\n125']){
  assert(M.checkWork(add,w,125).valid,w);
 }
 assert.deepEqual(M.checkWork(add,'Übertrag: 12\n68\n+57\n---\n125',125).errors,[1]);
 for(const w of ['83\n-47\n 1\n---\n36',' 1\n83\n-47\n---\n36','83 - 40 = 43\n43 - 7 = 36\nErgebnis: 36\nProbe: 36 + 47 = 83']){
  assert(M.checkWork(sub,w,36).valid,w);
 }
 assert.deepEqual(M.checkWork(sub,'83\n-47\n 0\n---\n36',36).errors,[3]);
 assert(M.checkWork({...sub,q:'402 − 168'},'402\n-168\n11\n----\n234',234).valid);
});
test('power and mixed expressions allow continued equalities, superscripts and labels',()=>{
 const t={type:'pow',q:'2^5',work:true};
 for(const w of ['2*2=4\n*2=8\n*2=16\n*2=32','2 hoch 5 = 2 · 2 · 2 · 2 · 2 = 32','2**5 = 32','2⁵\n= 2³ · 2²\n= 8 × 4\n= 32\nAntwort: 32']){
  assert(M.checkWork(t,w,32).valid,w);
 }
 assert.deepEqual(M.checkWork(t,'2⁵ = 2 · 5 = 10',10).errors,[1]);
 assert(M.checkWork({type:'mix',q:'(8 + 2^3) × 4'},'(8 + 2^3) · 4\n= (8 + 8) · 4\n= 16 · 4\n= 64',64).valid);
 assert.equal(M.reviewWork(t,'Das habe ich im Kopf gerechnet',32).issue,'format');
});
test('opt-in remainders stay in range without changing grade 3 and exact division',()=>{
 const r=E.rnd(554);
 for(const grade of [3,4,5])for(const divMode of ['small','large','both'])for(const divRest of ['none','with']){
  for(let i=0;i<100;i++){
   const t=E.task('div',1+i%5,cfg({grade,divMode,divRest}),r),[a,b]=t.q.split(' : ').map(Number);
   assert.equal(Math.floor(a/b),t.answer);
   assert.equal(a%b,t.remainder??0);
   assert(a<=(t.kind==='div-small'?100:999));
   if(grade<=4)assert(b<=10);
   if(grade===3||divRest==='none')assert.equal(t.remainder,undefined);
   else assert(t.remainder>0&&t.remainder<b);
  }
 }
 assert.throws(()=>E.validate(cfg({divRest:'unknown'})));
});
test('the two answer fields control the route and stats, not notes or an incorrect probe',()=>{
 const s=E.create(cfg({divRest:'with',deadEndLength:1,weights:{mul:0,add:0,sub:0,pow:0,div:100,mix:0}}),42,0);
 const t=E.node(s).task;
 Object.assign(t,{type:'div',q:'158 : 3',answer:52,remainder:2});
 assert.throws(()=>E.answer(s,52,0,'',500));
 assert.equal(s.attempts.length,0);
 assert(E.help(s).lines.join(' ').includes('Rest'));
 E.answer(s,52,0,'158 : 3 = 52 Rest 2',1000,1);
 assert.equal(E.detour(s).value,'52 Rest 1');
 assert.equal(E.stats(s).right,0);
 E.back(s);E.answer(s,52,0,'158 : 3 = 52 Rest 1',2000,2);
 assert.equal(E.node(s).id,'m1');
 assert.deepEqual(s.attempts[1].workCheck.errors,[1]);
 assert.equal(E.stats(s).corrected,1);
 assert.equal(E.stats(s).right,1);
 assert.equal(E.journal(s).route[0].visits.at(-1).value,'52 Rest 2');
 E.changeRange(s,{grade:3},true);
 assert.equal(s.config.divRest,'none');
 assert.equal(E.node(s).task.remainder,undefined);
});
test('the game accepts the exact seven-line example and keeps its columns in the report',()=>{
 const script=new (require('node:vm').Script)(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 const s=E.create(cfg({divMode:'large',divRest:'with',weights:{mul:0,add:0,sub:0,pow:0,div:100,mix:0}}),42);
 Object.assign(E.node(s).task,{q:'156 : 3',type:'div',answer:52,work:true});
 delete E.node(s).task.remainder;
 let report='',saved=s;
 const app={},handlers={},work={id:'work',value:divisionExample},result={value:'52'},rest={};
 const document={addEventListener(k,f){handlers[k]=f;},getElementById(id){
  return ({app,work,result,remainder:rest})[id]??{addEventListener(){}};
 }};
 const key='mathLabyrinth.session.v1';
 script.runInNewContext({document,navigator:{clipboard:{writeText(text){report=text;}}},setInterval(){},
  window:{MazeEngine:E,matchMedia:()=>({matches:false})},
  localStorage:{getItem:k=>k===key?JSON.stringify(saved):null,setItem(k,v){if(k===key)saved=JSON.parse(v);}}
 });
 const submit=()=>handlers.submit({target:{id:'answerForm'},preventDefault(){}});
 const click=action=>handlers.click({target:{closest:()=>({dataset:{action}})}});
 assert.match(app.innerHTML,/wrap="off"/);
 handlers.input({target:work});
 assert.equal(work.rows,7);
 submit();
 assert.equal(saved.attempts[0].work,divisionExample);
 assert.equal(saved.attempts[0].workCheck.valid,true);
 assert.match(app.innerHTML,/id="remainder"/);
 const t=E.node(saved).task;
 result.value=String(t.answer);
 rest.value=String(t.remainder);
 work.value=t.q+' = '+t.answer+' Rest '+t.remainder;
 submit();
 assert(saved.attempts[1].ok);
 assert(saved.attempts[1].workCheck.valid);
 assert.doesNotMatch(app.innerHTML,/Rechenschritte stimmen/);
 click('finish');
 assert(app.innerHTML.includes(divisionExample));
 assert.match(app.innerHTML,/Rechenschritte stimmen \(2\)/);
 click('copy');
 assert(report.includes('\n'+divisionExample+'\n'));
 assert(report.includes(t.answer+' Rest '+t.remainder));
});
test('the Karo switch and text sizing preserve the original seven lines and persist across reloads',()=>{
 const script=new (require('node:vm').Script)(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 const s=E.create(cfg(),123);
 E.node(s).task.work=true;
 const memory=new Map([['mathLabyrinth.session.v1',JSON.stringify(s)]]);
 const app={},handlers={},style={setProperty(k,v){this[k]=v;}};
 const work={value:divisionExample,style,focus(){},classList:{toggle(name,on){this[name]=on;}}};
 const document={addEventListener(k,f){handlers[k]=f;},getElementById(id){
  return ({app,work})[id]??{addEventListener(){}};
 }};
 const render=()=>script.runInNewContext({document,navigator:{},setInterval(){},
  window:{MazeEngine:E,matchMedia:()=>({matches:false})},
  localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
 });
 const click=(action,value)=>handlers.click({target:{closest:()=>({dataset:{action,value},setAttribute(){}})}});
 render();
 assert.match(app.innerHTML,/work-input squared/);
 click('grid');
 assert.equal(work.classList.squared,false);
 assert.equal(work.value,divisionExample);
 render();
 assert.doesNotMatch(app.innerHTML,/work-input squared/);
 click('grid');
 click('size','1');
 assert.equal(work.classList.squared,true);
 assert.equal(work.style['--cell'],'24px');
 assert.equal(work.rows,7);
 assert.equal(work.value,divisionExample);
 render();
 assert.match(app.innerHTML,/font-size:19px;--cell:24px/);
});

test('two different walls pointing at the same mistake only cost one detour joker',()=>{
 const s=E.create(cfg({jokers:2,deadEndLength:1}),51);
 E.help(s);
 solve(s,false);solve(s);
 const wall=E.node(s).id;
 assert(!E.helpStatus(s).unlocked);
 const hint=E.help(s);
 assert.equal(hint.type,'detour');
 assert.equal(s.jokers,0);
 assert.deepEqual(E.help(s),hint);
 E.back(s);solve(s,false);
 assert.notEqual(E.node(s).id,wall);
 assert(E.helpStatus(s).available);
 assert.deepEqual(E.help(s),hint);
 assert.equal(s.helps.length,2);
 assert.equal(E.stats(s).jokers,2);
 E.jump(s,'m0');
 assert.equal(E.help(s).type,'math');
 solve(s);solve(s,false);solve(s);
 assert(E.node(s).wall);
 assert(!E.helpStatus(s).available);
 assert.throws(()=>E.help(s));
});
const screenshotTask={q:'249 × 13',answer:3237,type:'mul',work:true};
const screenshotHint='Zerlege 249 in 240 + 9.\n240 × 13 = 3120\n9 × 13 = 117\n3120 + 117 = ?';
test('entry 23 is recognized with both manual and button copy, and old saves are rechecked',()=>{
 const s=E.create(cfg({jokers:1}),5);
 Object.assign(E.node(s).task,screenshotTask);
 assert.equal(E.help(s).lines.join('\n'),screenshotHint);
 const work=screenshotHint.replace('?','3237').replaceAll('\n','\n\n');
 assert(M.reviewWork(screenshotTask,work,3237).valid);
 assert.equal(M.reviewWork(screenshotTask,screenshotHint,3237).issue,'unfinished');
 assert.deepEqual(M.reviewWork(screenshotTask,work.replace('240 + 9','240 + 8'),3237).errors,[1]);
 assert.deepEqual(M.reviewWork(screenshotTask,work.replace('117','111'),3237).errors,[5]);
 E.answer(s,3237,0,work);
 E.finish(s,'manual');
 s.attempts[0].workCheck={valid:false,issue:'format'};
 const before=JSON.stringify(s.path);
 E.refreshWorkChecks(s);
 assert(s.attempts[0].workCheck.valid);
 assert.equal(s.attempts[0].work,work);
 assert.equal(JSON.stringify(s.path),before);
 assert.equal(E.stats(s).right,1);
 assert.equal(E.stats(s).jokers,1);
});
test('completed Joker text is readable across all exercise families',()=>{
 const rand=E.rnd(241);
 for(const type of E.TYPES)for(let i=0;i<100;i++){
  const t=E.task(type,i%5+1,E.DEFAULT,rand);
  const text=M.steps(t).join('\n').replace(/\?$/,String(t.answer));
  assert(M.reviewWork(t,text,t.answer).valid,text);
 }
 const t={q:'158 : 3',type:'div',answer:52,remainder:2,work:true};
 const work=M.steps(t).join('\n').replace('? + Rest','52 + 2');
 assert(M.reviewWork(t,work,52,2).valid);
});
test('copy and free replay leave inputs, persisted joker count and clipboard fallback intact',async()=>{
 const script=new (require('node:vm').Script)(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 const s=E.create(cfg({jokers:1}),11);
 Object.assign(E.node(s).task,screenshotTask);
 const key='mathLabyrinth.session.v1',store=new Map([[key,JSON.stringify(s)]]);
 const handlers={},elements={},button={};
 let copied,manual;
 const navigator={clipboard:{async writeText(text){copied=text;}}};
 const document={addEventListener(k,f){handlers[k]=f;},querySelector(){return button;},
  getElementById(id){return elements[id]??={isConnected:true,addEventListener(k,f){this[k]=f;},
   setAttribute(){},showModal(){this.open=true;},close(){this.open=false;},append(el){manual=el;}};},
  createElement(){return {setAttribute(){},focus(){},select(){},setSelectionRange(a,b){this.selection=[a,b];}};}
 };
 const render=()=>script.runInNewContext({document,navigator,setInterval(){},
  window:{MazeEngine:E,matchMedia:()=>({matches:false})},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 });
 const click=action=>handlers.click({target:{closest:()=>({dataset:{action}})}});
 render();
 document.getElementById('work').value='eigene Notiz';
 click('help');
 assert.match(elements.modalContent.innerHTML,/Rechenhilfe \(1 Joker\)/);
 click('useHelp');
 assert.match(elements.modalContent.innerHTML,/Rechenweg kopieren/);
 await elements.copyHelp.click();
 assert.equal(copied,screenshotHint);
 assert.equal(elements.helpNotice.textContent,'Kopiert!');
 assert.equal(elements.work.value,'eigene Notiz');
 assert.equal(JSON.parse(store.get(key)).jokers,0);
 click('close');
 render();
 assert.match(elements.app.innerHTML,/Joker · gratis/);
 click('help');
 assert.match(elements.modalContent.innerHTML,/Rechenweg kopieren/);
 assert.doesNotMatch(elements.modalContent.innerHTML,/1 Joker/);
 navigator.clipboard=undefined;
 await elements.copyHelp.click();
 assert.equal(manual.value,screenshotHint);
 assert.deepEqual(manual.selection,[0,screenshotHint.length]);
 assert.equal(JSON.parse(store.get(key)).helps.length,1);
});

test('review connects the steps to the task without changing the route',()=>{
 const power={q:'2^5',answer:32,type:'pow',work:true};
 for(const answer of [10,32])assert.equal(M.reviewWork(power,'2 × 5 = 10',answer).issue,'power');
 assert(M.reviewWork(power,'2 × 2 × 2 × 2 × 2 = 32',32).valid);
 assert.equal(M.reviewWork(screenshotTask,'3237 + 0 = 3237',3237).issue,'unrelated');
 assert.equal(M.reviewWork(screenshotTask,'3000 + 237 = 3237',3237).issue,'unrelated');
 assert(M.reviewWork(screenshotTask,'250 × 13 = 3250\n3250 − 13 = 3237',3237).valid);
 const s=E.create(cfg(),1,0);
 Object.assign(E.node(s).task,power);
 E.answer(s,32,0,'30+2=32',100);
 assert.equal(s.attempts[0].workCheck.issue,'unrelated');
 assert.equal(E.node(s).id,'m1');
});
test('pause time is excluded even on reload, auto-resume and finishing late',()=>{
 let s=E.create(cfg({duration:5}),7,0);
 assert(E.pause(s,10000));
 assert(!E.pause(s,11000));
 assert.equal(E.pauseLeft(s,11000),299);
 assert.equal(E.remaining(s,210000),290);
 assert.throws(()=>solve(s,true,100000));
 assert(!E.helpStatus(s).available);
 s=JSON.parse(JSON.stringify(s));
 E.checkTime(s,315000);
 assert.equal(s.pausedAt,null);
 assert.equal(E.remaining(s,315000),285);
 solve(s,true,315000);
 assert.equal(s.attempts[0].elapsedMs,15000);
 E.pause(s,320000);E.resume(s,330000);
 E.checkTime(s,610000);
 assert.equal(s.finalTaskId,'m1');
 assert(!E.pause(s,610000));
 solve(s,true,612000);
 assert.equal(s.reason,'time');
 assert.equal(E.stats(s).seconds,302);
 assert.equal(s.attempts[1].elapsedMs,287000);
});
function pair(s,one=true,two=true,now=4000){
 const {task,partner}=E.node(s);
 return E.answer(s,task.answer+Number(!one),0,'',now,task.remainder,
  {value:partner.answer+Number(!two),rest:partner.remainder});
}
test('team submissions are atomic, journaled and recoverable for either part',()=>{
 for(const bad of [1,2]){
  const s=E.create(cfg({teamEvery:3,world:'forest',deadEndLength:1}),1,0);
  solve(s,true,1000);solve(s,true,2000);
  const n=E.node(s);
  assert.notEqual(n.task.q,n.partner.q);
  assert.equal(n.task.type,n.partner.type);
  assert.equal(n.task.kind,n.partner.kind);
  assert.equal(n.task.level,n.partner.level);
  assert.throws(()=>E.answer(s,n.task.answer,0,'',3000));
  assert.throws(()=>E.answer(s,n.task.answer,0,'',3000,undefined,{value:''}));
  assert.equal(s.attempts.length,2);
  pair(s,bad!==1,bad!==2);
  assert.equal(E.openMistake(s).part,bad);
  assert(!E.node(s).wall);
  solve(s,true,5000);
  assert(E.node(s).wall);
  const h=E.help(s);
  assert.equal(h.task,bad===1?n.task.q:n.partner.q);
  E.jump(s,h.id,6000);
  pair(s,true,true,7000);
  assert.equal(E.node(s).id,'m3');
  assert.equal(E.openMistake(s),null);
  const visits=E.journal(s).route.find(r=>r.id===n.id).visits;
  assert.equal(visits.length,2);
  assert.equal(visits[1].partner.value,n.partner.answer);
  const st=E.stats(s);
  assert.equal(st.corrected,1);assert.equal(st.team,1);
  assert.equal(st.first,5);assert.equal(st.withHelp,1);
  assert.equal(st.badges.length,0);
  assert.equal(st.per[bad-1].withHelp,1);
 }
});
test('new worlds, frequency and player shares survive revisits and range changes',()=>{
 for(const world of Object.keys(E.WORLDS)){
  const s=E.create({...E.DEFAULT,world},42,0);
  for(let i=1;i<=12;i++){
   const n=E.node(s);
   if(world!=='mist')assert(E.WORLDS[world].places.includes(n.title.split(' · ')[0]));
   assert.equal(!!n.partner,i%5===0);
   if(n.partner){
    E.changeRange(s,{grade:3},true,i*1000);
    assert(E.typesFor(3).includes(n.partner.type));
    pair(s,true,true,i*1000+5);
   }else solve(s,true,i*1000);
  }
  assert.deepEqual(E.stats(s).per.map(p=>p.first),[7,7]);
 }
 const solo=E.create({...E.DEFAULT,players:1},2,0);
 for(let i=0;i<10;i++){assert(!E.node(solo).partner);solve(solo,true);}
 assert.throws(()=>E.validate(cfg({teamEvery:2})));
 assert.throws(()=>E.validate(cfg({world:'unknown'})));
});
test('division with remainder needs both remainders and charges one team hint',()=>{
 const s=E.create(cfg({teamEvery:3,divRest:'with',jokers:1,weights:{mul:0,add:0,sub:0,pow:0,div:100,mix:0}}),23,0);
 for(let i=0;i<2;i++){
  const n=E.node(s);
  E.answer(s,n.task.answer,i,'',1000+i,n.task.remainder);
 }
 const n=E.node(s);
 assert(E.help(s).partnerLines.length);
 assert(E.help(s).lines.length);
 assert.equal(s.jokers,0);
 assert.throws(()=>E.answer(s,n.task.answer,0,'',2000,n.task.remainder,{value:n.partner.answer}),/Rest/);
 pair(s,true,true,2401000);
 assert.equal(s.reason,'time');
 assert.equal(E.stats(s).right,4);
 assert.equal(E.stats(s).byType[0].jokers,1);
 assert.equal(E.stats(s).withHelp,2);
});
test('medals require success and cannot be farmed by backtracking',()=>{
 const examples=['8 × 10','7 × 9','23 × 6','266 × 3','249 × 13'];
 const rates=[[.05,.03,.01],[.15,.09,.03],[.30,.18,.09],[1,1,1],[1,1,1]];
 for(const [i,q] of examples.entries()){
  const t={q,type:'mul',level:5-i};
  assert.equal(E.rewardLevel(t),i+1);
  assert.equal(E.rewardLevel({...t,level:1}),i+1);
  for(const n of [1,2,3,7])assert.equal(E.medalChance(i+1,n),rates[i][Math.min(3,n)-1]);
  assert.equal(E.refillChance(t),[.05,.10,.18,.28,.40][i]);
 }
 const s=E.create(cfg({deadEndLength:0}),23,0);
 solve(s,false);
 assert.equal(E.stats(s).medals.length,0);
 E.back(s,1,2000);solve(s,true,3000);
 E.back(s,1,4000);solve(s,true,5000);
 const st=E.stats(s);
 assert.equal(st.medals.length,1);
 assert.equal(st.medals[0].attempt,2);
 assert.equal(st.badges.length,1);
 assert.equal(st.selfCorrected,1);
 assert.equal(st.firstRight,0);
 assert.equal(st.byType[0].averageMs,1001);
 const end=E.create(cfg({duration:5}),23,0);
 solve(end,true,300100);
 assert.equal(E.stats(end).medals.length,1);
});
test('refills are delayed, respect capacity and preserve the true spend count',()=>{
 for(const cap of [0,1,3]){
  const s=E.create(cfg({jokers:cap}),59,0);
  if(cap===1){E.help(s);E.help(s);}
  solve(s,true,1000);
  assert.equal(s.findAt,undefined);
  solve(s,true,2000);
  if(cap===1)assert(s.findAt>=4&&s.findAt<=6);
  else assert.equal(s.findAt,undefined);
  const due=s.findAt;
  for(let i=3;i<=6;i++){
   solve(s,true,i*1000);
   assert.equal(s.jokers,cap===1&&i<due?0:cap);
   assert.equal(s.foundNow,i===due);
  }
  if(cap===1){E.help(s);E.help(s);}
  const st=E.stats(s);
  assert.equal(st.found,cap===1?1:0);
  assert.equal(st.jokers,cap===1?2:0);
  assert.equal(st.byType.reduce((n,r)=>n+r.jokers,0),st.jokers);
 }
});
test('a different player correcting the first answer counts as a takeover only',()=>{
 const s=E.create(cfg({deadEndLength:0}),2,0);
 solve(s,false,7000);E.back(s,1,8000);
 E.answer(s,E.node(s).task.answer,1,'',13000);
 const st=E.stats(s);
 assert.equal(st.per[1].takeovers,1);
 assert.equal(st.byType[0].averageMs,7000);
 assert.equal(st.corrected,1);
 assert.equal(st.badges.length,0);
 assert.equal(st.repeat[0].reason,'Im Team gelöst');
});


function playUI(initial){
 const script=new (require('node:vm').Script)(require('node:fs').readFileSync(require.resolve('../app.js'),'utf8'));
 const key='mathLabyrinth.session.v1',store=new Map([[key,JSON.stringify(initial)]]);
 const handlers={},elements={},button={};
 let report;
 const document={
  addEventListener(k,f){handlers[k]=f;},querySelector(){return button;},
  querySelectorAll(selector){return selector.startsWith('#answerForm input')?
   Object.values(elements).filter(e=>/^(result|remainder)2?$/.test(e.id)||selector.includes('textarea')&&/^work2?$/.test(e.id)):[];},
  getElementById(id){return elements[id]??={id,value:'',maxLength:2000,panel:{open:false},
   addEventListener(k,f){this[k]=f;},closest(){return this.panel;},focus(){document.activeElement=this;},
   setSelectionRange(start,end){this.selected=this.value.slice(start,end);},
   setAttribute(){},showModal(){this.open=true;},close(){this.open=false;}};}
 };
 const render=()=>script.runInNewContext({document,navigator:{clipboard:{writeText(t){report=t;}}},setInterval(){},
  window:{MazeEngine:E,matchMedia:()=>({matches:false})},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 });
 render();
 return {elements,render,button,change:(config,value)=>handlers.change({target:{dataset:{config},value}}),input:target=>handlers.input({target}),focused:()=>document.activeElement?.id,read:()=>JSON.parse(store.get(key)),report:()=>report,
  get:document.getElementById,click:(action,value)=>handlers.click({target:{closest:()=>({dataset:{action,value}})}}),
  review:i=>handlers.submit({target:{dataset:{review:i},querySelector:()=>button},preventDefault(){}}),submit:()=>handlers.submit({target:{id:'answerForm'},preventDefault(){}})};
}
test('team UI inserts hints in the chosen field, protects drafts and resumes after reload',()=>{
 const s=E.create(cfg({world:'jungle',teamEvery:3,jokers:1}),23,Date.now()-4000);
 solve(s,true,Date.now()-3000);solve(s,true,Date.now()-2000);
 const n=E.node(s);
 Object.assign(n.partner,screenshotTask);
 const ui=playUI(s),{elements,click,get}=ui;
 assert.match(elements.app.innerHTML,/Gemeinsam abgeben/);
 assert.match(elements.app.innerHTML,/atlas-[01]/);
 assert.doesNotMatch(elements.app.innerHTML,/Medaillen/);
 get('work').value='eigene Zeile';
 get('work2').value='240 × 13';
 click('useHelp');click('hintPart','2');
 assert.equal(ui.read().jokers,0);
 elements.insertHelp.click();
 assert.equal(elements.replaceHelp.hidden,false);
 assert.equal(elements.work2.value,'240 × 13');
 elements.keepWork.click();elements.appendHelp.click();
 assert.equal(elements.work2.value,'240 × 13\n'+screenshotHint);
 assert.equal(elements.work2.selected,'?');
 click('help');click('hintPart','2');
 elements.insertHelp.click();elements.confirmHelp.click();
 assert.equal(elements.work2.value,screenshotHint);
 assert.equal(elements.work.value,'eigene Zeile');
 assert.equal(ui.read().helps.length,1);
 get('result').value=String(n.task.answer);get('result2').value='3237';
 click('pause');assert.match(elements.app.innerHTML,/Verschnaufpause/);
 assert.doesNotMatch(elements.app.innerHTML,/answerForm/);
 elements.work2.value=elements.result2.value='';
 ui.render();click('resume');
 assert.equal(elements.work2.value,screenshotHint);
 assert.equal(elements.result2.value,'3237');
 assert.equal(elements.work2.panel.open,true);
 ui.submit();
 assert.equal(ui.read().attempts.length,4);
 assert.equal(ui.read().path.at(-1),'m3');
 click('finish');
 assert.match(elements.app.innerHTML,/Die Schatzkammer/);
 click('copy');
 assert.match(ui.report(),/Teamaufgaben bearbeitet: 1/);
 assert.match(ui.report(),/Joker genutzt: 1/);
 assert.match(ui.report(),/## Schatzkammer/);
 assert.match(ui.report(),/Ø Zeit/);
});
test('all endings show the hidden rewards in the chamber and in the copyable report',()=>{
 for(const reason of ['time','exit','manual']){
  const s=E.create(cfg({duration:5,deadEndLength:1}),23,0);
  solve(s,false,1000);E.back(s,1,2000);
  solve(s,true,reason==='time'?301000:reason==='exit'?299000:3000);
  if(reason==='manual')E.finish(s,reason,4000);
  assert.equal(s.reason,reason);
  const ui=playUI(s);
  assert.match(ui.elements.app.innerHTML,/atlas-7/);
  assert.match(ui.elements.app.innerHTML,/Medaillen <b>1/);
  ui.click('copy');
  assert.match(ui.report(),/Medaillen: 1/);
  assert.match(ui.report(),/Fehlerdetektiv .*verbessert/);
  assert.match(ui.report(),/2\. Versuch/);
 }
});

test('guaranteed medals, metal and explanation match actual questions, even on a late finish',()=>{
 for(const [attempt,helped,metal] of [[1,false,'gold'],[2,false,'silver'],[3,false,'bronze'],[1,true,'bronze'],[2,true,'bronze']]){
  const s=E.create(cfg({players:1,duration:5,deadEndLength:1}),101,0);
  Object.assign(E.node(s).task,{q:'266 × 3',answer:798,type:'mul',kind:'mul-large',level:1});
  for(let i=1;i<attempt;i++){solve(s,false,1000*i);E.back(s,1,1000*i+50);}
  if(helped)E.help(s);
  solve(s,true,301000);
  const st=E.stats(s),m=st.medals[0];
  assert.equal(st.medals.length,1);assert.equal(m.metal,metal);
  assert.equal(m.level,4);assert.equal(m.attempt,attempt);assert.equal(m.helped,helped);
  assert.deepEqual(m.equations,['266 × 3 = 798']);
  assert.deepEqual(E.stats(JSON.parse(JSON.stringify(s))).medals,st.medals);
  const ui=playUI(s);
  assert.match(ui.elements.app.innerHTML,/266 × 3 = 798/);
  assert.match(ui.elements.app.innerHTML,/Schwer · Garantierte Medaille/);
  ui.click('copy');
  assert(ui.report().includes(attempt+'. Versuch '+(helped?'mit':'ohne')+' Joker'));
  assert.doesNotMatch(ui.report(),/undefined|NaN/);
 }
});
test('a saved hard solution earns gold, old lucky medals stay, incorrect work is never rewarded',()=>{
 const s=E.create(cfg({players:1}),44,0);
 const submit=(q,type,answer,t,correct=true)=>{
  Object.assign(E.node(s).task,{q,type,answer});
  solve(s,correct,t);
 };
 submit('8 × 10','mul',80,2400);
 s.medals=[{id:'m0',player:0,attempt:1}];
 submit('(4 + 4^3) × 3','mix',204,90700);
 submit('(3 + 4^3) × 9 − 44','mix',559,95000,false);
 E.finish(s,'manual',95001);
 const medals=E.stats(s).medals;
 assert.deepEqual(medals.map(m=>m.level),[1,4]);
 assert.equal(medals[1].elapsedMs,88300);
 const ui=playUI(s);ui.click('copy');
 assert.match(ui.report(),/Gold – Meister der Klammern.*204.*1:28 min/);
});
test('team medal uses the harder half and Teamhelden requires two correct first answers',()=>{
 for(const failed of [false,true]){
  const s=E.create(cfg({teamEvery:3,deadEndLength:1}),11,0);
  solve(s,true,1000);solve(s,true,2000);
  const n=E.node(s);
  Object.assign(n.task,{type:'mul',q:'2 × 7',answer:14});
  Object.assign(n.partner,{type:'mul',q:'249 × 13',answer:3237});
  if(failed){pair(s,true,false,3000);E.back(s,1,3500);}
  pair(s);
  const st=E.stats(s),m=st.medals.find(x=>x.id===n.id);
  assert.equal(m.level,5);assert.equal(m.player,null);
  assert.equal(m.metal,failed?'silver':'gold');
  assert.deepEqual(m.equations,['2 × 7 = 14','249 × 13 = 3237']);
  assert.equal(st.badges.some(b=>b.kind==='team'),!failed);
 }
});
test('personal badges count unique tasks and the strict 20 second boundary',()=>{
 for(const ms of [3999,4000]){
  const s=E.create(cfg({players:1}),14,0);
  for(let i=1;i<=13;i++){
   Object.assign(E.node(s).task,i<=5?{kind:'mul-small',type:'mul',q:'3 × 7',answer:21}:{kind:'pow',type:'pow',q:'2^5',answer:32});
   solve(s,true,i*ms);
  }
  E.finish(s,'time',2400000);
  const badges=E.stats(s).badges.map(b=>b.kind);
  assert.equal(badges.includes('speed'),ms<4000);
  assert.deepEqual(badges.filter(b=>b!=='speed').sort(),['powers','saver','series']);
 }
 const s=E.create(cfg({players:2}),42,0);
 for(let i=1;i<=5;i++){
  Object.assign(E.node(s).task,{type:'pow',q:'2^5',answer:32});
  solve(s,true,i*1000);
  E.back(s,1,i*1000+1);solve(s,true,i*1000+2);
 }
 E.finish(s,'manual',6000);
 assert.deepEqual(E.stats(s).badges.map(b=>[b.kind,b.player]),[['powers',0]]);
});
test('Jokersparer needs a completed game with jokers available and none spent',()=>{
 for(const [jokers,used] of [[0,false],[2,true],[1,false]]){
  const s=E.create(cfg({jokers}),42,0);
  if(used)E.help(s);
  solve(s,true,2401000);
  assert.equal(E.stats(s).badges.some(b=>b.kind==='saver'),jokers>0&&!used);
 }
});
test('release notes, displayed version, offline cache and packaged assets match',()=>{
 const fs=require('node:fs'),version=require('../package.json').version;
 const read=file=>fs.readFileSync(require.resolve('../'+file),'utf8');
 assert(read('app.js').includes("const VERSION='"+version+"'"));
 const sw=read('sw.js');
 assert(sw.includes('mathlabyrinth-v'+version+"'"));
 assert(read('releases/v'+version+'.md').includes('mathLabyrinth-v'+version+'.zip'));
 const workflow=read('.github/workflows/release.yml');
 for(const [,file] of sw.matchAll(/'\.\/([^']+)'/g)){
  assert(fs.existsSync(require.resolve('../'+file)));
  assert(workflow.includes(file),file);
 }
});
test('grade 3 rewards reflect carries and keep the original grade after a change',()=>{
 for(const [q,level] of [['29 + 8',2],['26 + 75',4],['56 + 77',4],['82 + 60',3],['6 × 7',3]]){
  const t={q,grade:3,type:q.includes('×')?'mul':'add'};
  assert.equal(E.rewardLevel(t),level,q);
  assert.equal(E.refillChance(t),[0,.05,.10,.18,.28,.40][level]);
 }
 assert.deepEqual([3,4,5].map(grade=>E.rewardLevel({type:'add',q:'26 + 75',grade})),[4,3,2]);
 const s=E.create(cfg({players:1,grade:3,weights:mix({add:100})}),42,0);
 Object.assign(E.node(s).task,{q:'26 + 75',answer:101});
 solve(s);
 E.changeRange(s,{grade:5},true,1300);
 E.finish(s,'manual',1500);
 const [m]=E.stats(s).medals;
 assert.equal(m.grade,3);assert.equal(m.level,4);
 const ui=playUI(s);ui.click('copy');
 assert.match(ui.report(),/Schwer · Garantierte Medaille · Klasse 3/);
});
test('new questions avoid the last ten including swapped operands and team parts',()=>{
 for(const grade of [3,4,5])for(const type of E.typesFor(grade)){
  const s=E.create(cfg({grade,teamEvery:3,weights:mix({[type]:100})}),39,0);
  const recent=[];
  for(let i=1;i<=70;i++){
   const n=E.node(s);
   for(const t of [n.task,n.partner].filter(Boolean)){
    assert.equal(t.type,type);
    const key=['add','mul'].includes(type)?t.q.match(/\d+/g).sort().join(','):t.q;
    assert(!recent.includes(key),[grade,i,t.q,recent].join(' '));
    recent.push(key);if(recent.length>10)recent.shift();
   }
   if(n.partner)pair(s,true,true,i*30000);
   else solve(s,true,i*30000);
  }
  const last=E.node(s).task.q;
  E.back(s,1,2100100);
  if(E.node(s).partner)pair(s,true,true,2100200);
  else solve(s,true,2100200);
  assert.equal(E.node(s).task.q,last);
 }
});
test('each player keeps the highest series award and solved tasks cannot be farmed',()=>{
 const s=E.create(cfg({players:1}),23,0);
 for(let i=1;i<=51;i++){
  solve(s,true,i*1000);
  const st=E.stats(s),series=st.badges.filter(b=>b.kind==='series');
  assert.equal(st.per[0].bestStreak,i);
  assert.deepEqual(series.map(b=>b.threshold),[10,20,30,50].filter(k=>k<=i).slice(-1));
 }
 E.back(s,1,52000);solve(s,true,53000);
 assert.equal(E.stats(s).per[0].bestStreak,51);
 const team=E.create(cfg({teamEvery:3}),19,0);
 for(let i=1;i<=15;i++)E.node(team).partner?pair(team,true,true,i*1000):solve(team,true,i*1000);
 assert.deepEqual(E.stats(team).per.map(p=>p.bestStreak),[10,10]);
});
test('correcting answer 28 after a detour gives 29 in a row through answer 57',()=>{
 const s=E.create(cfg({grade:3,players:1,weights:E.PRESETS[3],deadEndLength:1}),53,0);
 for(let i=1;i<=29;i++)solve(s,i!==28,i*1000);
 assert(E.node(s).wall);
 E.back(s,2,29500);
 for(let i=30;i<=57;i++)solve(s,true,i*1000);
 E.finish(s,'exit',58000);
 const st=E.stats(s);
 assert.equal(st.firstRight,55);assert.equal(st.right,56);
 assert.equal(st.per[0].bestStreak,29);
 const ui=playUI(s);ui.click('copy');
 for(const text of [ui.report(),ui.elements.app.innerHTML]){
  assert.match(text,/🥈 Rechenprofi/);assert.match(text,/Längste Serie: 29/);
  assert.doesNotMatch(text,/Rechentalent|Rechenmeister/);
 }
});
test('touch focus starts on the result even with working, after takeover, team and back',()=>{
 const s=E.create(cfg({teamEvery:3,weights:mix({mix:100})}),8,Date.now()-4000);
 assert(E.node(s).task.work);
 const ui=playUI(s);
 assert.equal(ui.focused(),'result');
 ui.get('work').focus();ui.click('takeover');
 assert.equal(ui.focused(),'result');
 for(let i=0;i<2;i++){
  ui.get('work').focus();
  ui.get('result').value=String(E.node(ui.read()).task.answer);
  ui.submit();assert.equal(ui.focused(),'result');
 }
 assert(E.node(ui.read()).partner);
 ui.get('result2').focus();ui.click('back','1');
 assert.equal(ui.focused(),'result');
});
test('possible causes are hints, with a fallback and no hint for correct results',()=>{
 const examples=[
  ['add','35 + 16',19,51,'Rechenzeichen verwechselt'],
  ['add','23 + 39',63,62,'Um eins daneben'],
  ['sub','77 − 60',16,17,'Um eins daneben'],
  ['add','26 + 75',91,101,'Übertrag vergessen'],
  ['sub','82 − 36',56,46,'Übertrag vergessen'],
  ['pow','2^5',10,32,'Potenz als Malaufgabe gelesen'],
  ['mix','(3 + 4^3) × 9 − 44',91,559,'Potenz als Malaufgabe gelesen'],
  ['mix','(3 + 4^3) × 9 − 44',535,559,'Klammer übersehen'],
  ['mix','3 + 4 × 2',14,11,'Punkt vor Strich'],
  ['mul','7 × 8',65,56,'Zahlendreher'],
  ['mul','30 × 40',120,1200,'Stellenwert verwechselt'],
  ['div','158 : 3','52 Rest 1','52 Rest 2','Rest prüfen'],
  ['div','158 : 3','50 Rest 8','52 Rest 2','Rest zu groß'],
  ['sub','67 − 4',22,63,'Ursache unklar']
 ];
 for(const [type,task,value,expected,label] of examples){
  assert.equal(E.possibleCause({type,task,value,expected}).label,label,task);
  assert.equal(E.possibleCause({type,task,value:expected,expected}),null);
 }
});
test('inverse tasks share difficulty and medals for new games, old rewards survive',()=>{
 for(const grade of [3,4,5])for(let a=2;a<=20;a++)for(let b=2;b<=10;b++){
  assert.equal(E.rewardLevel({type:'div',q:(a*b)+' : '+b,grade}),
   E.rewardLevel({type:'mul',q:a+' × '+b,grade}));
 }
 const s=E.create(cfg({players:1,grade:3,weights:mix({div:100})}),23,0);
 Object.assign(E.node(s).task,{q:'90 : 9',answer:10});
 solve(s);
 const [m]=E.stats(s).medals;
 assert.equal(m.level,1);assert.equal(m.chance,.05);
 delete s.attempts[0].rewardVersion;
 const [legacy]=E.stats(s).medals;
 assert.equal(legacy.level,3);assert.equal(legacy.chance,.5);
});
test('active clock partitions book, help, pause, review, menu and reload without overlap',()=>{
 let s=E.create(cfg({players:1,deadEndLength:'easy'}),2,0);
 solve(s,false,3000);
 E.activity(s,'book',5000);
 s=JSON.parse(JSON.stringify(s));
 E.activity(s,'help',9000);
 E.activity(s,undefined,11000);
 E.back(s,1,12000);
 E.pause(s,15000);E.resume(s,25000);
 solve(s,true,26000);
 E.activity(s,'menu',30000);
 E.finish(s,'manual',31000);
 const {timeline,errors}=E.stats(s);
 assert.deepEqual(timeline,{active:21000,total:31000,pause:10000,
  times:{math:7000,retry:4000,review:3000,puzzle:0,finale:0,book:4000,help:2000,menu:1000,unknown:0}});
 assert.equal(errors[0].status,'Selbst verbessert');
 const ui=playUI(s);ui.click('copy');
 assert.match(ui.report(),/Gesamtdauer: 0:31/);
 assert.match(ui.report(),/Wegbuch: 0:04/);
 delete s.clock;assert.equal(E.stats(s).timeline.times.unknown,21000);
});
test('median ignores retries and pause time, and team time counts once in the round',()=>{
 const s=E.create(cfg({teamEvery:3,weights:mix({add:100})}),5,0);
 solve(s,true,2000);solve(s,true,6000);
 assert.equal(E.stats(s).byType[0].medianMs,3000);
 E.pause(s,7000);E.resume(s,12000);
 pair(s,true,false,21000);
 E.back(s,1,22000);pair(s,true,true,25000);
 E.finish(s,'manual',25000);
 const st=E.stats(s);
 assert.equal(st.byType[0].medianMs,7000);
 assert.equal(st.timeline.active,20000);
 assert.equal(st.errors.length,1);assert.equal(st.errors[0].player,1);
 assert.equal(st.errors[0].status,'Selbst verbessert');
});
function trainingSource(){
 const s=E.create(cfg({players:1,grade:3,deadEndLength:'easy',weights:mix({add:100})}),45,0);
 Object.assign(E.node(s).task,{q:'35 + 16',answer:51});
 E.answer(s,19,0,'',3000);
 E.back(s,1,4000);solve(s,true,5000);
 for(const t of [7000,9000,20000])solve(s,true,t);
 E.finish(s,'manual',20000);
 return s;
}
test('training schedules 60/25/15 by station, preserves tasks on retry, and rewards progress',()=>{
 const previous=trainingSource(),s=E.practiceRound(previous,87,0);
 const counts={errors:0,slow:0,familiar:0};
 assert.equal(s.attempts.length,0);assert.equal(s.jokers,3);
 assert.equal(E.node(s).practiceGroup,'errors');
 assert.notEqual(E.node(s).task.q,'35 + 16');
 for(let i=1;i<=20;i++){
  const n=E.node(s);
  counts[n.practiceGroup]++;
  assert.equal(n.task.type,'add');
  solve(s,true,1000*i);
  if(i===2){
   E.back(s,1,2100);assert.equal(E.node(s).task.q,n.task.q);
   solve(s,true,2200);
  }
 }
 assert.deepEqual(counts,{errors:12,slow:5,familiar:3});
 assert.equal(E.stats(s).badges.filter(b=>b.kind==='progress').length,1);
 assert.equal(previous.attempts.length,5);
 assert.equal(E.practicePlan(s),null);
 assert.deepEqual(E.practiceRound(s,76,0,true).practice,s.practice);
});
test('final UI shows four sections and all three actions, no analysis during play',()=>{
 const s=trainingSource(),ui=playUI(s);
 const html=ui.elements.app.innerHTML;
 assert.equal((html.match(/class="result-block"/g)||[]).length,4);
 for(const term of ['Fehleranalyse','Rechentagebuch','Median','Rechenzeichen verwechselt','Noch einmal spielen','Fehler trainieren','Neue Einstellungen'])assert(html.includes(term),term);
 ui.click('copy');assert.match(ui.report(),/Rechenzeichen verwechselt/);
 ui.click('practice');
 assert(ui.read().practice);assert.equal(ui.focused(),'result');
 assert.doesNotMatch(ui.elements.app.innerHTML,/Fehleranalyse|Rechenzeichen verwechselt/);
 const second=playUI(s);second.click('again');
 assert.equal(second.read().practice,undefined);
 assert.deepEqual(second.read().config,s.config);
 assert.equal(second.read().attempts.length,0);
 const third=playUI(s);third.click('new');
 assert.match(third.elements.app.innerHTML,/Aufgaben wählen/);
});
test('training handles no errors, only joker tasks, and a single available category',()=>{
 const s=E.create(cfg({players:1,weights:mix({pow:100})}),12,0);
 assert.equal(E.practicePlan(s),null);
 E.help(s);solve(s);
 const t=E.practiceRound(s,16,0);
 assert(t.practice.cycle.every(k=>k==='errors'));
 for(let i=1;i<40;i++){assert.equal(E.node(t).task.type,'pow');solve(t,true,i*2000);}
 E.finish(t,'manual',80000);
 assert.match(playUI(t).elements.app.innerHTML,/data-action="practice"[^>]+disabled/);
});
test('three independent corrections give one extra badge, never for a joker correction',()=>{
 for(const joker of [false,true]){
  const s=E.create(cfg({players:1,deadEndLength:0}),18,0);
  for(let i=0;i<3;i++){
   solve(s,false,1000+i*3000);
   E.back(s,1,2000+i*3000);
   if(i===2&&joker)E.help(s);
   solve(s,true,3000+i*3000);
  }
  assert.equal(E.stats(s).badges.filter(b=>b.kind==='sleuth').length,joker?0:1);
 }
});

test('fastest overlapping window replaces the first badge, keeping report numbers',()=>{
 const s=E.create(cfg({players:1}),37,0);
 const times=new Map([[1,6900],[4,1800],[7,1700],[9,1900],[12,2200],[14,1700]]);
 let now=0;
 for(let i=1;i<=14;i++){
  Object.assign(E.node(s).task,times.has(i)?{kind:'mul-small',type:'mul',q:'3 × 7',answer:21}:{kind:'add',type:'add',q:'21 + 4',answer:25});
  solve(s,true,now+=times.get(i)??2000);
 }
 const st=E.stats(s),speed=st.badges.filter(b=>b.kind==='speed');
 assert.deepEqual(st.per[0].fastest,{ms:9300,numbers:[4,7,9,12,14]});
 assert.equal(speed.length,1);
 assert.match(speed[0].reason,/9,3 s · Nr. 4, 7, 9, 12, 14/);
 s.attempts[6].helped=true;
 assert.equal(E.stats(s).per[0].fastest,undefined);
});

test('near misses give direction only after more specific explanations',()=>{
 const task={type:'add',task:'37 + 36',expected:73};
 assert.deepEqual(E.possibleCause({...task,value:75}),{label:'Um 2 zu hoch',tip:'Prüfe noch einmal die Einerstelle.'});
 assert.equal(E.possibleCause({...task,value:69}).label,'Um 4 zu niedrig');
 assert.equal(E.possibleCause({...task,value:63}).label,'Übertrag vergessen');
 assert.equal(E.possibleCause({type:'add',task:'28 + 2',expected:30,value:26}).label,'Rechenzeichen verwechselt');
});

test('long correct answers compare per player and operation and only appear in the results',()=>{
 const s=E.create(cfg({players:1}),11,0);
 let now=0;
 for(const ms of [4100,5200,19600,12700,7400,9900,30000,31000,32000]){
  Object.assign(E.node(s).task,{type:'add',kind:'add',q:'23 + 96',answer:119});
  solve(s,true,now+=ms);
 }
 s.attempts[6].helped=true;s.attempts[7].part=1;s.attempts[8].type='sub';
 s.config.players=2;s.attempts[5].player=1;
 const st=E.stats(s);
 assert.deepEqual(st.longer.map(x=>[x.number,x.typical]),[[3,7400],[4,7400]]);
 E.finish(s,'manual',now);
 const ui=playUI(s);
 assert.match(ui.elements.app.innerHTML,/Hier hast du länger nachgedacht/);
 ui.click('copy');
 assert.match(ui.report(),/19,6 s \(Median Addition 7,4 s\)/);
 assert.equal(st.right,9);
});
test('each world uses 24 places before repeating and keeps scenes on the return trip',()=>{
 for(const world of Object.keys(E.WORLDS)){
  const s=E.create(cfg({world}),55,0);
  const names=new Set(),tiles=new Set();
  for(let i=0;i<24;i++){
   const n=E.node(s);
   assert(!n.title.includes(' · '));names.add(n.title);
   if(n.bonusTile!==undefined)tiles.add(n.bonusTile);
   solve(s,true,1000+i*100);
  }
  assert.equal(tiles.size,2);assert.equal(names.size,24);
  const title=E.node(s).title;
  assert.match(title,/ · 2$/);
  E.back(s,1,4000);solve(s,true,5000);
  assert.equal(E.node(s).title,title);
 }
});

test('optional stops grant one star and refill at most one empty slot, never farmable',()=>{
 for(const jokers of [0,1,3]){
  const s=E.create(cfg({jokers}),55,0);
  if(jokers===1)E.help(s,'math',100);
  for(let i=1;i<=3;i++)solve(s,true,i*1000);
  assert.equal(new Set(s.bag).size,2);
  assert.ok(E.challenge(s));
  const key=E.node(s).challenge.item,other=s.bag.find(x=>x!==key);
  assert.equal(E.useGear(s,other),false);
  assert.equal(s.bag.length,2);
  assert.equal(E.useGear(s,key),true);
  assert.equal(s.jokers,jokers);
  assert.equal(s.bag.length,1);
  assert.equal(E.stats(s).adventures.length,1);
  assert.equal(E.stats(s).found,jokers===1?1:0);
  assert.equal(s.attempts.length,3);
  E.back(s,1,4000);solve(s,true,5000);
  assert.equal(E.useGear(s,key),null);
  for(let i=1;i<=6;i++)solve(s,true,5000+i*1000);
  assert.ok(E.challenge(s));
  assert.equal(s.bag.length,2);
  solve(s,true,12000);
  assert.equal(E.stats(s).adventures.length,1);
 }
});

test('backpack and choice never indicate the previous result, survive reload and preserve work',()=>{
 const start=Date.now()-4000;
 const round=correct=>{
  const s=E.create(cfg({deadEndLength:1,players:1}),7,start);
  solve(s,true,start+1000);solve(s,true,start+2000);solve(s,correct,start+3000);
  return s;
 };
 const s=round(true),detour=round(false);
 assert.deepEqual(s.bag,detour.bag);
 assert.deepEqual(E.challenge(s),E.challenge(detour));
 const ui=playUI(s),key=E.node(s).challenge.item;
 assert.match(ui.elements.app.innerHTML,/data-action="puzzle"/);ui.click('puzzle');assert.match(ui.elements.modalContent.innerHTML,/data-action="gear"/);
 ui.get('work').value='20 + 4';ui.get('result').value='24';
 ui.click('gear',key);
 assert.equal(ui.get('work').value,'20 + 4');
 assert.equal(ui.get('result').value,'24');
 assert.equal(ui.focused(),'result');
 ui.render();
 assert.match(ui.elements.app.innerHTML,/Rätsel gelöst/);
 ui.click('finish');ui.click('copy');
 assert.match(ui.report(),/Gelöste Rätsel/);
 assert.equal(E.stats(ui.read()).adventures.length,1);
});

test('revisiting shows the last answer including zero without revealing the verdict',()=>{
 for(const right of [true,false]){
  const start=Date.now()-4000;
  const s=E.create(cfg({players:1,deadEndLength:0}),11,start);
  Object.assign(E.node(s).task,{type:'sub',q:right?'14 − 14':'14 − 12',answer:right?0:2});
  E.answer(s,0,0,'',start+1000);
  E.back(s,1,start+2000);
  const ui=playUI(s);
  assert.match(ui.elements.app.innerHTML,/id="result" value="0"/);
  assert.match(ui.elements.app.innerHTML,/Antwort beibehalten/);
  assert.doesNotMatch(ui.elements.app.innerHTML,/checkRoute|Um 2 zu niedrig/);
  const input=ui.get('result');
  input.defaultValue='0';input.value='2';ui.input(input);
  assert.equal(ui.button.textContent,'Nebel lichten');
  input.value='0';ui.input(input);
  assert.equal(ui.button.textContent,'Antwort beibehalten');
  ui.submit();
  assert.equal(E.node(ui.read()).id,s.edges[0].to);
  assert.equal(ui.read().attempts.length,2);
 }
});

test('team retry prefills both last answers and remainders independently',()=>{
 const start=Date.now()-7000;
 const s=E.create(cfg({grade:4,weights:mix({div:100}),divRest:'with',teamEvery:3,deadEndLength:0}),45,start);
 for(let i=1;i<=2;i++){
  const n=E.node(s);
  E.answer(s,n.task.answer,s.assigned[n.id],'',start+i*1000,n.task.remainder);
 }
 pair(s,true,false,start+3000);E.back(s,1,start+4000);
 const ui=playUI(s),html=ui.elements.app.innerHTML,n=E.node(s);
 assert.match(html,/Antworten beibehalten/);
 for(const [suffix,part,offset] of [['',n.task,0],['2',n.partner,1]]){
  assert(html.includes('id="result'+suffix+'" value="'+(part.answer+offset)+'"'));
  assert(html.includes('id="remainder'+suffix+'" value="'+part.remainder+'"'));
  const result=ui.get('result'+suffix),rest=ui.get('remainder'+suffix);
  result.value=result.defaultValue=String(part.answer+offset);
  rest.value=rest.defaultValue=String(part.remainder);
 }
 const rest=ui.get('remainder2');
 rest.value='0';ui.input(rest);
 assert.equal(ui.button.textContent,'Gemeinsam abgeben');
 rest.value=rest.defaultValue;ui.input(rest);
 assert.equal(ui.button.textContent,'Antworten beibehalten');
 ui.get('result2').value=String(n.partner.answer);
 ui.submit();
 assert.equal(E.node(ui.read()).id,n.yes);
});

test('team parts match difficulty across school grades, ranges and task types',()=>{
 for(const grade of [3,4,5])for(const type of E.typesFor(grade)){
  const s=E.create(cfg({grade,teamEvery:3,subDigits:3,weights:mix({[type]:100})}),103,0);
  for(let i=1;i<=60;i++){
   const n=E.node(s);
   if(!n.partner){solve(s,true,35000*i);continue;}
   assert.equal(E.rewardLevel(n.task),E.rewardLevel(n.partner),[grade,n.task.q,n.partner.q].join(' '));
   assert.equal(n.task.kind,n.partner.kind);
   assert.notEqual(n.task.q,n.partner.q);
   pair(s,true,true,35000*i);
  }
 }
});

test('one entry per task tracks each answer and deduplicates identical clues',()=>{
 const s=E.create(cfg({players:1,deadEndLength:0,weights:mix({add:100})}),16,0);
 Object.assign(E.node(s).task,{q:'37 + 18',answer:55});
 for(const v of [56,45,55]){
  E.answer(s,v,0,'',s.taskSince+1000);
  if(v!==55)E.back(s,1,s.taskSince+500);
 }
 Object.assign(E.node(s).task,{type:'div',q:'28 : 4',answer:7});
 for(const v of [6,6,7]){
  if(v===7)E.help(s,'math',s.taskSince+100);
  E.answer(s,v,0,'',s.taskSince+1000);
  if(v!==7)E.back(s,1,s.taskSince+500);
 }
 E.finish(s,'manual',10000);
 const st=E.stats(s);
 assert.equal(st.errors.length,2);assert.equal(st.attempts,6);
 assert.deepEqual(st.errors.map(e=>e.hints.length),[2,1]);
 assert.deepEqual(st.errors.map(e=>e.status),['Selbst verbessert','Mit Joker verbessert']);
 const ui=playUI(s);ui.click('copy');
 for(const text of ['56 → 45 → 55','6 → 6 → 7','Erneutes Rechnen und Prüfen','Mauern und Rückwege']){
  assert(ui.elements.app.innerHTML.includes(text));assert(ui.report().includes(text));
 }
 assert.equal((ui.report().match(/Um eins daneben/g)||[]).length,2);
});

test('all ten tools and forty puzzles rotate even with skipped stops, no duplicate puzzle badge',()=>{
 assert.equal(Object.keys(E.gear).length,10);
 for(const skip of [true,false]){
  const s=E.create(cfg({players:1}),217,0),items=[],puzzles=[];
  for(let i=1;i<=240;i++){
   const task=E.challenge(s);
   if(task){
    const c=E.node(s).challenge;
    assert(s.bag.includes(c.item));
    assert(!items.slice(-9).includes(c.item));
    items.push(c.item);puzzles.push(task[1]);
    if(!skip){
     assert.equal(E.useGear(s,c.item),true);
     assert.equal(E.useGear(s,c.item),null);
    }
    if(items.length===2)assert(!E.stats(s).badges.some(b=>b.kind==='puzzles'));
    if(items.length===3)assert.equal(E.stats(s).badges.some(b=>b.kind==='puzzles'),!skip);
   }
   solve(s,true,i*1000);
  }
  assert.equal(new Set(puzzles).size,40);
  assert.equal(E.stats(s).badges.filter(b=>b.kind==='puzzles').length,skip?0:1);
  assert.equal(E.stats(s).adventures.length,skip?0:40);
 }
});

test('optional review starts after the last submission and only checks the current path',()=>{
 const s=E.create(cfg({players:1,duration:5,correctionMinutes:2,deadEndLength:1}),1,0);
 solve(s,false,285000);
 const first=s.nodes.m0.task;
 E.checkTime(s,300001);
 assert(s.finalTaskId&&!s.finale);
 solve(s,true,308000);
 assert.equal(E.remaining(s,308000),120);
 assert.equal(s.endedAt,null);
 assert.equal(E.reviewRows(s).length,2);
 const path=s.path.slice();
 assert.equal(E.pause(s,309000),false);
 E.back(s,1,309000);assert.deepEqual(s.path,path);
 assert.throws(()=>solve(s,true,309000));
 assert.throws(()=>E.correct(s,'m19',[{value:3}],310000));
 E.correct(s,E.node(s).id,[{value:999}],311000);
 assert.equal(s.attempts.length,2);
 E.correct(s,'m0',[{value:first.answer}],314000);
 assert.equal(s.reason,'exit');assert.equal(E.stats(s).timeline.times.finale,6000);
 assert.equal(E.stats(s).corrected,1);
 assert.deepEqual(s.path,path);
});
test('review deadline is absolute at a wall, after reload and on late submissions',()=>{
 const s=E.create(cfg({players:1,duration:5,correctionMinutes:1,deadEndLength:1}),1,0);
 solve(s,false,2000);solve(s,true,4000);assert(E.node(s).wall);
 E.checkTime(s,315000);
 const copy=JSON.parse(JSON.stringify(s));
 assert.equal(E.remaining(copy,315000),45);
 E.correct(copy,'m0',[{value:s.nodes.m0.task.answer}],360000);
 E.checkTime(s,500000);
 for(const game of [s,copy]){
  assert.equal(game.reason,'time');assert.equal(game.endedAt,360000);
  assert.equal(game.attempts.length,2);
  assert.equal(E.stats(game).timeline.times.finale,60000);
  assert.equal(Object.values(E.stats(game).timeline.times).reduce((a,b)=>a+b),360000);
 }
});
test('no review for abandoned mistakes, disabled setting or a clean route',()=>{
 for(const setting of [0,1,2]){
  const s=E.create(cfg({duration:5,correctionMinutes:setting,deadEndLength:1}),2,0);
  solve(s,false,1000);solve(s,false,2000);E.back(s,2,3000);
  solve(s,true,4000);solve(s,!!setting,310000);
  assert.equal(s.reason,'time');assert(!s.finale);
 }
 for(const change of [{correctionMinutes:3},{puzzles:-1},{adaptive:2}])assert.throws(()=>E.validate(cfg(change)));
});
test('final team correction preserves the solved half and supports remainders',()=>{
 const s=E.create(cfg({duration:5,teamEvery:3,weights:mix({div:100}),divRest:'with',correctionMinutes:1}),17,0);
 for(let i=1;i<=2;i++){
  const n=E.node(s);
  E.answer(s,n.task.answer,s.assigned[n.id],'',1000*i,n.task.remainder);
 }
 const n=E.node(s);
 pair(s,true,false,301000);
 assert.equal(E.reviewRows(s)[0].length,2);
 const input=[{value:999},{value:n.partner.answer}];
 assert.throws(()=>E.correct(s,n.id,input,302000),/Rest/);
 input[1].rest=n.partner.remainder;
 E.correct(s,n.id,input,303000);
 assert.equal(s.reason,'exit');
 assert(s.attempts.slice(-2).every(a=>a.stationOK&&a.ok));
 assert.equal(E.stats(s).first,4);
 assert.equal(E.stats(s).corrected,1);
});
test('review UI shows previous answers and can win after reload',()=>{
 const now=Date.now(),s=E.create(cfg({duration:5,correctionMinutes:1,players:1}),17,now-305000);
 solve(s,false,now-1000);
 const ui=playUI(s);
 assert.match(ui.elements.app.innerHTML,/Findet die Fehler/);
 assert.doesNotMatch(ui.elements.app.innerHTML,/answerForm/);
 ui.render();ui.get('Ergebnis-0-0').value=String(s.nodes.m0.task.answer);
 ui.review(0);assert.equal(ui.read().reason,'exit');
 ui.click('copy');assert.match(ui.report(),/Schlussphase: 1 Min. · Ausgang gefunden/);
});
test('puzzle timing excludes time spent choosing gear and counts offers only once',()=>{
 const s=E.create(cfg({players:1}),2,0);
 for(let i=1;i<4;i++)solve(s,true,i*1000);
 assert.deepEqual(E.stats(s).puzzles,{offered:1,opened:0,skipped:1,solved:0,unfinished:0,misses:0});
 const key=E.node(s).challenge.item;
 E.openPuzzle(s,4000);E.useGear(s,s.bag.find(k=>k!==key));E.activity(s,undefined,8000);
 assert.equal(E.stats(s).puzzles.unfinished,1);
 E.openPuzzle(s,9000);E.useGear(s,key);E.activity(s,undefined,12000);
 solve(s,true,14000);E.finish(s,'manual',15000);
 const st=E.stats(s);
 assert.deepEqual(st.puzzles,{offered:1,opened:1,skipped:0,solved:1,unfinished:0,misses:1});
 assert.equal(st.timeline.times.puzzle,7000);
 assert.equal(st.timeline.times.math,8000);
 assert.equal(s.attempts.at(-1).elapsedMs,4000);
});
test('quick arithmetic skips puzzles without extra submissions or a timer',()=>{
 for(const puzzles of [0,1]){
  const s=E.create(cfg({players:1,puzzles}),3,0);
  for(let i=1;i<=20;i++)solve(s,true,i*1000);
  E.finish(s,'manual',21000);
  const st=E.stats(s);
  assert.equal(st.puzzles.offered,puzzles?3:0);
  assert.equal(st.puzzles.skipped,st.puzzles.offered);
  assert.equal(st.timeline.times.puzzle,0);
  assert.equal(st.first,20);
 }
});
test('adaptive tasks favor more demanding tables but respect grade and mode',()=>{
 for(const type of ['mul','div']){
  const scores=[0,0];
  for(const adaptive of [0,1])for(let seed=1;seed<=15;seed++){
   const s=E.create(cfg({grade:3,players:1,weights:mix({[type]:100}),adaptive}),seed,0);
   for(let i=1;i<=20;i++){
    const t=E.node(s).task;
    assert.equal(t.kind,type+'-small');assert(t.answer<=100);
    scores[adaptive]+=E.rewardLevel(t);solve(s,true,i*1000);
   }
  }
  assert(scores[1]>scores[0]);
 }
 const s=E.create(cfg({players:1,adaptive:1,weights:mix({add:100}),duration:5}),5,0);
 for(let i=1;i<=2;i++){
  solve(s,false,i*1000);E.back(s,1,i*1000+100);solve(s,true,i*1000+200);
 }
 solve(s,true,150000);
 assert.equal(E.node(s).task.level,2);
});
test('analysis names missing place values and offsets without asserting a cause',()=>{
 for(const [task,value,expected,label] of [['85 + 53',88,138,'Möglicherweise 50 ausgelassen'],['169 + 31',210,200,'Um 10 zu hoch'],['549 + 518',1167,1067,'Um 100 zu hoch']]){
  assert.equal(E.possibleCause({task,value,expected,type:'add'}).label,label);
 }
});
test('wizard stores numeric options and keeps direct arithmetic ready',()=>{
 const ui=playUI(null);
 ui.click('next');ui.click('next');
 for(const [name,value] of [['correctionMinutes',2],['puzzles',0],['adaptive',1]]){
  assert(ui.elements.app.innerHTML.includes('data-config="'+name+'"'));
  ui.change(name,String(value));
 }
 ui.click('start');
 const s=ui.read();
 assert.equal(s.config.correctionMinutes,2);
 assert.equal(s.config.puzzles,0);
 assert.equal(s.config.adaptive,1);
 assert.equal(ui.focused(),'result');
});
test('puzzle can be opened and left without choosing gear or losing the draft',()=>{
 const s=E.create(cfg({players:1}),11,Date.now()-4000);
 for(let i=1;i<=3;i++)solve(s,true,s.startedAt+i*1000);
 const ui=playUI(s);
 ui.get('result').value='123';ui.click('puzzle');ui.click('close');
 assert.equal(ui.get('result').value,'123');
 ui.get('result').value=String(E.node(s).task.answer);
 ui.submit();ui.click('finish');ui.click('copy');
 assert.match(ui.report(),/Angeboten: 1 · Geöffnet: 1 · Gelöst: 0 · Übersprungen: 1/);
 assert.equal(ui.read().attempts.length,4);
});
