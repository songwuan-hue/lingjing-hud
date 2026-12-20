const fs=require('fs'),assert=require('assert')
const src=fs.readFileSync('src/blackjack.js','utf8')
global.window={}
eval(src.replace('window.mountBlackjack=',"global.engine={analyze,score,settle,prepare};window.mountBlackjack="))
const {analyze,score,settle,prepare}=global.engine
let n=0,peak=0;
for(let a=0;a<13;a++)for(let b=a;b<13;b++)for(let up=0;up<10;up++){
 let t=performance.now();const S=analyze([a,b+13],up+26);peak=Math.max(peak,performance.now()-t)
 for(const h of [S.hit,S.stand])if(h)assert(Math.abs(h.reduce((a,b)=>a+b)-1)<1e-9)
 n++
}
console.log('first draws',n,peak)
// 与网页默认示例的 16 对 9 分开验证，12 是黑桃 K，18 是红桃 6，22 是红桃 10。
const v2=analyze([12,18],22);
assert.equal(v2.p.sum,16);
assert.equal(v2.N,49);
assert.equal(v2.bust,29);
assert.equal((v2.stand[2]*100).toFixed(1),'79.0');
assert.equal((v2.hit[2]*100).toFixed(1),'74.5');
assert.deepEqual(analyze([9,18],34).bust,29)
assert.equal(analyze([13,5],38).bust,0)
assert.equal(score([0,13,26,9,7]).sum,21)
assert.equal(score([0,13,4]).sum,17)
assert.equal(score([0,9]).bj,true)
assert.equal(score([0,4,17]).bj,false)
let data=analyze([13,12],26);assert.equal(data.stand[1],15/49)
for(let i=0;i<500;i++){
 const d=prepare([],null);assert.equal(new Set(d.stock.concat(d.hand,d.dealer)).size,52)
 if(i%2)while(score(d.hand).sum<17)d.hand.push(d.stock.pop())
 assert([0,1,2].includes(settle(d)))
}
console.log('shuffles ok, preset',analyze([9,18],34))

const cases=JSON.parse(fs.readFileSync('tests/bj/cases.json','utf8').replace(/^\uFEFF/,''));
for(const {hand,up,a} of cases){
 const actual=analyze(hand,up);
 for(const k of ['hit','stand']){
   if(a[k]==null){assert.equal(actual[k],null);continue}
   for(let j=0;j<3;j++)assert(Math.abs(actual[k][j]-a[k][j])<1e-9);
 }
}
console.log('verified reference cases:',cases.length);
