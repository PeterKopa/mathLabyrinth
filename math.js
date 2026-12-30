/* Integer arithmetic for schoolwork. No dynamic code execution. */
(function(root){
'use strict';
const invalid=()=>{throw new SyntaxError('Bitte schreibe Rechnungen wie 24 × 10 = 240. Nutze eine Zeile pro Schritt.');};
function evaluate(input){return evaluateExpression(notation(input));}
function evaluateExpression(text){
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
// School notebooks often use a column, while typed solutions use one
// equation per line. Normalize symbols without changing the saved notes.
function notation(text){
 return text.trim().replace(/[×·⋅∙xX]/g,'*').replace(/÷/g,':').replace(/[−–]/g,'-')
  .replace(/\b(\d{1,3})\.(\d{3})\b/g,'$1$2')
  .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,s)=>'^'+Array.from(s,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
}
const rule=text=>/^[-_—─━=\s]{2,}$/.test(text);
function column(lines,start,partialProducts=false){
 let i=start,expr=lines[i].text.replace(/^\+\s*/,'');
 while(i+1<lines.length){
  const next=lines[i+1].text;
  if(/^[+-]\s*\d+\s*=?$/.test(next))expr+=next;
  else if(partialProducts&&/^\d+$/.test(next))expr+='+'+next;
  else break;
  i++;
  if(expr.endsWith('='))break;
 }
 if(i===start)invalid();
 if(rule(lines[i+1]?.text))i++;
 else if(!expr.endsWith('=')&&!lines[i+1]?.text.startsWith('='))invalid();
 const total=lines[++i]?.text;
 if(!/^=?\s*\d+$/.test(total))invalid();
 return {text:expr.replace(/=$/,'')+'='+total.replace(/^=/,''),end:i};
}
function checkWork(task,work,result){
 const raw=String(work);
 if(!raw.trim()&&!task.work)return null;
 if(!raw.trim()||raw.length>2000)invalid();
 const lines=raw.split(/[\n;]/).map((text,i)=>({text:notation(text),number:i+1})).filter(line=>line.text);
 if(!lines.length||lines.length>35)invalid();
 const rows=[],errors=[];
 for(let i=0;i<lines.length;i++){
  let line=lines[i].text;
  if(/^\d+\s*\*\s*\d+\s*=?$/.test(line)&&rule(lines[i+1]?.text)&&/^\d+$/.test(lines[i+2]?.text)){
   // Written multiplication with partial products beneath the first rule.
   const block=/^[+-]?\s*\d+$/.test(lines[i+3]?.text)
    ?column(lines,i+2,true):{text:lines[i+2].text,end:i+2};
   line=line.replace(/=$/,'')+'='+block.text;
   i=block.end;
  }else if(/^\d+$/.test(line)&&/^\*\s*\d+$/.test(lines[i+1]?.text)&&rule(lines[i+2]?.text)&&/^\d+$/.test(lines[i+3]?.text)){
   line+=lines[i+1].text+'='+lines[i+3].text;
   i+=3;
  }else if(/^\+?\s*\d+$/.test(line)){
   const block=column(lines,i);
   line=block.text;
   i=block.end;
  }else if(line.startsWith('=')&&rows.length){
   // A continuation like "= 120 + 21" or "= 141".
   line=rows.at(-1)+line;
  }else if(line.endsWith('=')&&i+1<lines.length){
   // An expression with the answer on the next line, or a heading
   // above the written steps.
   if(/^\d+$/.test(lines[i+1].text)&&!/^[-+]\s*\d+/.test(lines[i+2]?.text))line+=lines[++i].text;
   else line=line.slice(0,-1);
  }
  const parts=line.split('=').map(evaluateExpression);
  if(!parts.some(p=>p.ops)&&!(rows.length&&lines[i].text.startsWith('=')))invalid();
  const value=parts[0].value;
  if(parts.some(p=>p.value!==value))errors.push(lines[i].number);
  rows.push(value);
 }
 // A division may also be demonstrated by its inverse multiplication.
 const [dividend,divisor]=task.q.split(' : ').map(Number);
 const last=rows.at(-1);
 const inverse=task.type==='div'&&last===dividend&&divisor*result===dividend;
 const consistent=last===result||inverse;
 const check={valid:!errors.length&&consistent,errors,consistent};
 if(task.type==='mul'&&!consistent&&!errors.length&&rows.length>1&&rows.reduce((sum,value)=>sum+value,0)===result)
  check.issue='sum';
 return check;
}
// Unreadable notes are useful in the review, but must never veto an answer.
function reviewWork(task,work,result){
 if(!String(work).trim())return task.work?{valid:false,issue:'missing'}:null;
 try{return checkWork(task,work,result);}
 catch(err){
  if(!(err instanceof SyntaxError))throw err;
  return {valid:false,issue:'format'};
 }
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
const api={evaluate,checkWork,reviewWork,steps};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MazeMath=api;
})(globalThis);
