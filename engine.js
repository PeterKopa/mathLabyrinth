/* mathLabyrinth: deterministic session model, independent of DOM and network. */
(function(root){
'use strict';
const TYPES=['mul','add','sub','pow','div','mix'];
const LABEL={mul:'Multiplikation',add:'Addition',sub:'Subtraktion',pow:'Potenzen',div:'Division',mix:'Klammerrechnung'};
const SCENES=[['Nebelgarten',0],['Alter Brunnen',1],['Holzbrücke',2],['Burggarten',3],['Rosenhof',0],['Glockenturm',3],['Silberbach',2],['Sternenbrunnen',1],['Efeubogen',0],['Schlosshof',3],['Lindenweg',0],['Mondbrücke',2],['Blumenbogen',0],['Kristallbrunnen',1],['Sonnenpforte',3]];
const SIDE=[['Kieselpfad',0],['Moosgarten',0],['Steinbogen',3],['Kleiner Teich',1],['Farnbrücke',2],['Efeuhof',3],['Nebelpfad',0]];
const PRESETS={3:{mul:40,add:25,sub:25,pow:0,div:10,mix:0},4:{mul:35,add:25,sub:20,pow:0,div:20,mix:0},5:{mul:40,add:15,sub:15,pow:20,div:0,mix:10}};
const DEFAULT={grade:5,weights:{...PRESETS[5]},addDigits:3,subDigits:2,mulMode:'both',divMode:'small',jokers:3,players:2,duration:40,avatars:['🐼','🧙']};
function validate(c){
 if(!c||![3,4,5].includes(c.grade)) throw Error('Bitte eine Klassenstufe wählen.');
 if(!c.weights||TYPES.some(k=>!Number.isInteger(c.weights[k])||c.weights[k]<0||c.weights[k]>100)||TYPES.reduce((s,k)=>s+c.weights[k],0)!==100)throw Error('Die Aufgabenanteile müssen zusammen genau 100 % ergeben.');
 if(![2,3].includes(c.addDigits)||![2,3].includes(c.subDigits)||!['small','large','both'].includes(c.mulMode)||!['small','large','both'].includes(c.divMode))throw Error('Bitte gültige Zahlenbereiche wählen.');
 if(!Number.isInteger(c.jokers)||c.jokers<0||c.jokers>3||![1,2].includes(c.players)||!Number.isInteger(c.duration)||c.duration<5||c.duration>40)throw Error('Bitte gültige Spieleinstellungen wählen.');
 return true;
}
function rnd(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function int(r,a,b){return a+Math.floor(r()*(b-a+1));}
function shuffle(r,arr){for(let i=arr.length-1;i>0;i--){let j=int(r,0,i);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
// Weighted blocks preserve the requested mix over each 100 generated new tasks.
// A smooth weighted scheduler also keeps short rounds approximately balanced.
function schedule(weights,r){let counts=Object.fromEntries(TYPES.map(k=>[k,0])),n=0;let ties=shuffle(r,TYPES.slice());return ()=>{n++;let best=ties.filter(k=>weights[k]>0).sort((a,b)=>(n*weights[b]/100-counts[b])-(n*weights[a]/100-counts[a]))[0];counts[best]++;return best;};}
function task(type,level,c,r){
 const l=Math.max(1,Math.min(5,level));let a,b,q,answer,hint,work=false,kind=type;
 const small=mode=>mode==='small'||(mode==='both'&&r()<(c.grade===3?.85:c.grade===4?.75:.75));
 switch(type){
 case 'add':{const max=10**c.addDigits-1,lim=Math.min(max,[0,39,99,199,499,999][l]);a=int(r,10,lim);b=int(r,5,Math.min(lim,max));q=`${a} + ${b}`;answer=a+b;hint='Zerlege die zweite Zahl in Hunderter, Zehner und Einer. Addiere sie nacheinander.';work=c.addDigits===3&&a>=100&&b>=100&&l>=4;break;}
 case 'sub':{const max=10**c.subDigits-1,lim=Math.min(max,[0,39,69,99,399,999][l]);a=int(r,12,lim);b=int(r,3,a);q=`${a} − ${b}`;answer=a-b;hint='Zerlege die zweite Zahl in Stellenwerte. Ziehe zuerst die größeren Stellen ab.';work=a>=100&&b>=100&&l>=4;break;}
 case 'mul':{const useSmall=small(c.mulMode);if(useSmall){a=int(r,l>=3?6:2,l>=3?9:Math.min(9,l+5));b=int(r,2,10);kind='mul-small';hint='Du kannst eine bekannte Einmaleinsaufgabe benutzen und dann die passende Anzahl ergänzen.';}else{const lim=c.grade===3?39:c.grade===4?99:l>=4?399:99;a=int(r,11,lim);b=int(r,2,c.grade===3?9:c.grade===4?19:l>=3?29:12);kind='mul-large';hint='Zerlege einen Faktor in Zehner und Einer. Addiere die Teilprodukte.';work=true;}q=`${a} × ${b}`;answer=a*b;break;}
 case 'div':{const useSmall=small(c.divMode);if(useSmall){b=int(r,2,10);answer=int(r,2,10);kind='div-small';}else{b=int(r,2,c.grade===3?9:c.grade===4?15:Math.min(25,5+l*4));answer=int(r,11,Math.min(c.grade===3?39:99,Math.floor(999/b)));kind='div-large';work=true;}a=b*answer;q=`${a} : ${b}`;hint='Suche die fehlende Zahl in der passenden Malaufgabe: Teiler × gesuchte Zahl = Ausgangszahl.';break;}
 case 'pow':{const choices=l<=2?[[2,2],[3,2],[4,2],[2,3],[2,4]]:l===3?[[2,5],[3,3],[5,2],[6,2],[4,3]]:[[2,5],[3,4],[4,4],[5,3],[6,3],[7,3],[9,2]];[a,b]=choices[int(r,0,choices.length-1)];q=`${a}^${b}`;answer=a**b;hint='Die Hochzahl sagt, wie oft die Basis als Faktor vorkommt. Schreibe die Faktoren hintereinander.';work=b>=3&&l>=3;break;}
 case 'mix':{a=int(r,2,l<=2?4:6);b=int(r,2,l<=2?3:4);const x=int(r,2,l+5),y=int(r,2,l+4);if(l<=2){q=`(${x} + ${a}^${b}) × ${y}`;answer=(x+a**b)*y;}else{const z=int(r,2,Math.min(60,(x+a**b)*y));q=`(${x} + ${a}^${b}) × ${y} − ${z}`;answer=(x+a**b)*y-z;}hint='Rechne zuerst die Potenz in der Klammer, dann die Klammer und danach die übrigen Rechenarten.';work=true;break;}
 default:throw Error('Unbekannte Aufgabe');
 }
 return {type,kind,q,answer,hint,work,level:l};
}
function build(c,seed){validate(c);const r=rnd(seed),nodes={},length=Math.max(4,Math.min(24,Math.round(c.duration*.52))),mainNext=schedule(c.weights,r),branchNext=schedule(c.weights,r);let serial=0;
 function make(id,level,type,scene,yes,no){nodes[id]={id,title:scene[0],art:scene[1],task:task(type,level,c,r),yes,no,correctDir:r()<.5?'links':'rechts'};}
 function sideBranch(id,remaining,level){if(!remaining){nodes[id]={id,title:'Steinmauer',art:4,wall:true};return;}const scene=SIDE[(serial++)%SIDE.length];make(id,level,branchNext(),[`${scene[0]} ${serial}`,scene[1]],id+'a',id+'b');sideBranch(id+'a',remaining-1,Math.max(1,level-1));sideBranch(id+'b',remaining-1,Math.max(1,level-1));}
 nodes.exit={id:'exit',title:'Der Ausgang',art:5,exit:true};
 for(let i=0;i<length;i++){let level=Math.min(5,1+Math.floor(i*5/length));let scene=SCENES[i%SCENES.length],name=i<SCENES.length?scene[0]:`${scene[0]} · Nordflügel`;make(`m${i}`,level,mainNext(),[name,scene[1]],i===length-1?'exit':`m${i+1}`,`b${i}`);sideBranch(`b${i}`,int(r,1,3),Math.max(1,level-1));}
 return {seed,nodes,length};
}
function create(config,seed=Date.now(),now=Date.now()){let c=JSON.parse(JSON.stringify(config));validate(c);let b=build(c,seed);return {version:1,config:c,...b,path:['m0'],visited:['m0'],edges:[],assigned:{m0:0},attempts:[],helps:[],jokers:c.jokers,returns:0,returnSteps:0,walls:[],startedAt:now,endedAt:null,reason:null,lastDirection:null};}
function node(s){return s.nodes[s.path.at(-1)];}
function assign(s,id){if(!s.nodes[id].task||id in s.assigned)return;let i=Object.keys(s.assigned).length;s.assigned[id]=s.config.players===2&&i%4===3?1:0;}
function remaining(s,now=Date.now()){return Math.max(0,Math.ceil((s.config.duration*60000-( (s.endedAt??now)-s.startedAt))/1000));}
function finish(s,reason,now=Date.now()){if(s.endedAt===null){s.endedAt=now;s.reason=reason;}return s;}
function checkTime(s,now=Date.now()){if(s.endedAt===null&&remaining(s,now)===0)finish(s,'time',now);return s;}
function answer(s,value,player,work='',now=Date.now()){
 checkTime(s,now);let n=node(s);if(s.endedAt!==null||!n.task||exploredEnds(s).has(n.id))throw Error('An diesem Ort gibt es keine offene Aufgabe.');
 if(!/^\d+$/.test(String(value).trim())||!Number.isSafeInteger(Number(value)))throw Error('Bitte eine ganze Zahl eingeben.');
 if(n.task.work&&!String(work).trim())throw Error('Bitte notiere auch deinen Rechenweg.');
 let assigned=s.assigned[n.id];if(player!==assigned&&!(s.config.players===2&&assigned===1&&player===0))throw Error('Ungültiger Spieler.');
 let result=Number(value),ok=result===n.task.answer,next=ok?n.yes:n.no,dir=ok?n.correctDir:(n.correctDir==='links'?'rechts':'links');
 s.attempts.push({id:n.id,title:n.title,task:n.task.q,type:n.task.type,kind:n.task.kind,expected:n.task.answer,value:result,ok,assigned,player,work:String(work).trim(),at:now,helped:s.helps.some(h=>h.id===n.id)});
 s.path.push(next);if(!s.visited.includes(next))s.visited.push(next);if(!s.edges.some(e=>e.from===n.id&&e.to===next))s.edges.push({from:n.id,to:next,dir});assign(s,next);s.lastDirection=dir;
 if(node(s).wall)s.walls.push(next);if(node(s).exit)finish(s,'exit',now);return s;
}
function back(s,steps=1){if(s.endedAt!==null)return s;let n=Math.min(Math.max(0,Math.trunc(steps)),s.path.length-1);if(n){s.path.splice(-n);s.returns++;s.returnSteps+=n;s.lastDirection=null;}return s;}
function jump(s,id){let i=s.path.lastIndexOf(id);if(i<0)throw Error('Dieser Ort liegt nicht auf eurem aktuellen Weg.');return back(s,s.path.length-1-i);}
// These helpers use only the travelled path and the player's own journal.
// Never use the correct answer or unvisited exits to suggest where to return.
function journal(s){
 const byId=new Map();
 for(const a of s.attempts){
  if(!byId.has(a.id))byId.set(a.id,{id:a.id,title:a.title,task:a.task,visits:[]});
  byId.get(a.id).visits.push({player:a.player,value:a.value});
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
function help(s,mode='math'){if(s.endedAt!==null||s.jokers<=0)throw Error('Kein Joker verfügbar.');let n=node(s),msg;if(mode==='math'&&n.task)msg=n.task.hint;else msg='Schaut ins Rechentagebuch und prüft mehrere der letzten Entscheidungen. Ihr könnt jederzeit zurückgehen.';s.jokers--;s.helps.push({id:n.id,mode,at:Date.now()});return msg;}
function stats(s){let first=new Map(),corrected=new Set();for(let a of s.attempts){if(!first.has(a.id))first.set(a.id,a);else if(!first.get(a.id).ok&&a.ok)corrected.add(a.id);}let per=[0,1].slice(0,s.config.players).map(p=>{let attempts=s.attempts.filter(a=>a.player===p),fst=[...first.values()].filter(a=>a.player===p);return {player:p,total:attempts.length,right:attempts.filter(a=>a.ok).length,first:fst.length,firstRight:fst.filter(a=>a.ok).length};});return {attempts:s.attempts.length,right:s.attempts.filter(a=>a.ok).length,first:first.size,firstRight:[...first.values()].filter(a=>a.ok).length,corrected:corrected.size,per,walls:s.walls.length,uniqueWalls:new Set(s.walls).size,returns:s.returns,returnSteps:s.returnSteps,jokers:s.config.jokers-s.jokers,takeovers:s.attempts.filter(a=>a.assigned!==a.player).length,seconds:Math.max(0,Math.floor(((s.endedAt??Date.now())-s.startedAt)/1000))};}
const api={TYPES,LABEL,PRESETS,DEFAULT,validate,rnd,task,build,create,node,remaining,finish,checkTime,answer,back,jump,journal,returnOptions,knownWall,exploredEnds,help,stats}; if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
