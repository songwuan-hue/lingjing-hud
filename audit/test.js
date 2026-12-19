// SPDX-License-Identifier: MIT
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert=require('node:assert/strict');
const {analyze}=require('./audit.js');
const demo=require('./demo.json');
const fresh=()=>JSON.parse(JSON.stringify(demo));
let cases=0;
function test(label, edit, expected){
 const d=fresh();edit(d);
 if(expected instanceof RegExp)assert.throws(()=>analyze(d),expected,label);
 else for(const [k,v] of Object.entries(expected))assert.deepEqual(analyze(d)[k],v,label+' '+k);
 cases++;
}
test('账面重算',()=>{},{claimedSigned:100,signed:80,paid:3,netPaid:2,refunded:1,repeatedIntents:20,netPaidRate:.025,
 retained:['KH-003','KH-024'],returned:['KH-037'],cash:900000,burn:300000,runway:3,decision:'暂缓投资'});
test('流水乱序不影响统计',d=>d.payments.reverse(),{signed:80,netPaidRate:.025,runway:3});
test('部分退款仍有净回款',d=>{d.payments[3].amount=500;d.cashflow[2].refunds=500;d.cashflow[2].expenses+=11500},{netPaid:3,refunded:0});
test('同一客户多份合同只计一次',d=>{d.contracts.push({...d.contracts[0],id:'NEW'});},{signed:80,duplicateContracts:1});
test('独立意向不计签约',d=>d.contracts[99].client='NEW',{signed:80,repeatedIntents:19});
test('同一客户多笔回款',d=>{d.payments[2].client=d.payments[3].client='KH-003';d.payments[2].contract=d.payments[3].contract='HT-003'}, {paid:2,netPaid:2,refunded:0});
test('无打款无分母',d=>{
 d.contracts=d.contracts.slice(80);d.payments=[];d.deck.paid=0;d.deck.signed=0;
 for(const row of d.cashflow) Object.assign(row,{opening:100,closing:100,expenses:0,receipts:0,refunds:0});
},{decision:'资料不足',netPaidRate:null,runway:null});
test('资金不净流出',d=>{
 d.cashflow[0].opening=100;for(let i=0;i<3;i++){const m=d.cashflow[i];if(i)m.opening=d.cashflow[i-1].closing;m.expenses=0;m.closing=m.opening+m.receipts-m.refunds;}
},{burn:-8000,runway:null});
test('现金支撑达六个月且客户数相符',d=>{
 d.deck.signed=80;d.payments.pop();d.cashflow[2].refunds=0;d.cashflow[2].expenses+=12000;
 d.cashflow.forEach(r=>{r.opening+=900000;r.closing+=900000;});
},{decision:'继续核验',runway:6,flags:[]});
test('过期月末',d=>d.deck.asOf='2026-09-29',/月末/);
test('无效日历日',d=>d.contracts[0].date='2026-02-29',/日期/);
test('晚于本期',d=>d.contracts[0].date='2026-12-03',/截止/);
test('未知客户',d=>d.payments[0].client='X',/不匹配/);
test('意向不应付款',d=>d.payments[0].contract='QD-001',/正式合同/);
test('原款缺失',d=>d.payments[3].original='OT',/原回款/);
test('超过原款',d=>d.payments[3].amount++,/超过原收款/);
test('数值应为整数',d=>d.payments[3].amount=.8,/整数/);
test('重复流水',d=>d.payments.push(d.payments[0]),/重复/);
test('资金表未衔接',d=>d.cashflow[2].opening--,/期初/);
test('流水与资金表不符',d=>d.cashflow[1].receipts--,/回款或退款/);
test('负余额',d=>d.cashflow[0].closing=-100,/非负整数/);
test('缺月',d=>d.cashflow.pop(),/完整月份/);
test('月份乱序',d=>d.cashflow.reverse(),/顺序/);
test('资金支出对不上',d=>d.cashflow[1].expenses--,/期末余额/);
test('空输入',d=>delete d.deck,/融资材料/);
assert.deepEqual(analyze(demo),require('./result.json'));
console.log(cases+' audit cases and result.json verified.');
