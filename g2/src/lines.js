// 镜片单个 544×266 文字容器。使用 9 行，每行不超过 20 个文字单元。
const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hans',{granularity:'grapheme'}):null;
export function chars(input){
 const text=String(input??'').replace(/\uFE0F/gu,'').replace(/♦/gu,'方块').replace(/♢/gu,'方块').replace(/✓/gu,'已').replace(/🀄/gu,'中').replace(/🀅/gu,'发').replace(/🀆/gu,'白').normalize('NFC').replace(/[\s\u0000-\u001f\u007f-\u009f]+/gu,' ').trim();
 if(seg)return Array.from(seg.segment(text),s=>s.segment);
 const out=[];
 for(const c of text) {
   if(out.length&&(/[\p{M}\u200D\u{1F3FB}-\u{1F3FF}]/u.test(c)||out[out.length-1].endsWith('\u200D')))out[out.length-1]+=c;
   else out.push(c);
 }
 return out;
}
export function wrap(text,limit){
 const a=chars(text).map(c=>c.length>10?'?':c);
 if(a.length>limit)a.splice(limit-3,Infinity,'.','.','.');
 return [a.slice(0,20).join(''),a.slice(20).join('')].filter(Boolean).join('\n');
}
export function screen(heading,main,detail,hint){
 return [wrap(heading,20),'',wrap(main,40),'',wrap(detail,40),'',wrap(hint,20)].join('\n');
}
export function splitScript(text){
 const lines=[];
 for(const x of text.split(/\r?\n/u)){
   const a=chars(x);
   for(let i=0;i<a.length;i+=40){const v=a.slice(i,i+40).join('').trim();if(v)lines.push(v);}
 }
 return lines;
}
// 数字与百分号一起保留。路演原文先由共享内核提炼为不超过 40 个字符的短句。
function pitchLine(text){
 const a=chars(text).map(c=>c.length>10?'?':c).slice(0,40);
 if(a.length<=20)return a.join('');
 const weight=a.map(c=>/^[0-9 %/:.,]$/.test(c)?0.62:1);
 const sum=weight.reduce((x,y)=>x+y,0);
 if(sum<=20)return a.join('');
 let split=20,penalty=Infinity,width=0;
 for(let i=1;i<a.length;i++){
   width+=weight[i-1];
   if(width>20||sum-width>20)continue;
   const end=/[，。！？、；： ]/.test(a[i-1])||/^[ ·]$/.test(a[i]);
   const atomic=/^[0-9.]$/.test(a[i-1])&&/^[0-9.%]$/.test(a[i]);
   const cost=Math.abs(sum-2*width)+(end?0:8)+(atomic?100:0);
   if(cost<penalty){penalty=cost;split=i;}
 }
 return a.slice(0,split).join('').trimEnd()+'\n'+a.slice(split).join('').trimStart();
}
export function pitchScreen(heading,main,detail,hint){
 return [wrap(heading,20),'',pitchLine(main),'',pitchLine(detail),'',wrap(hint,20)].join('\n');
}
