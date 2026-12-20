import {waitForEvenAppBridge, StartUpPageCreateResult, OsEventTypeList as Events} from '@evenrealities/even_hub_sdk';
import {calc,pct,summary,panel,tags,page,id} from './core.js';
const el = key => document.getElementById(key);
let desired='', displayed='', busy=false, ready=false, bridge;
function status(text,ok=false){
  el('status').textContent=text;
  el('status').classList.toggle('live',ok);
}
function readyToSend(){
  if(bridge && !busy && (!ready || displayed!==desired)) send();
}
async function send(){
  if(!bridge || busy)return;
  busy=true;
  let value;
  try{
    if(!ready){
      value=desired;
      const result=await bridge.createStartUpPageContainer(page(value));
      if(result!==StartUpPageCreateResult.success) throw Error('startup');
      ready=true;
      displayed=value;
    }
    while(desired!==displayed){
      value=desired;
      if(!await bridge.textContainerUpgrade({...id,content:value,textColor:4}))throw Error('update');
      displayed=value;
    }
    status('镜片已同步',true);
  }catch{
    status('同步失败 · 可重试');
  }finally{
    busy=false;
  }
}
import '../../src/quote.js';
import {sequence} from './flow.js';
import {splitScript,screen,pitchScreen} from './lines.js';
import '../../src/mj-engine.js';
import '../../src/mahjong.js';
import '../../src/blackjack.js';
import '../../src/pitch.js';
const tabs=['mjDeck','bjDeck','quote','steps','dice','prompt','pitch'];
const nav=[...document.querySelectorAll('#mainNav button')];
const project=tabs.indexOf('pitch');
const hints=['手机出牌    双击退出','手机操作    双击退出','轻触下一项    双击退出','手机确认放回    双击退出','轻触切换    双击退出','轻触下一句    双击退出','轻触翻页 · 双击退出'];
const docs=[],controls=[],back=[],messages=[],flags=[];
function mountCard(i){
  const node=el(tabs[i]);
  if(flags[i])return;
  const fn=i===project?window.mountPitch:i===0?window.mountMahjong:window.mountBlackjack;
  const release=fn(node,receive(i));
  if(i===project&&el('pitchView')){
    const show=el('pitchView');
    show.textContent='看镜片';
    show.addEventListener('click',()=>{
      const panel=document.querySelector('details.screen');
      panel.open=true;
      panel.scrollIntoView({block:'nearest'});
    });
  }
  const next=release?.next;
  if(typeof release?.prev==='function')back[i]=()=>release.prev();
  flags[i]=release||true;
  if(typeof next==='function'){
    controls[i]=()=>next.call(release);
    if(i!==project)hints[i]=i===0?'轻触翻页    手机出牌':'轻触翻页    手机操作';
    if(messages[i])receive(i)(...messages[i]);
  }
}
function tapPage(){if(controls[current])controls[current]();}
el('tapPage').onclick=tapPage;
el('tapPrev').onclick=()=>back[current]?.();
let current=project;
function update(){
  const text=docs[current];
  if(!text)return;
  desired=text;
  el('lens').textContent=text;
  const first=text.split('\n').filter(Boolean);
  el('brief').textContent=(current===project?first[1]:first[0])||first[0];
  readyToSend();
}
function receive(idx){
  return (a,b,c)=>{messages[idx]=[a,b,c];docs[idx]=(idx===project?pitchScreen:screen)(a,b,c,hints[idx]);if(current===idx)update();};
}
function change(idx){
  current=idx;
  tabs.forEach((id,i)=>{
    el(id).hidden=idx!==i;
    nav.find(b=>b.dataset.tab===id).setAttribute('aria-pressed',String(i===idx));
  });
  if(idx<2||idx===project)mountCard(idx);
  el('tapPage').hidden=!controls[idx];
  el('tapPrev').hidden=!back[idx];
  el('tapPage').textContent=idx===project?'下一条':'切换提示';
  update();
}
nav.forEach(b=>b.onclick=()=>change(tabs.indexOf(b.dataset.tab)));
controls[2]=window.mountQuote(el('quote'),receive(2)).next;
controls[3]=sequence(el,receive(3));
function diceApp(){
 let dice=[0,0,0],detail=false;
 const tell=receive(4);
 function draw(){
   const state=calc(dice),{total,counts,max,modes}=state;
   el('choices').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(dice[Math.floor(i/7)]===i%7)));
   el('shares').replaceChildren(...counts.map((n,i)=>{
     const x=document.createElement('div');
     for(const [tag,s] of [['small',tags[i]],['b',pct(n,total)],['small',n+' / '+total]]){
       const y=document.createElement(tag);y.textContent=s;x.append(y);
     }
     return x;
   }));
   const common=summary(state)+(total===1?'':(modes.length>1?' · 各 ':' · ')+pct(max,total));
   el('modes').textContent=common;
   el('flip').textContent=detail?'镜片看概率':'镜片看规则';
   if(detail)tell('三骰概率','小 4 至 10   大 11 至 17','三枚相同优先计为围骰');
   else tell('三骰  '+dice.map(n=>n||'?').join(' ')+'   '+total+' 种',counts.map((n,i)=>tags[i]+pct(n,total)).join(' '),summary(state)+'，不预测点数');
 }
 for(let i=0;i<3;i++){
   const row=document.createElement('div');row.className='diceRow';
   for(let j=0;j<7;j++){
     const b=document.createElement('button');b.textContent=j||'?';b.setAttribute('aria-label','第 '+(i+1)+' 枚，'+(j?j+' 点':'未知'));
     b.onclick=()=>{dice[i]=j;draw();};row.append(b);
   }
   el('choices').append(row);
 }
 el('clear').onclick=()=>{dice=[0,0,0];detail=false;draw();};
 el('flip').onclick=()=>{detail=!detail;draw();};
 draw();return el('flip').onclick;
}
function speechApp(){
 let ix=0,lines=[];
 const tell=receive(5);
 function draw(){
   const count=lines.length;
   const title=count?'提词  '+(ix+1)+' / '+count:'提词待输入';
   const text=lines[ix]||'在手机粘贴讲稿';
   el('pos').textContent=title;el('speech').textContent=text;
   el('next').textContent=ix+1===count?'从头开始':'下一条';
   el('back').disabled=!ix;el('next').disabled=count<2;
   tell(title,text,count>ix+1?'下条  '+lines[ix+1]:(count?'已到最后一条':'每行一条提示'));
 }
 el('script').oninput=()=>{ix=0;lines=splitScript(el('script').value);draw();};
 el('erase').onclick=()=>{el('script').value='';el('script').oninput();};
 el('back').onclick=()=>{if(ix>0)ix--;draw();};
 el('next').onclick=()=>{if(lines.length)ix=(ix+1)%lines.length;draw();};
 el('script').oninput();return el('next').onclick;
}
controls[4]=diceApp();controls[5]=speechApp();
change(project);

el('sync').onclick=()=>{if(!bridge){status('请从 Even Hub 打开');connect();return;}displayed='';readyToSend();};
let waiting=false;
async function connect(){
  if(bridge || waiting)return;
  waiting=true;
  try{
    bridge=await waitForEvenAppBridge();
    if(!window.flutter_inappwebview?.callHandler){bridge=null;return;}
    bridge.onEvenHubEvent(evt=>{
      const e=evt.sysEvent||evt.textEvent;
      if(!e)return;
      const type=e.eventType ?? Events.CLICK_EVENT;
      if(type===Events.DOUBLE_CLICK_EVENT) bridge.shutDownPageContainer(1).catch(()=>status('请从眼镜退出'));
      if(type===Events.CLICK_EVENT)tapPage();
      if(current===project&&type===Events.SCROLL_TOP_EVENT)back[current]?.();
      if(current===project&&type===Events.SCROLL_BOTTOM_EVENT)tapPage();
      if(type===Events.FOREGROUND_ENTER_EVENT){displayed='';readyToSend();}
    });
    status('正在同步');
    readyToSend();
  }catch{bridge=null;status('本机预览');}finally{waiting=false;}
}
window.addEventListener('flutterInAppWebViewPlatformReady',connect);
connect();