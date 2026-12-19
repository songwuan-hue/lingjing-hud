const $=s=>document.getElementById(s), all=s=>Array.from(document.querySelectorAll(s)), on=(s,f)=>$(s).onclick=f, say=(s,t)=>$(s).textContent=t;
const scene=tableScene($('model')), VCOL=['#9af2c4','#98b6ff','#efc984'];
const tip='先摇一盅，再逐颗揭开。每露出一颗，概率就会更新。'
let vals=[2,4,0],secret=[2,4,rand6()],mode='dice',source='示例 · 已看见两颗',busy=false,hud=['','',''],stamp=()=>say('stamp',new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}));stamp();setInterval(stamp,10000)
function optic(){
 for(let id of ['viewer','optic']){
  let o=$(id);o.replaceChildren(...hud.map((s,i)=>{let el=document.createElement(i===1?'big':'span');el.textContent=s;if(i===1&&mode==='clock')el.className='clock';return el}))
 }
}
for(let i=0;i<3;i++){
 let el=document.createElement('div');el.className='selector';el.innerHTML='<span>0'+(i+1)+'</span>'
 for(let j=0;j<7;j++){let btn=document.createElement('button');btn.textContent=j||'?';btn.setAttribute('aria-label','第'+(i+1)+'颗，'+(j||'未知'));btn.onclick=()=>{
   if(busy)return;vals[i]=j;secret=vals.map(x=>x||rand6());source='手动录入';showDice()
 };el.append(btn)}
 $('pickers').append(el)
}
function showDice(peek=false){
 const a=analyze(vals),{total,small,big,triple,hist,max,top,visible:k}=a;
 [small,big,triple].forEach((n,j)=>{if(!j){$('stats').replaceChildren();document.querySelector('.meter').replaceChildren()}
 let v=document.createElement('div');v.innerHTML='<span>'+['小','大','围骰'][j]+'</span><strong style="color:'+VCOL[j]+'">'+fmt(n,total)+'</strong>';$('stats').append(v)
 let track=document.createElement('div');track.style.cssText='background:'+VCOL[j]+';width:'+n*100/total+'%;'+(n?'':'display:none');document.querySelector('.meter').append(track)})
 const sum=top[0],f=top.length===1?sum:top.length>2?sum+'–'+top.at(-1):top.join(' / ');
 const lead=triple?'围骰':small?'小':'大'
 say('source',source);say('comb',total+' 种组合')
 say('hName',k===3?'三颗已知　'+vals.join(' + '):'已知 '+k+' / 3　·　'+vals.map(x=>x||'?').join(' + '))
 say('hMain',busy?'摇动中…':k===3?sum+' 点 · '+lead:k===2?'可能总和 '+f+' 点':'最常见 '+f+' 点')
 say('hNote',busy?'盅内保持未知':k===3?'点数已确定':k===2?'六种总点数等可能，各 '+fmt(max,total):'每个总点数各占 '+fmt(max,total))
 if(mode==='dice'){hud=[$('hName').textContent,$('hMain').textContent,'小 '+fmt(small,total)+'    大 '+fmt(big,total)+'    围骰 '+fmt(triple,total)];optic()}
 all('.selector button').forEach((b,i)=>{let yes=vals[Math.floor(i/7)]===i%7;b.classList.toggle('on',yes);b.setAttribute('aria-pressed',yes);b.disabled=busy})
 say('peek',k===3?'重新盖上':k===2?'揭开最后一颗':'揭开一颗')
 say('step',k===3?'再摇一盅':'揭开一颗')
 say('tips',source.includes('读点')?'读点结果可以手动修正。未知部分的揭开操作将使用模拟值。':tip)
 for(let id of ['peek','shake','reset','shot','step'])$(id).disabled=busy
 $('bars').replaceChildren();
 const line=(i)=>i+' 点　'+hist[i]+' / '+total+'　·　'+fmt(hist[i],total)
 for(let i=3;i<=18;i++){
  let b=document.createElement('button');b.innerHTML='<i style="height:'+Math.max(2,64*hist[i]/max)+'px"></i>'+i;
  b.className=hist[i]===max?'best':'';b.title=line(i);b.setAttribute('aria-label',line(i))
  b.onclick=()=>{all('#bars .picked').forEach(x=>x.classList.remove('picked'));b.classList.add('picked');say('probability',line(i))}
  $('bars').append(b)
 }
 say('probability',k===3?line(sum):f+' 点'+(top.length>1?'各':'')+'占 '+fmt(max,total)+'，点柱形查看明细')
 if(!busy)scene.set(vals,peek)
}
function shake(){
 if(busy)return;busy=true;vals=[0,0,0];secret=vals.map(rand6);source='模拟摇盅';showDice();scene.animate()
 setTimeout(()=>{busy=false;showDice();if(mode!=='dice')updateOther()},1080)
}
function reveal(){
 if(busy)return;
 let ix=vals.indexOf(0);if(ix===-1){vals=[0,0,0];source='原局已盖上';showDice();return}
 vals[ix]=secret[ix];source='模拟开盅';showDice(true)
}
on('shake',shake);on('peek',reveal);on('reset',()=>{vals=[0,0,0];secret=vals.map(rand6);source='未知 · 公平骰子';showDice()})
const tests='REFCSV'.split('|');let pass=tests.filter(row=>{let a=row.split(',').map(Number),res=analyze(a.slice(0,3));return a.slice(3).join(',')===[res.total,res.small,res.big,res.triple,...res.hist.slice(3)].join(',')}).length
say('vscore','软件与数字电路仿真表核对　'+pass+' / 343 组通过。')
showDice()
let media,watch,samples=[],last='',streak=0,count=0;
const cv=$('cap'),ctx=cv.getContext('2d',{willReadFrequently:true}),video=document.querySelector('video')
function cut(){count++;clearInterval(watch);media?.getTracks().forEach(t=>t.stop());media=null;video.srcObject=null;samples=[];last='';streak=0;$('confirm').disabled=true}
function checkFrame(pic,move=false){
 let w=pic.videoWidth||pic.naturalWidth,h=pic.videoHeight||pic.naturalHeight;if(!w||!h)return;
 let s=Math.min(900/w,760/h,1);cv.width=Math.round(w*s);cv.height=Math.round(h*s);ctx.drawImage(pic,0,0,cv.width,cv.height)
 let read=DiceVision.detect(ctx.getImageData(0,0,cv.width,cv.height))
 for(let {x,y,w,h,value} of read){
  ctx.strokeStyle='#8cffba';ctx.lineWidth=3;ctx.strokeRect(x-3,y-3,w+6,h+6);
  ctx.fillStyle='#8cffba';ctx.fillRect(x-3,y-3,25,25);ctx.fillStyle='#04241c';ctx.font='bold 20px Arial';ctx.fillText(value,x+4,y+17)
 }
 let values=read.map(a=>a.value),sig=values.join('、')
 if(sig===last)streak++;else{last=sig;streak=1}
 const valid=values.length&&(!move||streak>=3);samples=valid?values:[]
 $('confirm').disabled=!valid
 say('camstatus',!values.length?'没有清晰骰面。请分开摆放，减少反光。':valid?'读到 '+sig+'。请确认框和数字对应。':'检测到点数，请保持稳定…')
}
function loadPic(url){
 cut();let id=count;let img=new Image();const release=()=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
 img.onload=()=>{if(id===count)checkFrame(img);release()};img.onerror=()=>{release();say('camstatus','图片无法读取，请换一张 JPG 或 PNG。')};img.src=url
}
function example(){loadPic('data:image/png;base64,SAMPLE')}
on('shot',()=>{$('camera').showModal();example()});on('testpic',example)
on('browse',()=>$('file').click());$('file').onchange=()=>{let f=$('file').files[0];if(f)loadPic(URL.createObjectURL(f));$('file').value=''}
on('open',async()=>{
 cut();let id=count;ctx.clearRect(0,0,cv.width,cv.height);say('camstatus','等待相机权限…')
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error();
  let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960}},audio:false})
  if(id!==count||!$('camera').open){stream.getTracks().forEach(t=>t.stop());return}
  media=stream;video.srcObject=stream;await video.play();if(id!==count)return;watch=setInterval(()=>checkFrame(video,true),220)
 }catch{if(id===count){cut();say('camstatus','相机不可用。可选照片，或用本机服务在浏览器中打开。')}}
})
on('confirm',()=>{if(!samples.length)return;vals=[...samples,0,0,0].slice(0,3);secret=vals.map(n=>n||rand6());source='图像读点 · 已确认';showDice();$('camera').close()})
on('leave',()=>$('camera').close());$('camera').onclose=cut;window.addEventListener('pagehide',cut);document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('camera').open)$('camera').close()})
let lines=[],ix=0,play,rest=180,due=0,pause=0,reply='试着输入一条算式。',qactive=false
function parts(s,n=22){return s.split(/\n+/).flatMap(l=>Array.from(l.trim()).join('').match(new RegExp('.{1,'+n+'}','gu'))||[])}
function nextPage(i){ix=(ix+i+lines.length)%lines.length;updateOther()}
function goText(){clearInterval(play);play=0;say('go','自动播放')}
function timeStr(sec){return [Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':')}
function updateOther(){
 if(mode==='dice'||mode in labs)return
 if(mode==='prompt'){hud=['随身提词  /  '+(ix+1)+'  ·  '+lines.length,lines[ix],play?'自动播放中':'点击下一页继续'];say('step','下一页')}
 if(mode==='clock'){hud=['倒计时',timeStr(rest),rest<=0?'时间到':due?'计时中':pause?'已暂停':'准备好后开始'];say('step',$('start').textContent)}
 if(mode==='ask'){hud=[online?'GPT 短答':'本机工具',reply,'灵镜  /  随身问答'];say('step','返回问答')}
 optic()
}
function parseCopy(){goText();lines=parts($('copy').value,24);if(!lines.length)lines=['在编辑区写下第一句话。'];ix=0;updateOther()}
$('copy').oninput=parseCopy;parseCopy()
on('prev',()=>nextPage(-1));on('next',()=>nextPage(1));on('go',()=>{
 if(play){goText()}else{
 if(ix===lines.length-1)ix=0
 play=setInterval(()=>{if(ix===lines.length-1)goText();else ix++;updateOther()},1000*+$('speed').value)
 say('go','暂停')
 }updateOther()
})
$('speed').oninput=()=>{goText();say('tempo',$('speed').value+' 秒');updateOther()}
function resetTime(){
 due=pause=0;rest=Math.floor(Math.min(99,Math.max(0,+$('mins').value)))*60+Math.floor(Math.min(59,Math.max(0,+$('secs').value)))
 say('start','开始');updateOther()
}
$('mins').oninput=$('secs').oninput=resetTime;on('stop',resetTime)
all('[data-time]').forEach(b=>b.onclick=()=>{$('mins').value=Math.floor(b.dataset.time/60);$('secs').value=b.dataset.time%60;resetTime()})
on('start',()=>{if(due){due=0;pause=1;say('start','继续')}else{if(!rest)resetTime();if(!rest)return;due=Date.now()+rest*1000;say('start','暂停')}updateOther()})
setInterval(()=>{if(!due)return;let n=Math.max(0,Math.ceil((due-Date.now())/1000));if(n!==rest){rest=n;if(!rest){due=0;say('start','重新开始')}updateOther()}},160)
let online=false
function qaUI(){
 say('backend',online?'GPT 已接通本机服务。只在提交时发送此处文字，可能产生 API 费用。':'离线模式可以计算、报时和查看规则。开放问答需启动附带的本机服务并配置 API。')
 say('aclue',online?'只发送输入框内的文字，不会发送相机画面。':'本机模式不联网。支持四则运算，按先乘除后加减计算。')
 $('qas').replaceChildren()
 for(let s of online?['一句话介绍增强现实','把“请稍等”翻译成英语']:['现在几点？','三颗骰子最常见几点？','128 × 3 + 20']){
  let b=document.createElement('button');b.textContent=s;b.onclick=()=>{$('question').value=s;if(!online)$('askform').requestSubmit()};$('qas').append(b)
 }
 $('question').placeholder=online?'输入希望镜片回答的问题':'输入算式，例如 128 × 3 + 20';say('send',online?'发送给 GPT':'显示答案')
}
function localAns(q){
 if(/几点|时间|日期/.test(q)&&!/骰|三颗/.test(q))return new Date().toLocaleString('zh-CN',{hour12:false})
 if(/三颗|骰|围骰/.test(q))return '全未知时，10 点和 11 点并列最高，各占 12.5%。'
 let x=q.replace(/[\s=?？]/g,'').replace(/[×xX]/g,'*').replace(/÷/g,'/');if(!/^-?\d+(\.\d+)?([+\-*/]\d+(\.\d+)?)*$/.test(x))return '离线时可输入算式，或点击示例问题。'
 let a=x.match(/^\-?\d+(\.\d+)?|[+\-*/]|\d+(\.\d+)?/g),s=0,z=+a[0];for(let i=1;i<a.length;i+=2){let y=+a[i+1];switch(a[i]){case '+':s+=z;z=y;break;case '-':s+=z;z=-y;break;case '*':z*=y;break;case '/':if(!y)return '除数不能为零';z/=y}}
 return Number.isFinite(s+z)?'结果  '+Number((s+z).toPrecision(12)):'数字超过可计算范围'
}
$('askform').onsubmit=async(e)=>{e.preventDefault();let question=$('question').value.trim();if(!question||qactive)return;
 if(!online){reply=localAns(question);updateOther();return}
 qactive=true;$('send').disabled=true;reply='正在等待回答…';updateOther()
 try{let res=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),signal:AbortSignal.timeout(45000)});let data=await res.json();reply=(data.answer||data.error||'服务没有返回内容').replace(/\s+/g,' ').slice(0,55)}catch{reply='请求失败，请检查本机服务。'}
 qactive=false;$('send').disabled=false;updateOther()
}
qaUI()
if(location.origin==='http://127.0.0.1:18753')fetch('/api/status').then(r=>r.json()).then(d=>{if(d.enabled){online=true;reply='输入一个问题，答案会显示在这里。';qaUI();updateOther();say('connection','GPT 本机服务 · 已配置')}}).catch(()=>{})
let clearPlugin=()=>{}, pluginNext=null;
const labs={pitch:['mountPitch','本机文字初筛。点击镜片摘要，翻页即可查看核对项和追问。'],mahjong:['mountMahjong','练习首局从固定手牌开始，其他牌随机。点选手牌后，再点打出。'],blackjack:['mountBlackjack','单副牌练习。牌局只在本机运行，镜片翻页不会替你出牌。'],diff:['mountDelta','两次拍照尽量保持角度和光线一致。只在本机比对。'],steps:['mountSteps','先留一张拆前的照片，装回去时可以反向逐步核对。'],quote:['mountQuote','数字变化只用来提醒复核。报价请以双方确认的原文为准。'],ear:['mountEar','仅用于日常提示音实验，不能依赖它判断任何安全警报。']}
all('[data-mode]').forEach(b=>b.onclick=()=>{
 if(busy)return;clearPlugin();clearPlugin=()=>{};pluginNext=null;$('lab').replaceChildren();mode=b.dataset.mode;try{history.replaceState(null,'','#'+mode)}catch{}goText();all('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));
 for(let k of ['dice','clock','prompt','ask'])$(k+'view').hidden=mode!==k;
 $('lab').hidden=!labs[mode];$('extra').hidden=mode==='dice'||!!labs[mode];say('feature',b.textContent)
 if(labs[mode]){
   const [fn,hint]=labs[mode];say('tips',hint);let selected=mode
   function preview(a,c,d,next){if(mode!==selected)return;hud=[a||'',c||'',d||''];pluginNext=typeof next==='function'?next:clearPlugin.next||null;optic();say('step',pluginNext?'下一步':'返回操作');$('step').hidden=!pluginNext}
   preview(b.textContent,'等待输入','')
   if(window[fn]){clearPlugin=window[fn]($('lab'),preview)||(()=>{});if(clearPlugin.next){pluginNext=()=>{clearPlugin.next();$('step').hidden=false;pluginNext=clearPlugin.next};$('step').hidden=false;say('step','下一项')}}
   return
 }
 $('step').hidden=false;
 say('tips',mode==='dice'?tip:'点右上角的镜片预览，查看第一视角文字。')
 if(mode==='dice')showDice();else updateOther()
})
on('showlens',()=>{$('lens').showModal()});on('quit',()=>$('lens').close())
on('step',()=>{if(labs[mode]){if(pluginNext)pluginNext();return}if(mode==='ask')$('lens').close();else if(mode==='clock')$('start').click();else if(mode==='prompt')nextPage(1);else if(vals.includes(0))reveal();else shake()})
window.onkeydown=e=>{if(e.code==='Space'&&!['BUTTON','INPUT','TEXTAREA','SUMMARY'].includes(e.target.tagName)&&!$('camera').open){e.preventDefault();if($('lens').open)$('step').click();else if(mode==='dice')shake();else if(mode==='prompt')$('go').click();else if(mode==='clock')$('start').click()}}



function launchTool(){
 const mode=location.hash.slice(1)||'blackjack'
 const match=all('[data-mode]').find(b=>b.dataset.mode===mode)
 if(match || !mode)(match||all('[data-mode]')[0]).click()
}
window.addEventListener('hashchange',launchTool)
launchTool()
