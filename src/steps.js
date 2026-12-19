(function(){
let session=null;
function model(n){
 const v=document.createElement('canvas');v.width=980;v.height=676;const g=v.getContext('2d');
 function grad(x,y,a,b,c){let t=g.createLinearGradient(x,y,a,b);c.forEach((u,i)=>t.addColorStop(i/(c.length-1),u));return t}
 function box(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function disk(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 g.fillStyle=grad(0,0,960,650,['#35524a','#12302e','#132021']);g.fillRect(0,0,980,676);g.strokeStyle='#8ac9b41c';g.lineWidth=1;
 for(let i=0;i<1000;i+=35){g.beginPath();g.moveTo(i,0);g.lineTo(i,680);g.moveTo(0,i);g.lineTo(990,i);g.stroke()}
 g.save();g.translate(490,350);g.rotate(-.16)
 let alu=grad(-300,0,300,0,['#747c77','#ebe9d9','#949688','#d8d7ce','#7b7978','#a8a7a2'])
 g.shadowColor='#0000009c';g.shadowBlur=35;g.shadowOffsetY=22;box(-307,-168,614,336,38,alu);g.shadowBlur=0;g.shadowOffsetY=0;
 box(-297,-149,594,307,34,'#121719');box(-301,-96,602,204,8,'#313638')
 box(-91,-197,187,91,24,alu);box(-299,-166,596,69,24,alu);box(-306,-118,612,24,4,alu)
 for(let i=-278;i<288;i+=5)box(i,-90,3,188,1,'#1c2323')
 box(-263,-199,109,39,7,'#303a37');for(let i=-259;i<-154;i+=6)box(i,-197,2,34,0,'#59615b')
 box(147,-189,79,22,7,'#ded9c6');box(130,-81,115,44,4,'#162021')
 disk(-187,-130,14,'#bc502f');disk(-191,-133,5,'#f8956f')
 disk(184,-60,10,'#90ffd8')
 function ring(r,col){disk(-20,14,r,col)}
 ring(166,'#181916');ring(160,alu);ring(148,'#3a4443')
 if(n===2){ring(127,'#111a1e');ring(94,'#1c2025');box(-74,-24,108,76,5,grad(-50,-20,30,60,['#56455b','#07514c','#2b5357']))}
 if(n<2){
  ring(153,grad(-165,-80,120,30,['#111615','#50514d','#212323','#58534a','#141816']))
  ring(142,'#10171b');ring(135,'#706455');ring(132,'#131b1b');ring(103,'#2a3136');ring(97,'#0d0f11');ring(89,grad(-70,-50,55,75,['#3c6865','#0b191f','#091632','#364d64']))
  ring(50,'#080e16');disk(-54,-29,19,'#6286a2');disk(-58,-33,10,'#ecfff6')
 }
 if(n===0){ring(144,'#272c2d');ring(129,'#44494a');ring(125,'#212627');box(-96,-88,152,58,10,'#454b4d');box(-96,61,152,58,10,'#454b4d');for(let i=0;i<3;i++){box(-84,-76+i*10,128,3,1,'#292d30');box(-84,76+i*10,128,3,1,'#292d30')}}
 g.restore();return v.toDataURL('image/jpeg',.92)
}
function demo(){return {data:['镜头盖','镜头组件','机身'].map((name,j)=>({name,bin:['前袋','左侧软格','右侧大格'][j],qty:1,pic:model(j),point:[[.48,.54],[.48,.57],[.75,.45]][j]})),reverse:false,index:0,demo:true}}
window.mountSteps=(root,hud)=>{
 root.innerHTML='<div class="page stepsUI"><div class="stage"><div id="previewPic"><img id="stepPhoto" alt="拆前状态"><i id="pin"></i></div><div id="stepBanner"></div></div><aside><div class="heading"><h2>装回去</h2><button class="link" id="stepExample">示例</button></div><p id="stepHelp"></p><div id="stepRows"></div><div id="stepForm"><div class="row"><button id="stepLoad">选照片</button><button id="stepTake">拍一张</button></div><input id="stepFile" hidden type="file" accept="image/*"><input id="stepName" placeholder="部件名，例如镜头盖" maxlength="24"><div class="row"><input id="stepBin" placeholder="收在什么位置" maxlength="22"><input id="stepQty" type="number" value="1" min="1" max="999" aria-label="数量"></div><button id="stepAdd">记下这一步</button></div><div class="row"><button id="stepNew"></button><button class="primary" id="stepGo"></button></div><button id="stepCompare" hidden style="width:100%;color:#9af2c4"></button><div class="row small"><button id="stepExport">导出记录</button><button id="stepImport">读取记录</button><input type="file" accept=".json" hidden id="stepJson"></div><small id="stepMsg"></small></aside></div>'
 const el=id=>root.querySelector('#step'+id),msg=t=>el('Msg').textContent=t
 let state=session||demo(),active=true,draft=null;const image=el('Photo'),pin=root.querySelector('#pin'),stage=root.querySelector('#previewPic')
 function photo(pic,point){
  image.hidden=!pic;if(pic)image.src=pic;pin.hidden=!point;if(point){pin.style.left=point[0]*100+'%';pin.style.top=point[1]*100+'%'}
 }
 function update(){
  if(!active)return;session=state;
  let {data,reverse,index}=state,n=data.length,k=reverse?n-1-index:index,cur=data[k],done=reverse&&index===n;
  el('Help').textContent=reverse?'只按记录倒序提示，请人工核对部件和位置。':state.demo?'相机套件示例。按取下的顺序记，按相反的顺序放回。':'取下前先拍一张，点照片标位置，记下放在哪。最多 16 步。';
  el('Form').hidden=reverse||state.demo;el('Rows').replaceChildren()
  data.forEach((item,i)=>{
   let b=document.createElement('button');b.textContent=(reverse&&i>k?'✓ ':String(i+1).padStart(2,'0')+'　')+item.name+' × '+item.qty+'　/　'+item.bin;b.disabled=reverse;b.className=i===k?'cur':''
   b.onclick=()=>{draft=null;state.index=i;update()};el('Rows').append(b)
  })
  el('Compare').hidden=!(done&&data[0].pic)
  el('Compare').textContent=state.demo?'对照拆前照片 · 模拟漏装镜头盖':'用拆前照片做最终复核'
  el('Compare').onclick=()=>{
   const first=data[0]
   window.lensBaseline={src:first.pic,point:first.point,name:first.name,after:state.demo?data[1].pic:null}
   document.querySelector('[data-mode="diff"]').click()
  }
  el('New').textContent=reverse?(index?'上一步':'回到记录'):'新建记录'
  el('Go').textContent=reverse?(done?'回到记录':'已放回，下一步'):'倒序放回';el('Go').disabled=!n
  el('Export').disabled=!n;el('Example').hidden=state.demo
  let main='',desc=''
  if(done){main='已逐项确认 '+n+' 步';desc='最后核对整体外观与数量。';photo(data[0].pic,data[0].point)}
  else if(cur){main=(reverse?'放回 ':'')+cur.name+' × '+cur.qty;desc=(reverse?'从「'+cur.bin+'」取出':'收在「'+cur.bin+'」');photo(cur.pic,cur.point)}
  else{main='先记下第一件物品';desc='可加照片和标记';photo(null,null)}
  const title=reverse?'复原 '+Math.min(index+1,n)+' / '+n:'已记录 '+n+' 步'
  el('Banner').replaceChildren();for(let [tag,s] of [['small',title],['h2',main],['div',desc]]){let e=document.createElement(tag);e.textContent=s;el('Banner').append(e)}
  hud(title,main,desc)
  msg('记录仅留在本页内存。关闭前可导出，文件含照片，请妥善保管。')
 }
 function replace(){return state.demo||!state.data.length||confirm('替换当前记录？未导出的内容将丢失。')}
 el('Example').onclick=()=>{if(replace()){state=demo();draft=null;update()}}
 el('New').onclick=()=>{if(state.reverse){if(state.index>0)state.index--;else state.reverse=false}else{if(!replace())return;state={data:[],reverse:false,index:0,demo:false}}draft=null;update()}
 el('Go').onclick=()=>{if(!state.reverse){state.reverse=true;state.index=0}
 else if(state.index===state.data.length){state.reverse=false;state.index=0}else state.index++;draft=null;update()}
 el('Load').onclick=()=>{el('File').removeAttribute('capture');el('File').click()}
 el('Take').onclick=()=>{el('File').setAttribute('capture','environment');el('File').click()}
 el('File').onchange=async()=>{
  let file=el('File').files[0];if(!file)return;el('File').value=''
  let img=new Image(),url=URL.createObjectURL(file);img.src=url
  try{await img.decode();let can=document.createElement('canvas'),f=Math.min(1,960/Math.max(img.width,img.height));can.width=Math.round(img.width*f);can.height=Math.round(img.height*f);can.getContext('2d').drawImage(img,0,0,can.width,can.height);draft={pic:can.toDataURL('image/jpeg',.79),point:null};photo(draft.pic,null);msg('点照片上的原位置标记，再填写部件。')}catch{msg('暂时无法读取，请换一张照片。')}finally{URL.revokeObjectURL(url)}
 }
 image.onclick=e=>{if(!draft)return;let r=image.getBoundingClientRect();draft.point=[(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height];photo(draft.pic,draft.point)}
 el('Add').onclick=()=>{
  let name=el('Name').value.trim(),qty=+el('Qty').value
  if(!name||qty<1||qty>999||!Number.isInteger(qty))return msg('请填部件名和 1–999 的整数数量。')
  if(state.data.length>=16)return msg('已达 16 步，请导出后再建一组。')
  state.index=state.data.push({name,qty,bin:el('Bin').value.trim()||'位置未记',pic:draft?.pic,point:draft?.point})-1
  draft=null;el('Name').value='';el('Qty').value=1;el('Bin').value='';update()
 }
 el('Export').onclick=()=>{let a=document.createElement('a');a.download='灵镜复原记录.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(state.data)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 el('Import').onclick=()=>el('Json').click()
 el('Json').onchange=async()=>{
  let f=el('Json').files[0];el('Json').value='';if(!f||!replace())return
  try{if(f.size>18000000)throw 0;let d=JSON.parse(await f.text());if(!Array.isArray(d)||!d.length||d.length>16||!d.every(t=>typeof t.name==='string'&&t.name.length<=24&&typeof t.bin==='string'&&t.bin.length<=22&&Number.isInteger(t.qty)&&t.qty>0&&t.qty<1000&&(!t.pic||/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(t.pic))&&(!t.point||Array.isArray(t.point)&&t.point.length===2&&t.point.every(q=>Number.isFinite(q)&&q>=0&&q<=1))))throw 0;
  state={data:d,index:0,reverse:false,demo:false};draft=null;update()
  }catch{msg('记录无效或文件过大。')}
 }
 update();return ()=>{active=false}
}
})();
