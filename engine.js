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
const DEFAULT={correctionMinutes:0,adaptive:0,puzzles:1,world:'mist',teamEvery:5,grade:5,weights:{...PRESETS[5]},addDigits:3,subDigits:2,mulMode:'both',divMode:'small',divRest:'none',jokers:3,players:2,playerShare:50,duration:40,deadEndLength:'medium',avatars:['🐼','🧙']};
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
 if(!Object.hasOwn(WORLDS,c.world??'mist')||![0,3,5,8].includes(c.teamEvery??0))throw Error('Bitte prüft Labyrinth und Teamaufgaben.');
 if(!c.weights||typesFor(c.grade).some(k=>!Number.isInteger(c.weights[k])||c.weights[k]<0||c.weights[k]>100))throw Error('Wählt Werte von 0 bis 100.');
 if(!totalWeight(gradeWeights(c.grade,c.weights)))throw Error('Wählt mindestens eine Rechenart.');
 if(!['none','with'].includes(c.divRest??'none')||![2,3].includes(c.addDigits)||![2,3].includes(c.subDigits)||!['small','large','both'].includes(c.mulMode)||!['small','large','both'].includes(c.divMode))throw Error('Bitte gültige Zahlenbereiche wählen.');
 if(!Number.isInteger(c.jokers)||c.jokers<0||c.jokers>3||![1,2].includes(c.players)||!Number.isInteger(c.duration)||c.duration<5||c.duration>40)throw Error('Bitte gültige Spieleinstellungen wählen.');
 if(![0,1,2].includes(c.correctionMinutes??0)||![0,1].includes(c.adaptive??0)||![0,1].includes(c.puzzles??1))throw Error('Bitte prüft die Rundenoptionen.');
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
function task(type,level,c,r,expand=false){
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
 case 'pow':{const choices=expand?[[2,2],[3,2],[4,2],[2,3],[2,4],[5,2],[6,2],[7,2],[8,2],[9,2],[10,2],[2,5],[3,3],[4,3]]:l<=2?[[2,2],[3,2],[4,2],[2,3],[2,4]]:l===3?[[2,5],[3,3],[5,2],[6,2],[4,3]]:[[2,5],[3,4],[4,4],[5,3],[6,3],[7,3],[9,2]];[a,b]=choices[int(r,0,choices.length-1)];q=`${a}^${b}`;answer=a**b;hint='Die Hochzahl sagt, wie oft die Basis als Faktor vorkommt. Schreibe die Faktoren hintereinander.';work=b>=3&&l>=3;break;}
 case 'mix':{a=int(r,2,l<=2?4:6);b=int(r,2,l<=2?3:4);const x=int(r,2,l+5),y=int(r,2,l+4);if(l<=2){q=`(${x} + ${a}^${b}) × ${y}`;answer=(x+a**b)*y;}else{const z=int(r,2,Math.min(60,(x+a**b)*y));q=`(${x} + ${a}^${b}) × ${y} − ${z}`;answer=(x+a**b)*y-z;}hint='Rechne zuerst die Potenz in der Klammer, dann die Klammer und danach die übrigen Rechenarten.';work=true;break;}
 default:throw Error('Unbekannte Aufgabe');
 }
 return {type,kind,q,answer,hint,work,grade:c.grade,level:l,...(remainder?{remainder}:{})};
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
const WORLDS={
 mist:{title:'Nebellabyrinth'},
 jungle:{title:'Dschungel',places:['Lianentor','Wasserfall','Tempelstufen','Hängebrücke','Orchideengarten','Flussschlucht'],
  story:['Zwischen den Lianen führen Stufen hinauf.','Unter der Brücke rauscht der Fluss.']},
 pyramid:{title:'Pyramide',places:['Pyramidentor','Sonnenhalle','Palmenoase','Goldene Säulen','Wüstenpfad','Spiegelkammer'],
  story:['Spuren im Sand führen zur Pyramide.','Das Licht der Sonnenscheibe wandert über die Säulen.']},
 forest:{title:'Zauberwald',places:['Baumhaus','Kristallsee','Glühwürmchenpfad','Mondbogen','Eulenbaum','Pilzlichtung'],
  story:['Glühwürmchen tanzen vor der Tür im Baum.','Im Wasser leuchten blaue Kristalle.']}
};
// Each place uses a matching scene from the offline atlas.
const extraPlaces={
 jungle:[
  'Bambushain|Der Bambus klappert im Wind.','Papageienbucht|Ein roter Ara ruft vom anderen Ufer.',
  'Jaguarpfad|Große Pfotenabdrücke führen bergauf.','Seerosensteg|Ein Frosch hüpft von Blatt zu Blatt.',
  'Smaragdtempel|Ein grüner Stein funkelt im Tor.','Kanuhafen|Ein Kanu schaukelt am Steg.',
  'Kakaogarten|Gelbe Früchte wachsen direkt am Stamm.','Regenbogenfall|Im Sprühnebel schimmert ein Regenbogen.',
  'Affenleiter|Ein Äffchen klettert die Sprossen hinauf.','Mangroveninsel|Wurzeln bilden einen Tunnel über dem Wasser.',
  'Schmetterlingsweg|Blaue Flügel flattern zwischen den Blättern.','Bananenfloß|Das Floß duftet nach reifen Bananen.',
  'Sonnentreppe|Ein Sonnenstrahl wandert über die Stufen.','Kolibribach|Ein Kolibri schwebt über dem Bach.',
  'Farnlabyrinth|Die Farne sind höher als ihr.','Schildkrötenstrand|Kleine Spuren führen ins Wasser.',
  'Trommelturm|Von oben klingt ein Trommelwirbel.','Wolkensteg|Unter dem Steg ziehen Wolken vorbei.'
 ],
 pyramid:[
  'Dünenkamm|Der Wind malt Wellen in den Sand.','Sternensaal|An der Decke funkeln goldene Sterne.',
  'Karawanenweg|Kamelspuren verraten eine alte Route.','Halle der Stimmen|Jedes Wort kommt als Echo zurück.',
  'Sphinxplatz|Eine steinerne Katze schaut zur Sonne.','Mondkammer|Ein Halbmond leuchtet auf dem Boden.',
  'Dattelgarten|Datteln hängen in dicken Büscheln.','Schreiberstube|Eine Papyrusrolle liegt auf dem Tisch.',
  'Sanduhrplatz|Feiner Sand rieselt durch das Glas.','Käfertor|Ein blauer Käfer schmückt den Torbogen.',
  'Falkentreppe|Ein Falke kreist über den Stufen.','Türkiskammer|Blaue Mosaike bilden einen Fluss.',
  'Oasenmarkt|Es duftet nach Minze und Zimt.','Lichthof|Ein Spiegel lenkt Licht auf die Wand.',
  'Obeliskenweg|Ein langer Schatten weist nach Norden.','Königsgalerie|Goldene Kronen zieren die Wände.',
  'Quellbrunnen|Kühles Wasser sprudelt aus dem Sand.','Rätselgewölbe|Die Steinplatten tragen Zahlen.'
 ],
 forest:[
  'Haselpfad|Ein Eichhörnchen versteckt eine Nuss.','Libellenteich|Libellen sausen knapp über das Wasser.',
  'Wurzelhaus|Eine kleine Tür steckt zwischen den Wurzeln.','Feenquelle|Die Tropfen klingeln wie Glöckchen.',
  'Wipfelturm|Über den Wipfeln schwebt ein Drache.','Sternenufer|Sterne spiegeln sich im See.',
  'Honigbaum|Es summt in einer hohlen Eiche.','Kristallsteg|Der Steg leuchtet unter euren Füßen.',
  'Dachsbau|Frische Erde liegt vor einem Tunnel.','Silberinsel|Am Ufer glänzen silberne Kiesel.',
  'Flüsterhain|Die Blätter flüstern im Wind.','Froschkonzert|Ein kleiner Frosch gibt den Takt an.',
  'Nusstreppen|Die Stufen sind aus Walnussschalen.','Regenbogenfurt|Bunte Steine führen durch das Wasser.',
  'Moospalast|Weiches Moos bedeckt das Dach.','Lilienbucht|Eine Blüte öffnet sich im Mondlicht.',
  'Zapfenpost|Ein Brief steckt unter einem Tannenzapfen.','Otterbach|Zwei Otter rutschen ins Wasser.'
 ]
};
for(const [key,entries] of Object.entries(extraPlaces)){
 const world=WORLDS[key];
 world.captions={};
 for(const entry of entries){
  const [name,caption]=entry.split('|');
  world.places.push(name);
  world.captions[name]=caption;
 }
}
const bonusAtlas=[
 ['Bambushain','Kakaogarten','Farnlabyrinth','Jaguarpfad','Schmetterlingsweg'],
 ['Papageienbucht','Kanuhafen','Mangroveninsel','Bananenfloß','Schildkrötenstrand'],
 ['Dünenkamm','Sphinxplatz','Falkentreppe','Karawanenweg','Obeliskenweg'],
 ['Sternensaal','Mondkammer','Türkiskammer','Königsgalerie','Rätselgewölbe'],
 ['Wurzelhaus','Dachsbau','Moospalast','Haselpfad','Flüsterhain'],
 ['Libellenteich','Feenquelle','Lilienbucht','Froschkonzert','Sternenufer'],
 ['Glockenturm','Schlosshof','Efeuhof','Zinnenturm','Lindenweg','Burggarten'],
 ['Rosenhof','Efeubogen','Blumenbogen','Sonnenpforte','Moosgarten','Kieselpfad']
];
const mistPlaces=SCENES.concat(SIDE,[['Wasserorgel',1],['Zinnenturm',3]]);
function choosePlace(s,n,dest){
 const world=WORLDS[s.config.world];
 const pool=world?.places?.map((name,i)=>[name,i%2])??mistPlaces;
 const counts=new Map();
 for(const id of s.visited){
  const name=s.nodes[id].title.split(' · ')[0];
  counts.set(name,(counts.get(name)||0)+1);
 }
 const count=place=>counts.get(place[0])||0;
 const candidates=pool.filter(([name])=>name!==n.title.split(' · ')[0]);
 const min=Math.min(...candidates.map(count));
 const least=candidates.filter(place=>count(place)===min);
 const [name,art]=least[int(rnd(s.seed+s.visited.length*104729),0,least.length-1)];
 dest.title=name+(min?' · '+(min+1):'');
 dest.art=art;
 dest.caption=world?.captions?.[name];
 const tile=bonusAtlas.findIndex(names=>names.includes(name));
 if(tile>=0)dest.bonusTile=tile;
}

// Keep the first two puzzles of the original items at their saved indices.
const gear={
 rope:{name:'🪢 Seil',tasks:[
  ['Der tiefe Brunnen','Womit zieht ihr den Eimer hoch?'],['Die Kletterwand','Was könnt ihr oben festknoten?'],
  ['Das Floß','Womit bindet ihr die Stämme zusammen?'],['Der Anlegeplatz','Womit macht ihr euer Boot am Pfosten fest?']]},
 key:{name:'🗝️ Schlüssel',tasks:[
  ['Die alte Truhe','Was passt ins kleine Schloss?'],['Das Gittertor','Womit schließt ihr das Tor auf?'],
  ['Der Kartenkasten','Was lässt sich im Schloss drehen?'],['Die Turmuhr','Womit zieht ihr das Uhrwerk auf?']]},
 lamp:{name:'🏮 Laterne',tasks:[
  ['Der Lesetunnel','Was macht die Schrift im Dunkeln sichtbar?'],['Die Höhle','Was bringt Licht in die Höhle?'],
  ['Das Leuchtzeichen','Womit könnt ihr ein Lichtsignal geben?'],['Das Schattenspiel','Was leuchtet hinter euren Händen?']]},
 compass:{name:'🧭 Kompass',tasks:[
  ['Die Weggabelung','Woher wisst ihr, wo Norden liegt?'],['Der Aussichtspunkt','Was zeigt euch die Himmelsrichtungen?'],
  ['Der Wolkenpfad','Ohne Sonne nach Westen. Was hilft euch?'],['Die drehende Karte','Wie richtet ihr die Karte nach Norden aus?']]},
 ladder:{name:'🪜 Leiter',tasks:[
  ['Die Gartenmauer','Womit steigt ihr Sprosse für Sprosse hinauf?'],['Das hohe Regal','Was stellt ihr zum Hinaufsteigen ans Regal?'],
  ['Die Baumkrone','Was lehnt ihr zum Hochsteigen an den Apfelbaum?'],['Die Dachluke','Worauf klettert ihr zur Luke in der Decke?']]},
 bucket:{name:'🪣 Eimer',tasks:[
  ['Die durstigen Blumen','Worin tragt ihr Wasser zu den Beeten?'],['Der Wasserkran','Was füllt ihr bis zum Rand und tragt es am Henkel?'],
  ['Das Wasserrad','Womit schöpft ihr Wasser für das Rad?'],['Der Regenschauer','Worin sammelt ihr fünf Liter Regenwasser?']]},
 lens:{name:'🔍 Lupe',tasks:[
  ['Die winzige Schrift','Was lässt die Buchstaben größer aussehen?'],['Die Spur im Sand','Wie seht ihr die winzigen Zehenabdrücke größer?'],
  ['Der Glitzerstein','Womit vergrößert ihr die kleinen Kristalle?'],['Das Blattmuster','Was macht die feinsten Blattadern größer?']]},
 shovel:{name:'🪏 Schaufel',tasks:[
  ['Die Schatzinsel','Womit grabt ihr die Kiste aus?'],['Der kleine Setzling','Wie hebt ihr ein Pflanzloch aus?'],
  ['Der Sandberg','Womit schaufelt ihr Sand vom Weg?'],['Der Wassergraben','Was hilft euch, eine tiefe Rinne zu graben?']]},
 canoe:{name:'🛶 Kanu',tasks:[
  ['Der breite Fluss','Womit paddelt ihr ans andere Ufer?'],['Die Schilfbucht','Worin könnt ihr über den See gleiten?'],
  ['Die Inselpost','Was trägt euch und die Briefe übers Wasser?'],['Der Bootssteg','Wo steigt ihr ein, bevor ihr lospaddelt?']]},
 feather:{name:'🪶 Feder',tasks:[
  ['Die Flaschenpost','Was taucht ihr zum Schreiben in Tinte?'],['Das Gästebuch','Womit schreibt ihr einen Gruß aus dem Tintenfass?'],
  ['Die Luftprobe','Was ist so leicht, dass es im Luftzug schwebt?'],['Der Kartenzeichner','Womit zeichnet ihr den Weg in Tinte ein?']]}
};
// Rotate by the last appearance, including skipped puzzles. Keep the spare
// item and replace a previously offered one if both were already used.
function explore(s,n,number){
 if(s.config.puzzles===0)return;
 const phase=(number+2)%6;
 if(phase!==4&&phase!==5&&phase!==0)return;
 const random=rnd(s.seed+number*7351),bag=s.bag??=[];
 const history=s.visited.map(id=>s.nodes[id].challenge).filter(Boolean);
 const items=history.map(c=>c.item);
 const oldest=keys=>{
  const last=Math.min(...keys.map(k=>items.lastIndexOf(k)));
  const choices=keys.filter(k=>items.lastIndexOf(k)===last);
  return choices[int(random,0,choices.length-1)];
 };
 if(phase){
  if(bag.length===2){
   if(phase===4)return;
   const outside=Object.keys(gear).filter(k=>!bag.includes(k));
   if(items.lastIndexOf(oldest(bag))<=items.lastIndexOf(oldest(outside)))return;
   const recent=items.lastIndexOf(bag[0])>items.lastIndexOf(bag[1])?bag[0]:bag[1];
   bag.splice(bag.indexOf(recent),1);
   delete s.activeChallenge;
  }
  n.pickup=oldest(Object.keys(gear).filter(k=>!bag.includes(k)));
  bag.push(n.pickup);
  return;
 }
 if(bag.length!==2)return;
 const item=oldest(bag);
 const previous=history.filter(c=>c.item===item).map(c=>c.index);
 const indices=gear[item].tasks.map((_,i)=>i);
 const last=Math.min(...indices.map(i=>previous.lastIndexOf(i)));
 const options=indices.filter(i=>previous.lastIndexOf(i)===last);
 s.activeChallenge=n.id;
 n.challenge={item,index:options[int(random,0,options.length-1)]};
}
function challenge(s){
 const c=node(s).challenge;
 if(s.finale||!c||c.done||s.activeChallenge!==node(s).id||s.endedAt!==null||s.pausedAt!=null||exploredEnds(s).has(node(s).id))return null;
 return gear[c.item].tasks[c.index];
}
function openPuzzle(s,now=Date.now()){
 const task=challenge(s);
 if(!task)return null;
 node(s).challenge.opened=true;
 activity(s,'puzzle',now);
 return task;
}
function useGear(s,item){
 if(!challenge(s)||!s.bag?.includes(item))return null;
 const n=node(s);
 const c=n.challenge;
 c.opened=true;
 if(c.item!==item){c.misses=(c.misses||0)+1;return false;}
 s.bag.splice(s.bag.indexOf(item),1);
 n.challenge.done=true;
 n.challenge.refill=s.jokers<s.config.jokers;
 if(n.challenge.refill){
  s.jokers++;
  s.found=(s.found||0)+1;
 }
 return true;
}
const PAUSE_MS=300000;
function pausedFor(s,now){
 return s.pausedAt==null?0:Math.min(PAUSE_MS,Math.max(0,now-s.pausedAt));
}
function pause(s,now=Date.now()){
 if(s.pausedAt!=null||s.endedAt!==null||s.finalTaskId||now>=deadline(s))return false;
 s.pausedAt=now;
 return true;
}
function resume(s,now=Date.now()){
 if(s.pausedAt==null)return;
 const length=pausedFor(s,now);
 s.pausedMs=(s.pausedMs||0)+length;
 if(Number.isFinite(s.taskSince))s.taskSince+=length;
 s.pausedAt=null;
}
function pauseLeft(s,now=Date.now()){
 return s.pausedAt==null?0:Math.ceil((PAUSE_MS-pausedFor(s,now))/1000);
}
function activeMs(s,now){
 return Math.max(0,now-s.startedAt-(s.pausedMs||0)-pausedFor(s,now));
}
// Measure one activity at a time on the pause-adjusted round clock.
// An old save has no timeline. Leave its earlier minutes unclassified.
function baseActivity(s){
 if(s.finale)return 'finale';
 const n=node(s);
 if(n.wall||exploredEnds(s).has(n.id))return 'review';
 return s.attempts.some(a=>a.id===n.id)?'retry':'math';
}
function activity(s,kind=baseActivity(s),now=Date.now()){
 if(s.endedAt!==null)return;
 const at=activeMs(s,s.finale?Math.min(now,s.finale.until):!s.finalTaskId&&!node(s).task?Math.min(now,deadline(s)):now);
 const clock=s.clock??={kind,at,totals:{unknown:at}};
 if(at<clock.at)return;
 // Exclude the puzzle window from both players' response times.
 if(clock.kind==='puzzle'&&Number.isFinite(s.taskSince))s.taskSince+=at-clock.at;
 clock.totals[clock.kind]=(clock.totals[clock.kind]||0)+at-clock.at;
 clock.at=at;
 clock.kind=kind;
}
function timeline(s,now){
 const active=activeMs(s,now),pause=(s.pausedMs||0)+pausedFor(s,now);
 const times={math:0,puzzle:0,finale:0,retry:0,review:0,book:0,help:0,menu:0,unknown:0,...s.clock?.totals};
 if(s.clock)times[s.clock.kind]+=Math.max(0,active-s.clock.at);
 else times.unknown=active;
 return {times,active,pause,total:active+pause};
}
function median(values){
 if(!values.length)return null;
 const sorted=values.slice().sort((a,b)=>a-b),mid=Math.floor(values.length/2);
 return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
}

// Compare commutative pairs in both directions. Revisited stations keep their
// original questions, including the two parts of an existing team task.
function questionKey(t){
 if(t.type==='add'||t.type==='mul'){
  const [a,b]=t.q.match(/\d+/g).map(Number);
  return t.type+':'+Math.min(a,b)+','+Math.max(a,b);
 }
 return t.type+':'+t.q;
}
// Training chooses a template for each new station. No names, answers,
// working or previous game state need to travel into the next round.
function practicePlan(s){
 const first=new Map(),errors=new Set();
 for(const a of s.attempts){
  const key=attemptKey(a);
  if(!first.has(key))first.set(key,a);
  if(!isCorrect(a))errors.add(key);
 }
 const groups={errors:[],slow:[],familiar:[]};
 const allowed=a=>typesFor(s.config.grade).includes(a.type)&&s.config.weights[a.type]>0;
 const known=[...first.values()].filter(a=>allowed(a)&&!errors.has(attemptKey(a))&&!a.helped);
 const timed=known.filter(a=>Number.isFinite(a.elapsedMs)&&!a.part);
 const typical=Object.fromEntries(TYPES.map(k=>[k,median(timed.filter(a=>a.type===k).map(a=>a.elapsedMs))]));
 for(const [key,a] of first){
  if(!allowed(a))continue;
  const t=s.nodes[a.id]?.[a.part===2?'partner':'task'];
  const sample={type:a.type,q:a.task,level:t?.level??1,kind:a.kind};
  if(errors.has(key)||a.helped)groups.errors.push(sample);
  else if(!a.part&&typical[a.type]>0&&a.elapsedMs>=typical[a.type]*1.5)groups.slow.push(sample);
  else groups.familiar.push(sample);
 }
 if(!groups.errors.length)return null;
 const weights={errors:60,slow:25,familiar:15};
 const active=Object.keys(groups).filter(k=>groups[k].length);
 const total=active.reduce((sum,k)=>sum+weights[k],0);
 const counts={errors:0,slow:0,familiar:0},cycle=[];
 for(let i=1;i<=total/5;i++){
  const debt=k=>i*weights[k]-counts[k]*total;
  const key=active.reduce((a,b)=>debt(b)>debt(a)?b:a);
  counts[key]++;cycle.push(key);
 }
 return {groups,cycle};
}
function practiceTask(s,n,r){
 const plan=s.practice,index=Object.keys(s.assigned).length-(n.id in s.assigned?1:0);
 const group=plan.cycle[index%plan.cycle.length];
 const samples=plan.groups[group];
 const before=index%plan.cycle.length;
 const count=plan.cycle.filter(k=>k===group).length*Math.floor(index/plan.cycle.length)
  +plan.cycle.slice(0,before).filter(k=>k===group).length;
 const sample=samples[count%samples.length],type=sample.type;
 const options={...s.config};
 if((type==='mul'||type==='div')&&options[type+'Mode']==='both')
  options[type+'Mode']=sample.kind?.endsWith('large')?'large':'small';
 const level=n.id.startsWith('m')?sample.level:Math.max(1,sample.level-1);
 n.practiceGroup=group;
 return freshTask(s,n,type,level,options,r,false,sample);
}
function practiceRound(previous,seed,now=Date.now(),again=false){
 const plan=again?previous.practice:practicePlan(previous);
 if(!plan)throw Error('Keine passenden Aufgaben zum Üben.');
 const s=create(previous.config,seed,now);
 s.practice=plan;
 const n=node(s);
 n.task=practiceTask(s,n,rnd(s.seed+17));
 return s;
}

// Within a reward tier prefer the same number of digits, carries or borrows.
function taskShape(t){
 const [x,y]=t.q.match(/\d+/g).map(Number);
 const digits=n=>String(n).length;
 if(t.type==='add'||t.type==='sub'){
  const carry=k=>t.type==='add'?x%k+y%k>=k:x%k<y%k;
  return [digits(Math.max(x,y)),digits(Math.min(x,y)),+carry(10),+carry(100)];
 }
 if(t.type==='pow')return [y,digits(t.answer)];
 return [digits(x),digits(y),digits(t.answer)];
}
function partnerDistance(a,b){
 const shape=taskShape(a);
 return Math.abs(rewardLevel(a)-rewardLevel(b))*100+
  Number(a.answer===b.answer)*20+
  taskShape(b).reduce((d,v,i)=>d+Math.abs(v-shape[i])*(i<2?3:1),0);
}
function freshTask(s,dest,type,level,options,r,partner=false,sample=null){
 const recent=[];
 if(partner)recent.push(dest.task);
 for(let i=s.visited.length-1;i>=0&&recent.length<(partner?11:10);i--){
  const n=s.nodes[s.visited[i]];
  if(!n.task||n===dest)continue;
  if(n.partner)recent.push(n.partner);
  recent.push(n.task);
 }
 const blocked=new Set(recent.slice(0,10).map(questionKey));
 // Also avoid the starting fork after a long detour and the task just replaced.
 const current=node(s);
 if(current.task?.q)blocked.add(questionKey(current.task));
 if(current.partner?.q)blocked.add(questionKey(current.partner));
 let fallback,bestDistance=Infinity;
 const alternatives=new Map();
 if(sample)blocked.add(questionKey(sample));
 function accept(t){
  if(blocked.has(questionKey(t)))return false;
  if(sample){
   const like=rewardLevel(t)===rewardLevel({...sample,grade:options.grade});
   const sameBase=type!=='pow'||t.q.split('^')[0]===sample.q.split('^')[0];
   if(!like||!sameBase){fallback??=t;return false;}
  }
  if(partner){
   const distance=partnerDistance(dest.task,t);
   if(distance===0)return true;
   if(distance<bestDistance){fallback=t;bestDistance=distance;}
   alternatives.set(questionKey(t),t);
   return false;
  }
  return true;
 }
 for(let i=0;i<(partner?80:32);i++){
  const t=task(type,level,options,r);
  if(accept(t))return t;
 }
 if((sample&&fallback)||bestDistance<20)return fallback;
 // Sweep the range deterministically. Each generator has more distinct
 // problems than blocked slots, including rounds with only powers.
 for(let i=0;i<256;i++){
  let draw=0;
  const t=task(type,level,options,()=>((draw++%2?Math.floor(i/16):i%16)+.5)/16,true);
  if(accept(t))return t;
 }
 // Tiny pools (especially powers) can run out of partners for the first
 // question. Before showing either part, look for a fresh pair in one tier.
 if(partner&&bestDistance>=100&&!s.practice){
  const previous=new Set(recent.slice(1,11).map(questionKey));
  const byTier=new Map();
  for(const candidate of alternatives.values()){
   const tier=rewardLevel(candidate),first=byTier.get(tier);
   if(first&&first.answer!==candidate.answer){
    dest.task=first;
    return candidate;
   }
   if(!previous.has(questionKey(candidate)))byTier.set(tier,candidate);
  }
 }
 if(fallback)return fallback;
 throw Error('Im gewählten Bereich fehlt eine neue Aufgabe.');
}
function partnerTask(s,n){
 const r=rnd(s.seed+Math.imul(s.visited.length,45691));
 const options={...s.config};
 if(n.task.type==='mul'||n.task.type==='div')options[n.task.type+'Mode']=n.task.kind.split('-')[1];
 return freshTask(s,n,n.task.type,n.task.level,options,r,true);
}
function attemptKey(a){return a.part===2?a.id+'-2':a.id;}
// The maze level influences generation, never the reward for the same problem.
const DIFFICULTY=['','Sehr leicht','Leicht','Mittel','Schwer','Sehr schwer'];
function rewardLevel(t){
 const [a,b]=String(t.q??t.task??'').match(/\d+/g)?.map(Number)??[];
 if(!Number.isFinite(b))return 1;
 const high=Math.max(a,b),low=Math.min(a,b);
 const grade=t.grade??5;
 switch(t.type){
 case 'mul':
  if(low<=1||a===10||b===10)return high<=10?1:2;
  if(high<=10)return [2,5].includes(low)||high===5?1:grade===3?3:2;
  if(high%10===0&&low<=10)return high<=100?2:3;
  if(low>=11)return high>=100?5:4;
  return high>=100||grade===4?4:3;
 case 'div':{
  const quotient=Math.floor(a/b);
  const base=t.rewardVersion===3
   ?(b<=10&&quotient<=10?(b===10||b===2||b===5?1:grade===3?3:2):
     b>10&&a>=100?5:b>10||a>=100||grade===4?4:3)
   :rewardLevel({type:'mul',q:quotient+' × '+b,grade});
  return Math.min(5,base+Number(a%b!==0));
 }
 case 'add':case 'sub':{
  const sub=t.type==='sub';
  const carry=k=>sub?a%k<b%k:a%k+b%k>=k;
  if(low===0||sub&&a===b)return 1;
  const tens=carry(10),hundreds=carry(100);
  if(high<100){
   if(hundreds&&grade===3)return tens?4:3;
   if(hundreds&&grade===4)return tens?3:2;
   if(grade===3&&tens&&low>=10)return 3;
   return high<=20||!tens?1:2;
  }
  if(grade===3)return 3+Number(tens)+Number(hundreds);
  if(grade===4)return 3+Number(tens||hundreds);
  return 3+Number(tens&&hundreds);
 }
 case 'pow':return a**b>=100?4:b>=3&&a**b>16?3:2;
 case 'mix':return /[−-]/.test(t.q??t.task)?5:4;
 default:return 1;
 }
}
function stationLevel(parts,grade){return Math.max(...parts.map(a=>rewardLevel({grade,rewardVersion:3,...a})));}
function refillChance(t){
 return [0,.05,.10,.18,.28,.40][rewardLevel(t)];
}
const OLD_CHANCES=[[],[.10,.05,.02],[.25,.15,.05],[.50,.30,.15],[1,1,1],[1,1,1]];
const CHANCES=[[],[.05,.03,.01],[.15,.09,.03],[.30,.18,.09],[1,1,1],[1,1,1]];
function medalChance(level,attempt){
 return CHANCES[level][Math.min(3,attempt)-1];
}
// Rebuild from the first successful submission at each location. A stable roll
// prevents reloading or revisiting from granting another chance. Keep old wins.
function medalsFor(s){
 const medals=[],won=new Set(),counts=new Map();
 const previous=new Set((s.medals??[]).map(m=>m.id));
 const positions=new Map(s.visited.map((id,i)=>[id,i+1]));
 for(const [i,a] of s.attempts.entries()){
  if(a.part===2||won.has(a.id))continue;
  const attempt=(counts.get(a.id)??0)+1;
  counts.set(a.id,attempt);
  const parts=a.part===1?[a,s.attempts[i+1]]:[a];
  if(!parts.every(p=>p&&p.id===a.id&&isCorrect(p)))continue;
  won.add(a.id);
  const level=stationLevel(parts,s.config.grade);
  const chance=a.rewardVersion===4?medalChance(level,attempt):OLD_CHANCES[level][Math.min(3,attempt)-1];
  const roll=rnd(s.seed+Math.imul(positions.get(a.id),168601))();
  if(!previous.has(a.id)&&roll>=chance)continue;
  const helped=parts.some(p=>p.helped);
  const metal=helped||attempt>=3?'bronze':attempt===2?'silver':'gold';
  medals.push({id:a.id,title:a.title,player:a.part?null:a.player,attempt,level,chance,grade:a.grade??s.config.grade,helped,metal,
   type:a.part?'team':a.type,elapsedMs:a.elapsedMs,
   equations:parts.map(p=>p.task+' = '+p.value),legacy:roll>=chance});
 }
 return medals;
}
const SERIES=[
 [10,'🥉 Rechentalent'],[20,'🥈 Rechenprofi'],[30,'🥇 Rechenmeister'],[50,'💎 Mathelegende']
];
function speedText(best){
 return 'Beste Zeit für fünf kleine Malaufgaben · '+(best.ms/1000).toLocaleString('de-DE')+' s · Nr. '+best.numbers.join(', ');
}
function badgesFor(s,corrections){
 const badges=corrections.filter(t=>!t.changed&&!t.solved.helped).map(({first,solved})=>({
  kind:'detective',player:first.player,reason:first.task+' von '+first.value+' auf '+solved.value+' verbessert, ohne Joker.'
 }));
 const seen=new Set(),solved=new Set(),earned=new Set();
 const players=Array.from({length:s.config.players},()=>({streak:0,best:0,practice:0,fast:[],powers:[]}));
 function add(kind,player,reason){
  const key=kind+'-'+player;
  if(earned.has(key))return;
  earned.add(key);badges.push({kind,player,reason});
 }
 for(const [i,a] of s.attempts.entries()){
  const p=players[a.player],key=attemptKey(a),right=isCorrect(a);
  // A corrected result can start a new streak. Replaying a solved
  // question never lengthens it, even after switching players.
  if(!right)p.streak=0;
  else if(!solved.has(key)){
   solved.add(key);
   p.best=Math.max(p.best,++p.streak);
  }
  if(seen.has(key))continue;
  seen.add(key);
  if(!right){
   if(a.kind==='mul-small')p.fast=[];
   continue;
  }
  if(s.nodes[a.id]?.practiceGroup==='errors'&&!a.helped&&a.assigned===a.player)p.practice++;
  if(a.type==='pow'){
   p.powers.push(i+1);
   if(p.powers.length===3)add('powers',a.player,'Drei Potenzen im ersten Versuch · Nr. '+p.powers.join(', '));
  }
  if(a.kind==='mul-small'&&!a.part){
   if(!Number.isFinite(a.elapsedMs)||a.helped){p.fast=[];continue;}
   p.fast.push({number:i+1,ms:a.elapsedMs});
   if(p.fast.length>5)p.fast.shift();
   const total=p.fast.reduce((sum,t)=>sum+t.ms,0);
   if(p.fast.length===5&&(!p.fastest||total<p.fastest.ms))
    p.fastest={ms:total,numbers:p.fast.map(t=>t.number)};
  }
  if(a.part===1&&a.stationOK)add('team',null,'Beide Teile gleich richtig · '+a.title+' · Nr. '+(i+1)+' und '+(i+2));
 }
 if(['exit','time'].includes(s.reason)&&s.config.jokers>0&&!s.helps.length&&s.attempts.length)
  add('saver',s.config.players===1?0:null,'Runde abgeschlossen und keinen Joker verbraucht.');
 players.forEach(({best,fastest},player)=>{
  if(fastest&&fastest.ms<20000)add('speed',player,speedText(fastest));
  if(badges.filter(b=>b.kind==='detective'&&b.player===player).length>=3)
   add('sleuth',player,'Drei eigene Fehler ohne Joker verbessert.');
  if(s.practice&&players[player].practice>=3)
   add('progress',player,'Drei ähnliche Aufgaben im Training auf Anhieb ohne Joker gelöst.');
  const tier=SERIES.filter(([limit])=>best>=limit).at(-1);
  if(tier)badges.push({kind:'series',player,title:tier[1],threshold:tier[0],
   reason:best+' Aufgaben in Folge richtig · ab '+tier[0]+' richtigen Antworten.'});
 });
 return {badges,bests:players.map(p=>p.best),speeds:players.map(p=>p.fastest)};
}
function collect(s,n,attempts,first){
 s.foundNow=false;
 if(!first||!s.config.jokers)return;
 const count=Object.keys(s.assigned).length;
 // Delay a surprise so the new station cannot reveal the last verdict.
 if(s.findAt!=null&&count>=s.findAt){
  s.findAt=null;
  if(s.jokers<s.config.jokers){
   s.jokers++;
   s.found=(s.found||0)+1;
   s.foundNow=true;
  }
 }
 if(s.findAt!=null||s.jokers>=s.config.jokers||!attempts.every(a=>a.ok&&!a.helped))return;
 const roll=rnd(s.seed+Math.imul(count,83681));
 if(roll()<Math.max(...attempts.map(refillChance)))s.findAt=count+int(roll,2,4);
}
function deadline(s){return s.startedAt+(s.pausedMs||0)+s.config.duration*60000;}
function exitWindow(s){
 // Estimate one typical turn, capped at 10% of the round and 90 seconds.
 const recent=s.attempts.filter(a=>a.part!==2).slice(-6);
 const times=recent.map((a,i)=>a.elapsedMs??(a.at-(i?recent[i-1].at:s.startedAt)));
 if(s.attempts.length>6&&!Number.isFinite(recent[0].elapsedMs))times.shift();
 times.sort((a,b)=>a-b);
 const typical=times.length?times[Math.floor(times.length/2)]:30000;
 return Math.min(90000,s.config.duration*6000,Math.max(12000,typical*1.25));
}
// Only earlier first attempts influence the next new main-path task.
// Replaying a station or using a second attempt cannot build a streak.
function adjustment(s,type){
 if(!s.config.adaptive||s.practice)return 0;
 const first=new Map();
 for(const a of s.attempts){
  if(a.type!==type||a.grade!==s.config.grade||first.has(attemptKey(a)))continue;
  first.set(attemptKey(a),isCorrect(a)&&!a.helped);
 }
 const recent=[...first.values()].slice(-4);
 if(recent.length>=3&&recent.slice(-3).every(Boolean))return 1;
 return recent.filter(ok=>!ok).length>=2?-1:0;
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
 const elapsed=activeMs(s,now);
 const level=next.startsWith('m')?Math.min(5,1+Math.floor(5*elapsed/(s.config.duration*60000))):Math.max(1,n.task.level-1);
 const random=rnd(s.seed+Math.imul(s.visited.length,7919));
 if(s.practice)dest.task=practiceTask(s,dest,random);
 else{
  const type=availableType(s,dest),shift=next.startsWith('m')?adjustment(s,type):0;
  let choice;
  // Sample only from the selected number range. This also adapts the
  // small tables, where raising the level alone barely changes division.
  for(let i=0;i<(shift?5:1);i++){
   const t=freshTask(s,dest,type,Math.max(1,Math.min(5,level+shift)),s.config,random);
   if(!choice||shift*(rewardLevel(t)-rewardLevel(choice))>0)choice=t;
  }
  dest.task=choice;
 }
 // Both paths share the same places so the scenery cannot reveal a mistake.
 choosePlace(s,n,dest);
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
 return !s.finale&&!s.finalTaskId&&!!n.task&&!s.attempts.some(a=>a.id===n.id)&&!s.helps.some(h=>h.id===n.id||h.target===n.id);
}
function changeRange(s,settings,replaceCurrent=false,now=Date.now()){
 if(s.pausedAt!=null||s.endedAt!==null)throw Error('Die Runde ist nicht aktiv.');
 if(s.finale||s.finalTaskId)throw Error('Die letzte Aufgabe bleibt erhalten.');
 const c={...s.config};
 for(const k of rangeKeys)if(settings[k]!==undefined)c[k]=settings[k];
 applyGrade(c);
 c.weights=compatibleWeights(c.grade,c.weights);
 validate(c);
 const n=node(s);
 const replace=replaceCurrent&&canReplace(s);
 const mixChanged=TYPES.some(k=>s.config.weights[k]!==c.weights[k]);
 s.config=c;
 if(mixChanged)delete s.practice;
 if(mixChanged){
  const next=schedule(c.weights,rnd(s.seed));
  const visited=new Set(s.visited);
  for(let i=0;i<s.length;i++){
   const id='m'+i,type=next();
   if(!visited.has(id)&&s.nodes[id]?.task)s.nodes[id].task=task(type,1,c,rnd(s.seed+i*7919));
  }
 }
 if(replace)s.taskSince=now;
 if(replace)n.task=s.practice?practiceTask(s,n,rnd(s.seed+s.visited.length)):freshTask(s,n,availableType(s,n),n.task.level,c,rnd(s.seed+Math.imul(s.visited.length,7919)));
 if(replace&&n.partner)n.partner=partnerTask(s,n);
 return !!replace;
}
function create(config,seed=Date.now(),now=Date.now()){let c=JSON.parse(JSON.stringify(config));validate(c);applyGrade(c);c.weights=gradeWeights(c.grade,c.weights);let b=build(c,seed,0,true);
 const start=WORLDS[c.world]?.places?.[0];
 if(start)Object.assign(b.nodes.m0,{title:start,art:0});
 return {version:1,clock:{kind:'math',at:0,totals:{}},config:c,...b,path:['m0'],visited:['m0'],edges:[],assigned:{m0:scheduledPlayer(c,0)},attempts:[],helps:[],jokers:c.jokers,returns:0,returnSteps:0,walls:[],startedAt:now,taskSince:now,endedAt:null,reason:null,lastDirection:null};}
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
 const count=Object.keys(s.assigned).length;
 explore(s,s.nodes[id],count+1);
 if(s.config.players===2&&s.config.teamEvery&&(count+1)%s.config.teamEvery===0){
  s.nodes[id].partner=partnerTask(s,s.nodes[id]);
  s.assigned[id]=0;
  s.teamCount=(s.teamCount||0)+1;
 }else s.assigned[id]=scheduledPlayer(s.config,count-(s.teamCount||0));
}
function remaining(s,now=Date.now()){
 if(s.finale)return Math.max(0,Math.ceil((s.finale.until-(s.endedAt??now))/1000));
 return Math.max(0,Math.ceil((s.config.duration*60000-activeMs(s,s.endedAt??now))/1000));}
function finish(s,reason,now=Date.now()){
 resume(s,now);
 if(s.endedAt===null){
  // Count the time actually spent finishing a task. A delayed clock tick
  // at a wall, on the other hand, should not add idle time to the report.
  if(s.finale){
   s.endedAt=Math.min(now,s.finale.until);
   s.reason=reason==='exit'&&now<s.finale.until?'exit':'time';
   return s;
  }
  s.endedAt=s.finalTaskId?now:Math.min(now,deadline(s));
  s.reason=now>=deadline(s)||s.finalTaskId?'time':reason;
 }
 return s;
}
// Show the most recent submission at each station on the current route.
// An abandoned detour is not a barrier to finishing the round.
function reviewRows(s){
 const latest=new Map();
 for(const a of s.attempts){
  if(a.part!==2)latest.set(a.id,[a]);
  else latest.get(a.id)?.push(a);
 }
 return s.path.slice().reverse().map(id=>latest.get(id)).filter(Boolean);
}
function timeUp(s,now){
 const minutes=s.config.correctionMinutes;
 if(!minutes||!reviewRows(s).some(row=>row.some(a=>!isCorrect(a))))return finish(s,'time',now);
 const start=s.finalTaskId?now:deadline(s);
 delete s.finalTaskId;
 s.finale={start,until:start+minutes*60000};
 activity(s,'finale',start);
 s.taskSince=start;
 return checkTime(s,now);
}
function correct(s,id,inputs,now=Date.now()){
 if(!s.finale||s.endedAt!==null)throw Error('Die Schlussphase ist nicht aktiv.');
 if(now>=s.finale.until)return finish(s,'time',now);
 const rows=reviewRows(s);
 const row=rows.find(parts=>parts[0].id===id);
 if(!row||row.length!==inputs.length)throw Error('Prüft die Eingaben.');
 const n=s.nodes[id];
 const attempts=row.map((a,i)=>{
  const t=a.part===2?n.partner:n.task;
  const [value,rest]=String(a.value).split(' Rest ');
  // Preserve solved parts, including the other half of a team task.
  const input=isCorrect(a)?{value,rest}:inputs[i];
  return {...makeAttempt(s,n,t,a.part,{...input,player:a.player,work:a.work},now),finale:true};
 });
 if(attempts.every((a,i)=>a.value===row[i].value))return s;
 const ok=attempts.every(isCorrect);
 for(const a of attempts)a.stationOK=ok;
 s.attempts.push(...attempts);
 s.taskSince=now;
 if(ok&&rows.every(parts=>parts===row||parts.every(isCorrect)))finish(s,'exit',now);
 return s;
}
function checkTime(s,now=Date.now()){
 if(s.finale)return now>=s.finale.until?finish(s,'time',now):s;
 if(pauseLeft(s,now))return s;
 resume(s,now);
 if(s.endedAt!==null||s.finalTaskId||now<deadline(s))return s;
 const n=node(s);
 if(n.task&&!exploredEnds(s).has(n.id))s.finalTaskId=n.id;
 else timeUp(s,now);
 return s;
}
function makeAttempt(s,n,t,part,input,now){
 const {value,player,work='',rest}=input;
 const whole=v=>/^\d+$/.test(String(v).trim())&&Number.isSafeInteger(Number(v));
 if(!whole(value))throw Error('Bitte eine ganze Zahl eingeben.');
 const withRest=t.remainder!==undefined;
 if(withRest&&!whole(rest))throw Error('Tragt auch den Rest ein.');
 const assigned=part?part-1:s.assigned[n.id];
 if(!Number.isInteger(player)||player<0||player>=s.config.players||part&&player!==assigned)throw Error('Ungültiger Spieler.');
 const result=Number(value),workCheck=MathSteps.reviewWork(t,work,result,withRest?Number(rest):undefined);
 const entered=withRest?result+' Rest '+Number(rest):result;
 const expected=withRest?t.answer+' Rest '+t.remainder:t.answer;
 const elapsedMs=Number.isFinite(s.taskSince)&&now>=s.taskSince?now-s.taskSince:null;
 return {elapsedMs,part,rewardVersion:4,grade:t.grade??s.config.grade,id:n.id,title:n.title,task:t.q,type:t.type,kind:t.kind,expected,value:entered,ok:entered===expected,
  workCheck,assigned,player,work:String(work).trim()?String(work):'',at:now,helped:s.helps.some(h=>h.id===n.id||h.target===n.id)};
}
function answer(s,value,player,work='',now=Date.now(),rest,partner){
 checkTime(s,now);
 const n=node(s);
 if(s.pausedAt!=null||s.endedAt!==null||s.finale||!n.task||exploredEnds(s).has(n.id))throw Error('An diesem Ort gibt es keine offene Aufgabe.');
 const attempts=[makeAttempt(s,n,n.task,n.partner?1:0,{value,player,work,rest},now)];
 if(n.partner){
  if(!partner)throw Error('Tragt beide Antworten ein.');
  attempts.push(makeAttempt(s,n,n.partner,2,{...partner,player:1},now));
 }
 const first=!s.attempts.some(a=>a.id===n.id);
 const ok=attempts.every(a=>a.ok);
 for(const a of attempts)a.stationOK=ok;
 // The last submission is graded normally, without opening another location.
 if(s.finalTaskId){
  s.attempts.push(...attempts);
  return timeUp(s,now);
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
 collect(s,n,attempts,first);
 s.attempts.push(...attempts);
 s.path.push(next);if(!s.visited.includes(next))s.visited.push(next);if(!s.edges.some(e=>e.from===n.id&&e.to===next))s.edges.push({from:n.id,to:next,dir});assign(s,next);s.lastDirection=dir;s.taskSince=now;
 activity(s,undefined,now);
 if(node(s).wall)s.walls.push(next);if(node(s).exit)finish(s,'exit',now);return s;
}
function back(s,steps=1,now=Date.now()){if(s.pausedAt!=null||s.endedAt!==null||s.finalTaskId||s.finale)return s;let n=Math.min(Math.max(0,Math.trunc(steps)),s.path.length-1);if(n){s.path.splice(-n);s.foundNow=false;s.taskSince=now;s.returns++;s.returnSteps+=n;s.lastDirection=null;activity(s,undefined,now);}return s;}
function jump(s,id,now=Date.now()){let i=s.path.lastIndexOf(id);if(i<0)throw Error('Dieser Ort liegt nicht auf eurem aktuellen Weg.');return back(s,s.path.length-1-i,now);}
// These helpers use only the travelled path and the player's own journal.
// Never use the correct answer or unvisited exits to suggest where to return.
function journal(s){
 const byId=new Map();
 for(const a of s.attempts){
  if(!byId.has(a.id))byId.set(a.id,{id:a.id,title:a.title,task:a.part?'Teamaufgabe':a.task,visits:[]});
  const visits=byId.get(a.id).visits;
  const visit={player:a.player,value:a.value,work:a.work};
  if(a.part===2)visits.at(-1).partner={...visit,task:a.task};
  else visits.push(visit);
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
 for(const a of s.attempts)if(a.part!==2||latest.get(a.id)?.ok)latest.set(a.id,a);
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
// Re-evaluate previously accepted and unrecognized notes. Leave both the
// travelled route and the original submission unchanged.
function refreshWorkChecks(s){
 for(const a of s.attempts){
  if(!a.work||(!a.workCheck?.valid&&a.workCheck?.issue!=='format'))continue;
  const task=a.part===2?s.nodes[a.id]?.partner:s.nodes[a.id]?.task;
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
 const available=!s.finale&&s.pausedAt==null&&s.endedAt===null&&!!target&&(unlocked||s.jokers>0);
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
  if(n.partner)result.partnerLines=MathSteps.steps(n.partner);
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
// Explanations are hypotheses about a submitted number, never a diagnosis.
function possibleCause(a){
 if(isCorrect(a))return null;
 const [x,y,z,m,d=0]=(a.task.match(/\d+/g)||[]).map(Number);
 const v=Number(a.value),target=Number(a.expected);
 const hint=(label,tip)=>({label,tip});
 if(a.type==='div'&&String(a.expected).includes(' Rest ')){
  const [q,r]=String(a.value).split(' Rest ').map(Number);
  if(q===Math.floor(x/y))return hint('Rest prüfen','Ziehe '+q+' × '+y+' von '+x+' ab.');
  if(r>=y)return hint('Rest zu groß','Der Rest muss kleiner als der Teiler sein.');
 }
 if(a.type==='pow'&&v===x*y)
  return hint('Potenz als Malaufgabe gelesen','Schreibe die '+x+' genau '+y+'-mal als Faktor.');
 if(a.type==='mix'){
  if(a.task.includes('^')&&v===(x+y*z)*m-d)
   return hint('Potenz als Malaufgabe gelesen','Rechne zuerst '+y+' hoch '+z+' in der Klammer.');
  if(a.task.includes('^')&&v===x+y**z*m-d)
   return hint('Klammer übersehen','Berechne die ganze Klammer vor dem Multiplizieren.');
  if(/^\d+\s*\+\s*\d+\s*[×*·]/.test(a.task)&&v===(x+y)*z)
   return hint('Punkt vor Strich','Multipliziere vor dem Addieren.');
 }
 const alternatives={add:[x-y,x*y,x/y],sub:[x+y,x*y,x/y],mul:[x+y,x-y,x/y],div:[x*y,x+y,x-y]};
 if(alternatives[a.type]?.includes(v)){
  const symbol=({add:['−','×',':'],sub:['+','×',':'],mul:['+','−',':'],div:['×','+','−']})[a.type][alternatives[a.type].indexOf(v)];
  return hint('Rechenzeichen verwechselt','Deine Antwort passt zu '+x+' '+symbol+' '+y+'. Prüfe das Zeichen.');
 }
 if(Math.abs(target-v)===1)return hint('Um eins daneben','Prüfe die Einer noch einmal.');
 if(a.type==='add'||a.type==='sub'){
  for(const k of [10,100]){
   const missed=a.type==='add'?x%k+y%k>=k&&v===target-k:x%k<y%k&&v===target+k;
   if(missed)return hint('Übertrag vergessen','Kontrolliere den Übergang bei den '+(k===10?'Zehnern.':'Hundertern.'));
  }
 }
 if(target>0&&v>0&&[10,100,1000].some(k=>v*k===target||v===target*k))
  return hint('Stellenwert verwechselt','Schätze die Größe des Ergebnisses und prüfe die Nullen.');
 if(Number.isInteger(target)&&Number.isInteger(v)){
  const digits=String(target).split('');
  for(let i=1;i<digits.length;i++){
   const copy=digits.slice();
   [copy[i-1],copy[i]]=[copy[i],copy[i-1]];
   if(Number(copy.join(''))===v)return hint('Zahlendreher','Lies die Ziffern der Reihe nach vor.');
  }
 }
 const gap=Math.abs(v-target);
 if(a.type==='add'||a.type==='sub'){
  if(gap===10||gap===100)
   return hint('Um '+gap+' zu '+(v>target?'hoch':'niedrig'),'Prüfe die '+(gap===10?'Zehner':'Hunderter')+' und den Übertrag.');
  for(const [number,sign] of [[y,a.type==='sub'?-1:1],[x,1]]){
   for(const place of [100,10]){
    const chunk=Math.floor(number/place)%10*place;
    if(chunk&&chunk!==number&&target-sign*chunk===v)
     return hint('Möglicherweise '+chunk+' ausgelassen','Zerlege '+number+' in '+chunk+' + '+(number-chunk)+'. Hast du beide Teile benutzt?');
   }
  }
 }
 if(Number.isInteger(gap)&&gap>=2&&gap<=5){
  const tip=a.type==='add'||a.type==='sub'?'Prüfe noch einmal die Einerstelle.':'Prüfe den letzten Rechenschritt.';
  return hint('Um '+gap+' zu '+(v>target?'hoch':'niedrig'),tip);
 }
 return hint('Ursache unklar','Rechne noch einmal in kleinen Schritten.');
}
// One entry per station and task part, even after a takeover or a return.
// Keep each attempt in the journal. Only report the latest correction status.
function errorList(attempts){
 const groups=new Map();
 for(const [i,a] of attempts.entries()){
  const key=attemptKey(a);
  if(!groups.has(key))groups.set(key,{task:a.task,expected:a.expected,history:[],hints:[]});
  const group=groups.get(key);
  group.history.push({number:i+1,value:a.value,player:a.player});
  if(!isCorrect(a)){
   group.player??=a.player;
   group.number??=i+1;
   group.status='Offen';
   group.lastWrong=a.player;
   const hint=possibleCause(a);
   if(!group.hints.some(h=>h.label===hint.label&&h.tip===hint.tip))group.hints.push(hint);
  }else if(group.status==='Offen'){
   group.status=a.helped?'Mit Joker verbessert':a.player!==group.lastWrong?'Im Team verbessert':'Selbst verbessert';
  }
 }
 return [...groups.values()].filter(g=>g.number).sort((a,b)=>a.number-b.number);
}

// Compare only like-for-like first answers. A long answer is not an error.
function longerAnswers(s,firsts){
 const groups=new Map(),rows=[];
 for(const a of firsts){
  if(a.helped||a.part||!isCorrect(a)||!Number.isFinite(a.elapsedMs))continue;
  const key=a.player+':'+a.type;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(a);
 }
 for(const group of groups.values()){
  if(group.length<3)continue;
  const typical=median(group.map(a=>a.elapsedMs));
  for(const a of group){
   if(a.elapsedMs>=10000&&a.elapsedMs>=1.5*typical)
    rows.push({number:s.attempts.indexOf(a)+1,task:a.task,player:a.player,ms:a.elapsedMs,typical,type:a.type});
  }
 }
 return rows.sort((a,b)=>b.ms-a.ms);
}
function stats(s){
 const time=timeline(s,s.endedAt??Date.now());
 const challenges=s.visited.map(id=>s.nodes[id].challenge).filter(Boolean);
 const puzzles={offered:challenges.length,opened:0,solved:0,skipped:0,unfinished:0,misses:0};
 for(const c of challenges){
  if(c.opened||c.done)puzzles.opened++;
  if(c.done)puzzles.solved++;
  else if(c.misses)puzzles.unfinished++;
  else puzzles.skipped++;
  puzzles.misses+=c.misses||0;
 }
 const adventures=s.visited.map(id=>s.nodes[id]).filter(n=>n.challenge?.done).map(n=>{
  const {item,index,refill}=n.challenge;
  return gear[item].tasks[index][0]+' · '+gear[item].name+' · '+n.title+(refill?' · Joker aufgefüllt':'');
 });
 // One record per task keeps a successful retry from inflating the
 // first-try rate. Credit it to the player who actually solved it.
 const tasks=new Map();
 for(const a of s.attempts){
  const key=attemptKey(a);
  if(!tasks.has(key))tasks.set(key,{first:a,solved:null,changed:false});
  const t=tasks.get(key);
  if(!t.solved){
   if(t.first.player!==a.player)t.changed=true;
   if(isCorrect(a))t.solved=a;
  }
 }
 const records=[...tasks.values()];
 const corrections=records.filter(t=>t.solved&&t.first!==t.solved);
 const {badges,bests,speeds}=badgesFor(s,corrections);
 if(adventures.length>=3)badges.push({kind:'puzzles',player:s.config.players===1?0:null,
  reason:adventures.length+' verschiedene Zwischenstationen gelöst.'});
 const firsts=records.map(t=>t.first);
 const firstByPlayer=player=>firsts.filter(a=>a.player===player);
 const helpers=s.helps.map(h=>{
  const id=h.target??h.id;
  return {type:tasks.get(id)?.first.type??s.nodes[id]?.task?.type};
 });
 function breakdown(first,includeJokers){
  const rows=[];
  for(const type of TYPES){
   const entries=first.filter(a=>a.type===type);
   const jokers=includeJokers?helpers.filter(h=>h.type===type).length:0;
   if(!entries.length&&!jokers)continue;
   const times=entries.map(a=>a.elapsedMs).filter(Number.isFinite);
   rows.push({type,first:entries.length,firstRight:entries.filter(isCorrect).length,jokers,
    timed:times.length,medianMs:median(times),averageMs:times.length?times.reduce((x,y)=>x+y,0)/times.length:null});
  }
  return rows;
 }
 function learning(player){
  const byPlayer=a=>player===undefined||a.player===player;
  const solved=records.filter(t=>t.solved&&byPlayer(t.solved));
  return {
   independent:solved.filter(t=>t.first===t.solved&&!t.first.helped&&t.first.assigned===t.first.player).length,
   withHelp:solved.filter(t=>t.solved.helped).length,
   selfCorrected:solved.filter(t=>t.first!==t.solved&&!t.changed&&!t.solved.helped).length,
   takeovers:s.attempts.filter(a=>byPlayer(a)&&a.assigned!==a.player).length
  };
 }
 const per=Array.from({length:s.config.players},(_,player)=>{
  const attempts=s.attempts.filter(a=>a.player===player),first=firstByPlayer(player);
  return {player,fastest:speeds[player],bestStreak:bests[player],total:attempts.length,right:attempts.filter(isCorrect).length,
   first:first.length,firstRight:first.filter(isCorrect).length,byType:breakdown(first,false),...learning(player)};
 });
 const repeat=[];
 for(const {first,solved,changed} of records){
  const reason=!solved?'Noch offen':changed?'Im Team gelöst':solved.helped?'Mit Joker gelöst':null;
  if(reason)repeat.push({task:first.task,player:first.player,reason});
 }
 return {attempts:s.attempts.length,right:s.attempts.filter(isCorrect).length,
  first:firsts.length,firstRight:firsts.filter(isCorrect).length,corrected:corrections.length,
  ...learning(),per,byType:breakdown(firsts,true),repeat,
  walls:s.walls.length,uniqueWalls:new Set(s.walls).size,returns:s.returns,returnSteps:s.returnSteps,
  medals:medalsFor(s),jokers:s.helps.length,found:s.found||0,team:firsts.filter(a=>a.part===1).length,
  badges,adventures,puzzles,longer:longerAnswers(s,firsts),errors:errorList(s.attempts),timeline:time,
  seconds:Math.floor(time.active/1000)};
}
const api={correct,reviewRows,openPuzzle,speedText,gear,challenge,useGear,activity,possibleCause,practicePlan,practiceRound,DIFFICULTY,rewardLevel,pause,pauseLeft,resume,medalChance,refillChance,attemptKey,WORLDS,applyGrade,typesFor,gradeWeights,compatibleWeights,percentages,TYPES,LABEL,PRESETS,DEFAULT,DEAD_ENDS,deadEndRange,validate,rnd,task,build,create,node,remaining,finish,checkTime,answer,back,jump,journal,returnOptions,knownWall,exploredEnds,refreshWorkChecks,helpStatus,help,stats,isCorrect,exitWindow,changeRange,canReplace,openMistake,detour}; if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
