(function(){
'use strict'
const labels='一二三四五六七八九',zwords='东南西北中发白',seats=['你','下家','对家','上家']
const tileName=x=>x<27?labels[x%9]+'万筒条'[Math.floor(x/9)]:zwords[x-27]+(x<31?'风':'')
const short=x=>x<27?(x%9+1)+'万筒条'[Math.floor(x/9)]:zwords[x-27]
const sumarr=(a,v)=>a.reduce((s,x)=>s+(x===v),0)
const sorted=a=>a.slice().sort((x,y)=>x-y)
const drop=(a,x)=>{const i=a.indexOf(x);if(i<0)throw Error('手中没有这张牌');a.splice(i,1)}
const trial=[0,1,2,3,4,5,12,13,14,21,22,27,27,17]
function rand(bound){
 let u=new Uint32Array(1),limit=4294967296-4294967296%bound
 do crypto.getRandomValues(u);while(u[0]>=limit)
 return u[0]%bound
}
function game(lesson=false){
 const wall=Array.from({length:136},(_,i)=>i>>2)
 if(lesson)trial.forEach(x=>drop(wall,x))
 for(let k=wall.length-1;k>0;k--){let j=rand(k+1);[wall[k],wall[j]]=[wall[j],wall[k]]}
 return {lesson,wall,hold:[lesson?trial.slice():wall.splice(0,14),wall.splice(0,13),wall.splice(0,13),wall.splice(0,13)],piles:[[],[],[],[]],calls:[],turn:0,phase:'self',badge:lesson?'入门局  ·  选一张牌打出':'东起  ·  请出牌',last:null,win:-1,drawn:true,offered:[],message:'',choice:null}
}
const exposed=g=>g.piles.flat().concat(g.calls.flatMap(c=>c.set))
const check=(a,m=0)=>window.MJ.shanten(a,{melds:m})
function finish(g,player,desc,tile=null){
 g.phase='end';g.win=player;g.winningTile=tile;g.badge=desc;g.choice=null;g.offered=[]
}
function draw(g,i,tail=false){
 if(!g.wall.length){finish(g,-1,'流局 · 牌墙已摸完');return}
 const face=tail?g.wall.shift():g.wall.pop()
 g.hold[i].push(face);g.turn=i;g.last=null
 if(i===0){
  g.phase='self';g.drawn=true;g.badge=(tail?'杠后补牌':'你摸到')+'  '+tileName(face)
 }else if(check(g.hold[i])===-1)finish(g,i,seats[i]+'自摸 · '+tileName(face))
}
function botpick(a){
 const score=new Map(),counts=Array(34).fill(0);a.forEach(x=>counts[x]++)
 for(let x of new Set(a)){
   const next=a.slice();drop(next,x)
   const bonus=d=>x<27&&Math.floor(x/9)===Math.floor((x+d)/9)?counts[x+d]:0
   const tie=(counts[x]-1)*4+2*(bonus(1)+bonus(-1))+(bonus(2)+bonus(-2))+(x<27?.3:0)
   score.set(x,check(next)*100+tie+rand(1000)/1000)
 }
 return Array.from(score).sort((p,q)=>p[1]-q[1])[0][0]
}
function calls(g,i,x){
 const hs=g.hold[0],ops=[],cnt=sumarr(hs,x)
 if(check([...hs,x],g.calls.length)===-1)ops.push({name:'胡',use:[]})
 if(cnt===3&&g.wall.length)ops.push({name:'杠',use:[x,x] .concat(x)})
 if(cnt>=2)ops.push({name:'碰',use:[x,x]})
 if(i===3&&x<27)for(let v=x-2;v<=x;v++)if(v>=0&&Math.floor(v/9)===Math.floor(x/9)&&Math.floor((v+2)/9)===Math.floor(x/9)){
   const need=[v,v+1,v+2].filter(n=>n!==x)
   if(need.every(y=>hs.includes(y)))ops.push({name:'吃',use:need})
 }
 return ops
}
function follow(g){
 g.offered=[];g.turn=(g.last.i+1)%4
 if(!g.turn){draw(g,0);return}
 g.phase='bot'
}
function discard(g,i,x){
 drop(g.hold[i],x);g.hold[i].sort((a,b)=>a-b);g.piles[i].push(x);g.last={i,x}
 g.drawn=false;g.badge=seats[i]+'打出  '+tileName(x);g.choice=null
 const ops=i?calls(g,i,x):[]
 for(let d=1;d<=3;d++){
  let k=(i+d)%4
  if(k&&check(g.hold[k].concat(x))===-1){g.alsoWin=k
   if(ops.some(o=>o.name==='胡')){g.phase='react';g.offered=ops.filter(o=>o.name==='胡');return}
   finish(g,k,seats[k]+'胡牌  ·  '+seats[i]+'打出'+tileName(x),x);return}
 }
 if(ops.length){g.phase='react';g.offered=ops;return}
 follow(g)
}
function respond(g,j){
 if(g.phase!=='react')return
 if(j===-1){if(g.alsoWin){finish(g,g.alsoWin,seats[g.alsoWin]+'胡牌 · '+tileName(g.last.x),g.last.x);return}follow(g);return}
 const {use,name}=g.offered[j],{i,x}=g.last
 if(name==='胡'){g.hold[0].push(g.piles[i].pop());finish(g,0,'你胡了 · '+seats[i]+'打出'+tileName(x));return}
 for(let v of use)drop(g.hold[0],v)
 g.piles[i].pop();g.calls.push({name,set:sorted(use.concat(x))});g.offered=[];g.turn=0;g.last=null
 if(name==='杠'){draw(g,0,true);return}
 g.drawn=false;g.phase='self';g.badge=name+'牌  ·  请出牌'
}
function kongOptions(g){
 if(!g.drawn||!g.wall.length||g.phase!=='self')return []
 let a=[]
 for(let x of new Set(g.hold[0])){
  if(sumarr(g.hold[0],x)===4)a.push({x,kind:'暗杠'})
  if(g.calls.some(r=>r.name==='碰'&&r.set[0]===x))a.push({x,kind:'加杠'})
 }
 return a
}
function kong(g,{x,kind}){
 if(kind==='加杠'){
   drop(g.hold[0],x);let op=g.calls.find(q=>q.name==='碰'&&q.set[0]===x);op.name='加杠';op.set.push(x)
 }else{for(let i=0;i<4;i++)drop(g.hold[0],x);g.calls.push({name:'暗杠',set:[x,x,x,x]})}
 g.hold[0].sort((a,b)=>a-b);g.choice=null;draw(g,0,true)
}
function bot(g){if(g.phase!=='bot')return;let i=g.turn;draw(g,i);if(g.phase==='end')return;discard(g,i,botpick(g.hold[i]))}
const red='#bb2b29',blue='#183868',green='#007454'
let cache={}
function face(id){
 if(cache[id])return cache[id]
 const v=id%9+1;let a='',txt=(x,y,s,k,col)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-weight="700" font-family="Han, sans-serif" font-size="'+s+'" fill="'+col+'">'+k+'</text>'
 if(id<9)a=txt(22,24,23,labels[v-1],blue)+txt(22,49,24,'萬',red)
 else if(id<27){
  let pts=[[],[[22,29]],[[12,16],[32,41]],[[10,13],[22,29],[34,45]],[[12,16],[32,16],[12,42],[32,42]],[[11,13],[33,13],[11,45],[33,45],[22,29]],[[11,12],[33,12],[11,29],[33,29],[11,46],[33,46]],[[9,8],[22,15],[35,22],[12,30],[32,30],[12,47],[32,47]],[[10,10],[22,10],[34,10],[10,28],[34,28],[10,46],[22,46],[34,46]],Array.from({length:9},(_,j)=>[9+(j%3)*13,12+~~(j/3)*17])][v]
  if(id>=18&&v===1)a='<path d="M13 44L31 24L29 13L35 17L24 12Q7 24 15 34L6 53L17 41L22 49L21 39Q32 33 31 21" fill="#057554"/><path d="M21 21Q11 30 19 36L27 26M9 51L17 37L12 51" fill="#1b4980"/><circle cx="25" cy="15" r="2.5" fill="#fefcee"/><path d="M22 9Q25 2 32 6L30 11L23 9M31 13L42 16L32 19" fill="#c13926"/>'
  else pts.forEach(([x,y],j)=>{
   let c=v===5&&j===4?red:v===7&&j<3?red:v===9?[green,red,blue][~~(j/3)]:v===3&&j===1?red:(x>=22?green:blue)
   if(id<18){let r=v===1?16:v<5?8.1:v===6?7.3:5.72
    a+='<g transform="translate('+x+' '+y+')" fill="'+c+'"><circle r="'+r+'"/><circle r="'+r*.65+'" fill="none" stroke="#faf6df" stroke-width="'+(v===1?1.7:1.1)+'"/><circle r="'+r*.33+'" fill="'+(v===1?red:'#fcf1d1')+'"/></g>'
   }else{
    a+='<g transform="translate('+x+' '+y+')" fill="'+c+'"><rect x="-3.8" y="-7.3" width="7.6" height="14.6" rx="2"/><path d="M-4-4.7H4M-4 4.7H4M-3 0H3" stroke="#e6e9d1" stroke-width=".9"/></g>'
   }
  })
 }else if(id===33)a='<rect x="8" y="7" width="28" height="43" rx="3" stroke="#163e75" stroke-width="3" fill="none"/><rect x="12" y="11" width="20" height="35" rx="1" stroke="#163e75" fill="none"/>'
 else a=txt(22,41,35,zwords[id-27],id===31?red:id===32?green:blue)
 return cache[id]='<svg aria-hidden="true" viewBox="0 0 44 58">'+a+'</svg>'
}
const tile=(id,attr='',cls='')=>{
 let tag=attr?'button':'span'
 return '<'+tag+' class="mjPiece '+cls+'" title="'+tileName(id)+'" aria-label="'+tileName(id)+'" '+attr+'>'+face(id)+'</'+tag+'>'
}
const tileSet=ar=>ar.map(x=>tile(x)).join('')
const badge=s=>s===-1?'已胡牌':s===0?'听牌':s+' 向听'
function pack(ar){return ar.map(v=>short(v.id)).join(' ')}
function ranked(ana){return ana.choices?.filter(q=>q.shanten===ana.choices[0].shanten)||[]}
let remembered=null
const style=".ljmj{container-type:inline-size;color:#f1f6f4;--mj-a:#9af2c4;--mj-s:#9eb1ad;--mj-d:#101e1e;--mj-b:#303937;--mj-y:#ffdb96;font-size:15px;line-height:1.48}.ljmj *{box-sizing:border-box}.ljmj button{font:inherit;font-weight:600;color:inherit;border:1px solid #384541;border-radius:11px;background:#202f2e;padding:9px 15px;cursor:pointer;min-width:0;display:inline-flex;justify-content:center;align-items:center;margin:0;touch-action:manipulation;white-space:nowrap;transition:transform .1s,background .14s}.ljmj button:not(:disabled):hover{background:#304440}.ljmj button:disabled{opacity:.48;cursor:default}.ljmj .mjBtn{background:var(--mj-a);color:#0d3423;border-color:transparent}.ljmj .mjBtn:not(:disabled):hover{background:#bcffda}.ljmj .mjAlt{background:#213c32;color:var(--mj-a);border-color:#36634f}.ljmj .mjNav,.ljmj .mjFlex,.ljmj .mjHead,.ljmj .mjOpts,.ljmj .mjKeys{display:flex;align-items:center;gap:9px}.ljmj .mjNav,.ljmj .mjHead{justify-content:space-between}.ljmj .mjNav{margin-bottom:15px;padding:0 2px;flex-wrap:wrap}.ljmj .mjNav button{font-size:14px}.ljmj .mjFlex{flex-wrap:wrap}.ljmj .mjNav .mswitch{border-radius:12px;border:1px solid #33433e;padding:4px;background:#171d1d;gap:0}.ljmj .mswitch button{padding:8px 19px;border:0;color:#9eaba9;background:transparent;border-radius:9px}.ljmj .mswitch .mjAlt{background:#254536;color:#adffd8}.ljmj .mjGrid{display:grid;grid-template-columns:minmax(0,1.96fr) minmax(325px,1fr);gap:18px;align-items:start}.ljmj .mjLeft,.ljmj .mjSide{overflow:hidden;border:1px solid var(--mj-b);border-radius:22px;min-width:0;background:#191f20}.ljmj .mjLeft{background:#112423;container-type:inline-size}.ljmj .mjTable{isolation:isolate;position:relative;min-height:522px;border-radius:22px 22px 0 0;color:#d6f8e7;overflow:hidden;background-color:#0e382f;background-image:radial-gradient(ellipse at 48% 44%,#216757a8 1%,#0d302c8a 60%,#061719dc 98%),repeating-linear-gradient(42deg,#014e4118 0px,#cafffa0a 1px,#00362d18 2px,#002b2805 4px);box-shadow:inset 0 0 0 2px #061a19,inset 0 0 0 6px #30413c,inset 0 0 0 7px #948461,inset 0 0 0 11px #091e1c,inset 0 0 25px #071411;padding:25px 22px 18px}.ljmj .mjTable:before{content:\"\";position:absolute;inset:16px;border:1px solid #a2cbbb29;border-radius:10px;z-index:-1;pointer-events:none}.ljmj .mhead{position:absolute;left:30px;right:30px;top:26px;display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#cee5d6}.ljmj .mhead b{color:var(--mj-y);font-size:14px}.ljmj .lastcall{position:absolute;bottom:0;left:0;right:0;text-align:center;color:#c2e7d8;font-size:14px}.ljmj .mPlay{height:315px;position:relative;margin-bottom:13px}.ljmj .mBacks{display:flex;gap:2px;justify-content:center;width:100%;align-items:center}.ljmj .mBacks i,.ljmj .mjSeg i{background:linear-gradient(130deg,#57857a 0%,#2a675a 18%,#1c4b43 65%,#0b3630 100%);border-radius:3px;border:1px solid #7ab49b88;box-shadow:0 2px 0 #abbfab,0 4px 0 #071b1955,0 6px 8px #05171672;width:16px;height:23px;display:block}.ljmj .mBacks i:last-child{margin-left:3px}.ljmj .mOpp{text-align:center;font-size:13px;color:#cee0d6;position:absolute;white-space:nowrap;left:50%;top:0;transform:translate(-50%,0);line-height:1.3}.ljmj .mOpp strong{font-size:13px;margin-top:8px;display:block;font-weight:500}.ljmj .mOpp.west{left:23px;top:49%;transform:translate(-50%,-50%) rotate(-90deg)}.ljmj .mOpp.east{left:auto;right:23px;top:49%;transform:translate(50%,-50%) rotate(90deg)}.ljmj .mOpp.on strong{color:var(--mj-y)}.ljmj .mjSeg{display:flex;align-items:center;gap:4px;justify-content:center}.ljmj .mjCompass{position:absolute;inset:47% auto auto 50%;transform:translate(-50%,-50%);width:106px;height:106px;display:grid;place-content:center;text-align:center;background:radial-gradient(circle,#193635,#0d2726);border:1px solid #c0ac71;box-shadow:0 0 0 4px #254440,0 0 0 5px #709283,0 9px 24px #02171370,inset 0 0 0 4px #0e2c2b;border-radius:22px;line-height:1.07}\n.ljmj .mjCompass strong{font:600 31px/1.15 Arial;color:#fff4d9}.ljmj .mjCompass small{font-size:12px;color:#b9d5ce}.ljmj .mjCompass .compassdir{position:absolute;display:block;font-size:13px;color:#79958c;line-height:1}.ljmj .compassdir.d0{bottom:6px;left:44%}.ljmj .compassdir.d1{right:6px;top:44%}.ljmj .compassdir.d2{top:6px;left:44%}.ljmj .compassdir.d3{top:44%;left:6px}.ljmj .mjCompass .compassdir.lit{color:#b1ffd0;font-weight:700;text-shadow:0 0 8px #00f580}.ljmj .mjPond{position:absolute;left:50%;top:47%;display:grid;grid-template-columns:repeat(7,23px);gap:3px;--pw:23px;align-content:start;justify-content:start;transform:translate(-50%,72px)}.ljmj .mjPond.s2{transform:translate(-50%,calc(-100% - 72px))}.ljmj .mjPond.s3{left:auto;right:calc(50% + 78px);transform:translateY(-50%);grid-template-columns:repeat(4,23px);direction:rtl}.ljmj .mjPond.s1{left:calc(50% + 78px);transform:translateY(-50%);grid-template-columns:repeat(4,23px)}.ljmj .mjPond .mjPiece{width:23px;border-radius:3px;box-shadow:0 2px 0 #91a28e,0 3px 6px #051a1677}.ljmj .mjPond .isLast{box-shadow:0 0 0 2px #ffd37b,0 0 12px #ffbb63}\n.ljmj .mjPiece,.ljmj button.mjPiece{position:relative;display:inline-flex;justify-content:center;align-items:center;vertical-align:middle;flex:none;width:var(--pw,32px);padding:0;border:0;border-radius:5px;aspect-ratio:44/58;background:linear-gradient(140deg,#fffef6,#f9f5e6 52%,#e9e2c9);color:#153f3c;box-shadow:inset 0 0 0 1px #241d101d,0 2px 0 #d6caad,0 4px 0 #277661,0 5px 0 #0f3d33,0 7px 8px #011e1a75;line-height:0;margin:0}.ljmj .mjPiece svg{width:100%;height:100%;stroke:none;fill:initial;pointer-events:none;display:block}.ljmj button.mjPiece:hover:not(:disabled),.ljmj button.mjPiece:focus-visible,.ljmj .mjPiece.cur{background:#fff9c7;transform:translateY(-5px);outline:2px solid #ffe291;outline-offset:1px;color:#05362c}.ljmj .mjPiece.cur{transform:translateY(-12px);box-shadow:0 4px 0 #d8ae63,0 6px 16px #fda54377}.ljmj .mjPiece.draw{margin-left:1.45%}.ljmj .myRow{display:flex;justify-content:center;align-items:center;gap:.4%;padding:19px 0 8px;min-height:74px}.ljmj .myRow .mjPiece{width:6.53%;max-width:58px;border-radius:clamp(3px,.7cqw,8px)}.ljmj .myRow .mjCall{display:inline-flex;align-items:center;gap:1px;margin-right:1.1%;width:16%;max-width:126px}.ljmj .myRow .mjCall .mjPiece{width:auto;flex:1;min-width:0}.ljmj .myRow .mjCall .mjPiece svg{width:100%;height:auto}.ljmj .mjOpts{justify-content:center;gap:8px;margin:19px 0 8px;min-height:46px;flex-wrap:wrap}.ljmj .mjOpts button{min-width:100px}.ljmj .mjOpts .note{font-size:14px;color:#c2dbcd}.ljmj .mjFoot{display:flex;align-items:center;justify-content:space-between;padding:14px 19px;gap:8px;flex-wrap:wrap;font-size:13px;color:#a8beba}.ljmj .mjFoot b{color:#e9ecd5;font-weight:500}.ljmj .mLink{font-size:13px;padding:4px 8px;color:var(--mj-a);background:transparent;border:0}.ljmj .mjSide{padding:21px 23px;min-height:460px}.ljmj h2,.ljmj h3,.ljmj h4{margin:0;font-size:20px;line-height:1.38}.ljmj h3{font-size:16px}.ljmj h4{color:#b2bfbe;font-size:14px;font-weight:500}.ljmj p{font-size:14px;color:var(--mj-s);margin:9px 0;line-height:1.65}.ljmj .mjInsight{padding:18px 0 15px;border-bottom:1px solid #38413f}.ljmj .mjInsight h2{color:var(--mj-a);font-size:26px;overflow-wrap:anywhere}.ljmj .mjInsight b{color:#f1f5ed}.ljmj .mjList{display:flex;align-items:center;gap:12px 14px;flex-wrap:wrap;margin:16px 0 6px}.ljmj .mjList div{display:grid;gap:9px;justify-items:center;min-width:33px;font-size:12px;color:#abbeb8}.ljmj .mjList div.zero{opacity:.42}.ljmj .mjRankList{margin-top:17px;display:grid;gap:5px}.ljmj .mjRank{display:flex;align-items:center;width:100%;text-align:left;justify-content:space-between;gap:5px;font-size:14px;font-weight:400;padding:8px 12px;border:1px solid #38443f;border-radius:9px}.ljmj .mjRank:first-child,.ljmj .mjRank.mark{background:#203c31;border-color:#386e51;color:#b5fbd4}.ljmj .mjRank .mjPiece{--pw:23px;box-shadow:0 2px 0 #cabf9b;border-radius:4px}.ljmj .mjRank span b{min-width:42px}.ljmj .mjRank small{font-size:13px}.ljmj .mjSub{border-top:1px solid #364440;margin-top:15px;padding-top:15px}.ljmj details{font-size:13px;color:#a6b9b6;margin:16px 0 0}.ljmj summary{cursor:pointer}.ljmj details p{font-size:13px}\n.ljmj .mjEditor{padding:18px 24px;border-radius:20px;background:linear-gradient(138deg,#144835,#0b2725)}.ljmj .mjEditor .myRow{justify-content:flex-start;gap:.47%;padding:11px 0;min-height:90px}.ljmj .mjEditor .myRow .mjPiece{width:6.61%;max-width:54px}.ljmj .mjKeys{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:11px 6px;border-top:1px solid #96b6ae42;padding-top:16px}.ljmj .mjKeys .mjPiece{width:100%;max-width:49px;justify-self:center}.ljmj .mjKeys .mjPiece sub{position:absolute;font:600 11px/1 Arial;right:-3px;bottom:-3px;color:#f1fff8;background:#27554c;border-radius:4px;min-width:14px;padding:2px;box-shadow:0 0 0 1px #79ad98}.ljmj .mjBar{padding:17px 22px}.ljmj .mjSeen{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0;--pw:27px;align-items:center}.ljmj .mjEditor .mjSeen:empty{display:none}.ljmj .mjKeys .mjPiece:disabled{opacity:.31;transform:none}.ljmj .mjEditor button{font-size:14px}.ljmj .mjLog{font-size:13px;padding:0 20px 20px 20px}.ljmj .mjLog p{margin:7px 0}.ljmj .mjLog .mjPiece{--pw:24px}.ljmj .mjPond.s2,.ljmj .mjPond.s0{grid-template-columns:repeat(9,23px)}.ljmj .mjPond.s0{transform:translate(-50%,70px)}\n@container (max-width: 875px){.ljmj .mjGrid{grid-template-columns:1fr}.ljmj .mjSide{min-height:0}.ljmj .mjTable{min-height:auto}.ljmj .mjNav{gap:7px}.ljmj .mjNav button{font-size:13px;padding:8px 11px}.ljmj .mjNav .mjFlex{gap:6px}.ljmj .mjNav .mswitch{gap:0}}\n@container (max-width: 650px){.ljmj .mjTable{padding:15px 9px 10px}.ljmj .mhead{left:17px;right:17px;top:18px;font-size:11px}.ljmj .mhead b{font-size:12px}.ljmj .mPlay{height:258px}.ljmj .mBacks i{width:12px;height:18px}.ljmj .mOpp{font-size:11px;top:6px}.ljmj .mOpp strong{font-size:11px;margin-top:4px}.ljmj .mOpp.west{left:17px}.ljmj .mOpp.east{right:17px}.ljmj .mOpp .mBacks{gap:1px}.ljmj .mjCompass{width:76px;height:76px;border-radius:15px}.ljmj .mjCompass strong{font-size:22px}.ljmj .mjCompass small{font-size:10px}.ljmj .mjCompass .compassdir{font-size:11px}.ljmj .mjPond .mjPiece{width:17px}.ljmj .mjPond.s0,.ljmj .mjPond.s2{grid-template-columns:repeat(7,17px);gap:2px;transform:translate(-50%,51px)}.ljmj .mjPond.s2{transform:translate(-50%,calc(-100% - 51px))}.ljmj .mjPond.s1,.ljmj .mjPond.s3{grid-template-columns:repeat(3,17px);gap:2px;left:calc(50% + 49px)}.ljmj .mjPond.s3{left:auto;right:calc(50% + 49px)}.ljmj .lastcall{font-size:13px}.ljmj .myRow{min-height:0;padding:10px 0 5px}.ljmj .mjOpts{margin:14px 5px 10px;min-height:39px;gap:6px}.ljmj .mjOpts button{padding:9px 10px;min-width:0;font-size:14px}.ljmj .mjFoot{padding:12px;font-size:12px}.ljmj .mjEditor{padding:15px 12px}.ljmj .mjEditor .myRow{min-height:58px}.ljmj .mjKeys{gap:11px 5px}.ljmj .mjBar,.ljmj .mjSide{padding:15px}.ljmj .mjEditor button{font-size:13px}.ljmj .mjTable:before{inset:12px}.ljmj .mjEditor .mjHead{gap:4px;flex-wrap:wrap}}\n@container (max-width: 395px){.ljmj .mjNav button{font-size:12px;padding:7px}.ljmj .mjNav .mjFlex{gap:3px}.ljmj .mjNav{gap:3px}.ljmj .mjNav .mswitch{padding:3px}.ljmj .mjTable .myRow .mjPiece{width:6.59%}.ljmj .mjEditor h3{font-size:14px}.ljmj .mjKeys{gap:10px 3px}.ljmj .mjOpts .note{font-size:12px}.ljmj .mjPiece.draw{margin-left:1%}.ljmj .mjPond.s1,.ljmj .mjPond.s3{grid-template-columns:repeat(3,15px)}.ljmj .mjPond.s1 .mjPiece,.ljmj .mjPond.s3 .mjPiece{width:15px}.ljmj .mBacks i{width:10px}}\n\n"


function mount(container,hud){
 let gameState=remembered?.gameState||game(true),mode=remembered?.mode||'play',editor=remembered?.editor||{hold:sorted(trial),seen:[],to:'hand',choice:null},closed=false,timer=null,history=false,cycle=0,slides=[],advise=true,rankAll=false
 const body=document.createElement('div');body.className='ljmj'
 const styles=document.createElement('style');styles.textContent=style;container.replaceChildren(styles,body)
 const btn=(key,text,cls='',off=false)=>'<button type="button" data-mj="'+key+'" class="'+cls+'" '+(off?'disabled':'')+'>'+text+'</button>'
 function table(g){
  const h=g.hold[0],turn=g.phase==='self',over=g.phase==='end'
  let buttons=''
  if(over)buttons=btn('new','再来一局','mjBtn')
  else if(turn){
   if(check(h,g.calls.length)===-1)buttons+=btn('win','自摸胡牌','mjBtn')
   for(let op of kongOptions(g))buttons+=btn('kong:'+op.x,op.kind+' '+short(op.x),'mjAlt')
   buttons+=btn('out',g.choice===null?'选牌后打出':'打出 '+tileName(g.choice),'mjBtn',g.choice===null)
   if(advise&&check(h,g.calls.length)!==-1)buttons+=btn('suggest','选推荐牌','mjAlt')
  }else if(g.phase==='react'){
   buttons=g.offered.map((o,j)=>btn('call:'+j,o.name+(o.name==='吃'?' '+o.use.map(short).join(' '):''),'mjBtn')).join('')+btn('pass','过')
  }else buttons='<span class="note">'+seats[g.turn]+'正在出牌…</span>'
  let board='<div class="mjTable"><div class="mhead"><b>'+(g.lesson?'入门局':'随机局')+'</b><span>东风局</span></div><div class="mPlay">'
  for(let i of [1,2,3])board+='<div class="mOpp '+['','east','','west'][i]+(g.turn===i&&!over?' on':'')+'"><div class="mBacks">'+'<i></i>'.repeat(g.hold[i].length)+'</div><strong>'+' 东南西北'[i+1]+' · '+seats[i]+'</strong></div>'
  for(let j=0;j<4;j++){
   const cap=j%2?6:7
   board+='<div class="mjPond s'+j+'">'+g.piles[j].slice(-cap).map((t,k,arr)=>tile(t,'',(g.last?.i===j&&k===arr.length-1?'isLast':''))).join('')+'</div>'
  }
  board+='<div class="mjCompass"><strong>'+g.wall.length+'</strong><small>剩余牌</small>'+[0,1,2,3].map(i=>'<b class="compassdir d'+i+(i===g.turn&&!over?' lit':'')+'">'+'东南西北'[i]+'</b>').join('')+'</div><div class="lastcall" aria-live="polite">'+g.badge+'</div></div>'
  let my=g.drawn&&turn?sorted(h.slice(0,-1)).concat(h.at(-1)):sorted(h),selIndex=my.lastIndexOf(g.choice)
  board+='<div class="myRow">'+g.calls.map(c=>'<span class="mjCall" title="'+c.name+'">'+tileSet(c.set)+'</span>').join('')+
   my.map((t,j)=>tile(t,turn?'data-mj="choose:'+t+'"':'',(j===selIndex?'cur ':'')+(j===my.length-1&&g.drawn&&turn?'draw':''))).join('')+'</div>'
  board+='<div class="mjOpts">'+buttons+'</div></div><div class="mjFoot"><span><b>东 · 你</b>　手牌 '+h.length+' 张　副露 '+g.calls.length+' 组</span>'+btn('history',(history?'收起':'全部')+'牌河','mLink')+'</div>'
  if(history)board+='<div class="mjLog">'+g.piles.map((a,i)=>'<p>'+seats[i]+'　'+a.length+' 张</p><div class="mjSeen">'+tileSet(a)+'</div>').join('')+'</div>'
  return board
 }
 function panel(ed){
  let tabs='<div class="mjFlex">'+btn('hand','加手牌',ed.to==='hand'?'mjAlt':'')+btn('seen','加已见牌',ed.to==='seen'?'mjAlt':'')+'</div>'
  let board='<div class="mjEditor"><div class="mjHead"><h3>手牌 · '+ed.hold.length+'/14</h3>'+tabs+'</div>'
  board+='<div class="myRow">'+(ed.hold.length?ed.hold.map((x,i)=>tile(x,'data-mj="remove:'+i+'"')).join(''):'<p>从下方挑牌，凑齐 13 或 14 张</p>')+'</div>'
  board+='<div class="mjHead"><span>已见牌 · '+ed.seen.length+' 张</span>'+btn('clearSeen','清空已见牌','mLink',!ed.seen.length)+'</div><div class="mjSeen">'+ed.seen.map((x,i)=>tile(x,'data-mj="unsee:'+i+'"')).join('')+'</div>'
  board+='<div class="mjKeys" style="margin-top:15px">'
  for(let id=0;id<34;id++){
   let used=sumarr(ed.hold,id)+sumarr(ed.seen,id),full=used===4||ed.to==='hand'&&ed.hold.length>=14
   board+=tile(id,'data-mj="add:'+id+'"'+(full?' disabled':'')).replace('</button>',(used?'<sub>'+used+'</sub>':'')+'</button>')
  }
  return board+'</div></div><div class="mjBar"><div class="mjHead"><span>点手牌或已见牌可移除</span>'+btn('clear','全部清空','mLink')+'</div><p>手动分析适用未吃碰杠的手牌。已见牌包括牌河、其他玩家亮出的牌，不含自己的手牌。角标为已录入总张数。</p></div>'
 }
 function advice(g){
  const play=mode==='play',h=play?g.hold[0]:editor.hold
  const rules='<details><summary>规则与读数</summary><p>136 张，无花无百搭。4 组顺子或刻子加 1 对将，也认七对（七种不同对子）与十三幺。简化练习不计番、不计分，三家电脑只摸打和胡牌，不吃碰杠。你可吃上家、碰、杠、胡，杠从牌墙末尾补牌。单人和牌优先，不设抢杠。</p><p>听牌指再得一张合适的牌就能胡。未听时列出能降低向听数的牌。未见量为 4 张减掉手牌和已公开的同种牌，含对手暗牌。按向听数少、未见有效牌多排序，未计对手风险。</p></details>'
  let aside='<div class="mjHead"><h2>'+(play?'牌桌助手':'手牌分析')+'</h2>'+(play?btn('toggle',advise?'隐藏建议':'显示建议','mLink'):'')+'</div>'
  if(play&&g.phase==='end'){
   if(g.win===-1)aside+='<div class="mjInsight"><h2>流局</h2><p>没有玩家胡牌。</p></div>'
   else{
    let all=g.hold[g.win].slice();if(g.winningTile!==null)all.push(g.winningTile)
    const kind=window.MJ.analyze(all,[],{melds:g.win===0?g.calls.length:0}).kind
    aside+='<div class="mjInsight"><h2>'+seats[g.win]+'胡牌</h2><p>'+kind+'</p></div><div class="mjSeen">'+tileSet((g.win===0?g.calls.flatMap(x=>x.set):[]).concat(sorted(all)))+'</div>'
   }
   slides.push(['本局结束',g.badge,'新一局将随机发牌'])
   return aside+rules
  }
  if(play&&g.phase==='react'){aside+='<div class="mjInsight"><h2>'+g.badge+'</h2><p>可以'+[...new Set(g.offered.map(x=>x.name))].join('、')+'，也可以选择过。</p></div>';slides.push(['等待响应',g.badge,[...new Set(g.offered.map(x=>x.name))].join(' / ')+' / 过'])}
  if(play&&!advise){slides.push(['麻将练习',g.badge,'牌效提示已关闭']);return aside+'<p>练一练自己的判断。点击上方按钮可重新显示进张和推荐舍牌。</p>'+rules}
  if(!play&&h.length<13){slides.push(['手动分析','已录入 '+h.length+' 张','还要 '+(13-h.length)+' 张']);return aside+'<div class="mjInsight"><h2>还差 '+(13-h.length)+' 张</h2><p>录满 13 张查看听口与进张，14 张对比不同打法。</p></div>'+rules}
  const res=window.MJ.analyze(h,play?exposed(g):editor.seen,{melds:play?g.calls.length:0})
  if(res.win){
    slides.push(['麻将 · 可以胡牌',res.kind,play?'点击自摸胡牌确认':'和牌牌型成立'])
    return aside+'<div class="mjInsight"><h2>可以胡牌</h2><p>'+res.kind+'</p></div>'+rules
  }
  const choices=res.choices,wanted=play?g.choice:editor.choice,pick=choices.find(u=>u.id===wanted)||choices[0]||res,valid=pick.waits.filter(u=>u.left>0),count=pick.count,ready=pick.shanten===0
  const lead=choices.length?(wanted===null?'推荐打 ':'打出 ')+tileName(pick.id):badge(pick.shanten),note=ready?'听口':'有效进张';
  const caption=valid.length+' 种 · '+count+' 张未见'
  const win=valid.length<=5&&valid.length>0?(ready?'听 ':'进 ')+pack(valid):caption
  slides.push([choices.length?'麻将 · '+badge(pick.shanten):'麻将 · '+note,lead,win])
  for(let i=0;i<valid.length;i+=6)slides.push([note+' · '+count+' 张未见',valid.slice(i,i+6).map(u=>short(u.id)+'×'+u.left).join(' '),'余量包含其他玩家的暗牌'])
  aside+='<div class="mjInsight"><h2>'+lead+'</h2><p>'+(choices.length?badge(pick.shanten)+'　':'')+note+' <b>'+caption+'</b></p><div class="mjList">'+pick.waits.map(s=>'<div class="'+(s.left?'':'zero')+'">'+tile(s.id)+'<span>余 '+s.left+'</span></div>').join('')+'</div>'
  if(!count)aside+='<p>相关牌均已见，建议换一种打法。</p>'
  if(choices.length&&wanted!==null)aside+=btn('unchoose','返回推荐','mLink')
  aside+='</div>'
  if(choices.length){
   aside+='<div class="mjRankList"><div class="mjHead"><h3>舍牌对比</h3><small>点选看进张</small></div>'
   for(let alt of choices.slice(0,rankAll?choices.length:3)){
    aside+=btn('pick:'+alt.id,'<span class="mjFlex">'+tile(alt.id)+'<b>'+tileName(alt.id)+'</b></span><span>'+badge(alt.shanten)+'</span><small>'+alt.count+' 张未见</small>','mjRank '+(alt.id===pick.id?'mark':''))
   }
   if(choices.length>3)aside+=btn('ranks',rankAll?'收起':'全部 '+choices.length+' 种打法','mLink')
   aside+='</div>'
  }else aside+='<p>牌效按手牌和公开信息计算。对手手牌和牌墙中的牌都算未见。</p>'
  return aside+rules
 }
 function push(){if(!closed&&slides.length)hud(...slides[cycle%slides.length])}
 function render(){
  clearTimeout(timer);if(closed)return
  const play=mode==='play',g=gameState;cycle=0;slides=[]
  let nav='<div class="mjNav"><div class="mjFlex mswitch">'+btn('play','四人练习',play?'mjAlt':'')+btn('edit','手牌分析',!play?'mjAlt':'')+'</div><div class="mjFlex">'+(play?btn('lesson','入门局')+btn('new','随机开局','mjAlt'):btn('example','示例牌')+btn('clear','清空','mjAlt'))+'</div></div>'
  body.innerHTML=nav+'<div class="mjGrid"><div class="mjLeft">'+(play?table(g):panel(editor))+'</div><div class="mjSide">'+advice(g)+'</div></div>'
  push()
  if(play&&g.phase==='bot')timer=setTimeout(()=>{if(!closed&&mode==='play'){bot(g);render()}},540)
 }
 function input(ev){
  const button=ev.target.closest('button[data-mj]');if(!button||button.disabled)return
  const [cmd,param]=button.dataset.mj.split(':'),v=Number(param),g=gameState,ed=editor
  if(cmd==='edit'||cmd==='play'){mode=cmd;rankAll=false}
  else if(cmd==='new'||cmd==='lesson'){gameState=game(cmd==='lesson');history=rankAll=false}
  else if(cmd==='toggle')advise=!advise
  else if(cmd==='history')history=!history
  else if(cmd==='ranks')rankAll=!rankAll
  else if(cmd==='example'){editor={hold:sorted(trial),seen:[],to:'hand',choice:null};rankAll=false}
  else if(cmd==='clear'){editor={hold:[],seen:[],to:'hand',choice:null};rankAll=false}
  else if(cmd==='pick'||cmd==='unchoose'){(mode==='play'?g:ed).choice=cmd==='unchoose'?null:v}
  else if(mode==='edit'){
   if(cmd==='hand'||cmd==='seen')ed.to=cmd
   else if(cmd==='remove'){ed.hold.splice(v,1);ed.to='hand';ed.choice=null}
   else if(cmd==='unsee'){ed.seen.splice(v,1);ed.choice=null}
   else if(cmd==='clearSeen'){ed.seen=[];ed.choice=null}
   else if(cmd==='add'){
    let list=ed.to==='hand'?ed.hold:ed.seen
    if(sumarr(ed.hold,v)+sumarr(ed.seen,v)<4&&(ed.to!=='hand'||ed.hold.length<14)){list.push(v);list.sort((a,b)=>a-b);ed.choice=null}
   }
  }else if(g.phase==='react'){
   if(cmd==='call'||cmd==='pass')respond(g,cmd==='pass'?-1:v)
  }else if(g.phase==='self'){
   if(cmd==='choose')g.choice=g.choice===v?null:v
   if(cmd==='suggest')g.choice=window.MJ.analyze(g.hold[0],exposed(g),{melds:g.calls.length}).choices[0].id
   if(cmd==='win'&&check(g.hold[0],g.calls.length)===-1)finish(g,0,'自摸 · '+tileName(g.hold[0].at(-1)))
   if(cmd==='kong')kong(g,kongOptions(g).find(o=>o.x===v))
   if(cmd==='out'&&g.choice!==null){discard(g,0,g.choice);rankAll=false}
  }
  render()
 }
 body.addEventListener('click',input);render()
 function destroy(){closed=true;clearTimeout(timer);remembered={gameState,mode,editor};body.removeEventListener('click',input);styles.remove();body.remove()}
 destroy.next=()=>{cycle++;push()}
 return destroy
}
window.mountMahjong=mount
})();
