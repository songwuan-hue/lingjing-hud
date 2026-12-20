import assert from 'node:assert/strict';
import {validateEvenHubPageContainer} from '@evenrealities/even_hub_sdk';
import {getAdvW,measureTextWrap} from '@evenrealities/pretext';
import {calc,page,panel} from './core.js';
const full=Array.from({length:216},(_,i)=>[1+Math.floor(i/36),1+Math.floor(i/6)%6,1+i%6]);
let maxWidth=0,maxHeight=0,states=0;
const missing=new Set();
for(let i=0;i<343;i++){
  const dice=[Math.floor(i/49),Math.floor(i/7)%7,i%7];
  const s=calc(dice);
  const matches=full.filter(row=>row.every((n,j)=>!dice[j]||dice[j]===n));
  const bins=Array(19).fill(0);
  let small=0,big=0;
  for(const row of matches){
    const sum=row.reduce((x,y)=>x+y);
    bins[sum]++;
    if(new Set(row).size===1)continue;
    if(sum>=4 && sum<=10)small++;
    if(sum>=11 && sum<=17)big++;
  }
  assert.deepEqual(s.counts,[small,big,matches.length-small-big]);
  assert.equal(s.total,matches.length);
  assert.deepEqual(s.bins,bins);
  assert.equal(s.max,Math.max(...bins));
  assert.deepEqual(s.modes,bins.flatMap((n,i)=>n===s.max?[i]:[]));
  for(const detail of [false,true]){
    const content=panel(dice,s,detail);
    const desc=page(content);
    const {height,width}=desc.textObject[0];
    assert.equal(validateEvenHubPageContainer(desc).valid,true);
    const size=measureTextWrap(content,width);
    for(const ch of content.replace(/[\s]/g,''))if(!getAdvW(ch.codePointAt(0)))missing.add(ch);
    maxWidth=Math.max(maxWidth,...size.lineWidths);
    maxHeight=Math.max(maxHeight,size.height);
    assert.ok(size.height<=height,content);
    assert.ok(Math.max(...size.lineWidths)<=width,content);
    states++;
  }
}
assert.deepEqual(calc([0,0,0]).counts,[105,105,6]);
assert.deepEqual(calc([4,4,4]).counts,[0,0,1]);
assert.deepEqual(calc([1,1,1]).counts,[0,0,1]);
assert.deepEqual(calc([6,6,6]).counts,[0,0,1]);
assert.deepEqual(calc([1,1,0]).counts,[5,0,1]);
assert.deepEqual(calc([6,6,0]).counts,[0,5,1]);
for(const bad of [[],[null,0,0],[1,7,1],[0.5,1,1],[0,-1,0],Array(3),'666'])assert.throws(()=>calc(bad));
console.log({states,maxWidth,maxHeight,missing:[...missing]});
assert.equal(missing.size,0);
import '../../src/mj-engine.js';
import {screen,pitchScreen} from './lines.js';
const example=[0,1,2,3,4,5,12,13,14,21,22,27,27,17];
const move=globalThis.MJ.analyze(example).choices[0];
assert.equal(move.id,17);
assert.equal(move.shanten,0);
assert.equal(move.count,8);
assert.deepEqual(move.waits,[{id:20,left:4},{id:23,left:4}]);
const remain=globalThis.MJ.analyze(example.slice(0,13),[20,20,20,20,23]);
assert.equal(remain.count,3);
const samples=[
 ['听口 · 8 张未见','3条×4 6条×4','余量包含其他玩家的暗牌','轻触翻页 手机出牌'],
 ['21 点 / 你的 16 点','再要一张爆牌 59.18%','庄家明牌 9 未知 49 张','轻触翻页 手机操作'],
 ['再抽一张后停 / 16 点','胜 22.90% 和 6.27%','负 70.83%','轻触翻页 手机操作'],
 ['提示'.repeat(23),'最长文字'.repeat(30),'测试'.repeat(25),'按键'.repeat(20)]];
for(const words of samples){
 const text=screen(...words), desc=page(text), size=measureTextWrap(text,544);
 assert.ok(validateEvenHubPageContainer(desc).valid);
 assert.ok(size.height<=266&&Math.max(...size.lineWidths)<=544);
}
console.log('OK • Tile counts and 4 lens layout fixtures');

import '../../src/pitch.js';
const lp=globalThis.LensPitch;
const history={goal:'年收入超百万元',horizon:'融资后12个月',samples:100,hits:35};
let lcdTests=0,hw=0,hh=0;
const p0=lp.analyze({text:lp.demo,...history});
assert.equal(p0.signed,100);
assert.equal(p0.paid,3);
assert.equal(p0.conversion,.03);
assert.equal(p0.history.rate,.35);
assert.ok(Math.abs(p0.history.low-.26364)<.0001&&Math.abs(p0.history.high-.44746)<.0001);
for(const v of [{hits:101},{hits:2.2},{goal:''},{horizon:''},{samples:0}]){
 const r=lp.analyze({...history,...v});
 assert.equal(r.history.valid,false);assert.equal(r.history.rate,null);
}
const cases=[
 [{text:lp.demo,...history},'暂不投'],[{text:lp.good},'可投'],
 [{text:'签约100家。'},'待核实'],[{text:'签约100家，付费3家。'},'暂不投'],
 [{text:lp.demo,paid:90},'可投'],[{text:lp.good,minimum:101},'待核实'],
 [{signed:50,paid:11,threshold:22},'可投'],[{signed:50,paid:11,threshold:'22.01'},'暂不投'],
 [{signed:0,paid:0},'待核实'],[{signed:20,paid:3},'待核实'],[{signed:50,paid:51},'待核实'],
 [{signed:50,paid:0},'暂不投'],[{signed:1,paid:1,minimum:0},'可投'],
 [{text:'注册用户月活第一，利润翻倍，融资后流水增长，保证回报，试点免费体验。'},'待核实']
];
for(const [input,wanted] of cases){
 const r=lp.analyze(input);
 assert.equal(r.decision,wanted);
 assert.ok(r.pages[0][1].startsWith(wanted));
 for(const words of r.pages){
   const text=pitchScreen(...words,'轻触翻页 · 双击退出'), desc=page(text), size=measureTextWrap(text,544);
   assert.ok(validateEvenHubPageContainer(desc).valid,text);
   assert.ok(size.height<=266&&Math.max(...size.lineWidths)<=544,text);
   hw=Math.max(hw,...size.lineWidths);hh=Math.max(hh,size.height);
   for(const ch of text.replace(/\s/g,''))if(!getAdvW(ch.codePointAt(0)))missing.add(ch);
   lcdTests++;
 }
}
console.log('Project screening', {tests:cases.length,lcdTests,hw,hh,missing:[...missing]});
assert.equal(missing.size,0);
