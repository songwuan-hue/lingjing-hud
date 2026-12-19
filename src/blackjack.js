;(function(){
'use strict';
const faces='A 2 3 4 5 6 7 8 9 10 J Q K'.split(' '), suitNames=['黑桃','红桃','梅花','方块'];
const pts=id=>Math.min(10,id%13+1);
const rank=id=>faces[id%13];
const fmt=n=>(n*100).toFixed(2).replace(/\.00$/,'')+'%';
const deck=()=>Array.from({length:52},(_,i)=>i);
function shuffle(ids){
 const byte=new Uint8Array(1);
 for(let i=ids.length-1;i>0;i--){
   let n=i+1,j;
   do {crypto.getRandomValues(byte);j=byte[0]} while(j>=256-256%n);
   j%=n; [ids[i],ids[j]]=[ids[j],ids[i]];
 }
 return ids;
}
function score(cards){
 const raw=cards.reduce((s,c)=>s+pts(c),0),ace=cards.some(c=>pts(c)===1);
 const soft=ace&&raw<12, sum=raw+(soft?10:0);
 return {raw,ace,soft,sum,bj:cards.length===2&&sum===21};
}
function faceScore(p){
 return p.bj?'自然 21':p.sum>21?p.sum+' 点爆牌':(p.soft?'软 ':'')+p.sum+' 点';
}
// Pure exact enumerator. The dealer does not peek, so an unknown hole card
// and the next player draw are exchangeable conditional on the visible cards.
function analyze(hand,up){
 if(hand.length<2||up==null)return null;
 const c=[0,4,4,4,4,4,4,4,4,4,16];
 for(const id of [...hand,up])c[pts(id)]--;
 const N=51-hand.length,p=score(hand),first=pts(up);
 const result={p,N,stand:[0,0,0],hit:null,bust:0,safe:[],over:[],reach:[]};
 if(p.sum>21){result.stand[2]=1;return result}
 if(p.sum===21){
   const natural=(first===1?c[10]:first===10?c[1]:0)/N;
   if(p.bj){result.stand=[1-natural,natural,0];return result}
 }
 function standing(target,n){
   const out=[0,0,0];
   // Every recursion consumes one remaining rank, with tens grouped together.
   function visit(raw,ace,left,weight){
     const sum=raw+(ace&&raw<12?10:0);
     if(sum>=17){
       const natural=left===n-1&&sum===21;
       out[sum>21?0:natural?2:sum===target?1:sum<target?0:2]+=weight;
       return;
     }
     for(let v=1;v<=10;v++)if(c[v]){
       const f=weight*c[v]/left;
       c[v]--;visit(raw+v,ace||v===1,left-1,f);c[v]++;
     }
   }
   visit(first,first===1,n,1);
   return out;
 }
 result.stand=standing(p.sum,N);
 if(p.sum===21)return result;
 result.hit=[0,0,0];
 for(let v=1;v<=10;v++)if(c[v]){
   const raw=p.raw+v,next=raw+((p.ace||v===1)&&raw<12?10:0),prob=c[v]/N;
   if(next>21){result.bust+=c[v];result.over.push(v);result.hit[2]+=prob;continue}
   result.safe.push(v);
   if(next===21)result.reach.push(v);
   c[v]--;const o=standing(next,N-1);c[v]++;
   for(let j=0;j<3;j++)result.hit[j]+=o[j]*prob;
 }
 return result;
}
function prepare(hand,up){
 const stock=shuffle(deck().filter(c=>!hand.includes(c)&&c!==up));
 if(!hand.length){hand=[stock.pop(),stock.pop()];up=stock.pop()}
 return {hand:hand.slice(),dealer:[up,stock.pop()],stock,done:false,history:[]};
}
function settle(deal){
 const {dealer,stock,hand}=deal,p=score(hand);
 if(p.sum<=21&&!p.bj)while(score(dealer).sum<17)dealer.push(stock.pop());
 const d=score(dealer);
 const w=p.sum>21?2:p.bj?(d.bj?1:0):d.bj?2:d.sum>21?0:p.sum===d.sum?1:p.sum>d.sum?0:2;
 deal.done=true;deal.outcome=w;
 deal.reason=p.sum>21?'你的手牌超过 21 点':p.bj&&d.bj?'双方都是自然 21':p.bj?'起手两张正好 21 点':d.bj?'庄家是自然 21':d.sum>21?'庄家超过 21 点':p.sum===d.sum?'双方总点数相同':'你的 '+p.sum+' 点，庄家 '+d.sum+' 点';
 return w;
}
const suits=[
 'M0 -49 C-12 -34 -45 -16 -42 8 C-40 27 -17 34 -6 17 Q-5 34 -19 44 H19 Q5 34 6 17 C17 34 40 27 42 8 C45 -16 12 -34 0 -49Z',
 'M0 45 C-4 35 -43 7 -43 -18 C-43 -46 -12 -54 0 -30 C12 -54 43 -46 43 -18 C43 7 4 35 0 45Z',
 'M0 -47 C-22 -47 -31 -24 -17 -9 C-42 -15 -53 12 -37 27 C-29 34 -13 33 -6 18 Q-5 34 -19 44 H19 Q5 34 6 18 C13 33 29 34 37 27 C53 12 42 -15 17 -9 C31 -24 22 -47 0 -47Z',
 'M0 -49 L37 0 0 49 -37 0Z'
];
const byPip=[
 [],[[60,85]],[[60,46],[60,124]],[[60,40],[60,85],[60,130]],
 [[37,46],[83,46],[37,124],[83,124]],
 [[37,43],[83,43],[60,85],[37,127],[83,127]],
 [[37,40],[83,40],[37,85],[83,85],[37,130],[83,130]]
];
byPip.push([...byPip[6],[60,62]],[...byPip[6],[60,62],[60,108]]);
const fourRows=[36,68,102,134].flatMap(y=>[[38,y],[82,y]]);
byPip.push([...fourRows,[60,85]],[...fourRows,[60,53],[60,117]]);
function card(id,tilt,x){
 const back=id==null,s=Math.floor(id/13),ink=s%2?'#c33438':'#14232a',name=back?'庄家暗牌':suitNames[s]+rank(id);
 let body='<rect width="120" height="170" rx="10" fill="#fff8e9"/>';
 if(back){
  body+='<rect x="5" y="5" width="110" height="160" rx="7" fill="#153a42"/><rect x="9" y="9" width="102" height="152" rx="5" fill="none" stroke="#d6b977" stroke-width="1.6"/>';
  for(let y=25;y<=145;y+=24)for(let x=24;x<=96;x+=24)body+='<path d="M'+x+' '+y+'m0 -11 11 11-11 11-11-11Z M'+x+' '+y+'m0 -4 4 4-4 4-4-4Z" fill="none" stroke="#99b998" stroke-width=".85"/>';
  body+='<path d="M60 38L102 85 60 132 18 85Z" fill="#17363d" stroke="#dabc7c" stroke-width="2"/><path d="M60 47L94 85 60 123 26 85Z" fill="none" stroke="#9c8b5b"/><text x="60" y="95" font-size="30" text-anchor="middle" fill="#edd39c" font-weight="bold">21</text>'
 }else{
  const pip=(u,v,k)=>'<path d="'+suits[s]+'" fill="'+ink+'" transform="translate('+u+' '+v+') scale('+k+')"/>';
  const corner='<text text-anchor="middle" x="15.5" y="24" font-size="'+(id%13===9?19:23)+'" font-weight="bold" fill="'+ink+'">'+rank(id)+'</text>'+pip(15.5,36,.155);
  body+=corner+'<g transform="rotate(180 60 85)">'+corner+'</g>';
  const n=id%13+1;
  if(n>10){
   const half='<path d="M29 84V34H91V68L69 90Z" fill="'+ink+'"/><path d="M31 40L47 52 60 37 73 52 89 40 82 70H38Z" fill="#d1a865"/><path d="M37 64H83 M60 44V65" stroke="#fff5d7" stroke-width="3"/>';
   body+=half+'<g transform="rotate(180 60 85)">'+half+'</g><circle cx="60" cy="85" r="19" fill="#fff8e9" stroke="#ad8551" stroke-width="2"/>'+pip(60,85,.30);
  }else for(const [u,v] of byPip[n])body+=pip(u,v,(n===1?.79:n<4?.365:n<7?.30:.235)*(v>85?-1:1));
 }
 return '<svg role="img" aria-label="'+name+'" viewBox="0 0 120 170" style="--a:'+tilt+'deg;--dx:'+x+'">'+body+'</svg>';
}
const css='.bj-lens{container-type:inline-size;color:#f6f8f7;font:inherit;--mint:#9af2c4;--sub:#abc2ba;--wine:#ff9e86;--gold:#e9cb8f}'+
'.bj-lens *{box-sizing:border-box}.bj-lens button{font:inherit;display:inline-flex;justify-content:center;align-items:center;white-space:nowrap;font-weight:600;font-size:15px;line-height:1.45;letter-spacing:0;cursor:pointer;min-width:0;min-height:44px;border:1px solid #405350;border-radius:12px;padding:9px 16px;color:#f0f7f4;background:#203734;transition:background .15s;touch-action:manipulation}.bj-lens button:hover{background:#36544e}.bj-lens button:disabled{opacity:.4;cursor:default}.bj-lens .bj-primary{background:var(--mint);color:#0b392b;border-color:transparent}.bj-lens .bj-primary:hover{background:#bcffdf}.bj-lens button:focus-visible,.bj-lens summary:focus-visible{outline:2px solid var(--mint);outline-offset:3px}'+
'.bj-lens .bj-grid{display:grid;grid-template-columns:minmax(0,1.74fr) minmax(350px,1fr);gap:20px;min-height:clamp(560px,calc(100svh - 193px),760px)}.bj-lens .bj-slab,.bj-lens .bj-side{min-width:0;position:relative;border:1px solid #303b3b;border-radius:23px;overflow:hidden}.bj-lens .bj-side{background:#191e1f;padding:clamp(20px,2.1vw,34px)}'+
'.bj-lens .bj-slab{display:flex;flex-direction:column;background:radial-gradient(ellipse at 47% 34%,#216151 0,#104238 46%,#072825 81%,#051e1e 100%);padding:24px clamp(16px,3vw,42px) 28px;isolation:isolate}.bj-lens .bj-slab:before,.bj-lens .bj-slab:after{content:"";position:absolute;z-index:-1;pointer-events:none}.bj-lens .bj-slab:before{inset:0;opacity:.56;background:repeating-linear-gradient(53deg,#a0f5c809 0px,#a0f5c809 1px,transparent 1px,transparent 3px),repeating-linear-gradient(-53deg,#011e1824 0px,#011e1824 1px,transparent 1px,transparent 3px)}.bj-lens .bj-slab:after{inset:-48% -23% 18% -23%;border:1px solid #dcc89033;border-radius:50%;box-shadow:0 0 0 6px #032b241f,0 0 0 7px #dcc89020}'+
'.bj-lens .bj-between,.bj-lens .bj-head,.bj-lens .bj-tools,.bj-lens .bj-key,.bj-lens .bj-choice{display:flex;align-items:center;justify-content:space-between;gap:10px}.bj-lens .bj-head{font-size:14px;line-height:1.45;color:#dbf4e6}.bj-lens .bj-head>span:before{content:"";vertical-align:2px;width:8px;height:8px;border-radius:50%;background:var(--mint);display:inline-block;margin-right:9px;box-shadow:0 0 11px #91ffc4}.bj-lens .bj-quiet{font-size:14px;min-height:36px;padding:6px 10px;background:#0c232677;border-color:#689c8d70;color:#d2f0e7}.bj-lens .bj-tools button{flex:1;min-height:50px}.bj-lens .bj-tools .bj-quiet{background:transparent}'+
'.bj-lens .bj-spot{flex:1;display:grid;place-items:center;position:relative;min-height:176px;--cw:clamp(90px,8.1vw,117px)}.bj-lens .bj-top{--cw:clamp(81px,7vw,103px);min-height:155px}.bj-lens .bj-score{position:absolute;left:1%;top:50%;transform:translateY(-50%);font-size:14px;color:#adcec2;line-height:1.65}.bj-lens .bj-score b{display:block;font-size:23px;color:#f3fff9;font-weight:600}.bj-lens .bj-hand{height:calc(var(--cw) * 1.48);width:100%;position:relative;margin-right:0}.bj-lens .bj-hand svg{position:absolute;width:var(--cw);height:auto;top:0;left:50%;transform:translateX(calc((var(--dx) - .5) * var(--cw))) rotate(var(--a));transform-origin:50% 72%;filter:drop-shadow(2px 7px 7px #00191473);border-radius:8%;box-shadow:inset 0 1px 0 #fff,0 0 0 1px #104133,0 1.5px 0 #c7c8be;animation:bjSpread .22s ease-out}'+
 '@keyframes bjSpread{from{opacity:.55;top:-8px}}.bj-lens .bj-long .bj-hand{width:83%;margin-left:auto}.bj-lens .bj-center{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:22px;color:var(--gold);text-align:center;font-size:21px;line-height:1.2;font-weight:700;letter-spacing:.05em;margin:8px 0}.bj-lens .bj-center:before,.bj-lens .bj-center:after{height:1px;content:"";background:linear-gradient(90deg,transparent,#c7b17a88)}.bj-lens .bj-center:after{transform:rotate(180deg)}.bj-lens .bj-center small{display:block;font-size:12px;color:#ccddd2;letter-spacing:.04em;font-weight:400;margin-top:8px}.bj-lens .bj-note{font-size:13px;text-align:center;color:#b7d5ca;margin:9px 0 18px}'+
'.bj-lens .bj-side h2,.bj-lens .bj-side h3{margin:0;font-size:22px;line-height:1.35}.bj-lens .bj-side h3{font-size:16px}.bj-lens .bj-side small{font-size:13px;color:#a8b7b4}.bj-lens .bj-big{font-size:42px;font-weight:600;line-height:1.25;letter-spacing:-1px;color:var(--mint);margin:21px 0 13px}.bj-lens .bj-big span{font-size:14px;color:#a8b7b4;display:inline-block;margin-left:11px;font-weight:400;letter-spacing:0}.bj-lens .bj-track{display:flex;height:9px;background:#343d39;gap:1px;border-radius:7px;overflow:hidden;margin:10px 0}.bj-lens .bj-track i{min-width:1px}.bj-lens .bj-sep{padding:19px 0 0;margin-top:21px;border-top:1px solid #34403d}.bj-lens .bj-stats{margin-top:14px}.bj-lens .bj-key{justify-content:flex-start;gap:19px;margin:13px 0 16px;color:#c0cfca;font-size:13px}.bj-lens .bj-key i{width:9px;height:9px;display:inline-block;border-radius:3px;margin-right:6px}.bj-lens .bj-legend{font-size:15px;font-weight:400}.bj-lens .bj-legend span{font-size:14px;text-align:center}.bj-lens .bj-outcome{font-size:15px;line-height:1.65;color:#dfece8;padding-top:4px}.bj-lens .bj-history{font-size:14px;display:grid;gap:10px;margin-top:13px}.bj-lens details{font-size:13px;color:#a8b7b4;border-top:1px solid #34403d;margin:21px 0 0;padding:17px 0 0}.bj-lens summary{cursor:pointer}.bj-lens details p{margin:10px 0 0;font-size:13px;color:inherit;line-height:1.65}'+
'.bj-lens .bj-form{display:flex;flex:1;flex-direction:column;justify-content:center;gap:16px;margin:19px 0}.bj-lens .bj-form button{padding:7px 3px;font-size:15px;min-height:38px}.bj-lens .bj-choice button{flex:1}.bj-lens .bj-choice [aria-pressed=true]{background:#9af2c4;color:#112e20}.bj-lens .bj-mini{display:flex;flex-wrap:wrap;gap:7px;align-items:center;padding:12px 0;min-height:68px}.bj-lens .bj-mini button{background:#f5f4eb;color:#112628;font-weight:bold;border:0;padding:5px 9px}.bj-lens .bj-mini span{color:#b8cfc8;font-size:14px}.bj-lens .bj-ranks{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}.bj-lens .bj-ranks button{font-size:19px;min-height:48px}.bj-lens .bj-ranks button:last-child{font-size:13px}.bj-lens .bj-form small{color:#b8cfc8;font-size:13px}.bj-lens .bj-replay{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bj-lens .bj-replay button{padding:6px 14px;font-size:13px;min-height:35px}.bj-lens .bj-replay button[aria-pressed=true]{border-color:#9af2c4;color:#9af2c4}'+
 '@media(prefers-reduced-motion:reduce){.bj-lens .bj-hand svg{animation:none}}'+
 '@container (max-width:1050px){.bj-lens .bj-spot{--cw:85px}.bj-lens .bj-top{--cw:75px}.bj-lens .bj-grid{gap:14px}.bj-lens .bj-slab{padding:18px}.bj-lens .bj-score b{font-size:18px}}'+
 '@container (max-width:835px){.bj-lens .bj-grid{grid-template-columns:1fr;min-height:auto}.bj-lens .bj-slab,.bj-lens .bj-side{padding:18px;border-radius:18px}.bj-lens .bj-spot{--cw:78px;min-height:137px}.bj-lens .bj-top{--cw:69px;min-height:117px}.bj-lens .bj-center{font-size:19px}.bj-lens .bj-big{margin:15px 0 9px;font-size:35px}.bj-lens .bj-side h2{font-size:20px}.bj-lens .bj-note{margin:2px 0 14px}}'+
 '@container (max-width:540px){.bj-lens .bj-slab,.bj-lens .bj-side{padding:14px}.bj-lens .bj-spot{--cw:64px;min-height:110px}.bj-lens .bj-top{--cw:56px;min-height:96px}.bj-lens .bj-hand{margin-left:14%;width:86%}.bj-lens .bj-long .bj-hand{margin-left:22%;width:78%}.bj-lens .bj-tools button{padding-inline:4px;min-height:44px;font-size:14px}.bj-lens .bj-key{margin:7px 0}.bj-lens .bj-head,.bj-lens .bj-note,.bj-lens .bj-quiet{font-size:12px}.bj-lens .bj-center{font-size:17px;gap:10px;margin:5px 0}.bj-lens .bj-center small{font-size:11px;margin-top:5px}.bj-lens .bj-score{font-size:12px;left:0}.bj-lens .bj-score b{font-size:15px}.bj-lens .bj-form{gap:12px}.bj-lens .bj-ranks{gap:4px}.bj-lens .bj-ranks button{font-size:16px}.bj-lens .bj-replay button{padding-inline:9px}.bj-lens .bj-legend span{font-size:13px}.bj-lens .bj-mini button{font-size:14px}}';
const colors=['#9af2c4','#e9cb8f','#ff9e86'], words=['你赢了','和局','庄家赢了'];
const btn=(key,s,attr='')=>'<button type="button" data-bj="'+key+'" '+attr+'>'+s+'</button>';
function showCards(a,back){
 const cards=back?[a[0],null]:a;
 const n=cards.length,overlap=n===2?.91:Math.min(.84,2.15/(n-1));
 return '<div class="bj-hand">'+cards.map((id,i)=>{const d=(i-(n-1)*.5)*overlap;return card(id,d*(n===2?10:4),d.toFixed(4))}).join('')+'</div>';
}
function handBox(cards,who,top,covered){
 return '<div class="bj-spot '+(top?'bj-top ':'')+(cards.length>=3?'bj-long':'')+'"><div class="bj-score">'+who+'<b>'+faceScore(score(covered?[cards[0]]:cards))+'</b></div>'+showCards(cards,covered)+'</div>';
}
function meter(weights,cols){
 return '<div class="bj-track">'+weights.map((w,i)=>w>0?'<i style="flex:'+w+';background:'+cols[i]+'"></i>':'').join('')+'</div>';
}
function compare(a,label){
 return '<div class="bj-stats"><div class="bj-between bj-legend"><b>'+label+'</b>'+a.map((v,i)=>'<span style="color:'+colors[i]+'">'+fmt(v)+'</span>').join('')+'</div>'+meter(a,colors)+'</div>';
}
const rules='<details><summary>规则与算法</summary><p>每局重新洗一副 52 张标准牌，单局不放回。A 计 1 或 11，J、Q、K 计 10。起手两张 21 为自然 21，优先于多张 21。双方自然或普通点数相同为和局。</p><p>庄家不提前查暗牌，未满 17 继续抽，软 17 也停牌。玩家爆牌即负，达到 21 自动停。只练要牌与停牌。</p><p>只按玩家手牌和庄家明牌枚举未知牌，包含庄家暗牌。对比的是立即停与只抽一张后停，不代表多轮连续要牌的结果。手动设牌不扣除其他已见牌。百分比四舍五入。</p></details>';
function report(info){
 if(!info)return '<h2>等待设牌</h2><div class="bj-sep bj-outcome">请设置一张庄家明牌与至少两张你的手牌。</div>'+rules;
 const {N,hit,stand,bust,p,over,reach}=info;
 const note=over.length?(over[0]===10?'10、J、Q、K':over[0]+' 至 K')+' 会爆牌':p.soft?'A 可以从 11 改计 1':'再抽一张不会爆牌';
 const win=reach.length?'，'+(reach[0]===10?'10 或人头牌':faces[reach[0]-1])+' 可达 21':'';
 const heading='<div class="bj-between"><h2>'+(hit?'下一张爆牌率':'当前手牌')+'</h2><small>未知 '+N+' 张</small></div>';
 return heading+(hit?'<div class="bj-big">'+fmt(bust/N)+'<span>'+bust+' / '+N+' 张</span></div>'+meter([bust,N-bust],['#ff9e86','#405a54'])+'<small>'+note+win+'</small>':'<div class="bj-big">'+faceScore(p)+'</div>')+
 '<div class="bj-sep"><h3>'+(hit?'两种走法':'停牌结果')+'</h3><div class="bj-key">'+['胜','和','负'].map((s,i)=>'<span><i style="background:'+colors[i]+'"></i>'+s+'</span>').join('')+'</div>'+
 compare(stand,'直接停')+(hit?compare(hit,'要一张'):'')+'</div><small>'+(hit?'要一张后立即停。按明牌精确枚举。':'满 21 自动停牌，超过 21 即负。')+'</small>'+rules;
}
function lensStats(info){
 if(!info)return [['21 点  /  设牌','先补齐手牌与明牌','手牌至少两张']];
 const pages=[['21 点  /  你的 '+faceScore(info.p),info.hit?'再要一张爆牌 '+fmt(info.bust/info.N):'本手无需再抽','未知 '+info.N+' 张，包含暗牌']];
 for(const [a,label] of [[info.stand,'直接停牌'],[info.hit,'再抽一张后停']])if(a)pages.push([label+'  /  '+faceScore(info.p),'胜 '+fmt(a[0])+'   和 '+fmt(a[1]),'负 '+fmt(a[2])]);
 return pages;
}
let previousDeal=null;
window.mountBlackjack=function(container,hud){
 const root=document.createElement('div');root.className='bj-lens';
 root.innerHTML='<style>'+css+'</style><div class="bj-grid"><div class="bj-slab"></div><div class="bj-side"></div></div>';
 container.appendChild(root);
 const table=root.querySelector('.bj-slab'),side=root.querySelector('.bj-side');
 let {deal,manual,board,results,replay}=previousDeal||{deal:prepare([9,18],34),manual:null,board:'示例牌局',results:[0,0,0],replay:0};
 let pages=[],lens=0,live=true;
 const setPages=a=>{pages=a;lens=0;hud(...pages[0])};
 function drawSide(info){
  const open=side.querySelector('details')?.open;
  side.innerHTML=report(info);side.querySelector('details').open=!!open;
 }
 function start(hand,up,label){
  manual=null;board=label;deal=prepare(hand,up);
  if(score(deal.hand).sum>=21)finish();
  render();
 }
 function finish(){
  if(deal.done)return;
  results[settle(deal)]++;replay=Math.max(0,deal.history.length-1)
 }
 function move(hit){
  if(!live||deal.done||manual)return;
  const info=analyze(deal.hand,deal.dealer[0]);
  deal.history.push({hit,info});
  if(hit)deal.hand.push(deal.stock.pop());
  if(!hit||score(deal.hand).sum>=21)finish();
  render()
 }
 function edit(){
  const {hand,up,part}=manual,info=analyze(hand,up);
  function action(v){return 'aria-pressed="'+v+'"'}
  function disable(v){return v?'disabled':''}
  const selected=hand.map((c,i)=>btn('remove-'+i,rank(c)+' ×','aria-label="移除第 '+(i+1)+' 张 '+rank(c)+'"')).join('');
  const remaining=deck().filter(c=>!hand.includes(c)&&(part===0||c!==up));
  const selectors=faces.map((s,i)=>btn('pick-'+i,s,disable(!remaining.some(id=>id%13===i)||(part===1&&hand.length>=11)))).join('');
  table.innerHTML='<div class="bj-head"><span>手动设牌</span>'+btn('cancel','返回原局','class="bj-quiet"')+'</div>'+
  '<div class="bj-form"><div class="bj-choice">'+btn('dealer','庄家明牌 '+(up==null?'?':rank(up)),action(part===0))+btn('user','我的牌 '+(hand.length?score(hand).sum+' 点':'?'),action(part===1))+'</div><div class="bj-mini">'+(selected||'<span>尚未选择手牌</span>')+'</div><small>'+(part?'点击下方牌点添加手牌，点上方手牌可移除。':'点选庄家明牌。选好后转到你的手牌。')+'</small><div class="bj-ranks">'+selectors+btn('empty','清空')+'</div>'+
  '<div class="bj-replay"><small>示例</small>'+btn('sixteen','16 对 9')+btn('soft','软 17 对 K')+btn('both','A + K 对 A')+'</div></div>'+
  '<div class="bj-tools">'+btn('reset-hand','清手牌')+btn('apply','练这一手','class="bj-primary" '+disable(!info||info.p.sum>21))+'</div>';
  drawSide(info);setPages(lensStats(info));
 }
 function render(){
  if(manual){edit();return}
  const {done,outcome,hand,dealer,reason,history}=deal;
  const subtitle=done?reason:'单副牌　·　庄家 17 点停牌';
  table.innerHTML='<div class="bj-head"><span>'+board+'</span>'+btn('new','重新发牌','class="bj-quiet"')+'</div>'+
   handBox(dealer,done?'庄家':'庄家明牌',true,!done)+'<div class="bj-center"><div>'+(done?words[outcome]:'21 点')+'<small>'+subtitle+'</small></div></div>'+
   handBox(hand,'我的手牌',false,false)+'<div class="bj-note">本次练习　'+results[0]+' 胜　'+results[1]+' 和　'+results[2]+' 负</div>'+
   '<div class="bj-tools">'+(done?btn('next','下一局','class="bj-primary"')+btn('again','再练起手'):btn('hit','要一张','class="bj-primary"')+btn('stand','停牌'))+btn('edit','手动设牌','class="bj-quiet"')+'</div>';
  if(!done){
    const info=analyze(hand,dealer[0]);const a=lensStats(info);a[0][2]='庄家明牌 '+rank(dealer[0])+'    未知 '+info.N+' 张';
    drawSide(info);setPages(a);
  }else{
    const recap=[['21 点  /  本局结束',words[outcome]+'    你 '+score(hand).sum+'    庄 '+score(dealer).sum,reason]];
    if(!history.length){
       const natural=score(hand).bj;
       side.innerHTML='<h2>'+(natural?'起手即结算':'已自动停牌')+'</h2><div class="bj-big">'+faceScore(score(hand))+'</div><div class="bj-outcome">'+reason+(natural?'。双方都是自然 21 时和局。':'。多张牌合计 21 点，庄家起手两张 21 点时庄家胜。')+'</div>'+rules;
    }else{
       const snap=history[replay];
       drawSide(snap.info);
       const h=document.createElement('div');h.style.marginBottom='18px';
       h.innerHTML='<div class="bj-between"><h3>回看第 '+(replay+1)+' 步</h3><small>'+faceScore(snap.info.p)+' · '+(snap.hit?'要牌':'停牌')+'前</small></div>'+
       (history.length>1?'<div class="bj-replay" style="margin-top:12px">'+history.map((a,i)=>btn('past-'+i,(i+1)+'','aria-pressed="'+(i===replay)+'"')).join('')+'</div>':'');side.prepend(h);
       recap.push(...lensStats(snap.info).map(([a,b,c])=>['第 '+(replay+1)+' 步 / '+a,b,c]));
    }
    setPages(recap);
  }
 }
 root.onclick=e=>{
  const b=e.target.closest('button[data-bj]');if(!b||b.disabled||!root.contains(b))return;
  const [key,arg]=b.dataset.bj.split('-'),i=+arg;
  switch(key){
   case 'new':case 'next':start([],null,'随机练习');return;
   case 'again':start(deal.history.length?deal.hand.slice(0,51-deal.history[0].info.N):deal.hand,deal.dealer[0],'重练起手');return;
   case 'hit':move(true);return;case 'stand':move(false);return;
   case 'past':replay=i;break;
   case 'edit':manual={hand:deal.hand.slice(),up:deal.dealer[0],part:1};break;
   case 'cancel':manual=null;break;
   case 'empty':manual={hand:[],up:null,part:0};break;
   case 'reset':manual.hand=[];manual.part=1;break;
   case 'sixteen':manual={hand:[9,18],up:34,part:1};break;
   case 'soft':manual={hand:[13,5],up:38,part:1};break;
   case 'both':manual={hand:[13,12],up:26,part:1};break;
   case 'remove':manual.hand.splice(i,1);break;
   case 'dealer':manual.part=0;break;case 'user':manual.part=1;break;
   case 'pick':{
     const id=deck().find(c=>c%13===i&&!manual.hand.includes(c)&&(!manual.part||c!==manual.up));
     if(id==null)return;
     if(manual.part)manual.hand.push(id);else{manual.up=id;manual.part=1}
     break;
   }
   case 'apply':start(manual.hand,manual.up,'设牌练习');return;
  }
  render()
 };
 render();
 const cleanup=()=>{previousDeal={deal,manual,board,results,replay};live=false;root.onclick=null;root.remove()};
 cleanup.next=()=>{if(live&&pages.length){lens=(lens+1)%pages.length;hud(...pages[lens])}};
 return cleanup;
};
})();

