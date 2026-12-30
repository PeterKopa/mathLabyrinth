/* Integer arithmetic for schoolwork. No dynamic code execution. */
(function(root){
'use strict';
const invalid=()=>{throw Error('Bitte schreibe Rechnungen wie 24 × 10 = 240. Nutze eine Zeile pro Schritt.');};
function evaluate(input){
 const text=input.replace(/[×·xX]/g,'*').replace(/÷/g,':').replace(/−/g,'-')
   .replace(/\*\s*\./g,'*').replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,s)=>'^'+Array.from(s,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
   .replace(/\b(\d{1,3})\.(\d{3})\b/g,'$1$2');
 if(/[^0-9+*\-/:^()\s]/.test(text))invalid();
 const tokens=text.match(/\d+|[^\s]/g)||[];
 if(tokens.length>100)invalid();
 let i=0,ops=0;
 function safe(n){if(!Number.isSafeInteger(n)||n<0||n>1e9)invalid();return n;}
 function atom(){
  const item=tokens[i++];
  if(item==='('){const v=sum();if(tokens[i++]!==')')invalid();return v;}
  if(!item||!/^\d+$/.test(item))invalid();
  return safe(Number(item));
 }
 function power(){
  let v=atom();
  if(tokens[i]==='^'){i++;ops++;const e=atom();if(e>12)invalid();v=safe(v**e);}
  return v;
 }
 function product(){
  let v=power();
  while(['*',':','/'].includes(tokens[i])){
   const op=tokens[i++];ops++;const w=power();
   v=safe(op==='*'?v*w:v/w);
  }
  return v;
 }
 function sum(){
  let v=product();
  while(['+','-'].includes(tokens[i])){
   const op=tokens[i++];ops++;const w=product();
   v=safe(op==='+'?v+w:v-w);
  }
  return v;
 }
 const value=sum();if(i!==tokens.length)invalid();
 return {value,ops};
}
function checkWork(task,work,result){
 const raw=String(work).trim();
 if(!raw&&!task.work)return null;
 if(!raw||raw.length>2000)invalid();
 const lines=raw.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean);
 if(!lines.length||lines.length>35)invalid();
 const rows=lines.map(line=>{
  const parts=line.split('=').map(evaluate);
  if(!parts.some(p=>p.ops))invalid();
  return {value:parts[0].value,valid:parts.every(p=>p.value===parts[0].value)};
 });
 const errors=rows.flatMap((row,i)=>row.valid?[]:[i+1]);
 // A division may also be demonstrated by its inverse multiplication.
 const [dividend,divisor]=task.q.split(' : ').map(Number);
 const last=rows.at(-1).value;
 const inverse=task.type==='div'&&last===dividend&&divisor*result===dividend;
 const consistent=last===result||inverse;
 return {valid:!errors.length&&consistent,errors,consistent};
}
function steps(t){
 const [a,b,c,d,e]=t.q.match(/\d+/g).map(Number);
 const lines=[];
 switch(t.type){
 case 'add':case 'sub':{
  const op=t.type==='add'?'+':'−';
  const parts=[Math.floor(b/100)*100,Math.floor(b/10)%10*10,b%10].filter(Boolean);
  let current=a;
  if(parts.length===1)lines.push('Rechne in zwei Schritten.'),parts.splice(0,1,Math.floor(b/2),b-Math.floor(b/2));
  else lines.push(`Zerlege ${b} in ${parts.join(' + ')}.`);
  for(let i=0;i<parts.length;i++){
   const expr=`${current} ${op} ${parts[i]}`;
   current+=t.type==='add'?parts[i]:-parts[i];
   lines.push(expr+' = '+(i===parts.length-1?'?':current));
  }
  break;
 }
 case 'mul':{
  const x=Math.max(a,b),y=Math.min(a,b);
  const p=x>10&&x%10?x-x%10:Math.floor(x/2),q=x-p;
  lines.push(`Zerlege ${x} in ${p} + ${q}.`,`${p} × ${y} = ${p*y}`,`${q} × ${y} = ${q*y}`,`${p*y} + ${q*y} = ?`);break;
 }
 case 'div':{
  const x=t.answer>10&&t.answer%10?Math.floor(t.answer/10)*10:Math.floor(t.answer/2),y=t.answer-x;
  lines.push(`Zerlege ${a} in ${x*b} + ${y*b}.`,`${x*b} : ${b} = ${x}`,`${y*b} : ${b} = ${y}`,`${x} + ${y} = ?`);break;
 }
 case 'pow':{
  lines.push(`Schreibe ${a} als Faktor ${b}-mal auf.`,Array(b).fill(a).join(' × ')+' = ?');
  if(b>2)lines.push(`${Array(b-1).fill(a).join(' × ')} = ${a**(b-1)}`,`${a**(b-1)} × ${a} = ?`);break;
 }
 case 'mix':{
  const p=b**c,total=a+p;
  lines.push(`${Array(c).fill(b).join(' × ')} = ${p}`,`${a} + ${p} = ${total}`,`${total} × ${d} = ${e===undefined?'?':total*d}`);
  if(e!==undefined)lines.push(`${total*d} − ${e} = ?`);break;
 }
 }
 return lines;
}
const api={evaluate,checkWork,steps};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeMath=api;
})(globalThis);
