// 装回去，沿用桌面版 steps.js 的手录与反向索引逻辑。照片不进入 G2 插件。
export function sequence(el,hud){
 function example(){
  return {data:['镜头盖','镜头组件','机身'].map((name,j)=>({name,bin:['前袋','左侧软格','右侧大格'][j],qty:1})),reverse:false,index:0,demo:true};
 }
 let state=example(),pending=null;
 function update(){
   const {data,reverse,index,demo}=state,n=data.length,k=reverse?n-1-index:index,cur=data[k],done=reverse&&index===n;
   el('help').textContent=reverse?'物品放回后，请在手机确认。按倒序提示，请人工核对部件和位置。':
     demo?'相机套件示例。按取下的顺序记，反过来逐步放回。':'手动记录名称、数量和位置。最多 16 步。';
   el('record').hidden=reverse||demo;
   el('rows').replaceChildren();el('confirm').hidden=true;pending=null;
   data.forEach((item,i)=>{
     const b=document.createElement('button');
     b.textContent=(reverse&&i>k?'✓ ':String(i+1).padStart(2,'0')+'  ')+item.name+' × '+item.qty+'  /  '+item.bin;
     b.disabled=reverse;b.setAttribute('aria-pressed',String(i===k));
     b.onclick=()=>{state.index=i;update();};el('rows').append(b);
   });
   el('fresh').textContent=reverse?(index?'上一步':'回到记录'):'新建记录';
   el('reverse').textContent=reverse?(done?'回到记录':'已放回，下一步'):'倒序放回';
   el('reverse').disabled=!n;el('example').hidden=demo;
   el('msg').textContent=done?'请再次核对全部位置和数量。':cur?cur.name+' × '+cur.qty+'  /  '+cur.bin:'请先记下第一件物品。';
   if(done)hud('复原完成','已逐项确认 '+n+' 步','再次核对位置和数量');
   else if(cur)hud(reverse?'复原 '+(index+1)+' / '+n:'记录 '+(k+1)+' / '+n,(reverse?'放回 ':'')+cur.name+' × '+cur.qty,(reverse?'从这里取出  ':'收在  ')+cur.bin);
   else hud('装回去','请在手机手动记录','输入物品、数量与位置');
 }
 function replace(next){
   if(!state.demo&&state.data.length){pending=next;el('confirm').hidden=false;return;}
   reset(next);
 }
 function reset(next){
   state=next;el('part').value='';el('qty').value=1;el('bin').value='';update();
 }
 el('yes').onclick=()=>{if(pending)reset(pending);};
 el('no').onclick=()=>{pending=null;el('confirm').hidden=true;};
 el('example').onclick=()=>replace(example());
 el('fresh').onclick=()=>{if(!state.reverse)return replace({data:[],index:0,reverse:false,demo:false});
   if(state.index>0)state.index--;else state.reverse=false;update();};
 el('reverse').onclick=()=>{
   if(!state.data.length)return;
   if(!state.reverse){state.reverse=true;state.index=0;}
   else if(state.index===state.data.length){state.reverse=false;state.index=0;}
   else state.index++;
   update();
 };
 el('add').onclick=()=>{
   const name=el('part').value.trim(),qty=+el('qty').value;
   if(!name||qty<1||qty>999||!Number.isInteger(qty)){el('msg').textContent='请填部件名与 1 至 999 的整数数量。';return;}
   if(state.data.length>=16){el('msg').textContent='已达 16 步。';return;}
   state.index=state.data.push({name,qty,bin:el('bin').value.trim()||'位置未记'})-1;
   el('part').value='';el('qty').value=1;el('bin').value='';update();
 };
 update();
 return ()=>{if(!state.reverse&&state.data.length)state.index=(state.index+1)%state.data.length;update();};
}