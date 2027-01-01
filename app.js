(function(){'use strict';
const VERSION='0.7.0';
const E=window.MazeEngine, app=document.getElementById('app'),modal=document.getElementById('modal'),modalContent=document.getElementById('modalContent'),modalTitle=document.getElementById('modal-title'),header=document.getElementById('headerStatus');
const STORAGE='mathLabyrinth.session.v1',CFG='mathLabyrinth.config.v1';
const ICONS=['🐼','🧙','🐉','🦊','🛡️','🦌','⛄','🧭','🐧','🦉'];
const DESC=['Im Morgennebel erscheint ein neuer Pfad.','Ein alter Brunnen liegt zwischen den Hecken.','Eine kleine Brücke führt über das Wasser.','Vor euch öffnet sich ein versteckter Burggarten.'];
const labels={mul:'Multiplikation',add:'Addition',sub:'Subtraktion',pow:'Potenzen',div:'Division',mix:'Klammerrechnung'};
const clone=x=>JSON.parse(JSON.stringify(x));
function load(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Game still works in memory. */}}
function remove(k){try{localStorage.removeItem(k);}catch{}}
function setupConfig(c){
 const result={...clone(E.DEFAULT),...clone(c)};
 result.weights=E.compatibleWeights(result.grade,result.weights);
 if(typeof result.deadEndLength==='number')result.deadEndLength=E.DEFAULT.deadEndLength;
 return E.applyGrade(result);
}
const wallOptions=Object.entries(E.DEAD_ENDS).map(([key,{label,min,max}])=>[key,label+' ('+min+' bis '+max+')']);
let config=clone(E.DEFAULT);
try{
 const saved=load(CFG);
 if(saved){const candidate=setupConfig(saved);E.validate(candidate);config=candidate;}
}catch{}
let state=load(STORAGE);if(!state||state.version!==1||!state.config||!state.nodes||!Array.isArray(state.path)||!state.nodes[state.path.at(-1)])state=null;
if(state){
 state.config.deadEndLength??=0;
 config=setupConfig(state.config);
 E.applyGrade(state.config);
 state.config.weights={...config.weights};
 E.refreshWorkChecks(state);
}
let step=0,mode=state?(state.endedAt!==null?'end':state.pausedAt!=null?'pause':'play'):'setup',takeover=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const person=(p,c=state?.config??config)=>`${c.avatars[p]} Spieler ${p+1}`;
const jewels=()=>Array.from({length:state.config.jokers},(_,i)=>i<state.jokers?'💎':'◇').join(' ')||'0';
const persist=()=>save(STORAGE,state);
function scene(n,c,cls=''){
 const index=['jungle','pyramid','forest'].indexOf(c.world);
 const tile=n.treasure?7:n.wall&&index>=0?6:index>=0?index*2+n.art%2:-1;
 const art=Number.isInteger(n.bonusTile)?'atlas extra atlas-'+n.bonusTile:tile<0?'s'+n.art:'atlas atlas-'+tile;
 return `<div class="scene ${art} ${cls}" role="img" aria-label="${esc(n.title)}"><div class="scene-title">${esc(n.title)}</div><div class="scene-heroes" aria-label="Spielfiguren">${c.avatars.slice(0,c.players).map(a=>`<span>${esc(a)}</span>`).join('')}</div></div>`;
}
let clearMap;
function removeMap(){
 clearMap?.();clearMap=null;
}
function track(kind){
 if(mode!=='play'||!state||state.endedAt!==null)return;
 E.activity(state,kind);
 persist();
}
modal.addEventListener('close',()=>{if(!modal.open){removeMap();track();}});
function showDialog(title,html,kind='menu'){
 track(kind);
 removeMap();modalTitle.textContent=title;modalContent.innerHTML=html;modal.scrollTop=0;if(state?.finalTaskId)lockNavigation();if(!modal.open)modal.showModal();}
function closeDialog(){if(modal.open){modal.close();track();}}
document.getElementById('closeModal').addEventListener('click',closeDialog);
function error(msg,id='error'){const d=document.getElementById(id);if(d)d.textContent=msg;}
const percent=value=>value.toLocaleString('de-DE',{maximumFractionDigits:1})+' %';
const visibleTypes=()=>['pow','add','sub','mul','div','mix'].filter(k=>E.typesFor(config.grade).includes(k));
function mixPanel(){
 const shares=E.percentages(config.weights);
 return `<div class="eyebrow">Schritt 2 von 3 · Klasse ${config.grade}</div>
  <h1>Aufgabenmix</h1>
  <p class="muted">Je größer die Zahl, desto öfter übt ihr. 0 schaltet die Rechenart aus.</p>
  <div class="weight-list">
   ${visibleTypes().map(k=>`<div class="weight">
    <label for="weight-${k}">${labels[k]}</label>
    <input id="weight-${k}" type="range" min="0" max="100" value="${config.weights[k]}" data-weight="${k}" aria-label="${labels[k]} Gewicht">
    <input type="number" id="num-${k}" data-weight="${k}" min="0" max="100" step="1" value="${config.weights[k]}" aria-label="${labels[k]} Wert">
    <output id="share-${k}" for="weight-${k} num-${k}" aria-label="${labels[k]} Anteil">${percent(shares?.[k]??0)}</output>
   </div>`).join('')}
  </div>
  <div class="total ${shares?'':'bad'}" id="total" role="status"><span>Verteilung im Spiel</span><strong id="sum">${shares?'100 %':'0 %'}</strong></div>
  <div class="form-error" id="error" role="alert">${shares?'':'Wählt mindestens eine Rechenart.'}</div>
  <div class="settings-grid">${rangeFields(config.grade).filter(([k])=>k!=='grade').map(([k,[label,opts]])=>selectField(k,label,opts)).join('')}</div>
  <div class="config-actions"><button class="outline" data-action="prev">Zurück</button><button class="primary next" id="nextBtn" data-action="next" ${shares?'':'disabled'}>Spieleinstellungen</button></div>`;
}
function setGrade(g){config.grade=g;config.weights={...E.PRESETS[g]};config.addDigits=g===3?2:3;config.subDigits=g===5?2:g===3?2:3;config.mulMode=g===5?'both':'small';config.divMode=g===5?'both':'small';config.divRest='none';config.duration=g===3?10:g===4?20:40;render();}
function options(values,sel){return values.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(t)}</option>`).join('');}
function selectField(id,title,values){return `<div class="field"><label for="${id}">${title}</label><select id="${id}" data-config="${id}">${options(values,config[id])}</select></div>`;}
function wizard(){
 header.textContent='Version '+VERSION;let inner='';
 if(step===0){inner=`<div class="eyebrow">Schritt 1 von 3</div><h1>Wählt euer Niveau</h1><p class="muted">Wählt eine Klasse und ein Labyrinth für euer Abenteuer.</p><div class="choice-grid">${[3,4,5].map(g=>`<button class="choice ${config.grade===g?'selected':''}" data-action="grade" data-value="${g}" aria-pressed="${config.grade===g}"><strong>Klasse ${g}</strong><small>${g===3?'Einmaleins und Grundrechnen':g===4?'Größere Zahlen und Division':'Potenzen und komplexere Aufgaben'}</small></button>`).join('')}</div>${selectField('world','Labyrinth',Object.entries(E.WORLDS).map(([id,w])=>[id,w.title]))}<button class="primary wide" data-action="next">Aufgaben wählen</button><button class="outline" data-action="guide">So spielt ihr · mit Beispielen</button>`;}
 if(step===1)inner=mixPanel();
 if(step===2){inner=`<div class="eyebrow">Schritt 3 von 3</div><h1>Bereit fürs Abenteuer?</h1><div class="settings-grid">${selectField('duration','Spieldauer',Array.from({length:36},(_,i)=>[i+5,`${i+5} Minuten`]))}${selectField('deadEndLength','Aufgaben bis zur Mauer',wallOptions)}${selectField('jokers','Gemeinsame Joker',[[0,'Keine'],[1,'1 Joker'],[2,'2 Joker'],[3,'3 Joker']])}${selectField('players','Spielerzahl',[[1,'1 Spieler'],[2,'2 Spieler']])}</div>
  <details class="round-options"><summary>Rätsel, Schlussphase und Schwierigkeit</summary>
   <div class="settings-grid">
    ${selectField('puzzles','Zwischenrätsel',[[1,'Freiwillig'],[0,'Aus – nur rechnen']])}
    ${selectField('correctionMinutes','Schlussphase',[[0,'Aus'],[1,'1 Minute'],[2,'2 Minuten']])}
    ${selectField('adaptive','Schwierigkeit',[[0,'Nach Spielzeit'],[1,'Passt sich an']])}
   </div>
   <p class="muted">Die Schlussphase gibt euch Zeit, offene Fehler zu finden. „Passt sich an“ macht neue Aufgaben je nach euren letzten Versuchen leichter oder schwerer. Eure Zahlenbereiche bleiben gleich.</p>
  </details><div id="distribution">${distribution()}</div><div id="avatarChoices">${avatarChoices()}</div><p class="muted">Für jeden falschen Abzweig wird eine Anzahl aus dem gewählten Bereich ausgelost. Die Spielzeit beginnt beim Betreten.</p><div class="config-actions"><button class="outline" data-action="prev">Zurück</button><button class="primary next" data-action="start">Labyrinth betreten</button></div>`;}
 app.innerHTML=`<div class="card">${step===0?scene({art:0,title:E.WORLDS[config.world].title},config,'welcome'):''}<div class="body stack"><div class="stepbar" aria-label="Schritt ${step+1} von 3">${[0,1,2].map(x=>`<span class="${x<=step?'active':''}"></span>`).join('')}</div>${inner}</div></div>`;
}
function distribution(){
 if(config.players!==2)return '';
 const share=config.playerShare;
 return `${selectField('teamEvery','Gemeinsame Teamaufgaben',[[0,'Aus'],[3,'Jede 3. Station'],[5,'Jede 5. Station'],[8,'Jede 8. Station']])}<div class="share-control">
  <label for="playerShare">Aufgabenverteilung bei Einzelaufgaben</label>
  <div class="share-labels"><span>Spieler 1 <b id="shareFirst">${share} %</b></span><span>Spieler 2 <b id="shareSecond">${100-share} %</b></span></div>
  <input id="playerShare" type="range" min="0" max="100" step="1" value="${share}" aria-valuetext="${shareText(share)}">
 </div>`;
}
function shareText(share){return `Spieler 1 ${share} %, Spieler 2 ${100-share} %`;}
function updateShare(input){
 config.playerShare=Number(input.value);
 document.getElementById('shareFirst').textContent=config.playerShare+' %';
 document.getElementById('shareSecond').textContent=(100-config.playerShare)+' %';
 input.setAttribute('aria-valuetext',shareText(config.playerShare));
}
function avatarChoices(){return Array.from({length:config.players},(_,i)=>`<div class="field" style="margin-bottom:10px"><label>Figur für Spieler ${i+1}</label><div class="avatars">${ICONS.map(a=>`<button class="avatar ${config.avatars[i]===a?'selected':''}" aria-label="Spieler ${i+1}: ${a}" aria-pressed="${config.avatars[i]===a}" data-action="avatar" data-player="${i}" data-value="${a}">${a}</button>`).join('')}</div></div>`).join('');}
function updateTotal(){
 const shares=E.percentages(config.weights);
 for(const k of visibleTypes())document.getElementById('share-'+k).textContent=percent(shares?.[k]??0);
 document.getElementById('sum').textContent=shares?'100 %':'0 %';
 document.getElementById('total').classList.toggle('bad',!shares);
 document.getElementById('nextBtn').disabled=!shares;
 error(shares?'':'Wählt mindestens eine Rechenart.');
}
function formatQ(q){return esc(q).replace(/\^(\d+)/g,'<sup>$1</sup>');}
const SIZE='mathLabyrinth.workSize',GRID='mathLabyrinth.workGrid';
let grid=load(GRID)!==false;
function toggleGrid(button){
 grid=!grid;
 save(GRID,grid);
 button.setAttribute('aria-pressed',String(grid));
 const field=button.closest?.('.work-area')?.querySelector('textarea')??document.getElementById('work');
 if(E.node(state).partner){
  document.querySelectorAll('.work-input').forEach(el=>el.classList.toggle('squared',grid));
  document.querySelectorAll('[data-action=grid]').forEach(el=>el.setAttribute('aria-pressed',String(grid)));
 }
 field.classList.toggle('squared',grid);
 field.focus({preventScroll:true});
}
function writtenWork(text){
 return text?`<div class="work-copy${grid?' squared':''}">${esc(text)}</div>`:'';
}
let size=Math.max(0,Math.min(3,Number(load(SIZE))||0));
function guide(){
 const grade=state?.config.grade??config.grade;
 showDialog('So spielt ihr',`<div class="stack guide">
  <p>Ihr wacht im Morgennebel auf. Findet zusammen den Ausgang! Zu zweit teilt ihr die Aufgaben mit dem Regler auf. Bei 50 % wechselt ihr euch ab. Beide können jederzeit übernehmen.</p>
  <h3>1 · Löst eine Aufgabe</h3>
  <p>Tragt das Ergebnis ein und drückt „Nebel lichten“. Ihr seht einen Weg, aber keine Bewertung. Beispielaufgaben sind 6 × 9 = 54, 72 : 8 = 9 und ${grade===5?'2³ = 2 × 2 × 2 = 8':'83 − 47 = 36'}.</p>
  <p>🗝️ Beim Teamschlüssel rechnet jeder einen Teil. Beide Teile sind möglichst gleich schwer. Gebt beide Antworten zusammen ab. Ein Joker hilft bei beiden Teilen.</p>
  <h3>2 · Zeigt euren Rechenweg</h3>
  <div class="help-box">${grade===3?'Beispiel für 38 + 25<pre>38 + 20 = 58\n58 + 5 = 63</pre>':'Beispiel für 24 × 13<pre>24 × 10 = 240\n24 × 3 = 72\n240 + 72 = 312</pre>'}</div>
  <p>Für den Weg zählt nur eure Antwort. Ihr könnt wie im Heft untereinander rechnen oder eine Rechnung pro Zeile schreiben. Mit „Karo“ schaltet ihr die Kästchen ein oder aus. A− und A+ ändern die Größe von Schrift und Kästchen. Hinweise zum Rechenweg bekommt ihr erst am Ende.</p>
  <details><summary>Plus und Minus mit Übertrag</summary>
   <pre>  1
  38
+ 25
----
  63

  83
- 47
  1
----
  36</pre><p>Die kleine 1 könnt ihr auch als „Übertrag: 1“ in eine eigene Zeile schreiben.</p></details>
  ${grade===3?'':`<details><summary>Schriftlich multiplizieren</summary>
   <pre>24 · 13
-------
    24
     72
   ----
    312

   24
 × 13
-----
   72
  240
-----
  312</pre><p>Ihr könnt die 240 ausschreiben oder die 24 um eine Stelle nach links rücken. Für Mal geht auch *.</p></details>
  <details><summary>Schriftlich dividieren und Probe</summary>
   <pre>156 : 3 = 52
-15
---
  06
  -6
  --
   0

Probe: 52 · 3 = 156</pre>
   <p>Bei „Mit Rest“ tragt ihr beide Zahlen getrennt ein. Bei 158 : 3 sind das 52 und Rest 2.</p>
   <pre>158 : 3 = 52 Rest 2
Probe: 52 · 3 + 2 = 158</pre></details>`}
  ${grade===5?`<details><summary>Potenzen und Klammern</summary>
   <pre>2⁵ = 2 · 2 · 2 · 2 · 2 = 32

(8 + 2^3) · 4
= (8 + 8) · 4
= 16 · 4
= 64</pre><p>Für 2⁵ könnt ihr auch 2^5 oder „2 hoch 5“ schreiben.</p></details>`:''}
  <p>Bei neuen Aufgaben bleiben die letzten zehn Rechnungen außen vor. Auch 4 × 8 und 8 × 4 zählen dabei als dieselbe Aufgabe.</p>
  <h3>3 · Findet den Weg zurück</h3>
  <p>Wie viele Aufgaben nach einem falschen Abzweig bis zur Mauer kommen, hängt von eurer gewählten Stufe ab. Erst an der Mauer erinnert euch das Spiel ans Nachprüfen. Tippt im Wegbuch auf einen Ort auf der Karte, um die Rechnung zu sehen. Auch mehrere Schritte zurück sind kostenlos. Eure letzte Antwort steht noch im Feld. Ändert sie oder bestätigt sie mit „Antwort beibehalten“. Das klappt auch zu zweit.</p>
  <p>💎 Ein gemeinsamer Joker zeigt euch beim Rechnen die Schritte. An einer Mauer zeigt er, wo ihr falsch abgebogen seid. Ihr könnt jede Hilfe kopieren und kostenlos wieder öffnen. Übernehmt die Schritte ins Rechenblatt oder hängt sie an eure Notizen an. Füllt die Fragezeichen selbst aus.</p>
  <h3>🎒 Euer Rucksack</h3>
  <p>Ihr sammelt bis zu zwei von zehn Gegenständen ein. Ist euer Rucksack voll, kann ein Gegenstand für das nächste Rätsel wechseln. Am vierten neuen Ort und danach alle sechs neuen Orte wartet ein kleines Rätsel. Öffnet das Rätsel und wählt einen Gegenstand. Oder rechnet direkt weiter. Im dritten Schritt könnt ihr die Rätsel auch ausschalten. Ihr dürft es mehrmals versuchen. Für jedes gelöste Rätsel bekommt ihr einen Stern und füllt einen leeren Jokerplatz auf, falls einer frei ist.</p>
  <h3>4 · Öffnet den Ausgang</h3>
  <p>Die Uhr läuft auch im Wegbuch und in Menüs weiter. Kurz vor Schluss öffnet eine richtige neue Aufgabe auf dem Hauptweg den Ausgang. Bei 0:00 dürft ihr die aktuelle Aufgabe in Ruhe fertig rechnen. Die Antwort zählt noch. Mit „Pause“ stoppt ihr die Uhr für bis zu fünf Minuten. Danach läuft sie von selbst weiter.</p>
  <p>Im dritten Schritt könnt ihr eine Schlussphase wählen. Sind nach der letzten Aufgabe noch Fehler auf eurem Weg offen, habt ihr eine oder zwei Minuten zum Prüfen. Ändert die Antworten und tippt pro Station auf „Prüfen“. Sind alle Fehler behoben, öffnet sich der Ausgang.</p>
  <h3>5 · Entdeckt eure Schätze</h3>
  <p>Leere Jokerplätze können sich unterwegs wieder füllen. Das klappt besonders oft, wenn ihr eine schwere Aufgabe gleich ohne Hilfe löst.</p>
  <p>🏅 Für jede gelöste schwere oder sehr schwere Aufgabe ist eine Medaille sicher. Bei leichteren Aufgaben entscheidet auch das Glück. Die Schwierigkeit hängt von der Rechnung und eurer Klasse ab. Im Team zählt der schwierigere Teil.</p>
  <p>🥇 Gold gibt es im ersten Versuch, 🥈 Silber im zweiten. Mit Joker oder ab dem dritten Versuch gibt es 🥉 Bronze. Die Medaillen seht ihr am Ende, auch nach Ablauf der Uhr.</p>
  <details><summary>Wie bekomme ich Abzeichen?</summary>
  <ul><li>🔎 Fehlerdetektiv – Verbessere deinen eigenen Fehler ohne Joker.</li>
  <li>🧩 Rätselprofi – Löst an drei verschiedenen Orten ein Rätsel.</li>
  <li>🕵️ Spürnase – Verbessere drei eigene Fehler ohne Joker.</li>
  <li>🌱 Trainingsstar – Löse im Training drei ähnliche Fehler- oder Jokeraufgaben gleich allein richtig.</li>
  <li>⚡ Blitzrechner – Löse fünf kleine Malaufgaben einzeln beim ersten Mal ohne Joker in zusammen unter 20 Sekunden. Eure schnellste Fünfergruppe zählt.</li>
  <li>🔥 Deine längste Serie zählt. Ab 10 richtigen Aufgaben in Folge bist du 🥉 Rechentalent, ab 20 🥈 Rechenprofi, ab 30 🥇 Rechenmeister und ab 50 💎 Mathelegende. Eine Korrektur zählt mit. Jede Aufgabe zählt nur einmal.</li>
  <li>🧠 Potenzmeister – Löse drei Potenzaufgaben auf Anhieb.</li>
  <li>🤝 Teamhelden – Löst beide Teile beim ersten Versuch richtig.</li>
  <li>💎 Jokersparer – Spielt mit Jokern bis zum Schluss, ohne einen zu nutzen.</li></ul></details>
  <p>Am Ende könnt ihr die Fehleranalyse aufklappen. „Fehler trainieren“ startet ein neues Labyrinth mit ähnlichen Aufgaben. Das geht auch, wenn ihr eine Aufgabe mit einem Joker gelöst habt.</p>
  <button class="primary" data-action="close">Verstanden</button></div>`);
}
const ranges={
 grade:['Niveau',[[3,'Klasse 3'],[4,'Klasse 4'],[5,'Klasse 5']]],
 addDigits:['Addition',[[2,'Bis 2-stellig'],[3,'Bis 3-stellig']]],
 subDigits:['Subtraktion',[[2,'Bis 2-stellig'],[3,'Bis 3-stellig']]],
 mulMode:['Multiplikation',[['small','Kleines 1×1'],['large','Großes 1×1'],['both','Beides']]],
 divMode:['Division',[['small','Klein (bis 100)'],['large','Groß (bis 999)'],['both','Beides']]],
 divRest:['Divisionsaufgaben',[['none','Ohne Rest'],['with','Mit Rest']]]
};
function rangeFields(grade){
 return Object.entries(ranges).filter(([k])=>grade!==3||!['mulMode','divMode','divRest'].includes(k));
}
function rangeInputs(c){
 return rangeFields(c.grade).map(([k,[label,opts]])=>`<div class="field"><label for="range-${k}">${label}</label><select id="range-${k}">${options(opts,c[k])}</select></div>`).join('');
}
function rangeMenu(){
 const n=E.node(state);
 const canReplace=E.canReplace(state);
 showDialog('Zahlenbereich ändern',`<div class="stack"><p>Gilt für neue Aufgaben. Eure bisherigen Rechnungen bleiben erhalten.</p>
  <div id="rangeFields" class="settings-grid">${rangeInputs(state.config)}</div>
  ${canReplace?`<label class="row"><input type="checkbox" id="replaceTask"> Auch die offene Aufgabe ${formatQ(n.task.q)} ersetzen und Eingabe löschen</label>`:'<p class="muted">Besuchte Aufgaben und Aufgaben mit Joker bleiben erhalten.</p>'}
  <button class="primary" data-action="applyRange">Übernehmen</button></div>`);
}
function readRanges(){
 const values={};
 for(const k of Object.keys(ranges)){
  const input=document.getElementById('range-'+k);
  if(!input)continue;
  const value=input.value;
  values[k]=typeof state.config[k]==='number'?Number(value):value;
 }
 return values;
}
function applyRange(){
 const replaced=E.changeRange(state,readRanges(),document.getElementById('replaceTask')?.checked);
 config=setupConfig(state.config);save(CFG,config);persist();closeDialog();
 if(replaced)render();
}
function workRows(text=''){
 return Math.max(2+size*2,Math.min(10,text.split('\n').length));
}
function resizeWork(delta,button){
 size=Math.min(3,Math.max(0,size+delta));save(SIZE,size);
 for(const suffix of E.node(state).partner?['','2']:['']){
 const field=document.getElementById('work'+suffix);
 field.style.fontSize=(16+size*3)+'px';
 field.style.setProperty('--cell',(20+size*4)+'px');
 field.style.height='auto';field.rows=workRows(field.value);
 document.getElementById('smaller'+suffix).disabled=size===0;
 document.getElementById('bigger'+suffix).disabled=size===3;
 }
 (button.closest?.('.work-area')?.querySelector('textarea')??document.getElementById('work')).focus({preventScroll:true});
}
function activePlayer(){
 const assigned=state.assigned[E.node(state).id];
 return takeover?1-assigned:assigned;
}
function taskFields(t,p,suffix='',team=false){
 const n=E.node(state);
 const prev=state.attempts.slice().reverse().find(a=>a.id===n.id&&(!team||a.player===p));
 const [value='',rest='']=prev?String(prev.value).split(' Rest '):[];
 const name='Spieler '+(p+1);
 const work=`<div class="work-area">
  <div class="row between work-tools"><label for="work${suffix}">Rechenweg (freiwillig)</label>
    <div class="work-controls"><button type="button" data-action="grid" aria-pressed="${grid}" title="Kästchen ein- oder ausschalten"><span aria-hidden="true"></span>Karo</button>
    <button type="button" id="smaller${suffix}" data-action="size" data-value="-1" aria-label="Schrift und Feld verkleinern" ${size===0?'disabled':''}>A−</button>
    <button type="button" id="bigger${suffix}" data-action="size" data-value="1" aria-label="Schrift und Feld vergrößern" ${size===3?'disabled':''}>A+</button></div></div>
  <textarea class="work-input${grid?' squared':''}" id="work${suffix}" spellcheck="false" autocorrect="off" autocapitalize="off" wrap="off" maxlength="2000" placeholder="Eine Rechnung pro Zeile oder untereinander" rows="${workRows(prev?.work)}" style="font-size:${16+size*3}px;--cell:${20+size*4}px">\n${esc(prev?.work)}</textarea></div>`;
 return `<div class="row between"><div class="active-player"><span>${esc(state.config.avatars[p])}</span> ${name}${team?'':' ist dran'}</div>
   ${!team&&state.config.players===2?`<button type="button" class="quiet" data-action="takeover">Spieler ${2-p} übernimmt</button>`:''}</div>
  <div class="formula" aria-label="${esc(t.q)}">${formatQ(t.q)}</div>
  ${prev?`<div class="muted">Bisherige Antwort: ${esc(prev.value)}</div>`:''}
  ${t.work&&!team?work:`<details ${prev?.work?'open':''}><summary>Rechenweg notieren</summary>${work}</details>`}
  <div class="answer-row${t.remainder!==undefined?' with-rest':''}"><input id="result${suffix}" value="${esc(value)}" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]+" aria-label="Ergebnis${team?' '+name:''}" placeholder="Ergebnis" required>
  ${t.remainder!==undefined?`<input id="remainder${suffix}" value="${esc(rest)}" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]+" aria-label="Rest${team?' '+name:''}" placeholder="Rest" required>`:''}
  ${team?'':submitButton(n)}</div>`;
}
function submitLabel(team,unchanged){
 if(unchanged)return team?'Antworten beibehalten':'Antwort beibehalten';
 return team?'Gemeinsam abgeben':'Nebel lichten';
}
function submitButton(n){
 const replay=state.attempts.some(a=>a.id===n.id);
 return `<button type="submit" class="primary">${submitLabel(!!n.partner,replay)}</button>`;
}
function updateSubmit(){
 if(mode!=='play'||state.finalTaskId)return;
 const n=E.node(state);
 if(!state.attempts.some(a=>a.id===n.id))return;
 const fields=document.querySelectorAll('#answerForm input');
 const unchanged=Array.from(fields).every(input=>input.value===input.defaultValue);
 document.querySelector('#answerForm button[type=submit]').textContent=submitLabel(!!n.partner,unchanged);
}
function currentTask(){
 const n=E.node(state);
 return `<form class="task-panel" id="answerForm">
  ${n.partner?`<strong>🗝️ Teamschlüssel · Löst beide Teile gemeinsam</strong>
    <div class="team-pair"><section>${taskFields(n.task,0,'',true)}</section><section>${taskFields(n.partner,1,'2',true)}</section></div>
    ${submitButton(n)}`:taskFields(n.task,activePlayer())}
  <p class="notice" id="answerError" role="alert"></p></form>`;
}
function focusResult(){
 const result=document.getElementById('result');
 result?.focus?.();
 if(result?.value&&result.value===result.defaultValue)result.select?.();
}
function switchPlayer(){
 takeover=!takeover;
 const p=activePlayer();
 document.querySelector('.active-player').innerHTML=`<span>${esc(state.config.avatars[p])}</span> Spieler ${p+1} ist dran`;
 document.querySelector('[data-action=takeover]').textContent=`Spieler ${2-p} übernimmt`;
 focusResult();
}
function stepLabel(count){return count===1?'1 Schritt zurück':count+' Schritte zurück';}
function returnButtons(expanded){
 const options=E.returnOptions(state,expanded?Math.max(4,E.deadEndRange(state.config.deadEndLength).max+1):2);
 if(!options.length)return '';
 return `<div class="return-options">${options.map(({steps,task,title})=>
  `<button class="outline" data-action="back" data-value="${steps}" aria-label="${stepLabel(steps)} zu ${esc(title)}, ${esc(task)}">← ${stepLabel(steps)} <strong>${formatQ(task)}</strong></button>`
 ).join('')}</div>`;
}
function backpack(){
 const n=E.node(state),task=E.challenge(state);
 if(task)return `<div class="puzzle"><strong>🎒 ${esc(task[0])}</strong>
  <div class="choices"><button class="outline" data-action="puzzle">Rätsel öffnen</button></div>
  <small>Freiwillig · Ihr könnt auch direkt rechnen.</small></div>`;
 if(n.challenge?.done)return `<div class="discovery">⭐ Rätsel gelöst! ${n.challenge.refill?'Ein Jokerplatz wurde aufgefüllt.':''}</div>`;
 if(!state.bag?.length)return '';
 const found=n.pickup&&state.lastDirection&&state.bag.includes(n.pickup)&&!state.attempts.some(a=>a.id===n.id);
 return `<div class="gear-line">🎒 ${found?'Eingesammelt':'Rucksack'} · ${state.bag.map(k=>esc(E.gear[k].name)).join(' · ')}</div>`;
}
function showPuzzle(){
 if(mode!=='play')return;
 const task=E.openPuzzle(state);
 if(!task)return;
 showDialog('🎒 '+task[0],`<div class="stack">
  <p>${esc(task[1])}</p>
  ${state.bag.map(key=>`<button class="outline" data-action="gear" data-value="${esc(key)}">${esc(E.gear[key].name)}</button>`).join('')}
  <div id="puzzleNote" role="status"></div>
  <button class="primary" data-action="close">Weiterrechnen</button>
 </div>`,'puzzle');
}
function chooseGear(key){
 if(mode!=='play')return;
 const accepted=E.useGear(state,key);
 if(accepted===false){persist();return error('Probiert den anderen Gegenstand.','puzzleNote');}
 if(!accepted)return;
 closeDialog();
 persist();
 // Update only the riddle and Joker controls, leaving both players’ work untouched.
 document.getElementById('backpack').innerHTML=backpack();
 const jewelsView=document.getElementById('jewelStatus');
 jewelsView.textContent=jewels();
 jewelsView.setAttribute('aria-label',state.jokers+' Joker');
 document.querySelector('[data-action=help]').disabled=!E.helpStatus(state).available;
 focusResult();
}
function finaleScreen(){
 header.innerHTML='<span>Schlussphase</span><button class="abort" data-action="confirmEnd">Beenden</button>';
 const forms=E.reviewRows(state).map((parts,i)=>`
  <form class="fix-row" data-review="${i}">
   <div>
    <small>${esc(parts[0].title)}</small>
    ${parts.map((a,j)=>{
     const [value,rest]=String(a.value).split(' Rest ');
     const field=(label,v)=>`<input id="${label}-${i}-${j}" value="${esc(v)}" inputmode="numeric" pattern="[0-9]+" autocomplete="off" required aria-label="${label} für ${esc(a.task)}">`;
     return `<div class="fix-input"><strong>${esc(state.config.avatars[a.player])} ${formatQ(a.task)} =</strong>
      ${field('Ergebnis',value)}${rest===undefined?'':' Rest '+field('Rest',rest)}</div>`;
    }).join('')}
   </div>
   <button class="outline" type="submit">Prüfen</button>
  </form>`).join('');
 app.innerHTML=`<div class="card review-card"><div class="review-time"><strong>🔍 Findet die Fehler</strong><span id="headerTimer" class="timer"></span></div>
  <div class="body"><p>Prüft euren Weg von der letzten Aufgabe zurück zum Start. Ändert eine Station und tippt auf „Prüfen“. Richtige Antworten bleiben erhalten.</p>
  <p class="notice" role="status" id="fixNotice"></p>${forms}</div></div>`;
 tick();
}
function submitReview(form){
 const i=Number(form.dataset.review),row=E.reviewRows(state)[i];
 if(!row)return;
 try{
  const inputs=row.map((a,j)=>({
   value:document.getElementById('Ergebnis-'+i+'-'+j).value,
   rest:document.getElementById('Rest-'+i+'-'+j)?.value
  }));
  E.correct(state,row[0].id,inputs);
  persist();
  if(state.endedAt!==null){mode='end';render();return;}
  const latest=E.reviewRows(state)[i];
  latest.forEach((a,j)=>{
   const [value,rest]=String(a.value).split(' Rest ');
   document.getElementById('Ergebnis-'+i+'-'+j).value=value;
   if(rest!==undefined)document.getElementById('Rest-'+i+'-'+j).value=rest;
  });
  form.querySelector('button').textContent='Geprüft';
  error('Es ist noch ein Fehler offen. Prüft euren Weg weiter.','fixNotice');
 }catch(err){error(err.message,'fixNotice');}
}
function game(){
 if(state.finale)return finaleScreen();
 const n=E.node(state),known=E.knownWall(state),closed=!n.wall&&E.exploredEnds(state).has(n.id);
 const revisiting=state.attempts.some(a=>a.id===n.id);
 const direction=state.lastDirection==='geradeaus'?'Der Weg führt geradeaus. ':state.lastDirection?`Der Weg führt nach ${state.lastDirection}. `:'';
 let narration=state.path.length===1&&!E.WORLDS[state.config.world]?.places?'Überall liegt Morgennebel. Eine Rechnung weist euch den Weg.':direction+(n.caption??E.WORLDS[state.config.world]?.story?.[n.art]??DESC[n.art]);
 if(revisiting)narration='Prüft eure Eingabe. Ihr könnt sie ändern, beibehalten oder weiter zurückgehen.';
 if(n.wall)narration=direction+(known?'Diese Mauer kennt ihr schon.':'Vor euch steht eine Mauer. Wohin möchtet ihr zurückgehen?');
 if(closed)narration='Ihr habt beide Wege von hier bis zu einer Mauer erkundet. Geht weiter zurück.';
 if(state.foundNow)narration='💎 Ihr habt einen Joker gefunden! '+narration;
 const review=closed?`<div class="task-panel"><h3>${n.partner?'Teamaufgabe · siehe Wegbuch':formatQ(n.task.q)}</h3><span>Letzte Antwort: ${state.attempts.slice().reverse().find(a=>a.id===n.id).value}</span></div>`:'';
 header.innerHTML='<span>⏱ <span id="headerTimer" class="timer"></span></span><button class="abort pause" aria-label="Pause" data-action="pause">Ⅱ <span>Pause</span></button><button class="abort" data-action="confirmEnd">Abbrechen</button>';
 app.innerHTML=`<div class="card">
   <div class="session"><span>${state.config.avatars.slice(0,state.config.players).map(esc).join(' ')} · ${state.practice?'Training · ':''}${state.attempts.length} Rechenschritte</span><span id="jewelStatus" class="jewels" aria-label="${state.jokers} Joker">${jewels()}</span></div>
   ${scene(n,state.config)}
   <div class="game-body">
    ${n.wall?'<h2>Sackgasse</h2>':''}
    <p class="narration" id="narration" role="status">${esc(narration)}</p>
    ${n.wall?'<button class="review" data-action="checkRoute">Prüft gemeinsam eure früheren Rechnungen. <strong>Wegbuch öffnen ↗</strong></button>':''}
    <div id="backpack" aria-live="polite">${backpack()}</div>
    ${n.wall?'':closed?review:currentTask()}
    ${returnButtons(n.wall||closed)}
    <div class="toolbar nav-tools ${n.wall?'wall-buttons':''}">
     <button class="outline" data-action="history" aria-label="Wegbuch – Karte und Tagebuch">🗺 Wegbuch</button>
     <button class="outline" data-action="range">Zahlenbereich</button>
     ${helpButton()}
     <button class="outline" data-action="guide">Spielanleitung</button>
    </div>
   </div>
  </div>`;
 tick();
 if(mode==='play'&&!n.wall&&!closed)focusResult();
}
function history(){
 const model=window.MazeMap.layout(state);
 const number=new Map(model.places.map(p=>[p.id,p.number]));
 const {route,archive}=E.journal(state);
 const entries=new Map([...route,...archive].map(a=>[a.id,a]));
 const incoming=new Map(state.edges.map(e=>[e.to,e]));
 const active=new Set(state.path);
 const ends=E.exploredEnds(state);
 const here=E.node(state).id;
 function row(id,preview=false){
  const n=state.nodes[id],entry=entries.get(id),edge=incoming.get(id);
  const last=entry?.visits.at(-1),steps=entry?.steps;
  const dir=edge?`${window.MazeMap.arrows[edge.dir]}${active.has(id)?'':' von '+esc(state.nodes[edge.from].title)}`:'Start';
  const visits=entry?.visits||[];
  const more=visits.length>1||last?.work||last?.partner?.work?`<details><summary>${visits.length>1?visits.length+' Versuche':'Rechenweg'}</summary>
   <ol>${visits.map(a=>`<li>${esc(person(a.player))} · ${a.value}${writtenWork(a.work)}${a.partner?`<br>${esc(person(1))} · ${a.partner.value}${writtenWork(a.partner.work)}`:''}</li>`).join('')}</ol></details>`:'';
  const back=steps>0&&mode==='play'&&!state.finalTaskId?`<button class="history-btn" data-action="jump" data-id="${esc(id)}" aria-label="${stepLabel(steps)} zu ${esc(n.title)}">↶ ${stepLabel(steps)}</button>`:id===here?'<span class="pill">Ihr seid hier</span>':'';
  return `<li class="place ${entry&&!preview?'journal-row':''} ${id===here?'here':''}">
   <div><small>Nr. ${number.get(id)} · ${dir}</small><strong>${n.wall?'🧱 Sackgasse':esc(n.title)}${!n.wall&&ends.has(id)?' · Wege erkundet':''}</strong>
    ${n.task?formatQ(n.task.q):''}${last?` · ${esc(state.config.avatars[last.player])} Antwort: ${last.value}`:''}
    ${n.partner?`<br>${formatQ(n.partner.q)}${last?.partner?` · ${esc(person(1))} · ${last.partner.value}`:''}`:''}
    ${more}</div>${back}</li>`;
 }
 const old=state.visited.filter(id=>!active.has(id));
 showDialog('Wegbuch',`<div class="map-book">
  ${window.MazeMap.markup(model)}
  <p class="map-hint">Tippt auf eine Station, um die Rechnung zu sehen.</p>
  <ul id="map-place" aria-live="polite"></ul>
  <details class="all-places"><summary>Alle Einträge (${state.visited.length})</summary>
   <ol class="journal">${state.path.slice().reverse().map(id=>row(id)).join('')}</ol>
   ${old.length?`<h3>Frühere Wege</h3><ul class="journal archive">${old.map(id=>row(id)).join('')}</ul>`:''}
  </details>
 </div>`,'book');
 clearMap=window.MazeMap.attach(modalContent.querySelector('.maze-board'),model,p=>{
  document.getElementById('map-place').innerHTML=row(p.id,true);
 });
}
const freeHelpLabel='💎 Joker · gratis';
function helpButton(){
 const {available,unlocked}=E.helpStatus(state);
 return `<button class="outline" data-action="help" ${available?'':'disabled'}>${unlocked?freeHelpLabel:'💎 Joker'}</button>`;
}
function helpMenu(){
 const {type,available,unlocked}=E.helpStatus(state);
 if(!available)return;
 if(unlocked)return useHelp();
 const wall=type==='detour';
 showDialog('Joker einsetzen?',`<div class="stack"><p>${jewels()} · ${state.jokers} übrig</p>
  <p>${wall?'Seht die Rechnung, die euch in diese Sackgasse geführt hat.':'Seht den Rechenweg. Den letzten Schritt löst ihr selbst.'} Diese Hilfe könnt ihr danach kostenlos wieder öffnen.</p>
  <button class="primary" data-action="useHelp">${wall?'Abzweig zeigen':'Rechenhilfe'} (1 Joker)</button>
  <button class="outline" data-action="close">Keinen Joker verwenden</button></div>`,'help');
}
async function copyHelp(text,notice){
 try{
  await navigator.clipboard.writeText(text);
  notice.textContent='Kopiert!';
 }catch{
  // Local files and some browsers do not grant clipboard access.
  if(!notice.isConnected)return;
  notice.textContent='Der Text ist markiert. Wählt „Kopieren“ oder drückt ⌘C oder Strg+C.';
  const field=document.createElement('textarea');
  field.className='work-copy help-fallback';
  field.readOnly=true;
  field.wrap='off';
  field.rows=Math.min(8,text.split('\n').length);
  field.setAttribute('aria-label','Jokertext zum Kopieren');
  field.value=text;
  notice.append(field);
  field.focus();
  field.select();
  field.setSelectionRange(0,text.length);
 }
}
function insertHelp(text,append,confirmed=false,suffix=''){
 const field=document.getElementById('work'+suffix);
 if(!field||mode!=='play')return;
 const before=field.value;
 const confirmation=document.getElementById('replaceHelp');
 const notice=document.getElementById('helpNotice');
 if(!append&&before.trim()&&before!==text&&!confirmed){
  confirmation.hidden=false;
  document.getElementById('keepWork').focus();
  return;
 }
 const prefix=append&&before?before+(before.endsWith('\n')?'':'\n'):'';
 const next=prefix+text;
 if(next.length>field.maxLength||next.split(/[\n;]/).filter(x=>x.trim()).length>35){
  notice.textContent='Zu wenig Platz. Eure Notizen bleiben erhalten. Ihr könnt die Hilfe kopieren.';
  return;
 }
 const panel=field.closest('details');
 if(panel)panel.open=true;
 field.value=next;
 field.rows=workRows(next);
 closeDialog();
 field.focus();
 const index=next.lastIndexOf('?');
 if(index>=prefix.length)field.setSelectionRange(index,index+1);
 else field.setSelectionRange(next.length,next.length);
}
function useHelp(suffix=''){
 const {available,unlocked}=E.helpStatus(state);
 if(!available)return;
 const h=E.help(state);
 if(!unlocked){
  persist();
  const j=document.getElementById('jewelStatus');
  j.textContent=jewels();j.setAttribute('aria-label',`${state.jokers} Joker`);
  document.querySelector('[data-action=help]').textContent=freeHelpLabel;
 }
 const wall=h.type==='detour';
 const team=!!h.partnerLines;
 const shown=suffix?h.partnerLines:h.lines;
 const tabs=team?`<div class="split"><button data-action="hintPart" data-value="" aria-pressed="${!suffix}">${esc(person(0))}</button><button data-action="hintPart" data-value="2" aria-pressed="${!!suffix}">${esc(person(1))}</button></div>`:'';
 const content=wall?`<p>Am Ort „${esc(h.title)}“ seid ihr falsch abgebogen.</p>
   <div class="help-box"><strong>${formatQ(h.task)}</strong> · Eure Antwort: ${h.value}
    ${writtenWork(h.work)}</div>
   <button class="primary" data-action="jump" data-id="${esc(h.id)}">Zu dieser Aufgabe zurück</button>`:
  `${tabs}<h3>${formatQ((suffix?E.node(state).partner:E.node(state).task).q)}</h3><div class="help-box">${shown.map(line=>`<p class="help-step">${esc(line)}</p>`).join('')}</div>`;
 const text=wall?[`Ort: ${h.title}`,h.task,`Eure Antwort: ${h.value}`,h.work].filter(Boolean).join('\n'):shown.join('\n');
 showDialog(wall?'Der falsche Abzweig':'Euer Rechenweg',`<div class="stack">${content}
  <p class="muted">${state.jokers} Joker übrig · Erneut öffnen ist kostenlos.</p>
  ${wall?'':`<div class="split help-actions">
   <button type="button" class="primary" id="insertHelp">Ins Rechenblatt übernehmen</button>
   <button type="button" class="outline" id="appendHelp" ${document.getElementById('work'+suffix).value?'':'disabled'}>An eigenen Rechenweg anhängen</button>
  </div>
  <div id="replaceHelp" class="help-box" hidden>
   <p>Wollt ihr eure Notizen durch den Jokertext ersetzen?</p>
   <div class="split"><button type="button" id="keepWork" class="outline">Behalten</button>
    <button type="button" id="confirmHelp" class="primary">Ja, ersetzen</button></div>
  </div>`}
  <div class="split help-actions"><button type="button" class="outline" id="copyHelp">${wall?'Hinweis kopieren':'Rechenweg kopieren'}</button>
   <button class="outline" data-action="close">Weiterspielen</button></div>
  <div id="helpNotice" role="status"></div></div>`,'help');
 const notice=document.getElementById('helpNotice');
 document.getElementById('copyHelp').addEventListener('click',()=>copyHelp(text,notice));
 if(!wall){
  document.getElementById('insertHelp').addEventListener('click',()=>insertHelp(text,false,false,suffix));
  document.getElementById('appendHelp').addEventListener('click',()=>insertHelp(text,true,false,suffix));
  document.getElementById('confirmHelp').addEventListener('click',()=>insertHelp(text,false,true,suffix));
  document.getElementById('keepWork').addEventListener('click',()=>{
   document.getElementById('replaceHelp').hidden=true;
   document.getElementById('appendHelp').focus();
  });
 }
}
function workStatus(check){
 if(!check)return '';
 if(check.valid)return 'Rechenschritte stimmen';
 if(check.issue==='power')return 'Potenz prüfen';
 if(check.issue==='unrelated')return 'Bezug zur Aufgabe unklar';
 if(check.errors?.length)return 'Rechenfehler';
 return 'Nicht vollständig geprüft';
}
function workNote(a){
 const check=a.workCheck;
 if(!check||check.valid)return '';
 if(check.issue==='power'){
  const [base,count]=a.task.match(/\d+/g);
  return `Die Hochzahl sagt, wie oft die ${base} als Faktor vorkommt. Schreibt die ${base} also ${count}-mal als Faktor auf.`;
 }
 if(check.issue==='unrelated')return 'Die einzelnen Rechnungen stimmen. Wie kommt ihr von der Aufgabe zu diesen Schritten?';
 if(check.issue==='missing')return 'Bei dieser Aufgabe hilft es, die Rechenschritte aufzuschreiben.';
 if(check.issue==='unfinished')return 'Im Jokertext ist noch ein Fragezeichen offen.';
 if(check.issue==='format')return 'Die App konnte den Rechenweg nicht lesen. Schaut euch die Beispiele in der Anleitung an.';
 if(check.issue==='sum')return 'Die Teilergebnisse passen zusammen. Schreibt ihre Summe noch als letzte Zeile auf.';
 if(check.errors?.length)return 'Prüft '+(check.errors.length===1?'Zeile ':'die Zeilen ')+check.errors.join(', ')+'.';
 return 'Der letzte Schritt passt nicht zur Eingabe.';
}
function workSummary(){
 const notes=[],correct=[];
 for(const [i,a] of state.attempts.entries()){
  const check=a.workCheck;
  if(!check)continue;
  const item=`<li><strong>Nr. ${i+1} · ${formatQ(a.task)}</strong> · Eingabe ${a.value} · ${esc(person(a.player))}
   ${writtenWork(a.work)}
   ${check.valid?'':`<div><strong class="${check.errors?.length?'no':'work-unclear'}">${workStatus(check)}</strong> · ${esc(workNote(a))}</div>`}</li>`;
  (check.valid?correct:notes).push(item);
 }
 const group=(title,items)=>items.length?`<details class="help-box"><summary>${title} (${items.length})</summary>
  <p>Für die Wertung zählt nur das Ergebnis.</p><ul class="stack">${items.join('')}</ul></details>`:'';
 return group('Hinweise zum Rechenweg',notes)+group('Rechenschritte stimmen',correct);
}
function home(){
 closeDialog();state=null;remove(STORAGE);mode='setup';step=0;takeover=false;render();
}
function confirmHome(){
 if(mode!=='play'&&mode!=='pause')return home();
 showDialog('Zur Startseite?',`<div class="stack"><p>Damit brecht ihr die Runde ab und löscht den Spielstand. Über „Abbrechen“ bekommt ihr vorher eine Auswertung.</p>
  <button class="primary" data-action="close">Weiterspielen</button>
  <button class="outline" data-action="leave">Runde verlassen</button></div>`);
}
function seconds(ms){
 return Number.isFinite(ms)?(ms/1000).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' s':'–';
}
const timeNote='Der Median ist die mittlere Zeit, wenn man alle Zeiten der Größe nach sortiert. Die Antwortzeit enthält die Zeit in anderen Fenstern. Geöffnete Rätsel zählen ab Version 0.7.0 getrennt. Je Aufgabe zählt hier der erste Versuch. Bei Teamaufgaben zählt für beide die Zeit bis zur gemeinsamen Abgabe. Pausen zählen nicht mit. Die Zeit läuft vom Anzeigen bis zur Abgabe, auch beim Lesen und Nachdenken. Ältere Versuche ohne Zeitmessung bleiben beim Durchschnitt außen vor.';
const learningNote='„Direkt gelöst“ zählt eigene Aufgaben, die beim ersten Versuch ohne Joker stimmen. „Selbst korrigiert“ bedeutet, dass dieselbe Person ohne Joker nachgebessert hat. Übernahmen zählen pro Abgabe und können sich mit den anderen Angaben überschneiden.';
function learningRows(st){
 return [['Direkt gelöst',st.independent],['Mit Joker gelöst',st.withHelp],['Selbst korrigiert',st.selfCorrected],['Übernahmen',st.takeovers]];
}
function typeRows(st,team){
 return st.byType.map(row=>[labels[row.type],row.first?row.firstRight+'/'+row.first:'–',
  seconds(row.averageMs),seconds(row.medianMs),...(team?[row.jokers]:[])]);
}
function typeTable(st,team){
 const rows=typeRows(st,team);
 if(!rows.length)return '<p class="muted">Noch keine Antworten.</p>';
 return '<div class="table-wrap"><table class="report-table types"><thead><tr><th>Rechenart</th><th>Direkt richtig</th><th>Ø Zeit</th><th>Median</th>'+
  (team?'<th>Joker</th>':'')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function learningGrid(st){
 return '<dl class="learning-grid">'+learningRows(st).map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
function learningSummary(st){
 const players=st.per.length<2?'':st.per.map(p=>'<details class="learning-player"><summary>'+esc(person(p.player))+
  ' · '+p.firstRight+'/'+p.first+' beim ersten Versuch</summary>'+typeTable(p,false)+learningGrid(p)+'</details>').join('');
 const repeat=st.repeat.length?'<details class="learning-player"><summary>Noch einmal üben ('+st.repeat.length+')</summary><ul class="practice-list">'+
  st.repeat.map(r=>'<li><strong>'+formatQ(r.task)+'</strong> · '+esc(person(r.player))+' · '+esc(r.reason)+'</li>').join('')+'</ul></details>':'';
 return '<section class="learning stack"><h2>Nach Rechenart</h2>'+typeTable(st,true)+learningGrid(st)+
  '<details><summary>Wie wird gezählt?</summary><p>'+timeNote+'</p><p>'+learningNote+'</p><p>Die Joker gehören dem Team. An der Mauer zählt der Joker zur Aufgabe am falschen Abzweig.</p></details>'+
  players+repeat+'</section>';
}
const longerNote='Diese Einzelaufgaben waren gleich richtig. Sie dauerten mindestens 10 Sekunden und mindestens 1,5-mal so lange wie deine mittlere Zeit bei dieser Rechenart. Wir vergleichen ab drei richtigen Erstversuchen ohne Joker. Lesen und Menüs zählen mit. Die Zeit im Rätsel wird abgezogen.';
function longerText(row){
 return 'Nr. '+row.number+' · '+person(row.player)+' · '+row.task+' · '+seconds(row.ms)+' (Median '+labels[row.type]+' '+seconds(row.typical)+')';
}
function timeHighlights(st){
 const speeds=st.per.filter(p=>p.fastest);
 return `${speeds.map(p=>`<p>⚡ ${esc(person(p.player))} · ${E.speedText(p.fastest)}</p>`).join('')}
  ${st.longer.length?`<details class="longer"><summary>⏱️ Hier hast du länger nachgedacht (${st.longer.length})</summary>
  <p>${longerNote}</p><ul>${st.longer.map(row=>`<li>${formatQ(longerText(row))}</li>`).join('')}</ul></details>`:''}`;
}
function puzzleSummary(st){
 if(state.config.puzzles===0)return 'Rätsel ausgeschaltet';
 const p=st.puzzles;
 return `Angeboten: ${p.offered} · Geöffnet: ${p.opened} · Gelöst: ${p.solved} · Übersprungen: ${p.skipped} · Versucht und offen: ${p.unfinished} · Fehlversuche: ${p.misses}`;
}
function reportText(){
 const st=E.stats(state),lines=['# mathLabyrinth – Spielbericht','',
  '- Spielversion: '+VERSION,
  '- Ergebnis: '+(state.reason==='exit'?'Ausgang gefunden':state.reason==='time'?'Zeit abgelaufen':'Spiel beendet'),
  '- Datum: '+new Date(state.startedAt).toISOString(),
  '- Klasse: '+state.config.grade,
  '- Spieldauer: '+fmt(st.seconds)+' (Limit: '+state.config.duration+' Min.)',
  '- Antworten: '+st.right+'/'+st.attempts+' richtig',
  '- Erstantworten: '+st.firstRight+'/'+st.first+' richtig',
  '- Korrigierte Erstantworten: '+st.corrected,
  '- Sackgassen: '+st.walls+' ('+st.uniqueWalls+' unterschiedliche)',
  '- Rückkehrentscheidungen: '+st.returns+' ('+st.returnSteps+' Schritte)',
  '- Labyrinth: '+(E.WORLDS[state.config.world]??E.WORLDS.mist).title,
  '- Pausenzeit: '+fmt(Math.floor((state.pausedMs||0)/1000)),
  '- Teamaufgaben bearbeitet: '+st.team,
  '- Joker genutzt: '+st.jokers+' · gefunden: '+st.found+' · übrig: '+state.jokers];
 if(state.config.players===2&&state.config.playerShare!==undefined)lines.push('- Aufgabenverteilung: '+shareText(state.config.playerShare));
 lines.push('- Schwierigkeit: '+(state.config.adaptive&&!state.practice?'Automatisch angepasst':'Nach Spielzeit'),
  '- Schlussphase: '+(state.config.correctionMinutes?state.config.correctionMinutes+' Min.'+(state.finale?' · '+(state.reason==='exit'?'Ausgang gefunden':'beendet'):' · nicht gestartet'):'Aus'));
 lines.push('','## Zeitaufteilung',...timeRows(st).map(([label,value])=>'- '+label+': '+value));
 if(state.practice)lines.push('','## Trainingsrunde',practiceInfo(state.practice));
 lines.push('','## Schatzkammer','', '- Medaillen: '+st.medals.length,'- Abzeichen: '+st.badges.length,
  ...awardLines(st).map(line=>'- '+line));
 lines.push('','## Zwischenrätsel',puzzleSummary(st));
 if(st.adventures.length)lines.push('','## Gelöste Rätsel · '+st.adventures.length+(st.adventures.length===1?' Stern':' Sterne'),...st.adventures.map(x=>'- ⭐ '+x));
 lines.push('',state.practice?'## Aufgabenmix im Training (Erstantworten)':'## Aufgabenmix (gewünscht / Erstantworten)');
 const shares=E.percentages(state.config.weights);
 for(const k of E.TYPES){
  const row=st.byType.find(r=>r.type===k);
  if(!row&&!E.typesFor(state.config.grade).includes(k))continue;
  lines.push('- '+labels[k]+': '+(state.practice?'':percent(shares[k]??0)+' / ')+(row?.first??0)+' Aufgaben ('+(row?.firstRight??0)+' richtig)');
 }
 function breakdown(data,team){
  for(const [name,value] of learningRows(data))lines.push('- '+name+': '+value);
  if(!data.byType.length)return;
  lines.push('','| Rechenart | Direkt richtig | Ø Zeit | Median |'+(team?' Joker |':''),
   '| --- | --- | --- | --- |'+(team?' --- |':''));
  for(const row of typeRows(data,team))lines.push('| '+row.join(' | ')+' |');
 }
 lines.push('','## Nach Rechenart','',timeNote,'',learningNote,'');
 breakdown(st,true);
 lines.push('','## Spieler');
 for(const p of st.per){
  lines.push('','### '+person(p.player),'','- Alle Antworten: '+p.right+'/'+p.total+' richtig',
   '- Erstantworten: '+p.firstRight+'/'+p.first+' richtig',
   '- Längste Serie: '+p.bestStreak);
  if(p.fastest)lines.push('- '+E.speedText(p.fastest));
  if(st.per.length>1)breakdown(p,false);
 }
 if(st.longer.length)lines.push('','## Hier hast du länger nachgedacht',longerNote,...st.longer.map(row=>'- '+longerText(row)));
 if(st.repeat.length){
  lines.push('','## Noch einmal üben');
  for(const r of st.repeat)lines.push('- '+r.task+' · '+person(r.player)+' · '+r.reason);
 }
 lines.push('','## Fehleranalyse',errorNote);
 if(!st.errors.length)lines.push('Keine falschen Antworten.');
 for(const e of st.errors){
  lines.push('- '+errorHeading(e)+' · '+e.task+' = '+e.expected+' · '+errorHistory(e)+' · '+e.status);
  for(const hint of e.hints)lines.push('  - '+hint.label+' · '+hint.tip);
 }
 lines.push('','## Rechnungen','| Nr. | Spieler | Rechnung | Antwort | Lösung | Ergebnis | Joker | Rechenweg | Zeit | Übernommen |','| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
 const written=[];
 for(const [i,a] of state.attempts.entries()){
  const status=[workStatus(a.workCheck),workNote(a)].filter(Boolean).join(' · ');
  lines.push(`| ${i+1} | ${a.player+1} | ${a.task} | ${a.value} | ${a.expected} | ${E.isCorrect(a)?'Richtig':'Falsch'} | ${a.helped?'Ja':'Nein'} | ${status} | ${seconds(a.elapsedMs)} | ${a.player!==a.assigned?'Ja':'Nein'} |`);
  if(!a.work)continue;
  // Keep the original spaces and line breaks, including in Markdown viewers.
  const longest=Math.max(2,...(a.work.match(/`+/g)??[]).map(run=>run.length));
  const fence='`'.repeat(longest+1);
  written.push('',`### Nr. ${i+1} · ${a.task} · Spieler ${a.player+1}`,'',fence+'text',a.work,fence);
 }
 if(written.length)lines.push('','## Rechenwege',...written);
 lines.push('','Für die Wertung zählt nur das Ergebnis. Hinweise zum Rechenweg helfen beim Üben. Unterstützung durch einen Mitspieler ist ohne zusätzliche Angabe nicht messbar.');return lines.join('\n');}
const metals={gold:['🥇','Gold'],silver:['🥈','Silber'],bronze:['🥉','Bronze']};
const titles={mul:'Malprofi',div:'Teilprofi',add:'Plusprofi',sub:'Minusprofi',pow:'Potenzprofi',
 mix:'Meister der Klammern',team:'Gemeinsam gelöst'};
const badgeNames={
 sleuth:'🕵️ Spürnase',progress:'🌱 Trainingsstar',detective:'🔎 Fehlerdetektiv',speed:'⚡ Blitzrechner',series:'🔥 Rechenserie',
 puzzles:'🧩 Rätselprofi',powers:'🧠 Potenzmeister',team:'🤝 Teamhelden',saver:'💎 Jokersparer'
};
const recipient=n=>n==null?'Team':person(n);
function medalInfo(m){
 const [icon,metal]=metals[m.metal];
 const title=m.metal==='bronze'?'Hartnäckiger Rechenheld':titles[m.type]??'Rechenheld';
 const time=Number.isFinite(m.elapsedMs)?(m.elapsedMs>=60000?fmt(Math.round(m.elapsedMs/1000))+' min':seconds(m.elapsedMs)):'Zeit unbekannt';
 const chance=m.chance??E.medalChance(m.level,m.attempt);
 const why=m.legacy?'Früherer Fund':chance===1?'Garantierte Medaille':'Fundchance '+Math.round(chance*100)+' %';
 return {icon,metal,title,who:recipient(m.player)+' · '+m.title,
  difficulty:E.DIFFICULTY[m.level]+' · '+why+' · Klasse '+m.grade,
  reason:m.attempt+'. Versuch '+(m.helped?'mit Joker':'ohne Joker')+' · '+time};
}
function awardLines(st){
 return [
  ...st.medals.map(m=>{
   const info=medalInfo(m);
   return [info.icon+' '+info.metal+' – '+info.title,info.who,...m.equations,info.difficulty,info.reason].join(' · ');
  }),
  ...st.badges.map(b=>(b.title??badgeNames[b.kind])+' · '+recipient(b.player)+' · '+b.reason)
 ];
}
function medalCard(m){
 const info=medalInfo(m);
 return `<li class="medal-card ${m.metal}">
  <span class="medal-icon" aria-hidden="true">${info.icon}</span>
  <div><h4>${info.metal} · ${info.title}</h4>
   <p>${esc(info.who)}</p>
   <strong class="medal-equation">${m.equations.map(formatQ).join('<br>')}</strong>
   <p>${info.difficulty}</p><p>${info.reason}</p>
  </div></li>`;
}
function treasure(st){
 const cards=st.medals.map(medalCard);
 const first=cards.slice(0,4),rest=cards.slice(4);
 return `<section class="treasure">
  <h2>Eure Schätze</h2>
  <div class="loot">
   <span>🏅 Medaillen <b>${cards.length}</b></span>
   <span>🎖️ Abzeichen <b>${st.badges.length}</b></span>
   <span>💎 Joker gefunden <b>${st.found}</b></span>
  </div>
  <p><strong>🎒 Zwischenrätsel</strong><br>${puzzleSummary(st)}</p>
  ${st.adventures.length?`<details><summary>⭐ Gelöste Rätsel (${st.adventures.length})</summary>
   <ul>${st.adventures.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}
  ${cards.length?`<h3>Eure Medaillen</h3><ul class="medal-list">${first.join('')}</ul>`:
    '<p>Diesmal war keine Medaille dabei. Für jede gelöste schwere oder sehr schwere Aufgabe gibt es garantiert eine.</p>'}
  ${rest.length?`<details><summary>Alle weiteren Medaillen (${rest.length})</summary><ul class="medal-list">${rest.join('')}</ul></details>`:''}
  ${st.badges.length?`<h3>Eure Abzeichen</h3><ul class="badge-list">${st.badges.map(b=>
   `<li><strong>${b.title??badgeNames[b.kind]} · ${esc(recipient(b.player))}</strong><p>${formatQ(b.reason)}</p></li>`).join('')}</ul>`:''}
  <p>${state.config.players===2?'Teamaufgaben bearbeitet: '+st.team+' · ':''}Joker übrig: ${state.jokers}</p>
 </section>`;
}
function timeRows(st){
 const {times,active,pause}=st.timeline;
 const names={math:'Neue Aufgaben',retry:'Erneutes Rechnen und Prüfen',review:'Mauern und Rückwege',book:'Wegbuch',help:'Jokerhilfe',puzzle:'Rätsel',finale:'Schlussphase',menu:'Sonstige Menüs',unknown:'Nicht zugeordnet'};
 const keys=Object.keys(names).filter(k=>(k!=='unknown'||times.unknown)&&(k!=='finale'||state.finale));
 // Spread rounding over the displayed seconds so the parts add up exactly.
 const whole=keys.map(k=>Math.floor(times[k]/1000));
 const spare=Math.floor(active/1000)-whole.reduce((a,b)=>a+b,0);
 keys.map((k,i)=>({i,ms:times[k]%1000})).sort((a,b)=>b.ms-a.ms).slice(0,spare).forEach(({i})=>whole[i]++);
 const paused=Math.floor(pause/1000);
 return [...keys.map((k,i)=>[names[k],fmt(whole[i])]),['Aktive Spielzeit',fmt(st.seconds)],
  ['Pause',fmt(paused)],['Gesamtdauer',fmt(st.seconds+paused)]];
}
function timePanel(st){
 return `<h3>Wofür ging die Zeit drauf?</h3>
  <dl class="time-list">${timeRows(st).map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  <p class="muted">Bei einer bekannten Aufgabe zählt die Zeit zum Prüfen und erneuten Rechnen. An Mauern und geschlossenen Wegen zählt sie zum Rückweg. Offene Fenster zählen getrennt. Jede Sekunde zählt nur einmal.</p>`;
}
const errorNote='Die Hinweise sind Vermutungen. Nur ihr wisst, wie ihr gerechnet habt.';
function errorHeading(e){
 return 'Nr. '+e.history.map(a=>a.number).join(', ')+(e.history.every(a=>a.player===e.player)?' · '+person(e.player):'');
}
function errorHistory(e){
 const changed=e.history.some(a=>a.player!==e.player);
 return e.history.map(a=>(changed?person(a.player)+' · ':'')+a.value).join(' → ');
}
function errorPanel(st){
 if(!st.errors.length)return `<p>${st.attempts?'Keine falsche Erstantwort. Alle Antworten waren richtig.':'Noch keine Antworten.'}</p>`;
 return `<p>${errorNote}</p>
  <p>${st.attempts-st.right} falsche Eingaben · ${st.corrected} korrigierte Erstantworten</p>
  <ul class="mistakes">${st.errors.map(e=>`<li>
   <small>${esc(errorHeading(e))} · ${e.status}</small>
   <strong>${formatQ(e.task)} = ${esc(e.expected)}</strong>
   <p class="attempt-trail">${esc(errorHistory(e))}</p>
   ${e.hints.map(h=>`<p><b>${esc(h.label)}</b> · ${esc(h.tip)}</p>`).join('')}</li>`).join('')}</ul>`;
}
function diary(){
 return `<button class="outline" data-action="history">🗺 Wegbuch ansehen</button>
  <ol class="diary">${state.attempts.map(a=>`<li><strong>${formatQ(a.task)}</strong> · ${esc(person(a.player))} · ${seconds(a.elapsedMs)}
   <p>${E.isCorrect(a)?'Richtig':'Eingabe '+esc(a.value)+' · Lösung'} · ${esc(a.expected)}${a.helped?' · Joker':''}</p>
   ${a.work&&!a.workCheck?writtenWork(a.work):''}</li>`).join('')}</ol>${workSummary()}`;
}
function practiceInfo(plan){
 if(!plan)return 'Für diese Runde gibt es keine passenden Fehler oder Jokeraufgaben zum Üben.';
 const share=k=>Math.round(100*plan.cycle.filter(v=>v===k).length/plan.cycle.length);
 return ['errors','slow','familiar'].filter(k=>share(k)).map(k=>share(k)+' % '+({errors:'ähnliche Fehler- und Jokeraufgaben',slow:'Aufgaben wie die längeren Rechnungen',familiar:'vertraute Aufgaben'})[k]).join(' · ');
}
function end(){
 const st=E.stats(state),win=state.reason==='exit',plan=E.practicePlan(state);
 header.textContent='Auswertung · v'+VERSION;
 const rate=st.first?percent(Math.round(st.firstRight*1000/st.first)/10):'–';
 app.innerHTML=`<div class="card">${scene({treasure:true,title:'Die Schatzkammer'},state.config)}
  <div class="body stack results">
  <h1>${win?'Geschafft!':state.reason==='time'?'Die Zeit ist um':'Runde beendet'}</h1>
  <p>${win?(state.finale?'Ihr habt den Ausgang in der Schlussphase gefunden! ':'Ihr habt den Ausgang gefunden! '):''}${st.firstRight} von ${st.first} gleich richtig · ${fmt(st.seconds)} Spielzeit</p>
  <details class="result-block"><summary>🏆 Schatzkammer <small>${st.medals.length} ${st.medals.length===1?'Medaille':'Medaillen'} · ${st.badges.length} Abzeichen</small></summary>${treasure(st)}</details>
  <details class="result-block"><summary>📊 Spielstatistik <small>${rate} im ersten Versuch</small></summary>
   <div class="stack">
    <p>${st.right}/${st.attempts} Antworten richtig · ${st.walls} Sackgassen · Joker verbraucht: ${st.jokers}</p>
    ${timePanel(st)}${timeHighlights(st)}${learningSummary(st)}
    <h3>Spieler</h3>
    <div class="table-wrap"><table class="report-table"><thead><tr><th>Spieler</th><th>Erstantworten</th><th>Alle Antworten</th></tr></thead>
    <tbody>${st.per.map(p=>`<tr><td>${esc(person(p.player))}<br><small>Längste Serie: ${p.bestStreak}</small></td><td>${p.firstRight}/${p.first}</td><td>${p.right}/${p.total}</td></tr>`).join('')}</tbody></table></div>
   </div>
  </details>
  <details class="result-block"><summary>🔎 Fehleranalyse <small>${st.errors.length} ${st.errors.length===1?'Aufgabe mit Fehler':'Aufgaben mit Fehlern'}</small></summary>
   <div class="stack">${errorPanel(st)}</div></details>
  <details class="result-block"><summary>📖 Rechentagebuch <small>${st.attempts} ${st.attempts===1?'Antwort':'Antworten'}</small></summary>
   <div class="stack">${diary()}</div></details>
  <div class="round-actions">
   <button class="primary" data-action="again">🔄 Noch einmal spielen</button>
   <button class="outline" data-action="practice" aria-describedby="practiceInfo" ${plan?'':'disabled'}>🎯 Fehler trainieren</button>
   <button class="outline" data-action="new">⚙️ Neue Einstellungen</button>
  </div>
  <p class="muted" id="practiceInfo">${plan?'Training mit neuen Aufgaben · ':''}${practiceInfo(plan)}</p>
  <div class="split"><button class="outline" data-action="copy">Bericht kopieren</button><button class="outline" data-action="download">Bericht speichern</button></div>
  <p class="notice" id="copyNotice" role="status"></p></div></div>`;
}

function render(){if(mode==='setup')wizard();else if(mode==='pause')pausePanel();else if(mode==='play')game();else end();}
function start(training=false){try{E.validate(config);save(CFG,config);let seed=new Uint32Array(1);if(window.crypto?.getRandomValues)crypto.getRandomValues(seed);else seed[0]=Date.now()>>>0;state=training||state?.practice?E.practiceRound(state,seed[0],Date.now(),!training):E.create(config,seed[0]);mode='play';takeover=false;persist();render();}catch(e){showDialog('Einstellungen',`<p>${esc(e.message)}</p>`);}}
function finish(reason){E.finish(state,reason);persist();closeDialog();mode='end';render();}
function lockNavigation(){
 document.querySelectorAll('[data-action=pause],[data-action=back],[data-action=jump],[data-action=range],[data-action=applyRange],#replaceTask')
  .forEach(b=>b.disabled=true);
}
function tick(){
 if(mode==='pause'){
  const left=E.pauseLeft(state);
  if(!left)return resumeGame();
  document.getElementById('pauseTimer').textContent=fmt(left);
  return;
 }
 if(mode!=='play'||!state)return;
 const left=E.remaining(state);
 const timer=document.getElementById('headerTimer');
 if(timer)timer.textContent=fmt(left);
 if(left>0&&!state.finalTaskId)return;
 const notice=document.getElementById('narration');
 if(notice?.dataset.final)return;
 E.checkTime(state);
 persist();
 if(state.endedAt!==null){
  closeDialog();mode='end';render();return;
 }
 if(state.finale){closeDialog();render();return;}
 // Keep the existing form, cursor, work and answer intact at 0:00.
 notice.dataset.final='true';
 notice.textContent='Letzte Aufgabe! Rechnet in Ruhe fertig. Eure Antwort zählt noch.';
 document.querySelector('#answerForm button[type=submit]').textContent='Abgeben';
 lockNavigation();
}
function pauseGame(){
 if(mode!=='play'||!E.pause(state))return;
 const drafts={};
 for(const field of document.querySelectorAll('#answerForm input,#answerForm textarea')){
  drafts[field.id]={value:field.value,open:!!field.closest('details')?.open};
 }
 state.pauseDraft={drafts,takeover};
 persist();mode='pause';closeDialog();render();
}
function pausePanel(){
 header.textContent='Pause';
 app.innerHTML=`<section class="card pause-panel body stack"><h1>Verschnaufpause</h1>
  <p>Die Uhr im Labyrinth steht still.</p>
  <strong id="pauseTimer">${fmt(E.pauseLeft(state))}</strong>
  <p>Danach geht es automatisch weiter.</p>
  <button class="primary" data-action="resume">Jetzt weiterspielen</button></section>`;
 if(!E.pauseLeft(state))resumeGame();
}
function resumeGame(){
 if(mode!=='pause')return;
 closeDialog();
 const draft=state.pauseDraft;
 E.resume(state);delete state.pauseDraft;
 takeover=!!draft?.takeover;
 mode='play';persist();render();
 if(mode!=='play')return;
 for(const [id,item] of Object.entries(draft?.drafts??{})){
  if(!/^(?:result|work|remainder)2?$/.test(id))continue;
  const field=document.getElementById(id);
  if(!field)continue;
  field.value=item.value;
  if(id.startsWith('work'))field.rows=workRows(item.value);
  const panel=field.closest('details');
  if(panel)panel.open=item.open;
 }
 if(E.node(state).task&&!E.exploredEnds(state).has(E.node(state).id))updateSubmit();
}
function submit(e){
 if(mode!=='play')return;
 if(state.finale){e.preventDefault();return submitReview(e.target);}
 if(e.target.id!=='answerForm')return;
 e.preventDefault();
 const read=suffix=>({
  value:document.getElementById('result'+suffix).value,
  work:document.getElementById('work'+suffix)?.value??'',
  rest:document.getElementById('remainder'+suffix)?.value
 });
 try{
  const a=read('');
  E.answer(state,a.value,activePlayer(),a.work,Date.now(),a.rest,E.node(state).partner?read('2'):null);
  persist();takeover=false;if(state.endedAt!==null)mode='end';render();
 }catch(err){
  if(state.endedAt!==null){persist();mode='end';render();}
  else error(err.message,'answerError');
 }
}
async function copyReport(){let report=reportText();try{await navigator.clipboard.writeText(report);error('Bericht kopiert.','copyNotice');}catch{let t=document.createElement('textarea');t.className='work-copy';t.wrap='off';t.value=report;t.setAttribute('aria-label','Spielbericht');showDialog('Bericht kopieren','<p class="muted">Markierter Text: ⌘C oder Strg+C.</p>');modalContent.append(t);t.style.width='100%';t.style.height='300px';t.focus();t.select();}}
function downloadReport(){let blob=new Blob([reportText()],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='mathLabyrinth-Bericht.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
document.addEventListener('submit',submit);
document.addEventListener('input',e=>{
 if(mode==='play'&&state.finale&&e.target.form?.dataset.review!==undefined){
  e.target.form.querySelector('button').textContent='Prüfen';return;
 }
 if(/^(?:result|remainder)2?$/.test(e.target.id))return updateSubmit();
 if(e.target.id==='work'||e.target.id==='work2'){
  e.target.rows=workRows(e.target.value);
  return;
 }
 if(e.target.id==='playerShare')return updateShare(e.target);
 const k=e.target.dataset.weight;
 if(!k||!visibleTypes().includes(k))return;
 const value=Math.min(100,Math.max(0,Math.round(Number(e.target.value)||0)));
 config.weights[k]=value;
 document.getElementById('weight-'+k).value=value;
 if(e.target.value!=='')document.getElementById('num-'+k).value=value;
 updateTotal();
});
document.addEventListener('focusout',e=>{
 if(e.target.dataset.weight&&e.target.value==='')e.target.value=0;
});
document.addEventListener('change',e=>{
 if(e.target.id==='playerShare')return updateShare(e.target);
 if(e.target.id==='range-grade'){
  document.getElementById('rangeFields').innerHTML=rangeInputs({...state.config,...readRanges()});
  document.getElementById('range-grade').focus();
  return;
 }
 let k=e.target.dataset.config;if(!k)return;config[k]=['addDigits','subDigits','jokers','players','duration','teamEvery','adaptive','puzzles','correctionMinutes'].includes(k)?Number(e.target.value):e.target.value;if(k==='world')return wizard();if(k==='players'){document.getElementById('avatarChoices').innerHTML=avatarChoices();document.getElementById('distribution').innerHTML=distribution();}});
document.addEventListener('click',e=>{let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;if(mode==='play'&&!E.remaining(state)){tick();if(mode!=='play'||state.finale||b.disabled)return;}let a=b.dataset.action,v=b.dataset.value;switch(a){case 'grade':setGrade(Number(v));break;case 'next':if(step===1&&!E.percentages(config.weights))return;step++;render();break;case 'prev':step--;render();break;case 'avatar':config.avatars[Number(b.dataset.player)]=v;document.getElementById('avatarChoices').innerHTML=avatarChoices();break;case 'start':start();break;case 'back':E.back(state,Number(v));persist();takeover=false;closeDialog();render();break;case 'jump':try{E.jump(state,b.dataset.id);persist();takeover=false;closeDialog();render();}catch(err){showDialog('Hinweis',`<p>${esc(err.message)}</p>`);}break;case 'checkRoute':case 'history':history();break;case 'guide':guide();break;
 case 'puzzle':showPuzzle();break;
 case 'gear':chooseGear(v);break;
 case 'range':rangeMenu();break;
 case 'applyRange':applyRange();break;
 case 'pause':pauseGame();break;
 case 'resume':resumeGame();break;
 case 'grid':toggleGrid(b);break;
 case 'size':resizeWork(Number(v),b);break;
 case 'home':confirmHome();break;
 case 'leave':home();break;
 case 'hintPart':useHelp(v);break;
 case 'help':helpMenu();break;case 'useHelp':useHelp();break;case 'close':closeDialog();break;case 'takeover':switchPlayer();break;case 'confirmEnd':showDialog('Runde abbrechen?',`<div class="stack"><p>Euer Spielstand wird ausgewertet.</p><button class="primary" data-action="finish">Ja, beenden</button><button class="outline" data-action="close">Weiterspielen</button></div>`);break;case 'finish':finish('manual');break;case 'copy':copyReport();break;case 'download':downloadReport();break;case 'again':case 'practice':
  if(mode==='end'){config=setupConfig(state.config);start(a==='practice');}
  break;
 case 'new':home();break;}});
if(mode==='play'&&(!state.clock||!['math','review','retry'].includes(state.clock.kind)))track();
render();setInterval(tick,500);
// HTTP(S) hosts may cache the app; opening index.html locally needs no service worker.
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
