/* A map of the recorded walk only. No generator, solutions or unseen rooms. */
(function(root){
'use strict';
const turns={links:-1,geradeaus:0,rechts:1};
const arrows={links:'← links',geradeaus:'↑ geradeaus',rechts:'→ rechts'};
const dx=96,dy=76,pad=54;

// Enter every station from below. A turn first moves sideways, then follows
// the hedge up to the next station. Compare the outlines of sibling branches
// row by row to leave at least one tile between their corridors.
function layout({visited,edges,path,nodes}){
 const active=new Set(path);
 const places=visited.map((id,i)=>({
  id,number:i+1,active:active.has(id),here:id===path.at(-1),
  wall:!!nodes[id].wall,exit:!!nodes[id].exit,start:i===0,children:[]
 }));
 const index=new Map(places.map(p=>[p.id,p]));
 for(const e of edges){
  const child=index.get(e.to),parent=index.get(e.from);
  if(!parent||!child)continue;
  child.offset=turns[e.dir];
  parent.children.push(child);
 }
 // First-visit order always puts a parent before its children.
 for(let i=places.length-1;i>=0;i--){
  const p=places[i],kids=p.children.sort((a,b)=>a.offset-b.offset);
  if(kids.length===2){
   const [left,right]=kids;
   let extra=0;
   for(let j=0;j<Math.min(left.bounds.length,right.bounds.length);j++){
    extra=Math.max(extra,left.offset+left.bounds[j][1]+1-right.offset-right.bounds[j][0]);
   }
   // A straight corridor cannot be moved sideways.
   if(left.offset===0)right.offset+=extra;
   else if(right.offset===0)left.offset-=extra;
   else{left.offset-=Math.floor(extra/2);right.offset+=Math.ceil(extra/2);}
  }
  p.bounds=[[Math.min(0,...kids.map(k=>k.offset)),Math.max(0,...kids.map(k=>k.offset))]];
  for(const kid of kids){
   kid.bounds.forEach(([a,b],j)=>{
    const row=p.bounds[j+1]??[Infinity,-Infinity];
    p.bounds[j+1]=[Math.min(row[0],a+kid.offset),Math.max(row[1],b+kid.offset)];
   });
   delete kid.bounds;
  }
 }
 const first=places[0];
 first.x=0;first.y=0;
 delete first.bounds;
 const links=[];
 let left=0,right=0,top=0;
 for(const p of places){
  for(const child of p.children){
   child.x=p.x+child.offset*dx;
   child.y=p.y-dy;
   left=Math.min(left,child.x);right=Math.max(right,child.x);top=Math.min(top,child.y);
   links.push({from:p,to:child,active:child.active});
  }
  delete p.children;
 }
 return {places,links,here:index.get(path.at(-1)),x:left-pad,y:top-pad,width:right-left+2*pad,height:2*pad-top};
}
// The dark repeating hedge is decoration independent of the session.
const garden=`<defs>
 <pattern id="garden" width="192" height="152" patternUnits="userSpaceOnUse">
  <rect width="192" height="152" fill="#204b42"/>
  <path d="M-1 19H72V57H24V95H120V57 M120 -2V19H168V95H194 M72 -2V0 M-1 133H24 M72 154V133H168 M120 133V154 M0 95H-2 M24 19V-1" fill="none" stroke="#11392f" stroke-width="15"/>
  <path d="M-1 19H72V57H24V95H120V57 M120 -2V19H168V95H194 M-1 133H24 M72 154V133H168 M120 133V154 M24 19V-1" fill="none" stroke="#497663" stroke-width="11" transform="translate(0 -3)"/>
  <path d="M4 13H40 M67 39V51H45 M19 74V90H55 M115 3V13H136 M163 28V54 M114 127H155" stroke="#79a184" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g fill="#89ad7b"><circle cx="49" cy="17" r="2"/><circle cx="54" cy="13" r="1.5"/><circle cx="72" cy="91" r="2"/><circle cx="78" cy="93" r="1.4"/><circle cx="168" cy="67" r="2"/></g>
  <g fill="#356050"><circle cx="95" cy="39" r="5"/><circle cx="103" cy="42" r="3"/><circle cx="43" cy="116" r="3"/><circle cx="147" cy="109" r="4"/></g>
 </pattern>
 <radialGradient id="mist" cx="50%" cy="48%" r="67%">
  <stop offset=".45" stop-color="#dfebd5" stop-opacity="0"/>
  <stop offset="1" stop-color="#d8e6d9" stop-opacity=".38"/>
 </radialGradient>
</defs>`;
function marker(p){
 const ink=p.active?'#153b31':'#475e5c';
 const fill=p.here?'#ffcf62':p.active?'#fff7dd':'#e0eae4';
 let icon=`<text text-anchor="middle" y="5" font-weight="800" font-family="system-ui,sans-serif" font-size="${p.number>99?12:15}" fill="${ink}">${p.number}</text>`;
 if(p.wall)icon='<rect x="-12" y="-9" width="24" height="18" rx="2" fill="#ad573c"/><path d="M-12 -3H12M-12 3H12 M0 -9V-3 M-6 -3V3 M6 -3V3 M0 3V9" fill="none" stroke="#ffe2c5" stroke-width="1.8"/>';
 else if(p.start)icon='<path d="M-6 10V-11 M-6 -10L9 -5L-6 1" stroke="#163f34" fill="#38855e" stroke-width="2.5" stroke-linejoin="round"/>';
 else if(p.exit)icon='<path d="M0 -12L4 -4L13 -3L6 3L8 12L0 7L-8 12L-6 3L-13 -3L-4 -4Z" fill="#ffc247" stroke="#704716" stroke-width="2"/>';
 return `<g transform="translate(${p.x} ${p.y})" data-place="${p.number}" tabindex="0" role="button" aria-label="Station ${p.number}${p.start?', Start':''}${p.wall?', Mauer':''}${p.exit?', Ausgang':''}${p.here?', hier seid ihr':''}">
   <circle r="25" fill="transparent"/>
   ${p.here?'<circle r="23" fill="#194437" stroke="#ffcb54" stroke-width="3"/><path d="M-9 -39H9L0 -27Z" fill="#ffcf62" stroke="#173c34" stroke-width="2" stroke-linejoin="round"/>':''}
   <circle r="18" stroke="${ink}" stroke-width="3" fill="${fill}"/>${icon}
   <circle class="focus-ring" r="26" fill="none" stroke="none"/>
  </g>`;
}
function artwork(model){
 const roads=[[],[]],arrows=[];
 for(const {from:a,to:b,active} of model.links){
  roads[+active].push(`M${a.x} ${a.y}H${b.x}V${b.y}`);
  const turn=Math.sign(b.x-a.x);
  const x=turn?a.x+turn*dx/2:a.x,y=turn?a.y:a.y-dy/2;
  arrows.push(`<path d="M-5 3L0 -2L5 3" transform="translate(${x} ${y}) rotate(${turn*90})" stroke="${active?'#85602e':'#647776'}" stroke-width="3" fill="none"/>`);
 }
 const path=(d,c,w)=>d?`<path d="${d}" stroke="${c}" stroke-width="${w}"/>`:'';
 const all=roads.flat().join(''),old=roads[0].join(''),live=roads[1].join('');
 return `<g stroke-linecap="round" stroke-linejoin="round" fill="none">
  ${path(all,'#10352e',44)}${path(old,'#acbfbb',34)}${path(old,'#d1dcd5',26)}
  ${path(live,'#d9aa56',34)}${path(live,'#ffe5a7',26)}${arrows.join('')}
 </g>${model.places.map(marker).join('')}`;
}
function markup(model){
 return `<div class="maze-board">
  <svg class="maze" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Erkundetes Labyrinth. Wählt eine Station oder verschiebt die Karte.">
   ${garden}<rect class="ground" fill="url(#garden)"/><rect class="ground" fill="url(#mist)"/>
   ${artwork(model)}
  </svg>
  <div class="map-tools">
   <button type="button" data-map="out" aria-label="Karte verkleinern">−</button>
   <button type="button" data-map="in" aria-label="Karte vergrößern">+</button>
   <button type="button" data-map="all">Alles</button>
   <button type="button" data-map="here">Standort</button>
  </div>
 </div>
 <div class="map-key"><span><i></i>Euer Weg</span><span><i></i>Frühere Wege</span><span>🧱 Mauer</span></div>`;
}
// Render only a viewport-sized SVG, even after hundreds of answers.
function attach(board,model,onSelect){
 const svg=board.querySelector('.maze');
 const {here,x,y,width,height,places}=model;
 const minZoom=()=>Math.min(svg.clientWidth/width,svg.clientHeight/height,1.2);
 let cx=here.x,cy=here.y,zoom=Math.max(.82,minZoom()),drag=null,moved=false,selected;
 function clamp(v,start,size,visible){
  if(size<=visible)return start+size/2;
  return Math.max(start+visible/2,Math.min(start+size-visible/2,v));
 }
 function paint(){
  const w=svg.clientWidth/zoom,h=svg.clientHeight/zoom;
  cx=clamp(cx,x,width,w);
  cy=clamp(cy,y,height,h);
  const box={x:cx-w/2,y:cy-h/2,width:w,height:h};
  svg.setAttribute('viewBox',Object.values(box).join(' '));
  for(const rect of svg.querySelectorAll('.ground')){
   for(const [k,v] of Object.entries(box))rect.setAttribute(k,v);
  }
  board.querySelector('[data-map=out]').disabled=zoom<=minZoom();
  board.querySelector('[data-map=in]').disabled=zoom>=2;
 }
 function select(p){
  selected?.classList.remove('selected');
  selected=svg.querySelector('[data-place="'+p.number+'"]');
  selected.classList.add('selected');
  onSelect(p);
 }
 function center(p){
  cx=p.x;cy=p.y;zoom=Math.max(1,minZoom());paint();select(p);
 }
 board.querySelector('[data-map=in]').onclick=()=>{zoom=Math.min(2,zoom*1.5);paint();};
 board.querySelector('[data-map=out]').onclick=()=>{zoom=Math.max(minZoom(),zoom/1.5);paint();};
 board.querySelector('[data-map=all]').onclick=()=>{zoom=minZoom();paint();};
 board.querySelector('[data-map=here]').onclick=()=>center(here);
 svg.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  moved=false;drag={x:e.clientX,y:e.clientY,cx,cy};
  (e.target.closest('[data-place]')||svg).setPointerCapture(e.pointerId);
 };
 svg.onpointermove=e=>{
  if(!drag||!e.isPrimary)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!moved&&Math.hypot(dx,dy)<5)return;
  moved=true;cx=drag.cx-dx/zoom;cy=drag.cy-dy/zoom;paint();
 };
 svg.onpointerup=svg.onpointercancel=e=>{if(e.isPrimary)drag=null;};
 const place=e=>places[Number(e.target.closest('[data-place]')?.dataset.place)-1];
 svg.onclick=e=>{
  const p=place(e);
  if(!p||moved)return;
  if(zoom<.65)center(p);else select(p);
 };
 svg.onkeydown=e=>{
  const p=place(e);
  if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();center(p);}
 };
 svg.onfocusin=e=>{
  const p=place(e);
  if(p&&!drag&&e.target.matches(':focus-visible')){cx=p.x;cy=p.y;paint();}
 };
 paint();select(here);
 const resize=new ResizeObserver(()=>{zoom=Math.max(zoom,minZoom());paint();});
 resize.observe(svg);
 return ()=>resize.disconnect();
}
const api={layout,markup,attach,arrows,artwork};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeMap=api;
})(globalThis);
