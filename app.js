(function(){'use strict';
const E=window.MazeEngine, app=document.getElementById('app'),modal=document.getElementById('modal'),modalContent=document.getElementById('modalContent'),modalTitle=document.getElementById('modal-title'),header=document.getElementById('headerStatus');
const STORAGE='mathLabyrinth.session.v1',CFG='mathLabyrinth.config.v1';
const ICONS=['🐼','🧙','🐉','🦊','🛡️','🦌','⛄','🧭','🐧','🦉'];
const DESC=['Im Morgennebel erscheint ein neuer Pfad.','Ein alter Brunnen liegt zwischen den Hecken.','Eine kleine Brücke führt über das Wasser.','Vor euch öffnet sich ein versteckter Burggarten.'];
const labels={mul:'Multiplikation',add:'Addition',sub:'Subtraktion',pow:'Potenzen',div:'Division',mix:'Klammerrechnung'};
const clone=x=>JSON.parse(JSON.stringify(x));
function load(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{/* Game still works in memory. */}}
function remove(k){try{localStorage.removeItem(k);}catch{}}
let config=clone(E.DEFAULT),saved=load(CFG);try{if(saved&&E.validate(saved))config=saved;}catch{}
let state=load(STORAGE);if(!state||state.version!==1||!state.config||!state.nodes||!Array.isArray(state.path)||!state.nodes[state.path.at(-1)])state=null;
let step=0,mode=state?(state.endedAt!==null?'end':'play'):'setup',takeover=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const person=(p,c=state?.config??config)=>`${c.avatars[p]} Spieler ${p+1}`;
const jewels=()=>Array.from({length:state.config.jokers},(_,i)=>i<state.jokers?'💎':'◇').join(' ')||'0';
const persist=()=>save(STORAGE,state);
function scene(n,c,cls=''){return `<div class="scene s${n.art} ${cls}" role="img" aria-label="${esc(n.title)}"><div class="scene-title">${esc(n.title)}</div><div class="scene-heroes" aria-label="Spielfiguren">${c.avatars.slice(0,c.players).map(a=>`<span>${esc(a)}</span>`).join('')}</div></div>`;}
function showDialog(title,html){modalTitle.textContent=title;modalContent.innerHTML=html;if(!modal.open)modal.showModal();}
function closeDialog(){if(modal.open)modal.close();}
document.getElementById('closeModal').addEventListener('click',closeDialog);
function error(msg,id='error'){const d=document.getElementById(id);if(d)d.textContent=msg;}
function sum(){return E.TYPES.reduce((s,k)=>s+config.weights[k],0);}
function setGrade(g){config.grade=g;config.weights={...E.PRESETS[g]};config.addDigits=g===3?2:3;config.subDigits=g===5?2:g===3?2:3;config.mulMode=g===5?'both':'small';config.divMode=g===5?'both':'small';config.duration=g===3?10:g===4?20:40;render();}
function options(values,sel){return values.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(t)}</option>`).join('');}
function selectField(id,title,values){return `<div class="field"><label for="${id}">${title}</label><select id="${id}" data-config="${id}">${options(values,config[id])}</select></div>`;}
function wizard(){
 header.textContent='Klasse 3–5';let inner='';
 if(step===0){inner=`<div class="eyebrow">Schritt 1 von 3</div><h1>Wählt euer Niveau</h1><p class="muted">Entdeckt gemeinsam den Weg aus dem Morgennebel.</p><div class="choice-grid">${[3,4,5].map(g=>`<button class="choice ${config.grade===g?'selected':''}" data-action="grade" data-value="${g}" aria-pressed="${config.grade===g}"><strong>Klasse ${g}</strong><small>${g===3?'Einmaleins und Grundrechnen':g===4?'Größere Zahlen und Division':'Potenzen und komplexere Aufgaben'}</small></button>`).join('')}</div><button class="primary wide" data-action="next">Aufgaben wählen</button>`;}
 if(step===1){inner=`<div class="eyebrow">Schritt 2 von 3</div><h1>Aufgabenmix</h1><p class="muted">Stellt ein, wie häufig jede Rechenart vorkommt. 0 % schaltet sie aus.</p><div class="weight-list">${['pow','add','sub','mul','div','mix'].map(k=>`<div class="weight"><label for="weight-${k}">${labels[k]}</label><input id="weight-${k}" type="range" min="0" max="100" value="${config.weights[k]}" data-weight="${k}" aria-label="${labels[k]} Anteil"><div class="weight-num"><input type="number" id="num-${k}" data-weight="${k}" min="0" max="100" step="1" value="${config.weights[k]}" aria-label="${labels[k]} Prozent">%</div></div>`).join('')}</div><div class="total ${sum()===100?'':'bad'}" id="total"><span>Gesamtanteil</span><strong id="sum">${sum()} %</strong></div><div class="settings-grid">${selectField('addDigits','Addition: Zahlenbereich',[[2,'Bis 2-stellig'],[3,'Bis 3-stellig']])}${selectField('subDigits','Subtraktion: Zahlenbereich',[[2,'Bis 2-stellig'],[3,'Bis 3-stellig']])}${selectField('mulMode','Multiplikation',[['small','Kleines 1×1'],['large','Großes 1×1'],['both','Beides']])}${selectField('divMode','Division',[['small','Klein (bis 100)'],['large','Groß (bis 999)'],['both','Beides']])}</div><div class="form-error" id="error"></div><div class="config-actions"><button class="outline" data-action="prev">Zurück</button><button class="primary next" id="nextBtn" data-action="next" ${sum()!==100?'disabled':''}>Spieleinstellungen</button></div>`;}
 if(step===2){inner=`<div class="eyebrow">Schritt 3 von 3</div><h1>Bereit fürs Abenteuer?</h1><div class="settings-grid">${selectField('duration','Spieldauer',Array.from({length:36},(_,i)=>[i+5,`${i+5} Minuten`]))}${selectField('jokers','Gemeinsame Joker',[[0,'Keine'],[1,'1 Joker'],[2,'2 Joker'],[3,'3 Joker']])}${selectField('players','Spielerzahl',[[1,'1 Spieler'],[2,'2 Spieler']])}<div class="field"><label>Aufgabenverteilung</label><p class="muted" id="distribution">${config.players===2?'Spieler 1: 75 % / Spieler 2: 25 %':'Spieler 1: 100 %'}</p></div></div><div id="avatarChoices">${avatarChoices()}</div><p class="muted">Auf falschen Wegen folgen 1–3 Aufgaben, bevor ihr auf eine Sackgasse stoßt. Ihr erhaltet unterwegs keine Bewertung.</p><div class="config-actions"><button class="outline" data-action="prev">Zurück</button><button class="primary next" data-action="start">Labyrinth betreten</button></div>`;}
 app.innerHTML=`<div class="card">${step===0?scene({art:0,title:'Das Nebellabyrinth'},config,'welcome'):''}<div class="body stack"><div class="stepbar" aria-label="Schritt ${step+1} von 3">${[0,1,2].map(x=>`<span class="${x<=step?'active':''}"></span>`).join('')}</div>${inner}</div></div>`;
}
function avatarChoices(){return Array.from({length:config.players},(_,i)=>`<div class="field" style="margin-bottom:10px"><label>Figur für Spieler ${i+1}</label><div class="avatars">${ICONS.map(a=>`<button class="avatar ${config.avatars[i]===a?'selected':''}" aria-label="Spieler ${i+1}: ${a}" aria-pressed="${config.avatars[i]===a}" data-action="avatar" data-player="${i}" data-value="${a}">${a}</button>`).join('')}</div></div>`).join('');}
function updateTotal(){let s=sum(),el=document.getElementById('sum'),tot=document.getElementById('total'),btn=document.getElementById('nextBtn');if(el)el.textContent=`${s} %`;if(tot)tot.classList.toggle('bad',s!==100);if(btn)btn.disabled=s!==100;}
function formatQ(q){return esc(q).replace(/\^(\d+)/g,'<sup>$1</sup>');}
function currentTask(){let n=E.node(state),assigned=state.assigned[n.id],p=takeover&&assigned===1?0:assigned,prev=state.attempts.slice().reverse().find(a=>a.id===n.id);return `<form class="task-panel" id="answerForm"><div class="row between"><div class="active-player"><span>${state.config.avatars[p]}</span> Spieler ${p+1} ist dran</div>${assigned===1?`<button type="button" class="quiet" data-action="takeover">${takeover?'Spieler 2 rechnet':'Spieler 1 übernimmt'}</button>`:''}</div><div class="formula" aria-label="${esc(n.task.q)}">${formatQ(n.task.q)}</div>${prev?`<div class="muted">Bisherige Antwort: ${prev.value}</div>`:''}${n.task.work?`<label class="muted" for="work">Rechenweg</label><textarea class="work-input" id="work" placeholder="Notiere deinen Rechenweg" rows="2" required></textarea>`:''}<div class="answer-row"><input id="result" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]+" aria-label="Ergebnis" placeholder="Ergebnis" required><button type="submit" class="primary">Nebel lichten</button></div><p class="notice" id="answerError" role="alert"></p></form>`;}
function stepLabel(count){return count===1?'1 Schritt zurück':count+' Schritte zurück';}
function returnButtons(expanded){
 const options=E.returnOptions(state,expanded?4:2);
 if(!options.length)return '';
 return `<div class="return-options">${options.map(({steps,task,title})=>
  `<button class="outline" data-action="back" data-value="${steps}" aria-label="${stepLabel(steps)} zu ${esc(title)}, ${esc(task)}">← ${stepLabel(steps)} <strong>${formatQ(task)}</strong></button>`
 ).join('')}</div>`;
}
function game(){
 const n=E.node(state),known=E.knownWall(state),closed=!n.wall&&E.exploredEnds(state).has(n.id);
 const revisiting=!state.lastDirection&&state.attempts.some(a=>a.id===n.id);
 const direction=state.lastDirection?`Der Nebel lichtet sich nach ${state.lastDirection}. `:'';
 let narration=state.path.length===1?'Überall liegt Morgennebel. Eine Rechnung weist euch den Weg.':direction+DESC[n.art];
 if(revisiting)narration='Ihr könnt die Aufgabe neu rechnen oder weiter zurückgehen.';
 if(n.wall)narration=known?'Diese Mauer kennt ihr schon. Ihr könnt auch mehrere Schritte zurückgehen.':'Vor euch steht eine Steinmauer. Wohin möchtet ihr zurückgehen?';
 if(closed)narration='Ihr habt beide Wege von hier bis zu einer Mauer erkundet. Geht weiter zurück.';
 const review=closed?`<div class="task-panel"><h3>${formatQ(n.task.q)}</h3><span>Letzte Antwort: ${state.attempts.slice().reverse().find(a=>a.id===n.id).value}</span></div>`:'';
 header.innerHTML='<span>⏱ <span id="headerTimer" class="timer"></span></span>';
 app.innerHTML=`<div class="card">
   <div class="session"><span>${state.config.avatars.slice(0,state.config.players).map(esc).join(' ')} · ${state.attempts.length} Rechenschritte</span><span id="jewelStatus" class="jewels" aria-label="${state.jokers} Joker">${jewels()}</span></div>
   ${scene(n,state.config)}
   <div class="game-body">
    ${n.wall?'<h2>Sackgasse</h2>':''}
    <p class="narration" role="status">${esc(narration)}</p>
    ${n.wall?'':closed?review:currentTask()}
    ${returnButtons(n.wall||closed)}
    <div class="toolbar nav-tools ${n.wall?'wall-buttons':''}">
     <button class="outline" data-action="history">📜 ${n.wall?'Rechentagebuch':'Tagebuch'}</button>
     <button class="outline" data-action="map">🗺 Karte</button>
     <button class="outline" data-action="help" ${state.jokers?'':'disabled'}>💎 ${n.wall?'Orientierung':'Joker'}</button>
    </div>
   </div>
  </div><div class="footlink"><button class="quiet" data-action="confirmEnd">Spiel beenden</button></div>`;
 tick(false);
 const result=document.getElementById('result');
 if(result&&window.matchMedia('(pointer:fine)').matches&&!n.task.work)result.focus({preventScroll:true});
}
function journalRow(entry){
 const {id,title,task,visits,steps}=entry;
 const last=visits.at(-1);
 const attempts=visits.length>1?`<details><summary>${visits.length} Versuche</summary>
   <ol>${visits.map(a=>`<li>${esc(person(a.player))} · ${a.value}</li>`).join('')}</ol></details>`:'';
 const back=steps>0?`<button class="history-btn" data-action="jump" data-id="${esc(id)}" aria-label="${stepLabel(steps)} zu ${esc(title)}">↶ ${stepLabel(steps)}</button>`:steps===0?'<span class="pill">Ihr seid hier</span>':'';
 return `<li class="journal-row"><div><strong>${esc(title)}</strong>
   <div>${formatQ(task)} · ${esc(state.config.avatars[last.player])} Antwort: ${last.value}</div>
   ${attempts}</div>${back}</li>`;
}
function history(){
 const {route,archive}=E.journal(state);
 showDialog('Rechentagebuch',`<p class="muted">Jeder Ort steht einmal im Buch. Die Pfeile führen direkt zur früheren Aufgabe.</p>
   <h3 class="journal-heading">Aktueller Weg</h3>
   ${route.length?`<ul class="journal">${route.map(journalRow).join('')}</ul>`:'<p>Noch keine Antworten.</p>'}
   ${archive.length?`<details class="journal-heading"><summary>Frühere Wege (${archive.length} Orte)</summary><ul class="journal">${archive.map(journalRow).join('')}</ul></details>`:''}`);
}
function map(){
 const current=E.node(state).id,ends=E.exploredEnds(state);
 function branch(id,dir=''){
  const n=state.nodes[id],edges=state.edges.filter(e=>e.from===id),onRoute=state.path.includes(id);
  const title=n.wall?'🧱 Sackgasse':esc(n.title);
  const label=title+(id===current?' · Ihr seid hier':'')+(ends.has(id)&&!n.wall?' · Wege erkundet':'');
  const item=onRoute&&id!==current?`<button class="map-node" data-action="jump" data-id="${esc(id)}">${label} ↶</button>`:`<span class="map-node ${id===current?'current':''}">${label}</span>`;
  return `<li class="${onRoute?'on-route':''}">${dir?`<span class="map-dir">${esc(dir)}</span>`:''}${item}
   ${edges.length?`<ul>${edges.map(e=>branch(e.to,e.dir)).join('')}</ul>`:''}</li>`;
 }
 showDialog('Eure Karte',`<p class="muted">↶ führt zurück zu einem Ort auf eurem Weg. 🧱 zeigt besuchte Sackgassen.</p>
   <ul class="map-tree">${branch(state.path[0])}</ul>`);
}
function helpMenu(){if(!state.jokers)return;showDialog('Gemeinsame Hilfejoker',`<div class="stack"><p>${jewels()} · ${state.jokers} verfügbar</p>${E.node(state).task?'<button class="outline" data-action="useHelp" data-value="math">Rechenhilfe (1 Joker)</button>':''}<button class="outline" data-action="useHelp" data-value="orientation">Orientierungshilfe (1 Joker)</button><button class="quiet" data-action="close">Keinen Joker verwenden</button></div>`);}
function useHelp(kind){try{let msg=E.help(state,kind);persist();let j=document.getElementById('jewelStatus');if(j){j.textContent=jewels();j.setAttribute('aria-label',`${state.jokers} Joker`);}document.querySelectorAll('[data-action=help]').forEach(b=>b.disabled=!state.jokers);showDialog('Ein magischer Hinweis',`<div class="stack"><p class="help-box">${esc(msg)}</p><p class="muted">${state.jokers} Joker verbleiben.</p><button class="primary" data-action="close">Weiterspielen</button></div>`);}catch(e){showDialog('Joker',`<p>${esc(e.message)}</p>`);}}
function reportText(){let st=E.stats(state),lines=['# mathLabyrinth – Spielbericht','',`- Ergebnis: ${state.reason==='exit'?'Ausgang gefunden':state.reason==='time'?'Zeit abgelaufen':'Spiel beendet'}`,`- Datum: ${new Date(state.startedAt).toISOString()}`,`- Klasse: ${state.config.grade}`,`- Spieldauer: ${fmt(st.seconds)} (Limit: ${state.config.duration} Min.)`,`- Antworten: ${st.right}/${st.attempts} richtig`,`- Erstantworten: ${st.firstRight}/${st.first} richtig`,`- Korrigierte Erstantworten: ${st.corrected} (Hilfen gesondert dokumentiert)`,`- Sackgassen: ${st.walls} (${st.uniqueWalls} unterschiedliche)`,`- Rückkehrentscheidungen: ${st.returns} (${st.returnSteps} Schritte)`,`- Joker genutzt: ${st.jokers}/${state.config.jokers}`,`- Freiwillige Aufgabenübernahmen: ${st.takeovers}`,'','## Aufgabenmix (gewünscht / Erstantworten)'];let first=new Map();for(let a of state.attempts)if(!first.has(a.id))first.set(a.id,a);for(let k of E.TYPES){let a=[...first.values()].filter(x=>x.type===k);lines.push(`- ${labels[k]}: ${state.config.weights[k]} % / ${a.length} Aufgaben (${a.filter(x=>x.ok).length} richtig)`);}lines.push('','## Spieler');for(let p of st.per)lines.push(`- Spieler ${p.player+1} (${state.config.avatars[p.player]}): ${p.right}/${p.total} Antworten richtig; ${p.firstRight}/${p.first} Erstantworten richtig.`);lines.push('','## Rechnungen','| Nr. | Spieler | Rechnung | Antwort | Lösung | Ergebnis | Joker | Rechenweg |','| --- | --- | --- | --- | --- | --- | --- | --- |');for(let [i,a] of state.attempts.entries())lines.push(`| ${i+1} | ${a.player+1} | ${a.task} | ${a.value} | ${a.expected} | ${a.ok?'Richtig':'Falsch'} | ${a.helped?'Ja':'Nein'} | ${a.work.replace(/\|/g,'\\|').replace(/\r?\n/g,'; ')} |`);lines.push('','Hinweis: Die App bewertet das numerische Ergebnis. Freitext-Rechenwege werden dokumentiert, aber nicht automatisch mathematisch geprüft. Unterstützung durch einen Mitspieler ist ohne zusätzliche Angabe nicht messbar.');return lines.join('\n');}
function end(){let st=E.stats(state),win=state.reason==='exit';header.textContent='Spielauswertung';let first=new Map();for(let a of state.attempts)if(!first.has(a.id))first.set(a.id,a);let mistakes=[...first.values()].filter(a=>!a.ok);app.innerHTML=`<div class="card">${scene(win?{art:5,title:'Der Ausgang'}:{art:E.node(state).art,title:E.node(state).title},state.config)}<div class="body stack"><h1>${win?'Geschafft!':state.reason==='time'?'Die Zeit ist um':'Runde beendet'}</h1><p>${win?'Der Nebel weicht. Ihr habt den Ausgang gefunden!':'Euer tatsächlicher Spielstand und die bisherigen Antworten bleiben erhalten.'}</p><div class="report-metrics"><div class="metric"><span class="muted">Spielzeit</span><strong>${fmt(st.seconds)}</strong></div><div class="metric"><span class="muted">Antworten richtig</span><strong>${st.right}/${st.attempts}</strong></div><div class="metric"><span class="muted">Sackgassen</span><strong>${st.walls}</strong></div><div class="metric"><span class="muted">Joker verbraucht</span><strong>${st.jokers}/${state.config.jokers}</strong></div></div><h2>Spieler</h2><table class="report-table"><thead><tr><th>Spieler</th><th class="num">Erstantworten</th><th class="num">Alle Antworten</th></tr></thead><tbody>${st.per.map(p=>`<tr><td>${esc(person(p.player))}</td><td class="num">${p.firstRight}/${p.first}</td><td class="num">${p.right}/${p.total}</td></tr>`).join('')}</tbody></table><h2>Fehlerkontrolle</h2><p>${st.corrected} korrigierte Erstantworten · ${st.returns} Rückkehrentscheidungen</p>${mistakes.length?`<div class="table-wrap"><table class="report-table"><thead><tr><th>Rechnung</th><th>Erste Antwort</th><th>Lösung</th></tr></thead><tbody>${mistakes.map(a=>`<tr><td>${formatQ(a.task)}</td><td class="no">${a.value}</td><td class="ok">${a.expected}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Keine falsche Erstantwort.</p>'}<div class="split"><button class="primary" data-action="copy">Bericht kopieren</button><button class="outline" data-action="download">Bericht speichern</button></div><button class="outline wide" data-action="new">Neue Runde</button><p class="notice" id="copyNotice" role="status"></p></div></div>`;}
function render(){if(mode==='setup')wizard();else if(mode==='play')game();else end();}
function start(){try{E.validate(config);save(CFG,config);let seed=new Uint32Array(1);if(window.crypto?.getRandomValues)crypto.getRandomValues(seed);else seed[0]=Date.now()>>>0;state=E.create(config,seed[0]);mode='play';takeover=false;persist();render();}catch(e){showDialog('Einstellungen',`<p>${esc(e.message)}</p>`);}}
function finish(reason){E.finish(state,reason);persist();closeDialog();mode='end';render();}
function tick(refresh=true){if(mode!=='play'||!state)return;let left=E.remaining(state);if(left===0&&refresh){E.checkTime(state);persist();closeDialog();mode='end';render();return;}let t=document.getElementById('headerTimer');if(t)t.textContent=fmt(left);}
function submit(e){if(e.target.id!=='answerForm')return;e.preventDefault();let n=E.node(state),p=takeover&&state.assigned[n.id]===1?0:state.assigned[n.id];try{E.answer(state,document.getElementById('result').value,p,document.getElementById('work')?.value??'');persist();takeover=false;if(state.endedAt!==null)mode='end';render();}catch(err){if(state.endedAt!==null){persist();mode='end';render();}else error(err.message,'answerError');}}
async function copyReport(){let report=reportText();try{await navigator.clipboard.writeText(report);error('Bericht kopiert.','copyNotice');}catch{let t=document.createElement('textarea');t.value=report;t.setAttribute('aria-label','Spielbericht');showDialog('Bericht kopieren','<p class="muted">Markierter Text: ⌘C oder Strg+C.</p>');modalContent.append(t);t.style.width='100%';t.style.height='300px';t.focus();t.select();}}
function downloadReport(){let blob=new Blob([reportText()],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='mathLabyrinth-Bericht.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
document.addEventListener('submit',submit);
document.addEventListener('input',e=>{let k=e.target.dataset.weight;if(!k)return;let val=e.target.value;if(val==='')return;let v=Math.min(100,Math.max(0,Math.round(Number(val)||0)));config.weights[k]=v;document.getElementById(`weight-${k}`).value=v;document.getElementById(`num-${k}`).value=v;updateTotal();});
document.addEventListener('change',e=>{let k=e.target.dataset.config;if(!k)return;config[k]=['addDigits','subDigits','jokers','players','duration'].includes(k)?Number(e.target.value):e.target.value;if(k==='players'){document.getElementById('avatarChoices').innerHTML=avatarChoices();document.getElementById('distribution').textContent=config.players===2?'Spieler 1: 75 % / Spieler 2: 25 %':'Spieler 1: 100 %';}});
document.addEventListener('click',e=>{let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;let a=b.dataset.action,v=b.dataset.value;switch(a){case 'grade':setGrade(Number(v));break;case 'next':if(step===1&&sum()!==100)return;step++;render();break;case 'prev':step--;render();break;case 'avatar':config.avatars[Number(b.dataset.player)]=v;document.getElementById('avatarChoices').innerHTML=avatarChoices();break;case 'start':start();break;case 'back':E.back(state,Number(v));persist();takeover=false;closeDialog();render();break;case 'jump':try{E.jump(state,b.dataset.id);persist();takeover=false;closeDialog();render();}catch(err){showDialog('Hinweis',`<p>${esc(err.message)}</p>`);}break;case 'history':history();break;case 'map':map();break;case 'help':helpMenu();break;case 'useHelp':useHelp(v);break;case 'close':closeDialog();break;case 'takeover':takeover=!takeover;render();break;case 'confirmEnd':showDialog('Runde beenden?',`<div class="stack"><p>Euer Spielstand wird ausgewertet.</p><button class="primary" data-action="finish">Ja, beenden</button><button class="outline" data-action="close">Weiterspielen</button></div>`);break;case 'finish':finish('manual');break;case 'copy':copyReport();break;case 'download':downloadReport();break;case 'new':state=null;remove(STORAGE);mode='setup';step=0;render();break;}});
if(state&&mode==='play'){E.checkTime(state);if(state.endedAt!==null){mode='end';persist();}}render();setInterval(()=>tick(),500);
// HTTP(S) hosts may cache the app; opening index.html locally needs no service worker.
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
