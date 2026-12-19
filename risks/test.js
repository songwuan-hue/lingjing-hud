// SPDX-License-Identifier: MIT
'use strict';
const assert=require('node:assert/strict');
const {solve,example,choose,counts,tenpai}=require('./risk.js');
const fs=require('node:fs');
const result=solve(example);
assert.equal(result.unseen,76);assert.equal(result.pool,72);assert.equal(result.wall,46);
assert.equal(result.total,35963);assert.equal(result.patterns,2229);
assert.equal(result.all,1282975);
assert.deepEqual(result.choices.map(x=>x.unseenWinning),[1,4]);
assert.deepEqual(result.choices.map(x=>x.losing),[871,116]);
assert.deepEqual(result.choices.map(x=>(100*x.fire).toFixed(2)),['2.42','0.32']);
assert.deepEqual(result.choices.map(x=>(100*x.self).toFixed(2)),['4.04','15.16']);
const visible=example.pungs.flatMap(x=>[x,x,x]).concat(example.river);
const used=counts([...example.hand,...visible]);
const direct=tenpai(used.map(n=>4-n),counts(visible));
const fast=new Map(direct.map(x=>[x.hidden.join(','),x]));
// 独立验算。对每组物理暗牌求签名与重数，枚举加一张的所有可能。
// 不调用正式算法的正向拆解或组合数公式。
const physical=[];
for(let i=0;i<34;i++)for(let c=used[i];c<4;c++)physical.push(i);
const weight=new Map();
let all=0;
for(let a=0;a<73;a++)for(let b=a+1;b<74;b++)for(let c=b+1;c<75;c++)for(let d=c+1;d<76;d++){
 const key=[physical[a],physical[b],physical[c],physical[d]].join(',');
 weight.set(key,(weight.get(key)||0)+1);all++;
}
assert.equal(all,result.all);
function completes(four,next){
 const x=four.concat(next).sort((a,b)=>a-b);
 for(let i=1;i<x.length;i++)if(x[i]===x[i-1]){
  const y=x.slice();y.splice(i-1,2);
  if(y[0]===y[2])return true;
  if(y[2]<27&&y[0]%9<=6&&y[0]+1===y[1]&&y[1]+1===y[2])return true;
 }
 return false;
}
const allowedCounts=counts(visible);
let hit=0,physicalReady=0;
for(const [key,n] of weight){
 const four=key.split(',').map(Number),c=counts(four);
 const valid=[];
 for(let i=0;i<34;i++)if(allowedCounts[i]+c[i]<4&&completes(four,i))valid.push(i);
 const real=fast.get(key);
 if(!valid.length){assert.equal(real,undefined);continue;}
 assert.equal(real.weight,n);assert.deepEqual([...real.waits].sort((a,b)=>a-b),valid);
 hit++;physicalReady+=n;
}
assert.equal(hit,result.patterns);assert.equal(physicalReady,result.total);
for(const x of result.choices){
 let self=0,safe=0;
 for(const [remaining,n] of Object.entries(x.distribution)){
  safe+=n;
  let miss=1;
  for(let t=0;t<example.draws;t++)miss*=(72-t-Number(remaining))/(72-t);
  self+=n*(1-miss)/x.safe;
 }
 assert.equal(safe,x.safe);assert.ok(Math.abs(self-x.self)<1e-12);
}
assert.equal(choose(72,3),59640);
assert.throws(()=>solve({...example,river:[...example.river,11]}),/四张/);
assert.throws(()=>solve({...example,candidates:[29]}),/手牌/);
assert.throws(()=>solve({...example,draws:0}),/三次/);
assert.deepEqual(solve({...example,hand:example.hand.slice().reverse()}),result);
assert.deepEqual(solve({...example,river:example.river.slice().reverse()}),result);
const disk=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'result.json'),'utf8'));
assert.deepEqual(disk,result);
console.log({physicalHands:all,readyPatterns:hit,physicalReady,checked:'OK'});
