/* 灵镜麻将牌形计算。0–8 万，9–17 筒，18–26 条，27–33 东南西北中发白。
 * 到完整牌形还要补入多少张，减一即向听数。副露按每组一个面子计算。
 * 只对手牌算结构向听，已知外部牌扣除余量，保留已见尽的听口。 */
(function(root){
 'use strict';
 const REF=[0,8,9,17,18,26,27,28,29,30,31,32,33];
 const numbered=new Map(), honours=new Map();
 // 状态指明已放入的面子和将，以及前两列开出的顺子对当前列的需求。
 const id=(m,p,a,b)=>(((m*2+p)*5+a)*5+b);
 const ends=Array.from({length:10},(_,i)=>25*i);
 const full=[],tail=[],letters=[];
 for(let m=0;m<=4;m++)for(let p=0;p<=1;p++)for(let a=0;a<=m;a++)for(let b=0;b<=m-a;b++){
  for(let seq=0;seq<=4-m;seq++)for(let set=0;set<=1&&set+seq+m<=4;set++)for(let pair=0;pair+p<=1;pair++){
   const need=a+b+seq+3*set+2*pair;
   if(need>4)continue;
   const edge=[id(m,p,a,b),id(m+seq+set,p+pair,seq,a),need];
   full.push(...edge);
   if(!seq){tail.push(...edge);if(!a&&!b)letters.push(...edge)}
  }
 }
 const moves=[full,tail,letters].map(t=>Uint8Array.from(t));
 const stack=[new Uint8Array(250),new Uint8Array(250)];
 function profile(c,offset){
  let key=0;const isHonor=offset===27,L=isHonor?7:9,cache=isHonor?honours:numbered;
  for(let i=0;i<L;i++)key=key*5+c[offset+i];
  let res=cache.get(key);
  if(res)return res;
  let from=stack[0],to=stack[1];from.fill(99);from[0]=0;
  for(let i=0;i<L;i++){
   const tr=moves[isHonor?2:i<7?0:1],n=c[offset+i];to.fill(99);
   for(let j=0;j<tr.length;j+=3){
    const pos=tr[j+1],v=from[tr[j]]+Math.max(0,tr[j+2]-n);
    if(v<to[pos])to[pos]=v
   }
   const t=to;to=from;from=t
  }
  res=Uint8Array.from(ends,j=>from[j]);
  if(cache.size>=16384)cache.clear();
  cache.set(key,res);return res
 }
 const left=new Uint8Array(10),right=new Uint8Array(10);
 function merge(x,y,out,max){
  for(let m=0;m<=max;m+=2){
   let a=99,b=99;
   for(let i=0;i<=m;i+=2){
    a=Math.min(a,x[i]+y[m-i]);
    b=Math.min(b,x[i]+y[m-i+1],x[i+1]+y[m-i])
   }
   out[m]=a;out[m+1]=b
  }
 }
 function standard(c,o){
  const n=2*(4-o.melds);
  merge(profile(c,0),profile(c,9),left,n);
  merge(profile(c,18),profile(c,27),right,n);
  let cost=99;
  for(let i=0;i<=n;i+=2)cost=Math.min(cost,left[i]+right[n-i+1],left[i+1]+right[n-i]);
  return cost-1
 }
 function seven(c){
  let types=0,pairs=0;
  for(let i=0;i<34;i++){if(c[i])types++;if(c[i]>1)pairs++}
  return 13-Math.min(7,types)-Math.min(7,pairs)
 }
 function orphans(c){
  let kinds=0,pair=0;
  for(const i of REF){if(c[i])kinds++;if(c[i]>1)pair=1}
  return 13-kinds-pair
 }
 function number(c,o){
  let v=standard(c,o);
  if(o.seven)v=Math.min(v,seven(c));
  if(o.orphans)v=Math.min(v,orphans(c));
  return v
 }
 function check(hand,o,seen){
  const melds=o?.melds??0;
  if(!Number.isInteger(melds)||melds<0||melds>4)throw new RangeError('副露须为 0 至 4 组');
  const base=13-melds*3;
  if(!Array.isArray(hand)||(hand.length!==base&&hand.length!==base+1))throw new RangeError('请录入 '+base+' 或 '+(base+1)+' 张手牌');
  if(!Array.isArray(seen))throw new RangeError('已见牌须为数组');
  const counts=new Uint8Array(34),stock=new Uint8Array(34).fill(4);
  function remove(i){
   if(!Number.isInteger(i)||i<0||i>33)throw new RangeError('牌面编号应在 0 到 33 之间');
   if(!stock[i])throw new RangeError('同一种牌总数不能超过 4 张');
   stock[i]--
  }
  for(const i of hand){remove(i);counts[i]++}
  for(const i of seen)remove(i);
  return {counts,stock,base,rules:{melds,seven:!melds&&o?.seven!==false,orphans:!melds&&o?.orphans!==false}}
 }
 function shanten(hand,options={}){
  const {counts,rules}=check(hand,options,[]);return number(counts,rules)
 }
 function analyze(hand,seen=[],options={}){
  const {counts:c,stock,base,rules:o}=check(hand,options,seen);
  const s=number(c,o),ans={shanten:s,win:s===-1,kind:'',waits:[],count:0,choices:[]};
  if(ans.win){
   ans.kind=o.orphans&&orphans(c)===-1?'十三幺':o.seven&&seven(c)===-1?'七对':'标准和型';
   return ans
  }
  function scan(v){
   const waits=[];let count=0;
   for(let i=0;i<34;i++){
    if(c[i]===4)continue;
    c[i]++;const improved=number(c,o)<v;c[i]--;
    if(improved){waits.push({id:i,left:stock[i]});count+=stock[i]}
   }
   return {shanten:v,waits,count}
  }
  if(hand.length===base)return Object.assign(ans,scan(s));
  for(let i=0;i<34;i++){
   if(!c[i])continue;
   c[i]--;ans.choices.push({id:i,...scan(number(c,o))});c[i]++
  }
  ans.choices.sort((a,b)=>a.shanten-b.shanten||b.count-a.count||a.id-b.id);
  return ans
 }
 const api=Object.freeze({shanten,analyze});
 root.MJ=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window==='object'?window:globalThis);

