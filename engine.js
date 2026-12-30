/* mathLabyrinth: deterministic session model, independent of DOM and network. */
(function(root){
'use strict';
const MathSteps=typeof module!=='undefined'&&module.exports?require('./math.js'):root.MazeMath;
const TYPES=['mul','add','sub','pow','div','mix'];
const LABEL={mul:'Multiplikation',add:'Addition',sub:'Subtraktion',pow:'Potenzen',div:'Division',mix:'Klammerrechnung'};
const SCENES=[['Nebelgarten',0],['Alter Brunnen',1],['Holzbrücke',2],['Burggarten',3],['Rosenhof',0],['Glockenturm',3],['Silberbach',2],['Sternenbrunnen',1],['Efeubogen',0],['Schlosshof',3],['Lindenweg',0],['Mondbrücke',2],['Blumenbogen',0],['Kristallbrunnen',1],['Sonnenpforte',3]];
const SIDE=[['Kieselpfad',0],['Moosgarten',0],['Steinbogen',3],['Kleiner Teich',1],['Farnbrücke',2],['Efeuhof',3],['Nebelpfad',0]];
const PRESETS={3:{mul:40,add:25,sub:25,pow:0,div:10,mix:0},4:{mul:35,add:25,sub:20,pow:0,div:20,mix:0},5:{mul:40,add:15,sub:15,pow:20,div:0,mix:10}};
const DEAD_ENDS={
 easy:{label:'Leicht',min:0,max:1},
 medium:{label:'Mittel',min:0,max:2},
 hard:{label:'Schwer',min:1,max:2},
 veryHard:{label:'Sehr schwer',min:0,max:3}
};
const DEFAULT={grade:5,weights:{...PRESETS[5]},addDigits:3,subDigits:2,mulMode:'both',divMode:'small',divRest:'none',jokers:3,players:2,playerShare:50,duration:40,deadEndLength:'medium',avatars:['🐼','🧙']};
function deadEndRange(key=DEFAULT.deadEndLength){
 if(Object.prototype.hasOwnProperty.call(DEAD_ENDS,key)&&typeof key==='string')return DEAD_ENDS[key];
 // Previously saved rounds keep their original distances.
 if(key===0)return {min:1,max:3};
 if(Number.isInteger(key)&&key>=1&&key<=5)return {min:key,max:key};
 throw Error('Bitte wählt eine Stufe für die Aufgaben bis zur Mauer.');
}
function typesFor(grade){
 return grade===5?TYPES.slice():['mul','add','sub','div'];
}
function gradeWeights(grade,weights){
 const allowed=typesFor(grade);
 return Object.fromEntries(TYPES.map(k=>[k,allowed.includes(k)?weights[k]:0]));
}
const totalWeight=weights=>TYPES.reduce((sum,k)=>sum+weights[k],0);
// Only round the display. Distribute spare tenths to the largest remainders.
function percentages(weights){
 const total=totalWeight(weights);
 if(!total)return null;
 const units=Object.fromEntries(TYPES.map(k=>[k,Math.floor(1000*weights[k]/total)]));
 const remainder=k=>(1000*weights[k])%total;
 const order=TYPES.slice().sort((a,b)=>remainder(b)-remainder(a));
 const spare=1000-totalWeight(units);
 for(let i=0;i<spare;i++)units[order[i]]++;
 return Object.fromEntries(TYPES.map(k=>[k,units[k]/10]));
}
function compatibleWeights(grade,weights){
 const filtered=gradeWeights(grade,weights);
 return totalWeight(filtered)?filtered:{...PRESETS[grade]};
}
function applyGrade(c){
 if(c.grade===3){c.mulMode=c.divMode='small';c.divRest='none';}
 return c;
}
function validate(c){
 if(!c||![3,4,5].includes(c.grade)) throw Error('Bitte eine Klassenstufe wählen.');
 if(!c.weights||typesFor(c.grade).some(k=>!Number.isInteger(c.weights[k])||c.weights[k]<0||c.weights[k]>100))throw Error('Wählt Werte von 0 bis 100.');
 if(!totalWeight(gradeWeights(c.grade,c.weights)))throw Error('Wählt mindestens eine Rechenart.');
 if(!['none','with'].includes(c.divRest??'none')||![2,3].includes(c.addDigits)||![2,3].includes(c.subDigits)||!['small','large','both'].includes(c.mulMode)||!['small','large','both'].includes(c.divMode))throw Error('Bitte gültige Zahlenbereiche wählen.');
 if(!Number.isInteger(c.jokers)||c.jokers<0||c.jokers>3||![1,2].includes(c.players)||!Number.isInteger(c.duration)||c.duration<5||c.duration>40)throw Error('Bitte gültige Spieleinstellungen wählen.');
 const share=c.playerShare??DEFAULT.playerShare;
 if(!Number.isInteger(share)||share<0||share>100)throw Error('Bitte wählt eine Aufteilung zwischen 0 und 100 %.');
 deadEndRange(c.deadEndLength);
 return true;
}
function rnd(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function int(r,a,b){return a+Math.floor(r()*(b-a+1));}
function shuffle(r,arr){for(let i=arr.length-1;i>0;i--){let j=int(r,0,i);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
// Keep the original ratios even when they do not add up to 100.
function schedule(weights,r,offset=0){
 const total=totalWeight(weights);
 const counts=Object.fromEntries(TYPES.map(k=>[k,0]));
 const active=shuffle(r,TYPES.slice()).filter(k=>weights[k]>0);
 let n=0;
 function next(){
  n++;
  const debt=k=>n*weights[k]-counts[k]*total;
  const best=active.reduce((a,b)=>debt(b)>debt(a)?b:a);
  counts[best]++;
  return best;
 }
 for(let i=0;i<offset%total;i++)next();
 return next;
}
function task(type,level,c,r){
 if(!typesFor(c.grade).includes(type))throw Error('Diese Rechenart ist für die gewählte Klasse nicht verfügbar.');
 const l=Math.max(1,Math.min(5,level));let a,b,q,answer,hint,remainder,work=false,kind=type;
 const small=mode=>c.grade===3||mode==='small'||(mode==='both'&&r()<.75);
 switch(type){
 case 'add':{const max=10**c.addDigits-1,lim=Math.min(max,[0,39,99,199,499,999][l]);a=int(r,10,c.grade===3?Math.min(lim,995):lim);b=int(r,5,c.grade===3?Math.min(lim,1000-a):lim);q=`${a} + ${b}`;answer=a+b;hint='Zerlege die zweite Zahl in Hunderter, Zehner und Einer. Addiere sie nacheinander.';work=c.addDigits===3&&a>=100&&b>=100&&l>=4;break;}
 case 'sub':{const max=10**c.subDigits-1,lim=Math.min(max,[0,39,69,99,399,999][l]);a=int(r,12,lim);b=int(r,3,a);q=`${a} − ${b}`;answer=a-b;hint='Zerlege die zweite Zahl in Stellenwerte. Ziehe zuerst die größeren Stellen ab.';work=a>=100&&b>=100&&l>=4;break;}
 case 'mul':{const useSmall=small(c.mulMode);if(useSmall){a=int(r,l>=3?6:2,l>=3?9:Math.min(9,l+5));b=int(r,2,10);kind='mul-small';hint='Du kannst eine bekannte Einmaleinsaufgabe benutzen und dann die passende Anzahl ergänzen.';}else{const lim=c.grade===4?99:l>=4?399:99;a=int(r,11,lim);b=int(r,2,c.grade===4?19:l>=3?29:12);kind='mul-large';hint='Zerlege einen Faktor in Zehner und Einer. Addiere die Teilprodukte.';work=true;}q=`${a} × ${b}`;answer=a*b;break;}
 case 'div':{
  const useSmall=small(c.divMode),withRest=c.grade!==3&&c.divRest==='with';
  const limit=useSmall?100:999;
  b=int(r,2,useSmall||c.grade===4?10:Math.min(25,5+l*4));
  const maximum=Math.floor((limit-(withRest?1:0))/b);
  answer=int(r,useSmall?2:11,Math.min(useSmall?10:99,maximum));
  if(withRest)remainder=int(r,1,Math.min(b-1,limit-b*answer));
  kind=useSmall?'div-small':'div-large';work=!useSmall;
  a=b*answer+(remainder??0);q=`${a} : ${b}`;
  hint=withRest?'Suche das größte Vielfache des Teilers, das noch passt. Was bleibt übrig?':'Suche die fehlende Zahl in der passenden Malaufgabe: Teiler × gesuchte Zahl = Ausgangszahl.';
  break;
 }
 case 'pow':{const choices=l<=2?[[2,2],[3,2],[4,2],[2,3],[2,4]]:l===3?[[2,5],[3,3],[5,2],[6,2],[4,3]]:[[2,5],[3,4],[4,4],[5,3],[6,3],[7,3],[9,2]];[a,b]=choices[int(r,0,choices.length-1)];q=`${a}^${b}`;answer=a**b;hint='Die Hochzahl sagt, wie oft die Basis als Faktor vorkommt. Schreibe die Faktoren hintereinander.';work=b>=3&&l>=3;break;}
 case 'mix':{a=int(r,2,l<=2?4:6);b=int(r,2,l<=2?3:4);const x=int(r,2,l+5),y=int(r,2,l+4);if(l<=2){q=`(${x} + ${a}^${b}) × ${y}`;answer=(x+a**b)*y;}else{const z=int(r,2,Math.min(60,(x+a**b)*y));q=`(${x} + ${a}^${b}) × ${y} − ${z}`;answer=(x+a**b)*y-z;}hint='Rechne zuerst die Potenz in der Klammer, dann die Klammer und danach die übrigen Rechenarten.';work=true;break;}
 default:throw Error('Unbekannte Aufgabe');
 }
 return {type,kind,q,answer,hint,work,level:l,...(remainder?{remainder}:{})};
}
// Two distinct corridors per fork. Any of the three headings can be
// assigned to either outcome, so a direction never gives a verdict.
function directions(r){
 const names=['links','geradeaus','rechts'];
 const pair=int(r,0,5),first=pair%3;
 return {correctDir:names[first],wrongDir:names[(first+1+Math.floor(pair/3))%3]};
}
// Plan the next stretch from the round seed. Previously explored edges never move.
function build(c,seed,start=0,defer=false){
 validate(c);
 const weights=gradeWeights(c.grade,c.weights);
 const r=rnd(seed+start*8191),nodes={},length=20;
 const mainNext=schedule(weights,rnd(seed),start),branchNext=schedule(weights,r);
 const {min,max}=deadEndRange(c.deadEndLength);
 let serial=start*32;
 function make(id,level,type,scene,yes,no){
  nodes[id]={id,title:scene[0],art:scene[1],task:task(type,level,c,r),yes,no,...directions(r)};
 }
 function sideBranch(id,remaining,level){
  if(!remaining){nodes[id]={id,title:'Steinmauer',art:4,wall:true};return;}
  const scene=SIDE[(serial++)%SIDE.length];
  make(id,level,branchNext(),[scene[0],scene[1]],id+'a',id+'b');
  sideBranch(id+'a',remaining-1,Math.max(1,level-1));
  sideBranch(id+'b',remaining-1,Math.max(1,level-1));
 }
 nodes.exit={id:'exit',title:'Der Ausgang',art:5,exit:true};
 for(let i=start;i<start+length;i++){
  const scene=SCENES[i%SCENES.length];
  make('m'+i,1,mainNext(),scene,'m'+(i+1),'b'+i);
  const depth=min===max?min:int(r,min,max);
  if(defer)nodes['m'+i].depth=depth;
  else sideBranch('b'+i,depth,1);
 }
 return {seed,nodes,length};
}
// In live sessions only expand the branch that was actually entered.
function enterBranch(s,n,id){
 const depth=n.depth;
 if(depth===0){
  s.nodes[id]={id,title:'Steinmauer',art:4,wall:true};
  return;
 }
 const r=rnd(s.seed+s.visited.length*3571);
 const count=s.visited.filter(key=>key.startsWith('b')&&s.nodes[key].task).length;
 const choose=schedule(s.config.weights,rnd(s.seed+991),count);
 s.nodes[id]={id,task:{type:choose()},depth:depth-1,yes:id+'a',no:id+'b',...directions(r)};
 if(depth===1)for(const child of [id+'a',id+'b']){
  s.nodes[child]={id:child,title:'Steinmauer',art:4,wall:true};
 }
}
function deadline(s){return s.startedAt+s.config.duration*60000;}
function exitWindow(s){
 // Estimate one typical turn, capped at 10% of the round and 90 seconds.
 const recent=s.attempts.slice(-6);
 const times=recent.map((a,i)=>a.at-(i?recent[i-1].at:s.startedAt));
 if(s.attempts.length>6)times.shift();
 times.sort((a,b)=>a-b);
 const typical=times.length?times[Math.floor(times.length/2)]:30000;
 return Math.min(90000,s.config.duration*6000,Math.max(12000,typical*1.25));
}
function prepareNext(s,n,next,now){
 if(s.visited.includes(next))return;
 if(!s.nodes[next]&&next.startsWith('b'))enterBranch(s,n,next);
 if(!s.nodes[next]){
  const block=build(s.config,s.seed,s.length,true);
  Object.assign(s.nodes,block.nodes);
  s.length+=block.length;
 }
 const dest=s.nodes[next];
 if(!dest.task)return;
 const elapsed=Math.max(0,now-s.startedAt);
 const level=next.startsWith('m')?Math.min(5,1+Math.floor(5*elapsed/(s.config.duration*60000))):Math.max(1,n.task.level-1);
 dest.task=task(availableType(s,dest),level,s.config,rnd(s.seed+Math.imul(s.visited.length,7919)));
 // Both paths share the same places so the scenery cannot reveal a mistake.
 const scenes=SCENES.concat(SIDE).filter(([title])=>title!==n.title.split(' · ')[0]);
 const scene=scenes[int(rnd(s.seed+s.visited.length*104729),0,scenes.length-1)];
 dest.title=scene[0];dest.art=scene[1];
 const count=s.visited.filter(id=>s.nodes[id].title.split(' · ')[0]===dest.title).length;
 if(count)dest.title+=' · '+(count+1);
}
// Unseen stations in older saves may still have the previous grade's mix.
function availableType(s,n){
 if(s.config.weights[n.task.type]>0&&typesFor(s.config.grade).includes(n.task.type))return n.task.type;
 const main=n.id.startsWith('m');
 const index=main?Number(n.id.slice(1)):s.visited.filter(id=>id.startsWith('b')).length;
 return schedule(s.config.weights,rnd(s.seed+(main?0:991)),index)();
}
const rangeKeys=['addDigits','subDigits','mulMode','divMode','divRest','grade'];
function canReplace(s){
 const n=node(s);
 return !s.finalTaskId&&!!n.task&&!s.attempts.some(a=>a.id===n.id)&&!s.helps.some(h=>h.id===n.id||h.target===n.id);
}
function changeRange(s,settings,replaceCurrent=false){
 if(s.endedAt!==null)throw Error('Diese Runde ist beendet.');
 if(s.finalTaskId)throw Error('Die letzte Aufgabe bleibt erhalten.');
 const c={...s.config};
 for(const k of rangeKeys)if(settings[k]!==undefined)c[k]=settings[k];
 applyGrade(c);
 c.weights=compatibleWeights(c.grade,c.weights);
 validate(c);
 const n=node(s);
 const replace=replaceCurrent&&canReplace(s);
 const mixChanged=TYPES.some(k=>s.config.weights[k]!==c.weights[k]);
 s.config=c;
 if(mixChanged){
  const next=schedule(c.weights,rnd(s.seed));
  const visited=new Set(s.visited);
  for(let i=0;i<s.length;i++){
   const id='m'+i,type=next();
   if(!visited.has(id)&&s.nodes[id]?.task)s.nodes[id].task=task(type,1,c,rnd(s.seed+i*7919));
  }
 }
 if(replace)n.task=task(availableType(s,n),n.task.level,c,rnd(s.seed+Math.imul(s.visited.length,7919)));
 return !!replace;
}
function create(config,seed=Date.now(),now=Date.now()){let c=JSON.parse(JSON.stringify(config));validate(c);applyGrade(c);c.weights=gradeWeights(c.grade,c.weights);let b=build(c,seed,0,true);return {version:1,config:c,...b,path:['m0'],visited:['m0'],edges:[],assigned:{m0:scheduledPlayer(c,0)},attempts:[],helps:[],jokers:c.jokers,returns:0,returnSteps:0,walls:[],startedAt:now,endedAt:null,reason:null,lastDirection:null};}
function node(s){return s.nodes[s.path.at(-1)];}
// Round the cumulative target, so short runs stay within half a task of
// the requested share. Retries and voluntary swaps never consume a turn.
function scheduledPlayer(config,index){
 if(config.players===1)return 0;
 const share=config.playerShare??DEFAULT.playerShare;
 return Math.round((index+1)*share/100)>Math.round(index*share/100)?0:1;
}
function assign(s,id){
 if(!s.nodes[id].task||id in s.assigned)return;
 s.assigned[id]=scheduledPlayer(s.config,Object.keys(s.assigned).length);
}
function remaining(s,now=Date.now()){return Math.max(0,Math.ceil((s.config.duration*60000-( (s.endedAt??now)-s.startedAt))/1000));}
function finish(s,reason,now=Date.now()){
 if(s.endedAt===null){
  // Count the time actually spent finishing a task. A delayed clock tick
  // at a wall, on the other hand, should not add idle time to the report.
  s.endedAt=s.finalTaskId?now:Math.min(now,deadline(s));
  s.reason=now>=deadline(s)||s.finalTaskId?'time':reason;
 }
 return s;
}
function checkTime(s,now=Date.now()){
 if(s.endedAt!==null||s.finalTaskId||now<deadline(s))return s;
 const n=node(s);
 if(n.task&&!exploredEnds(s).has(n.id))s.finalTaskId=n.id;
 else finish(s,'time',now);
 return s;
}
function answer(s,value,player,work='',now=Date.now(),rest){
 checkTime(s,now);let n=node(s);if(s.endedAt!==null||!n.task||exploredEnds(s).has(n.id))throw Error('An diesem Ort gibt es keine offene Aufgabe.');
 const whole=v=>/^\d+$/.test(String(v).trim())&&Number.isSafeInteger(Number(v));
 if(!whole(value))throw Error('Bitte eine ganze Zahl eingeben.');
 const withRest=n.task.remainder!==undefined;
 if(withRest&&!whole(rest))throw Error('Tragt auch den Rest ein.');
 const assigned=s.assigned[n.id];if(!Number.isInteger(player)||player<0||player>=s.config.players)throw Error('Ungültiger Spieler.');
 const result=Number(value),workCheck=MathSteps.reviewWork(n.task,work,result,withRest?Number(rest):undefined);
 const entered=withRest?`${result} Rest ${Number(rest)}`:result;
 const expected=withRest?`${n.task.answer} Rest ${n.task.remainder}`:n.task.answer;
 const ok=entered===expected;
 const attempt={id:n.id,title:n.title,task:n.task.q,type:n.task.type,kind:n.task.kind,expected,value:entered,ok,workCheck,assigned,player,work:String(work).trim()?String(work):'',at:now,helped:s.helps.some(h=>h.id===n.id||h.target===n.id)};
 // The last submission is graded normally, without opening another location.
 if(s.finalTaskId){
  s.attempts.push(attempt);
  return finish(s,'time',now);
 }
 const hasOpenMistake=ok&&!!openMistake(s);
 let next=ok?n.yes:n.no;
 // Keep previously explored forks from older saves exactly as travelled.
 if(!n.wrongDir){
  if(s.edges.some(e=>e.from===n.id))n.wrongDir=n.correctDir==='links'?'rechts':'links';
  else Object.assign(n,directions(rnd(s.seed+s.visited.indexOf(n.id)*3571)));
 }
 const dir=ok?n.correctDir:n.wrongDir;
 // Older local saves have a fixed exit. Extend that route until the clock allows a win.
 if(ok&&next==='exit'&&(hasOpenMistake||deadline(s)-now>exitWindow(s)))n.yes=next='m'+s.length;
 if(ok&&!hasOpenMistake&&n.id.startsWith('m')&&!s.visited.includes(next)&&deadline(s)-now<=exitWindow(s)){
   next='exit';n.yes=next;
  }
 prepareNext(s,n,next,now);
 s.attempts.push(attempt);
 s.path.push(next);if(!s.visited.includes(next))s.visited.push(next);if(!s.edges.some(e=>e.from===n.id&&e.to===next))s.edges.push({from:n.id,to:next,dir});assign(s,next);s.lastDirection=dir;
 if(node(s).wall)s.walls.push(next);if(node(s).exit)finish(s,'exit',now);return s;
}
function back(s,steps=1){if(s.endedAt!==null||s.finalTaskId)return s;let n=Math.min(Math.max(0,Math.trunc(steps)),s.path.length-1);if(n){s.path.splice(-n);s.returns++;s.returnSteps+=n;s.lastDirection=null;}return s;}
function jump(s,id){let i=s.path.lastIndexOf(id);if(i<0)throw Error('Dieser Ort liegt nicht auf eurem aktuellen Weg.');return back(s,s.path.length-1-i);}
// These helpers use only the travelled path and the player's own journal.
// Never use the correct answer or unvisited exits to suggest where to return.
function journal(s){
 const byId=new Map();
 for(const a of s.attempts){
  if(!byId.has(a.id))byId.set(a.id,{id:a.id,title:a.title,task:a.task,visits:[]});
  byId.get(a.id).visits.push({player:a.player,value:a.value,work:a.work});
 }
 const route=[],archive=[];
 for(const [index,id] of s.path.entries()){
  const entry=byId.get(id);
  if(entry)route.push({...entry,steps:s.path.length-1-index});
 }
 for(const entry of byId.values())if(!s.path.includes(entry.id))archive.push(entry);
 return {route,archive};
}
function returnOptions(s,limit=2){
 return journal(s).route.filter(a=>a.steps>0 && a.steps<=limit).reverse();
}
function knownWall(s){
 return !!node(s).wall && s.walls.filter(id=>id===node(s).id).length>1;
}
// Collapse a fork only after BOTH paths have actually been explored to walls.
// A single visited wall never gives information about the other exit.
function exploredEnds(s){
 const ends=new Set(s.walls);
 const children=new Map();
 for(const e of s.edges){
  if(!children.has(e.from))children.set(e.from,new Set());
  children.get(e.from).add(e.to);
 }
 for(const id of s.visited.slice().reverse()){
  const next=children.get(id);
  if(next?.size===2 && [...next].every(child=>ends.has(child)))ends.add(id);
 }
 return ends;
}
// A place only counts after leaving it. Ignore retries that have been
// superseded, abandoned branches and the task currently being edited.
function openMistake(s){
 const latest=new Map();
 for(const a of s.attempts)latest.set(a.id,a);
 for(const id of s.path.slice(0,-1)){
  const a=latest.get(id);
  if(a&&!a.ok)return a;
 }
 return null;
}
function detour(s){
 const a=openMistake(s);
 if(!a)return null;
 return {id:a.id,title:a.title,task:a.task,value:a.value,work:a.work};
}
// Re-evaluate only unrecognized notes from earlier saves. Leave both the
// travelled route and the original submission unchanged.
function refreshWorkChecks(s){
 for(const a of s.attempts){
  if(a.workCheck?.issue!=='format'||!a.work)continue;
  const task=s.nodes[a.id]?.task;
  if(!task||task.q!==a.task)continue;
  const [value,rest]=String(a.value).split(' Rest ').map(Number);
  a.workCheck=MathSteps.reviewWork(task,a.work,value,rest);
 }
}
// A free replay belongs to the task the hint was about. Different walls
// can point to the same turn, but math steps and directions are separate.
function helpStatus(s,mode='math'){
 const n=node(s),wall=n.wall||exploredEnds(s).has(n.id);
 const type=wall?'detour':mode==='math'?'math':'orientation';
 const target=wall?openMistake(s)?.id:n.id;
 const unlocked=!!target&&s.helps.some(h=>h.mode===type&&(h.target??h.id)===target);
 const available=s.endedAt===null&&!!target&&(unlocked||s.jokers>0);
 return {type,target,unlocked,available};
}
function help(s,mode='math',now=Date.now()){
 const {type,target,unlocked,available}=helpStatus(s,mode);
 if(!available)throw Error('Kein Joker verfügbar.');
 const n=node(s);
 let result;
 if(type==='detour'){
  result={type,...detour(s)};
 }else if(type==='math'){
  result={type,lines:MathSteps.steps(n.task)};
 }else{
  result={type,lines:['Öffne das Wegbuch und prüfe die letzten Abzweigungen.']};
 }
 if(!unlocked){
  s.jokers--;
  s.helps.push({id:n.id,mode:type,at:now,target});
 }
 return result;
}
// Old saves may have taken a detour for work alone. Keep the route intact,
// but grade the numeric answers consistently in all summaries.
function isCorrect(a){return a.value===a.expected;}
function stats(s){let first=new Map(),corrected=new Set();for(let a of s.attempts){if(!first.has(a.id))first.set(a.id,a);else if(!isCorrect(first.get(a.id))&&isCorrect(a))corrected.add(a.id);}let per=[0,1].slice(0,s.config.players).map(p=>{let attempts=s.attempts.filter(a=>a.player===p),fst=[...first.values()].filter(a=>a.player===p);return {player:p,total:attempts.length,right:attempts.filter(isCorrect).length,first:fst.length,firstRight:fst.filter(isCorrect).length};});return {attempts:s.attempts.length,right:s.attempts.filter(isCorrect).length,first:first.size,firstRight:[...first.values()].filter(isCorrect).length,corrected:corrected.size,per,walls:s.walls.length,uniqueWalls:new Set(s.walls).size,returns:s.returns,returnSteps:s.returnSteps,jokers:s.config.jokers-s.jokers,takeovers:s.attempts.filter(a=>a.assigned!==a.player).length,seconds:Math.max(0,Math.floor(((s.endedAt??Date.now())-s.startedAt)/1000))};}
const api={applyGrade,typesFor,gradeWeights,compatibleWeights,percentages,TYPES,LABEL,PRESETS,DEFAULT,DEAD_ENDS,deadEndRange,validate,rnd,task,build,create,node,remaining,finish,checkTime,answer,back,jump,journal,returnOptions,knownWall,exploredEnds,refreshWorkChecks,helpStatus,help,stats,isCorrect,exitWindow,changeRange,canReplace,openMistake,detour}; if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
