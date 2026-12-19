/* SPDX-License-Identifier: MIT
 * 灵镜「二选一」练习题。万 0–8，筒 9–17，条 18–26，东南西北中发白 27–33。
 * 只针对下家已碰三组、四张暗牌、标准和型的固定场景进行条件枚举。
 */
'use strict';
const example={
  hand:[19,21,21,20,20,23,23,6,13,22,13,7,8,12],
  pungs:[11,12,14],
  // 已被碰走的三张弃牌仅记在副露，不重复计入牌河。
  river:[27,33,30,29,18,0,26,8,28,9,32,17,1,16,25,31,27,2,30,33,9,29,18,26,28,32,10,17,0,31,25,1,16,3,15,11,5],
  candidates:[13,12],
  draws:3
};
function choose(n,k) {
  if(k>n || k<0) return 0;
  let v=1;
  for(let i=1; i<=Math.min(k,n-k); i++) v=v*(n+1-i)/i;
  return v;
}
function counts(ids){
  const stock=Array(34).fill(0);
  for(const i of ids){
    if(!Number.isInteger(i)||i<0||i>33||++stock[i]>4)throw Error('牌码有误或同种牌超出四张');
  }
  return stock;
}
// 一组刻子或顺子，加一对将。扣除和牌张后，同一组四张暗手只统计一次。
function tenpai(stock,exposed){
  const groups=[];
  for(let i=0;i<34;i++){
    groups.push([i,i,i]);
    if(i<27 && i%9<=6)groups.push([i,i+1,i+2]);
  }
  const found=new Map();
  for(const group of groups)for(let eye=0;eye<34;eye++){
    const full=[...group,eye,eye].sort((a,b)=>a-b);
    for(const target of new Set(full)){
      const hidden=full.slice();hidden.splice(hidden.indexOf(target),1);
      const key=hidden.join(','), used=counts(hidden);
      if(used[target]+exposed[target]>=4)continue;
      let weight=1;
      for(const tile of new Set(hidden))weight*=choose(stock[tile],used[tile]);
      if(!weight)continue;
      if(!found.has(key))found.set(key,{hidden,weight,waits:new Set()});
      found.get(key).waits.add(target);
    }
  }
  return [...found.values()];
}
function solve({hand,pungs,river,candidates,draws}){
  if(hand.length!==14||pungs.length!==3||!Number.isInteger(draws)||draws<1||draws>3)throw Error('需要十四张手牌、三组碰牌和一至三次摸牌');
  const exposed=pungs.flatMap(id=>[id,id,id]).concat(river);
  const used=counts([...hand,...exposed]),stock=used.map(n=>4-n);
  const unseen=stock.reduce((a,b)=>a+b),pool=unseen-4;
  if(pool<26+draws*4)throw Error('牌墙不足');
  const ready=tenpai(stock,counts(exposed));
  const total=ready.reduce((a,r)=>a+r.weight,0);
  if(!total)throw Error('没有合法的已听暗手');
  const mj=require('../src/mj-engine.js');
  const choices=candidates.map(discard=>{
    const own=hand.slice(),ix=own.indexOf(discard);
    if(ix===-1)throw Error('弃牌不在手牌中');
    own.splice(ix,1);
    const w=mj.analyze(own,[...exposed,discard],{seven:false,orphans:false});
    if(w.shanten!==0)throw Error('本练习只比较出牌后仍听牌的方案');
    const outs=w.waits.map(x=>x.id);
    const distribution={};
    let losing=0,favourable=0;
    for(const r of ready){
      if(r.waits.has(discard)){losing+=r.weight;continue;}
      const remain=w.count-r.hidden.filter(i=>outs.includes(i)).length;
      distribution[remain]=(distribution[remain]||0)+r.weight;
      favourable+=r.weight*(choose(pool,draws)-choose(pool-remain,draws));
    }
    const safe=total-losing,drawTotal=safe*choose(pool,draws);
    return {discard,waits:w.waits,unseenWinning:w.count,losing,safe,fire:losing/total,
      distribution,favourable,drawTotal,self:drawTotal?favourable/drawTotal:null};
  });
  return {unseen,pool,wall:pool-26,draws,patterns:ready.length,total,all:choose(unseen,4),choices};
}
if(require.main===module)console.log(JSON.stringify(solve(example),null,2));
module.exports={choose,counts,tenpai,solve,example};
