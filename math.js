/* Integer arithmetic for schoolwork. No dynamic code execution. */
(function(root){
'use strict';
const invalid=()=>{throw new SyntaxError('Bitte schreibe Rechnungen wie 24 × 10 = 240. Nutze eine Zeile pro Schritt.');};
function evaluate(input){return evaluateExpression(notation(input));}
function evaluateExpression(text,trace){
 if(/[^0-9+*\-/:^()\s]/.test(text))invalid();
 const tokens=text.match(/\d+|[^\s]/g)||[];
 if(tokens.length>100)invalid();
 let i=0,ops=0;
 function safe(n){if(!Number.isSafeInteger(n)||n<0||n>1e9)invalid();return n;}
 function record(op,x,y,value){
  trace?.push({op,x,y,value});
  return safe(value);
 }
 function atom(){
  const item=tokens[i++];
  if(item==='('){const v=sum();if(tokens[i++]!==')')invalid();return v;}
  if(!item||!/^\d+$/.test(item))invalid();
  return safe(Number(item));
 }
 function power(){
  let v=atom();
  if(tokens[i]==='^'){i++;ops++;const e=atom();if(e>12)invalid();v=record('^',v,e,v**e);}
  return v;
 }
 function product(){
  let v=power();
  while(['*',':','/'].includes(tokens[i])){
   const op=tokens[i++];ops++;const w=power();
   v=record(op==='*'?'*':'/',v,w,op==='*'?v*w:v/w);
  }
  return v;
 }
 function sum(){
  let v=product();
  while(['+','-'].includes(tokens[i])){
   const op=tokens[i++];ops++;const w=product();
   v=record(op,v,w,op==='+'?v+w:v-w);
  }
  return v;
 }
 const value=sum();if(i!==tokens.length)invalid();
 return {value,ops};
}
// School notebooks often use a column, while typed solutions use one
// equation per line. Normalize symbols without changing the saved notes.
function notation(text){
 return text.trim().replace(/\bhoch\b/gi,'^').replace(/\*\*/g,'^')
  .replace(/[×·⋅∙xX]/g,'*').replace(/÷/g,':').replace(/[−–]/g,'-')
  .replace(/\b(\d{1,3})\.(\d{3})\b/g,'$1$2')
  .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,s)=>'^'+Array.from(s,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
}
const rule=text=>/^[-_—─━=\s]{2,}$/.test(text);
const digits=text=>/^\d+$/.test(text);
const carryLabel=/^(?:Übertr(?:ag|äge)|Uebertr(?:ag|aege)|Ü|geborgt)\s*:?\s*([\d ]+)$/i;
function schoolLines(raw,task){
 const lines=[];
 let label='',hints;
 for(const [i,rawLine] of raw.split(/[\n;]/).entries()){
  let text=rawLine.trim();
  if(!text)continue;
  // The Joker's decomposition is an equation, not an arbitrary comment.
  // Keep the original line numbers, including blank lines from manual copy.
  const split=text.match(/^Zerlege\s+([\d.]+)\s+in\s+(\d+(?:\s*\+\s*\d+)+)\.?$/i);
  if(split)text=split[1]+' = '+split[2];
  else if(/^(Rechne |Schreibe |Sucht |Der Rest )|\?/.test(text)){
   hints??=steps(task);
   if(hints.includes(text)){
    if(!text.includes('?'))continue;
    lines.push({number:i+1,text:'?',placeholder:true});
    continue;
   }
  }
  const heading=text.match(/^(Probe|Kontrolle|Gegenprobe|Ergebnis|Antwort|Lösung|Rechenweg|Rechnung|Zwischenschritt|A)\s*[:=]\s*/i);
  if(heading){
   label=heading[1].toLowerCase();
   text=text.slice(heading[0].length).trim();
   if(!text)continue;
  }
  const probe=['probe','gegenprobe','kontrolle'].includes(label);
  const final=['ergebnis','antwort','lösung','a'].includes(label);
  lines.push({text:notation(text),number:i+1,probe,final});
  label='';
 }
 if(!lines.length||lines.length>35||label)invalid();
 return lines;
}
function integer(text){
 if(!digits(text)||Number(text)>1e9)invalid();
 return Number(text);
}
// Carries are written over the next column, starting with the tens.
// Support both the short row (11) and one with a zero for the units (110).
function checkCarry(terms,mark,errors){
 const numbers=terms.map(Number),sign=Math.sign(numbers[1]);
 if(numbers.slice(1).some(n=>n*sign<0))invalid();
 const width=Math.max(...numbers.map(n=>String(Math.abs(n)).length));
 let transfer=0,row='';
 for(let i=0;i<width;i++){
  const sum=numbers.reduce((v,n)=>v+Math.trunc(n/10**i)%10,transfer);
  transfer=Math.floor(sum/10);
  row=String(Math.abs(transfer))+row;
 }
 const written=mark.text.replace(carryLabel,'$1').replace(/\s/g,'');
 const expected=Number(row);
 if(![expected,expected*10].includes(Number(written)))errors.push(mark.number);
}
function column(lines,start,errors){
 let i=start,mark;
 const terms=[];
 const signed=text=>/^[+-]\s*\d+\s*=?$/.test(text);
 const first=lines[i].text;
 if(carryLabel.test(first)||(digits(first)&&digits(lines[i+1]?.text)&&signed(lines[i+2]?.text))){
  mark=lines[i++];
 }
 const top=lines[i]?.text;
 if(!/^\+?\s*\d+$/.test(top))invalid();
 terms.push(top.replace(/^\+\s*/,''));
 i++;
 while(i<lines.length){
  const next=lines[i].text;
  if(!mark&&(carryLabel.test(next)||(digits(next)&&
      (signed(lines[i+1]?.text)||rule(lines[i+1]?.text))))){
   mark=lines[i++];
  }else if(signed(next)){
   terms.push(next.replace(/\s/g,''));
   i++;
   if(next.endsWith('='))break;
  }else break;
 }
 if(terms.length<2)invalid();
 const expression=terms.join('').replace(/=$/,'');
 if(rule(lines[i]?.text))i++;
 else if(!terms.at(-1).endsWith('=')&&!lines[i]?.text.startsWith('='))invalid();
 if(!mark&&carryLabel.test(lines[i]?.text))mark=lines[i++];
 const total=lines[i]?.text;
 if(!/^=?\s*\d+$/.test(total))invalid();
 if(mark)checkCarry(terms.map(t=>t.replace(/=$/,'')),mark,errors);
 return {text:expression+'='+total.replace(/^=/,''),end:i};
}
// A product can be written horizontally or with the multiplier below.
// A shifted "24" in 24 × 13 denotes 240 only in the tens position.
function multiplication(lines,i,errors){
 let pair=lines[i].text.match(/^(\d+)\s*\*\s*(\d+)\s*=?$/);
 let bar=i+1;
 if(!pair&&digits(lines[i].text)&&/^\*\s*\d+$/.test(lines[bar]?.text)){
  pair=[null,lines[i].text,lines[bar++].text.slice(1).trim()];
 }
 if(!pair||!rule(lines[bar]?.text))return null;
 const a=integer(pair[1]),b=integer(pair[2]),expr=a+'*'+b;
 let j=bar+1;
 const partials=[];
 while(j<lines.length&&/^\+?\s*\d+$/.test(lines[j].text)){
  partials.push(integer(lines[j++].text.replace(/^\+\s*/,'')));
 }
 if(!partials.length)invalid();
 if(partials.length===1&&!rule(lines[j]?.text))return {text:expr+'='+partials[0],end:j-1};
 if(!rule(lines[j]?.text)||!digits(lines[j+1]?.text))invalid();
 const expected=Array.from(String(b),(d,k)=>({base:a*Number(d),scale:10**(String(b).length-k-1)}));
 const orders=[expected,expected.filter(p=>p.base!==0)].flatMap(arr=>[arr,arr.slice().reverse()]);
 const candidates=orders.filter(arr=>arr.length===partials.length);
 if(!candidates.length)invalid();
 const bad=arr=>arr.flatMap(({base,scale},k)=>[base,base*scale].includes(partials[k])?[]:[lines[bar+1+k].number]);
 const mistakes=candidates.map(bad).sort((a,b)=>a.length-b.length)[0];
 errors.push(...mistakes);
 return {text:expr+'='+lines[j+1].text,end:j+1};
}
// Follow each subtraction and the digit brought down, retaining zeros
// in the quotient. A rule and an extra line for the remainder are optional.
function division(lines,start,errors){
 const head=lines[start].text.match(/^(\d+)\s*[:/]\s*(\d+)\s*=\s*(\d+)(?:\s*(?:Rest|R\.?)\s*(\d+))?$/i);
 if(!head)return null;
 const [,dividend,divisor,quotient,rest]=head;
 const a=integer(dividend),b=integer(divisor),q=integer(quotient);
 if(!b)invalid();
 let i=start+1;
 if(rule(lines[i]?.text))i++;
 const written=/^-\s*\d+$/.test(lines[i]?.text);
 if(!written&&rest===undefined)return null;
 const r=rest===undefined?a%b:integer(rest);
 if(Math.floor(a/b)!==q||a%b!==r)errors.push(lines[start].number);
 if(!written)return {value:q,remainder:r,end:start};
 const match=(index,expected)=>{
  const text=lines[index]?.text;
  if(!text)invalid();
  const number=integer(text.replace(/^(?:-|Rest|R\.?)\s*/i,''));
  if(number!==expected)errors.push(lines[index].number);
 };
 const digitsOfA=String(a);
 let pos=digitsOfA.length-String(Math.floor(a/b)).length+1;
 let current=Number(digitsOfA.slice(0,pos));
 while(true){
  if(!/^-\s*\d+$/.test(lines[i]?.text))invalid();
  match(i++,current-current%b);
  if(rule(lines[i]?.text))i++;
  const left=current%b;
  if(pos===digitsOfA.length){
   match(i,left);
   return {value:q,remainder:r,end:i};
  }
  // Some notebooks show the difference before bringing down a digit.
  if(digits(lines[i]?.text)&&digits(lines[i+1]?.text))match(i++,left);
  current=left*10+Number(digitsOfA[pos++]);
  match(i++,current);
 }
}
// Only certify strategies that link the calculation to the task. An
// unfamiliar but arithmetically sound method is a question, not an error.
function taskIssue(task,result,rest,trace){
 const q=notation(task.q);
 const [a,b]=q.match(/\d+/g).map(Number);
 const target=[];
 const expected=task.type==='div'?Math.floor(a/b):evaluateExpression(q,target).value;
 const pair=(x,y,u,v)=>x===u&&y===v||x===v&&y===u;
 if(expected!==result||task.type==='div'&&(rest??a%b)!==a%b)return 'unrelated';

 // Follow addition and subtraction in parts, including compensation and
 // counting up from the subtrahend. Never use an answer + 0 as evidence.
 const reached=new Set(task.type==='add'?[a,b]:[a]);
 const powers=new Set([a]);
 if(task.type==='pow')for(let i=2;i<b;i++)powers.add(a**i);
 const root=target.at(-1),partialSums=new Set();
 for(const {op,x,y,value} of trace){
  if(task.type==='div'){
   if(op==='/'&&x===a&&y===b)return null;
   if(op==='*'&&pair(x,y,b,result)&&value+(rest??0)===a)return null;
   if((op==='+'||op==='-')&&value===result&&x>0&&y>0&&
      trace.some(t=>t.op==='/'&&t.y===b&&(t.value===x||t.value===y)))return null;
   continue;
  }
  if(root&&op===root.op&&(x===root.x&&y===root.y||
    (op==='*'||op==='+')&&pair(x,y,root.x,root.y)))return null;
  if(task.type==='add'||task.type==='sub'){
   if(op==='+'&&task.type==='sub'&&pair(x,y,b,result)&&value===a)return null;
   if(op==='-'&&task.type==='add'&&x===expected&&pair(y,value,a,b))return null;
   if(op==='+'||op==='-'){
    if(x&&y&&(reached.has(x)||op==='+'&&reached.has(y)))reached.add(value);
    if(value===result&&reached.has(value)&&x&&y)return null;
   }
   continue;
  }
  if(task.type==='pow'&&value===result&&op==='*'&&powers.has(x)&&powers.has(y))return null;
  if(task.type==='mul'){
   // A partial product can itself be added in stages (120 + 20 + 1).
   const partial=n=>partialSums.has(n)||[a,b].some(f=>f>1&&n%f===0&&n!==result);
   if((op==='+'||op==='-')&&x>0&&y>0&&(partial(x)||op==='+'&&partial(y))){
    if(value===result)return null;
    partialSums.add(value);
   }
   if(value===result&&op==='*'&&x>1&&y>1&&[a,b].some(f=>f%x===0||f%y===0))return null;
  }
 }
 if(task.type==='sub'){
  let from=b;
  for(const {op,x,y,value} of trace){
   if(op==='+'&&x===from&&y>0)from=value;
   if(from===a&&trace.some(t=>t.op==='+'&&t.value===result&&t.x&&t.y))return null;
  }
 }
 return 'unrelated';
}
function checkWork(task,work,result,rest=task.remainder){
 const raw=String(work);
 if(!raw.trim()&&!task.work)return null;
 if(!raw.trim()||raw.length>2000)invalid();
 const lines=schoolLines(raw,task),rows=[],errors=[],trace=[];
 let last,remainder,probeOnly;
 for(let i=0;i<lines.length;i++){
  const entry=lines[i];
  if(entry.placeholder)continue;
  let line=entry.text;
  if(task.type==='div'&&i===0&&lines.length>1&&/^\d+\s*[:/]\s*\d+\s*=?$/.test(line)&&task.remainder!==undefined)continue;
  const div=division(lines,i,errors);
  if(div){
   const [x,y]=line.match(/\d+/g).map(Number);
   trace.push({op:'/',x,y,value:div.value});
   last=div.value;remainder=div.remainder;
   rows.push(last);i=div.end;continue;
  }
  const product=multiplication(lines,i,errors);
  let continuation=false;
  if(product){
   line=product.text;i=product.end;
  }else if(entry.final&&/^\d+(?:\s*(?:Rest|R\.?)\s*\d+)?$/i.test(line)){
   if(!rows.length)invalid();
   const [value,r]=line.match(/\d+/g).map(integer);
   // A labelled total can follow two partial products without an
   // explicit addition. A missing link alone is not an arithmetic error.
   if(value!==last&&rows.length>1&&rows.reduce((sum,n)=>sum+n,0)===value){
    evaluateExpression(rows.join('+'),trace);
    last=value;
    rows.push(value);
   }
   if(value!==last||(r!==undefined&&r!==(remainder??0)))return {valid:false,consistent:false,errors};
   continue;
  }else if(/^\+?\s*\d+$/.test(line)||carryLabel.test(line)){
   const block=column(lines,i,errors);
   line=block.text;i=block.end;
  }else if(/^[*:/+-]/.test(line)&&line.includes('=')&&rows.length){
   // A compact sequence such as 2 × 2 = 4, then × 2 = 8.
   line=last+line;
  }else if(line.startsWith('=')&&rows.length){
   line=last+line;
   continuation=true;
  }else if(line.endsWith('=')&&i+1<lines.length){
   if(digits(lines[i+1].text)&&!/^[-+]\s*\d+/.test(lines[i+2]?.text))line+=lines[++i].text;
   else line=line.slice(0,-1);
  }
  const parts=line.split('=').map(part=>evaluateExpression(part,trace));
  if(!parts.some(p=>p.ops)&&!continuation)invalid();
  const value=parts[0].value;
  if(parts.some(p=>p.value!==value))errors.push(lines[i].number);
  if(entry.probe){probeOnly=value;continue;}
  last=value;rows.push(value);
 }
 const [a,b]=(task.q.match(/\d+/g)??[]).map(Number);
 const inverse=v=>task.type==='div'&&v===a&&b*result+(rest??0)===a;
 const consistent=last===undefined
  ?inverse(probeOnly)||probeOnly===result||(task.type==='sub'&&probeOnly===a&&result+b===a)
  :(last===result||inverse(last))&&(remainder===undefined||remainder===(rest??(task.type==='div'?a%b:0)));
 if(lines.at(-1).placeholder&&!errors.length)return {valid:false,issue:'unfinished'};
 const check={valid:!errors.length&&consistent,errors,consistent};
 const tail=trace.at(-1);
 if(!errors.length&&task.type==='pow'&&last===a*b&&last!==a**b&&tail?.op==='*'&&
    (tail.x===a&&tail.y===b||tail.x===b&&tail.y===a))return {...check,issue:'power'};
 if(check.valid){
  const issue=taskIssue(task,result,rest,trace);
  if(issue)return {...check,valid:false,issue};
 }
 if(task.type==='mul'&&!consistent&&!errors.length&&rows.length>1&&rows.reduce((sum,value)=>sum+value,0)===result)
  check.issue='sum';
 return check;
}
// Unreadable notes are useful in the review, but must never veto an answer.
function reviewWork(task,work,result,rest=task.remainder){
 if(!String(work).trim())return task.work?{valid:false,issue:'missing'}:null;
 try{return checkWork(task,work,result,rest);}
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
  if(t.remainder!==undefined){
   lines.push(`Sucht in der ${b}er-Reihe die größte Zahl, die noch in ${a} passt.`,
    `${b} × ? + Rest = ${a}`,`Der Rest muss kleiner als ${b} sein.`);
   break;
  }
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
