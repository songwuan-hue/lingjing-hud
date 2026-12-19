(() => {
'use strict';
// Local-only audio fingerprints. Each 40 ms slice is reduced to an RMS
// envelope and a unit vector over logarithmic FFT bands (200..4800 Hz).
const STEP=.04, N=512, RATE=12000, NB=34, GATE=.002, LIMIT=.79;
function features(samples){
 const re=new Float32Array(N), im=new Float32Array(N), band=new Float32Array(NB);
 let power=0;
 for(let i=0;i<480;i++){
  const a=samples[i]; power+=a*a;
  re[i]=a*(.5-.5*Math.cos(2*Math.PI*i/479));
 }
 const amp=Math.sqrt(power/480);
 if (amp<GATE) return {amp:0,band};
 for(let i=1,j=0;i<N;i++){
  let n=N>>1;for(;j&n;n>>=1)j^=n;j^=n;
  if(i<j){let a=re[i];re[i]=re[j];re[j]=a}
 }
 for(let width=2;width<=N;width*=2){
  for(let k=0;k<width/2;k++){
   const u=Math.cos(-2*Math.PI*k/width),v=Math.sin(-2*Math.PI*k/width);
   for(let j=k;j<N;j+=width){
    const t=j+width/2, x=u*re[t]-v*im[t], y=u*im[t]+v*re[t];
    re[t]=re[j]-x;im[t]=im[j]-y;re[j]+=x;im[j]+=y;
   }
  }
 }
 let e=0;
 for(let i=9;i<=204;i++){
  let pos=Math.log(i*RATE/N/200)*10, j=Math.floor(pos);
  const val=Math.hypot(re[i],im[i]);
  band[j]+=val*(j+1-pos);band[j+1]+=val*(pos-j);e+=val;
 }
 const norm=Math.hypot(...band);
 if(norm<1e-6 || e<.03) return {amp:0,band};
 for(let i=0;i<NB;i++) band[i]/=norm;
 return {amp,band};
}
function trim(data) {
 let top=0;for(const x of data)top=Math.max(top,x.amp);
 const gate=Math.max(GATE,top*.16);
 let a=data.findIndex(x=>x.amp>=gate),b=data.length;
 while(b&&data[b-1].amp<gate)b--;
 if(a<0 || b-a<2 || top<.004)return [];
 return data.slice(a,b).map(x=>x.amp<gate?{amp:0,band:x.band}:x);
}
function match(template,data){
 if(!template.length)return 0;
 let best=0, m=template.length;
 // Tolerate minor onset jitter and differences in pulse spacing.
 for(let n of new Set([m,Math.round(.94*m),Math.round(1.06*m)])){
  for(let stop=data.length;stop>=Math.max(n,data.length-3);stop--){
   let aa=0,bb=0,ab=0;
   for(let i=0;i<m;i++){
    let a=template[i],b=data[stop-n+Math.floor((i+.5)*n/m)];
    aa+=a.amp;bb+=b.amp;
    if(!a.amp||!b.amp)continue;
    let dot=0;for(let j=0;j<NB;j++)dot+=a.band[j]*b.band[j];
    ab+=Math.sqrt(a.amp*b.amp)*dot;
   }
   best=Math.max(best,ab/Math.sqrt(aa*bb||1));
  }
 }
 return Math.min(1,best);
}
function tone(mode) {
 const pcm=new Float32Array(18000);
 const pulses=mode===2?[[.14,410,.42],[.73,645,.20],[1.02,530,.21]]:
   mode===1?[[.19,1005,.21],[.81,1018,.19]]:[[.16,990,.2],[.76,990,.2]];
 for(const [start,hz,width] of pulses){
  for(let i=0;i<width*RATE;i++){
   let t=i/RATE,u=2*Math.PI*hz*t;
   pcm[i+Math.round(start*RATE)]+=(mode===1?.089:.12)*Math.min(1,85*t,38*(width-t))*
    (.82*Math.sin(u)+.16*Math.sin(2*u))*(1-.25*t/width);
  }
 }
 return pcm;
}
function slice(data){
 let list=[];for(let i=0;i+480<=data.length;i+=480)list.push(features(data.subarray(i,i+480)));
 return list;
}
window.mountEar=function(container,hud){
 container.innerHTML='<style>'+
 '.earbox{grid-column:1/-1;align-self:start;display:grid;grid-template-columns:minmax(0,1.6fr) minmax(310px,1fr);gap:18px;max-width:100%;min-width:0}' +
 '.earbox .earpanel{background:#191e1f;border:1px solid #323939;border-radius:22px;min-width:0;padding:clamp(18px,2.3vw,32px)}'+
 '.earbox button{padding:11px 12px;font-size:14px;white-space:normal}.earbox .earhead,.earbox .earbtns{display:flex;align-items:center;gap:10px;justify-content:space-between}.earbox .earbtns{margin:12px 0}.earbox .earbtns>*{flex:1}'+
 '.earbox .earstate{font-size:13px;color:#9af2c4;white-space:nowrap}.earbox .earstate:before{content:"";display:inline-block;margin-right:7px;border-radius:50%;width:7px;height:7px;background:currentColor}'+
 '.earbox .earscope{background:radial-gradient(ellipse at 50% 80%,#122b27,#0b1314);padding:19px;border:1px solid #32403f;border-radius:15px;margin:18px 0}.earbox .earscope canvas{width:100%;height:80px;display:block;margin:5px 0 8px}.earbox .earscope b,.earbox .earscore{color:#adf8cc}.earbox .earscore{font-size:20px;font-weight:700;line-height:1.35}'+
 '.earbox input{margin:9px 0 15px}.earbox .earwide{width:100%}.earbox .earlabel{font-size:13px;color:#acb6b5}.earbox .earlabel em{color:#ebcf99;font-style:normal}.earbox [data-e=hint]{min-height:42px;margin-bottom:0}'+
 '.earbox .eardiv{margin:20px 0;height:1px;background:#313a3a}@media(max-width:800px){.earbox{grid-template-columns:minmax(0,1fr);gap:12px}.earbox .earscope canvas{height:56px}.earbox .earpanel{padding:18px}.earbox h2{font-size:21px}}'+
 '</style><div class="earbox"><section class="earpanel">'+
 '<div class="earhead"><h2>声音便签</h2><span class="earstate" data-e="state">麦克风已关</span></div>'+
 '<p>让眼镜记住一种短提示音。再次听见时，镜片就会亮出你写的便签。</p>'+
 '<div class="earscope"><div class="earhead"><b data-e="name">示例 · 咖啡机两声</b><small data-e="dur"></small></div>'+
 '<canvas data-e="tpl" width="1000" height="140" aria-label="提示音样本的音量变化"></canvas>'+
 '<div class="earhead"><small data-e="live">等待比对</small><b data-e="score">相似度 —</b></div>'+
 '<canvas data-e="signal" width="1000" height="140" aria-label="待匹配提示音的音量变化"></canvas></div>'+
 '<div class="earscore" role="status" data-e="result">先听一组模拟声音</div>'+
 '<p data-e="hint">试试相似的两声和不同的三声。设备会轻声播放，麦克风保持关闭。</p></section>'+
 '<section class="earpanel"><h3>镜片显示</h3><input data-e="note" maxlength="22" aria-label="声音便签文字" value="咖啡好了，记得取杯" placeholder="输入便签文字，最多 22 字">'+
 '<h3>免麦克风体验</h3><div class="earbtns"><button data-e="same" class="primary">测试相似音</button><button data-e="other">测试不同音</button></div>'+
 '<button data-e="demo" class="earwide">加载并试听两声样本</button>'+
 '<div class="eardiv"></div><h3>教会眼镜一种声音</h3><p>准备好提示音，开始录制后响一次。录完自动关麦，再单独开启监听。</p>'+
 '<div class="earbtns"><button data-e="rec">录样本 · 3 秒</button><button class="primary" data-e="listen">开启监听</button></div>'+
 '<button class="earwide" data-e="stop" hidden>停止并关闭麦克风</button>'+
 '<div class="earlabel">仅在本机内存比对，切换页面即清除。相似度是算法分数，噪声可能造成误判。<em>不能用作报警器或危险警示。</em></div></section></div>';
 const q=k=>container.querySelector('[data-e="'+k+'"]'),txt=(k,s)=>{q(k).textContent=s};
 let active=true,version=0,context=null,source=null,stream=null,micNode=null,processor=null,mute=null,timer=0,watchdog=0;
 let template=trim(slice(tone(0))), demo=true;
 const show=(a,b,c='')=>{if(!active)return;txt('result',a);txt('hint',b);hud('声音便签',a,c||b)};
 const note=()=>q('note').value.trim()||'听到提示音了';
 function draw(tag,frames,green=false){
  const canvas=q(tag),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  let peak=Math.max(.012,...frames.map(f=>f.amp));
  for(let i=0;i<96;i++){
   const f=frames[Math.floor(i*frames.length/96)],v=f?Math.sqrt(f.amp/peak):0;
   let height=4+(h-11)*v, x=w*(i+.5)/96;
   ctx.strokeStyle=v?(green?'#9af2c4':'#a3c6e3'):'#36534d';ctx.lineWidth=5;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,(h-height)*.5);ctx.lineTo(x,(h+height)*.5);ctx.stroke();
  }
 }
 function paint(){
  txt('name',demo?'示例 · 咖啡机两声':'我的提示音');txt('dur',(STEP*template.length).toFixed(2)+' 秒');
  draw('tpl',template,true);draw('signal',[]);txt('live','等待比对');txt('score','相似度 —');
 }
 function controls(on){
  for(const id of ['same','other','rec','listen','demo'])q(id).disabled=on||(!demo&&['same','other'].includes(id));
  q('stop').hidden=!on;
 }
 function reset(){
  ++version;clearTimeout(timer);clearTimeout(watchdog);
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  if(source){try{source.stop()}catch(e){}source=null}
  if(processor)processor.onaudioprocess=null;
  for(const node of [micNode,processor,mute])if(node)node.disconnect();
  processor=micNode=mute=null;
  if(context){context.close().catch(()=>{});context=null}
  if(active){controls(false);txt('state','麦克风已关')}
 }
 const audio=()=>{
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)throw new Error('audio');
  context=new C();context.resume().catch(()=>{});return context
 };
 function score(n){txt('score','相似度 '+Math.round(n*100)+'%')}
 function demoSound(id){
  reset(); const v=version, pcm=tone(id), data=trim(slice(pcm));
  let audible=true;
  try {
   const ac=audio(), b=ac.createBuffer(1,pcm.length,RATE);
   b.getChannelData(0).set(pcm);source=ac.createBufferSource();source.buffer=b;source.connect(ac.destination);source.start();
  }catch(e){audible=false}
  if(!id){demo=true;template=data;paint();controls(false);show('两声样本已加载','可测试相似音或不同音，也可开启麦克风监听。','本地模拟 · 未开麦')}
  else{
   const value=match(template,data), ok=value>=LIMIT;
   draw('signal',data,ok);score(value);txt('live','合成测试音');
   show(ok?note():'未匹配',ok?'与两声样本相似，已显示便签。':'音调或节奏不同，未触发便签。','合成测试 · 相似度 '+Math.round(value*100)+'%');
  }
  if(!audible)txt('hint','音频无法播放，已在本机完成静默比对。');
  timer=setTimeout(()=>{if(v===version)reset()},1650);
 }

 function stop(){reset();show('麦克风已关','样本仍可使用，切换页面会清除。','未在监听')}
 async function capture(learn){
  reset();const v=version;controls(true);txt('state','等待授权');txt('score','相似度 —');
  txt('live',learn?'准备录制':'准备监听');draw('signal',[]);
  show('请允许使用麦克风','只在本机分析声音。可随时停止。','等待授权');
  try{
   if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('unavailable');
   const ac=audio(),s=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(!active||version!==v){s.getTracks().forEach(t=>t.stop());return}
   stream=s;
   s.getAudioTracks().forEach(t=>t.onended=()=>{if(v===version)stop()});
   micNode=ac.createMediaStreamSource(s);
   processor=ac.createScriptProcessor(1024,1,1);
   mute=ac.createGain();mute.gain.value=0;
   const frames=[],buf=new Float32Array(480);
   let p=0,at=0,acc=0,n=0,j=0,hits=0,next=0,best=0;
   const rate=ac.sampleRate;
   txt('state',learn?'正在录制':'监听中');txt('live','本机麦克风');
   show(learn?'现在播放一次提示音':'正在监听',learn?'录满 3 秒自动关闭麦克风。':'重复一次刚才的提示音，观察便签是否出现。','麦克风已开');
   watchdog=setTimeout(()=>{if(version===v&&j<2){reset();show('未收到声音数据','请检查设备或换浏览器。','麦克风已关')}},4200);
   function frame(){
    frames.push(features(buf));j++;
    if(learn){
      if(j%3===0){draw('signal',frames);txt('live','录制剩余 '+Math.max(0,3-j*STEP).toFixed(1)+' 秒')}
      if(j>=75){
       const learned=trim(frames);reset();
       if(!learned.length){paint();show('没听清，保留原样本','请靠近声源，重新录制短促清晰的提示音。','麦克风已关')}
       else{demo=false;template=learned;paint();controls(false);show('已记住提示音','核对便签文字，再开启监听。选择加载示例会覆盖录音。','麦克风已关')}
      }
      return;
    }
    if(frames.length>Math.ceil(template.length*1.07)+4)frames.shift();
    const val=match(template,frames);
    best=Math.max(best*.95,val);
    if(j%3===0&&j>=next){draw('signal',frames,val>=LIMIT);score(best)}
    if(j>=next && val>=LIMIT){
     next=j+55;hits++;draw('signal',frames,true);score(val);
     show(note(),'已匹配 '+hits+' 次，上次相似度 '+Math.round(val*100)+'%。监听仍在继续，结束时请关麦。','已匹配 '+hits+' 次 · 监听中')
    }
   }
   processor.onaudioprocess=e=>{
    if(v!==version)return;
    const data=e.inputBuffer.getChannelData(0);
    for(let k=0;k<data.length;k++){
     acc+=data[k];n++;at+=RATE;
     if(at>=rate){
      at-=rate;buf[p++]=acc/n;n=0;acc=0;
      if(p===480){p=0;frame();if(v!==version)return}
     }
    }
   };
   micNode.connect(processor);processor.connect(mute);mute.connect(ac.destination);
   if(learn)timer=setTimeout(()=>{if(v===version){reset();show('录制已停止','未获取完整录音，请重新打开麦克风。','麦克风已关')}},4650);
  }catch(e){
   if(!active||v!==version)return;
   reset();show('麦克风未开启','请检查浏览器权限，或使用电脑本机服务打开页面。也可直接测试合成提示音。','仍可体验合成音');
  }
 }
 q('demo').onclick=()=>demoSound(0);q('same').onclick=()=>demoSound(1);q('other').onclick=()=>demoSound(2);
 q('rec').onclick=()=>capture(true);q('listen').onclick=()=>capture(false);q('stop').onclick=stop;
 function hide(){if(document.hidden&&active&&(context||stream))stop()}
 function close(){if(!active)return;active=false;reset();template=[];document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',close);container.replaceChildren()}
 document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',close);
 paint();controls(false);hud('声音便签','等待提示音','合成样本已就绪 · 麦克风已关');
 return close
};
})();
