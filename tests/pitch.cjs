'use strict';
// Run with Node.js from a project checkout. No network or third-party modules.
const assert=require('node:assert/strict');
const path=require('node:path');
require(path.resolve(__dirname,process.env.PITCH_JS||'../src/pitch.js'));
const {analyze,demo,good,count}=globalThis.LensPitch;
let checks=0;
function equal(actual,expected,label=''){assert.deepEqual(actual,expected,label);checks++}
function ok(test,label=''){assert.ok(test,label);checks++}
const film=analyze(demo),contrast=analyze(good);
equal([film.signed,film.paid,film.conversion],[100,3,.03]);
equal(film.pages[0],['路演初筛 · 示例','暂不投 · 低于门槛','付费 3/100 · 3% < 20%']);
equal(film.history.rate,null);ok(film.risks.some(r=>r.includes('97')));ok(film.questions.some(q=>q.includes('到账')));
equal(contrast.decision,'可投');equal(contrast.pages[0][1],'可投 · 进入尽调');
for(const [text,s,p] of [
 ['我们已经签约了100家客户。真正付费的有几家？目前只有3家付费。',100,3],
 ['我们已经签约了一百家客户。真正付费的有几家？目前只有三家付费。',100,3],
 ['我们已经签约了一百家客户真正付费的有几家目前只有三家付费',100,3],
 ['我们已经签约了100家客户有几家真正付费目前只有3家',100,3],
 ['签约100家客户真正付费的有几家只有三家',100,3],
 ['签约100家客户。几家付费？答：3。',100,3],
 ['我们已有100家签约客户，真正付费只有3家',100,3],
 ['现在已签约１００家，付款的有３家',100,3],
 ['我们签约了100家客户。几家付费？只有3家。',100,3],
 ['签约客户数：100，付费客户数：3',100,3],
 ['签约客户 100 家，投资人：几家付费？\n创业者：只有三家。',100,3],
 ['公司已签约一千零三十家客户，其中一百二十三家付费。',1030,123],
 ['12家已付费，合同签约数量为100家。',100,12],
 ['签约1,000家，付费200家。',1000,200],
 ['我们签约了1.2万家，累计付费3000家。',12000,3000],
 ['签约500家付费123家',500,123],
 ['签约100家，付费0家',100,0],
 ['签约100家，未付费97家',100,null],
 ['签约100家，付费率为3%',100,null],
 ['签约100家，付款100万元',100,null],
 ['签约100家，付款金额总计300万。',100,null],
 ['签约100家，预计有30家付费。',100,null],
 ['签约100家。付费多少？其中20家还没有付费。',100,null],
 ['签约100家。合同额500万，实际到账只有3万元。',100,null],
 ['总共100家试用客户，3家付费',null,3],
 ['有100家意向客户，3家付费',null,3],
 ['预计签约100家，计划实现30家付费',null,null],
 ['签约100余家，约3家付费',null,null],
 ['签约100家，付费3到5家',100,null],
 ['注册10万用户，月活2万，交易额增长了三倍。',null,null],
 ['签约100家，付费100家吗？',100,null],
 ['签约-100家，付费-1家',null,null],
 ['实际签约100家，已付费3家，已付费3家。',100,3],
 ['去年签约80家，今年签约100家，付费60家。',null,60],
 ['客户签约100家，已付费3家。预计签约500家。',100,3],
]){
 const a=analyze(text);
 equal([a.signed,a.paid],[s,p],text);
}
for(const [x,n] of [['零',0],['三十五',35],['一千零一',1001],['十万',100000],['３５',35],['两百',200],['1.2万',12000],['',null],['一百二',null],['3.1',null],[-1,null],['1e3',null],[NaN,null],[Infinity,null],['1,00',null],['--',null]])equal(count(x),n,''+x);
for(const [input,expected] of [
 [{},'待核实'],[{text:'签约100家'},'待核实'],[{signed:100,paid:''},'待核实'],
 [{signed:100,paid:0},'暂不投'],[{signed:100,paid:20},'可投'],[{signed:100,paid:21,threshold:'21.01'},'暂不投'],
 [{signed:10,paid:5},'待核实'],[{signed:10,paid:5,minimum:0},'可投'],[{signed:30,paid:6},'可投'],
 [{signed:0,paid:0},'待核实'],[{signed:100,paid:101},'待核实'],[{text:'签约100家，付费200人'},'待核实'],
 [{signed:'-3',paid:'20'},'待核实'],[{signed:'35.5',paid:30},'待核实'],
 [{signed:100,paid:30,threshold:'110'},'待核实'],[{signed:100,paid:30,minimum:'-1'},'待核实'],
 [{text:demo,paid:40},'可投'],[{text:good,paid:'none'},'待核实'],[{text:demo,threshold:3},'可投']
])equal(analyze(input).decision,expected,JSON.stringify(input));
equal(analyze('签约100家').pages[0][1],'待核实 · 还缺付费数');
const ref={goal:'年收入过百万',horizon:'12个月内',samples:100,hits:35};
const a=analyze({...ref,text:demo});
equal(a.history.rate,.35);equal(a.conversion,.03);equal(a.decision,'暂不投');
ok(Math.abs(a.history.low-.26364)<.00002);ok(Math.abs(a.history.high-.44746)<.00002);
for(const miss of [{goal:''},{horizon:''},{samples:0},{hits:101},{hits:2.1},{samples:-1},{hits:''},{samples:'五十万亿'}]){
 const b=analyze({...ref,...miss});equal(b.history.valid,false,JSON.stringify(miss));equal(b.history.rate,null);
}
for(let n=1;n<=110;n++)for(let hits=0;hits<=n;hits++){
 const b=analyze({...ref,samples:n,hits}).history;
 ok(b.valid&&b.low>=0&&b.high<=1&&b.low<=b.rate&&b.high>=b.rate);
}
const exemplar=analyze('我们注册用户增长到一百万，本月GMV超过千万，融资后必成。');
ok(exemplar.questions.length>=4);ok(exemplar.risks.some(x=>x.includes('注册')));
for(const r of [a,film,contrast,exemplar])for(const [x,y,z] of r.pages)ok(x.length<=20&&y.length<=40&&z.length<=40);
console.log('PASS:',checks,'local assertions, including signs, ambiguous text, threshold boundaries, Wilson interval and lens cards.');

