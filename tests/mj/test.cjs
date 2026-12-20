'use strict';
const MJ=require('../../src/mj-engine.js');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const FULL=Array.from({length:136},(_,i)=>i>>2);
const YAO=[0,8,9,17,18,26,27,28,29,30,31,32,33],usual={seven:false,orphans:false};
let seed=43692;function rnd(n){seed=(seed*1664525+1013904223)>>>0;return (seed>>>2)%n}
function randomHand(n){let deck=FULL.slice(),h=[];while(h.length<n)h.push(deck.splice(rnd(deck.length),1)[0]);return h}
function counts(h){let x=Array(34).fill(0);for(let i of h)x[i]++;return x}
function wins(h,o={}){
 const c=counts(h);if(h.length===14){
  if(o.seven!==false&&c.filter(v=>v===2).length===7)return true;
  if(o.orphans!==false&&YAO.every(i=>c[i])&&YAO.some(i=>c[i]===2))return true;
 }
 function group(){
  const i=c.findIndex(Boolean);if(i===-1)return true;
  if(c[i]>=3){c[i]-=3;let w=group();c[i]+=3;if(w)return true}
  if(i<27&&i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;let w=group();c[i]++;c[i+1]++;c[i+2]++;if(w)return true}
  return false
 }
 for(let i=0;i<34;i++)if(c[i]>1){c[i]-=2;let ok=group();c[i]+=2;if(ok)return true}
 return false
}
// Independent oracle: generate every complete suit target from sets and at most one head, compare overlaps.
function targets(len){
 const groups=Array.from({length:len},(_,i)=>[i,i,i]);if(len===9)for(let i=0;i<7;i++)groups.push([i,i+1,i+2]);
 const out=Array.from({length:5},()=>[[],[]]),tmp=new Int8Array(len);
 for(let j=-1;j<len;j++){
  if(j>=0)tmp[j]=2;
  function dfs(min,k){
   out[k][j<0?0:1].push(tmp.slice());
   if(k>=4)return;
   for(let i=min;i<groups.length;i++){
    for(let t of groups[i])tmp[t]++;
    if(tmp.every(v=>v<=4))dfs(i,k+1);
    for(let t of groups[i])tmp[t]--;
   }
  }
  dfs(0,0);if(j>=0)tmp[j]=0;
 }
 return out
}
const suit=targets(9),honor=targets(7);
function oracle(hand,o){
 let cs=counts(hand),m=4-o.melds,best=0;
 let scores=[0,9,18,27].map(offset=>(offset==27?honor:suit).slice(0,m+1).map(g=>g.map(ts=>{
  let top=0;
  for(let j=0;j<ts.length;j++){
   let hit=0,t=ts[j];
   for(let i=0;i<t.length;i++)hit+=Math.min(t[i],cs[offset+i]);if(hit>top)top=hit
  }
  return top
 })));
 for(let p=0;p<4;p++)for(let a=0;a<=m;a++)for(let b=0;b<=m-a;b++)for(let c=0;c<=m-a-b;c++){
  let value=scores[0][a][+(p===0)]+scores[1][b][+(p===1)]+scores[2][c][+(p===2)]+scores[3][m-a-b-c][+(p===3)];
  best=Math.max(best,value)
 }
 if(m===4&&o.seven!==false)best=Math.max(best,cs.slice().sort((a,b)=>b-a).slice(0,7).reduce((a,v)=>a+Math.min(2,v),0));
 if(m===4&&o.orphans!==false)for(let p of YAO)best=Math.max(best,YAO.reduce((n,i)=>n+Math.min(1+(i===p),cs[i]),0));
 return m*3+1-best
}
function randomWin(melds){
 let h;
 do{let p=rnd(34);h=[p,p];for(let i=melds;i<4;i++){
  if(rnd(2)){let t=rnd(34);h.push(t,t,t)}
  else{let t=9*rnd(3)+rnd(7);h.push(t,t+1,t+2)}
 }}while(counts(h).some(i=>i>4));return h
}
const nine=[0,0,0,1,2,3,4,5,6,7,8,8,8];
assert.deepEqual(MJ.analyze(nine).waits.map(t=>t.id),[0,1,2,3,4,5,6,7,8]);
assert.equal(MJ.analyze(nine).count,23)
assert.equal(MJ.analyze(nine.concat(8)).kind,'标准和型')
assert.equal(MJ.analyze(YAO).count,39)
assert.equal(MJ.analyze(YAO.concat(33)).kind,'十三幺')
assert.equal(MJ.analyze(YAO,[],{orphans:false}).shanten,6);assert.equal(MJ.analyze(YAO,[],usual).shanten,8)
let seven=[0,0,2,2,4,4,10,10,14,14,27,27,31,31];
assert.equal(MJ.analyze(seven).kind,'七对')
assert.equal(MJ.analyze(seven,[],{seven:false}).win,false)
assert.equal(MJ.analyze([0,0,0,0,4,4,10,10,14,14,27,27,31,31]).win,false)
assert.equal(MJ.shanten([0,1,2,3,4,5,6,7,8,31,31,31,31]),1)
let dead=MJ.analyze([27],[27,27,27],{melds:4});
assert.deepEqual(dead.waits,[{id:27,left:0}]);assert.equal(dead.count,0)
assert.equal(MJ.analyze([27,27],[],{melds:4}).win,true);
for(let fn of [()=>MJ.analyze([]),()=>MJ.analyze(nine,[8,8]),()=>MJ.shanten(nine.concat(34)),()=>MJ.shanten(nine.concat(-1)),()=>MJ.shanten(nine.concat(2.5)),()=>MJ.shanten(nine,{melds:5}),()=>MJ.analyze(nine,['0'])])assert.throws(fn,RangeError);
function testEdges(){
 const m=[0,1,2,11,12,13,22,23,24,31,31,31,27], extra=[27,27,27];
 const h=m.concat(28), known=h.slice();
 const result=MJ.analyze(h,extra);
 assert.deepEqual(h,known);assert.deepEqual(extra,[27,27,27]);
 assert.equal(result.choices.find(t=>t.id===28).count,0);
 assert.equal(result.choices.find(t=>t.id===27).count,3);
 assert.equal(result.choices[0].id,27);
 const allOut=MJ.analyze([1,2,3,27],[27,27,27],{melds:3});
 assert.deepEqual(allOut.waits,[{id:27,left:0}]);
 const seq=MJ.analyze([1,2,27,27],[],{melds:3});
 assert.deepEqual(seq.waits.map(w=>w.id),[0,3]);
 const edge=MJ.analyze([0,1,27,27],[],{melds:3});
 assert.deepEqual(edge.waits,[{id:2,left:4}]);
 const four=MJ.analyze([0,0,0,0,1,2,27],[27],{melds:2});
 assert.ok(four.waits.some(w=>w.id===27&&w.left===2));
 const around=MJ.analyze([7,8,9,27,27,27,28],[],{melds:2});
 assert.notEqual(around.shanten,0);
 const partial=[0,1,2,3,4,5,18,19,20,27,27,31,31];
 assert.deepEqual(MJ.analyze(partial).waits,[{id:27,left:2},{id:31,left:2}]);
}
testEdges();
let nOracle=0,nWin=0,nChoices=0;
for(let r=0;r<1000;r++){
 let melds=r%5,o={melds,seven:!!rnd(2),orphans:!!rnd(2)},h=randomHand(13-3*melds+rnd(2));
 let got=MJ.shanten(h,o),expected=oracle(h,o);assert.equal(got,expected,JSON.stringify([h,o,got,expected]));nOracle++;
}
for(let r=0;r<2000;r++){
 let melds=r%5,o={melds},h=randomWin(melds);
 assert.equal(MJ.shanten(h,o),-1)
 h.splice(rnd(h.length),1);let c=counts(h);
 let value=MJ.analyze(h,[],o);assert.equal(value.shanten,0);
 let expected=[];
 for(let t=0;t<34;t++)if(c[t]<4&&wins(h.concat(t)))expected.push({id:t,left:4-c[t]});
 assert.deepEqual(value.waits,expected);nWin++;
}
let times=[];
for(let r=0;r<500;r++){
 const known=randomHand(34),o={melds:r%5},h=known.slice(0,14-o.melds*3),seen=known.slice(h.length);
 const t=performance.now(),a=MJ.analyze(h,seen,o);times.push(performance.now()-t);
 assert.equal(a.win,wins(h));if(a.win)continue;
 assert.equal(a.choices.length,new Set(h).size)
 assert.equal(a.shanten,a.choices[0].shanten)
 for(const ch of a.choices){
  let d=h.slice();d.splice(d.indexOf(ch.id),1);let check=MJ.analyze(d,seen.concat(ch.id),o);
  assert.deepEqual(check.waits,ch.waits);assert.equal(ch.count,check.count);nChoices++;
 }
}
times.sort((a,b)=>a-b);console.log('ok: oracle',nOracle,'structural wait',nWin,'discard consistency',nChoices);
for(let fn of ['analyze','shanten']){
 let tAll=0,peak=0;const samples=Array.from({length:200},()=>randomHand(14))
 for(let h of samples){let t=performance.now();MJ[fn](h);t=performance.now()-t;tAll+=t;peak=Math.max(peak,t)}
 console.log(fn,'14 tiles, mean ms',tAll/200,'peak',peak)
}


