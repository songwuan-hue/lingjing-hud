// Text-only scenario by default. Audio input requires the optional loopback ASR service.
(function(){
const old=window.mountPitch;
if(!old)return;
const story=/*TIMELINE*/[];
const get=(id)=>document.getElementById(id);
window.mountPitch=function(container,hud){
  const cleanup=old(container,hud);
  const controls=get("pitchActions"),field=get("pitchText");
  let run=0,ac=null,mic=null,processor=null,source=null,stopFn=null,timer,playing=null,ab;
  const bar=document.createElement('div');
  bar.className='lp-row';bar.style.marginTop='10px';
  const note=document.createElement('p');note.role='status';
  controls.after(bar,note);
  const token=document.querySelector('meta[name="lj-voice"]')?.content;
  const button=(title,id,fn)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=title;b.onclick=fn;bar.append(b);return b};
  let recorded=''
  const label=s=>note.textContent=s;
  const reset=()=>{
    ++run;clearInterval(timer);playing=null;stopFn=null;
    if(ab)ab.abort();ab=null;
    processor?.disconnect();source?.disconnect();processor=source=null;
    mic?.getTracks().forEach(t=>t.stop());mic=null;
    if(ac&&ac.state!=='closed')ac.close().catch(()=>{});ac=null;
    demo.textContent="逐句演示";if(talk)talk.textContent="开始收音";
    cancel.hidden=true;
  };
  const showText=txt=>{
    field.value=txt;field.dispatchEvent(new Event('input',{bubbles:true}));field.scrollTop=field.scrollHeight;
  };
  const editable=()=>!field.value.trim()||field.value===window.LensPitch.demo||field.value===window.LensPitch.good||field.value===recorded;
  const start=()=>{
    reset();
    if(!editable()&&!window.confirm('本次操作会替换当前路演稿，是否继续？'))return 0;
    cancel.hidden=false;return run;
  };
  const append=lines=>{
    const value=lines.map(x=>x[2]+(/[。？?！]$/.test(x[2])?'':/几家|多少/.test(x[2])?'？':'。')).join('\n');
    if(value.length>16000)throw new Error('too long');
    recorded=value;showText(value);
  };
  const demo=button('逐句演示','pitchListen',()=>{
    if(playing){reset();label('已停止演示。');return;}
    const k=start();if(!k)return;
    playing=true;demo.textContent='停止演示';
    label('虚构路演 · 按时间逐句显示示例文字。');
    let last=-1;
    const began=performance.now();
    function update(){
      if(run!==k)return;
      const list=story.filter(x=>x[0]<=(performance.now()-began)/1000+.05);
      if(last===list.length)return;
      last=list.length;append(list);
      if(last===story.length){reset();label('文字演示结束。可以修改数字，查看初筛结果的变化。');}
    }
    timer=setInterval(update,80);update();
  });
  demo.style.color='#9af2c4';demo.style.borderColor='#4c8a70';
  const send=async(buf,k)=>{
    if(k!==run)return [];
    const r=await fetch('/listen',{method:'POST',body:buf,headers:{'Content-Type':'application/octet-stream','X-Lingjing':token},signal:ab.signal});
    if(!r.ok)throw new Error('local ASR');
    return await r.json();
  };
  const fail=(k,msg)=>{if(k===run){reset();label(msg)}};
  let talk=null;
  if(token){
    const input=document.createElement('input');input.type='file';input.accept="audio/*,.m4a,.wav,.mp3";input.hidden=true;bar.append(input);
    button('导入录音','pitchFile',()=>input.click());
    input.onchange=async()=>{
      const f=input.files[0];input.value='';if(!f)return;
      if(f.size>32*1024*1024){label('请选择小于 32 MB 的录音。');return}
      const k=start();if(!k)return;
      ab=new AbortController();
      try{
        label('正在本机转写…');
        const ctx=ac=new AudioContext({sampleRate:16000});
        const decoded=await ctx.decodeAudioData(await f.arrayBuffer());
        if(k!==run)return;
        if(decoded.duration>120||decoded.sampleRate!==16000){fail(k,'请选择不超过两分钟的录音。');return;}
        const chan=[...Array(decoded.numberOfChannels)].map((_,j)=>decoded.getChannelData(j));
        const pcm=new Int16Array(decoded.length);
        for(let i=0;i<pcm.length;i++){
          let sample=0;for(const x of chan)sample+=x[i];
          pcm[i]=Math.max(-32768,Math.min(32767,Math.round(sample*32768/chan.length)));
        }
        const l=await send(pcm,k);if(k!==run)return;
        if(l.length)append(l);
        fail(k,l.length?'录音转写完成，请复核同音字和数字。':'没有辨识出有效语句，原文字已保留。');
      }catch(e){fail(k,'录音无法解析，请检查格式和本机语音服务。')}
    };
    talk=button('开始收音','pitchMic',async()=>{
      if(stopFn){stopFn();return;}
      if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode){label('请使用支持麦克风和 AudioWorklet 的 Edge 或 Chrome。');return}
      const k=start();if(!k)return;
      ab=new AbortController();
      try{
        label('仅在获得在场人同意后收音。请在浏览器中允许本次访问。');
        const ctx=ac=new AudioContext({sampleRate:16000});
        await ctx.resume();
        if(k!==run)return;
        if(ctx.sampleRate!==16000)throw Error('sample rate');
        const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
        if(k!==run||document.hidden){stream.getTracks().forEach(t=>t.stop());return;}
        mic=stream;
        const src="class V extends AudioWorkletProcessor{process(i){const a=i[0]?.[0];if(a)this.port.postMessage(a.slice());return true}}registerProcessor('voice',V)";
        const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
        try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
        if(k!==run)return;
        const results=[];let list=[],samples=0,pause=0,total=0,active=false,busy=Promise.resolve(),finished=false;
        const flush=()=>{
          if(k!==run)return;
          const blocks=list;const count=samples;
          samples=pause=0;active=false;list=[];
          if(!blocks.length||count<2400)return;
          busy=busy.then(async()=>{
            if(k!==run)return;
            const pcm=new Int16Array(count);let n=0;
            for(const block of blocks)for(const s of block)pcm[n++]=Math.max(-32768,Math.min(32767,Math.round(s*32768)));
            const lines=await send(pcm,k);if(k!==run||!lines.length)return;
            results.push(...lines);append(results);
          }).catch(()=>fail(k,'转写中断，请检查本机语音服务和长度。'));
        };
        const end=()=>{
          if(finished||k!==run)return;
          finished=true;label('已关闭麦克风，等待最后一句…');
          stream.getTracks().forEach(t=>t.stop());processor?.disconnect();source?.disconnect();flush();
          busy.then(()=>fail(k,results.length?'已结束收音。请核实数字与原意。':'没有听清，请重试。'));
        };
        stopFn=end;talk.textContent='结束收音';talk.style.color='#ffc899';
        source=ctx.createMediaStreamSource(stream);
        const node=processor=new AudioWorkletNode(ctx,'voice');
        node.port.onmessage=({data})=>{
          if(k!==run||finished)return;
          let v=0;for(const s of data)v+=s*s;
          total+=data.length;samples+=data.length;list.push(data);
          if(v/data.length>.000061){active=true;pause=0}else pause+=data.length;
          if(active&&(pause>=6400||samples>=240000))flush();
          if(!active&&samples>4000)samples-=list.shift().length;
          if(total>=1920000)end();
        };
        source.connect(node);node.connect(ctx.destination);
        stream.getAudioTracks()[0].onended=end;
        label('收音中 · 按停顿在本机逐句分析，最长 2 分钟。');
        timer=setInterval(()=>label('收音中 · '+Math.floor(total/16000)+' 秒 · 停顿时自动分析'),1000);
      }catch(e){fail(k,'未能开启麦克风。也可以选择导入录音。')}
    });
    label('中文离线识别 · 麦克风默认关闭。只处理已获同意的录音。');
  } else label('可逐句演示虚构的路演文字。导入录音和收音需启动本地语音版。');
  const cancel=button('取消','pitchCancel',()=>{reset();label('已取消。')});cancel.hidden=true;
  const sty=document.createElement('style');sty.textContent='.ljp button[hidden]{display:none!important}';bar.append(sty);
  for(const id of ['pitchDemo','pitchGood','pitchClear'])get(id)?.addEventListener('click',()=>{reset();label('可随时查看示例路演。')});
  field.addEventListener('beforeinput',()=>{if(!cancel.hidden){reset();label('已转为手动编辑。')}});
  function hide(){if(document.hidden&&(mic||ac||playing)){reset();label('已离开当前页面，演示和录音已停止。')}}
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('pagehide',reset);
  const close=()=>{reset();window.removeEventListener('pagehide',reset);document.removeEventListener('visibilitychange',hide);cleanup()};
  close.next=cleanup.next;close.prev=cleanup.prev;return close;
};
})();
