(function(){
'use strict';
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function still(later){
 const pic=canvas(1200,900),c=pic.getContext('2d');
 c.scale(2,2);
 const grad=(a,b,d,e,...colors)=>{const g=c.createLinearGradient(a,b,d,e);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const bg=c.createRadialGradient(229,125,30,292,216,412);bg.addColorStop(0,'#396359');bg.addColorStop(1,'#0a2827');c.fillStyle=bg;c.fillRect(0,0,600,450);
 let rnd=13;function noise(){rnd=(rnd*16807)%2147483647;return rnd/2147483647}
 const data=c.getImageData(0,0,pic.width,pic.height);
 for(let i=0;i<data.data.length;i+=4){const g=(noise()+noise()-1)*12;for(let j=0;j<3;j++)data.data[i+j]+=g}
 c.putImageData(data,0,0);
 if(later)c.translate(6,-4);
 const loc=(x,y,a,f)=>{c.save();c.translate(x,y);c.rotate(a);f();c.restore()};
 function shade(n=0){c.shadowColor='rgba(0,7,8,.55)';c.shadowBlur=n*2;c.shadowOffsetX=n*.4;c.shadowOffsetY=n*1.35}
 function paint(bg,bd,w=1){if(bg){c.fillStyle=bg;c.fill()}if(bd){c.strokeStyle=bd;c.lineWidth=w;c.stroke()}}
 function box(x,y,w,h,r,fill,line,lw){c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,line,lw)}
 function circle(x,y,r,fill,line,w){c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(fill,line,w)}
 function cut(pts,col,w){c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));paint(null,col,w)}
 const dark='#101719',cream='#fcf9ee',light='#e3e6dc',gold='#ddaf68';
 const steel=(p,q)=>grad(p,p,q,q,'#71817e','#e5e7df','#989f98','#eff3ea','#89958e');
 // Pocket notebook
 loc(430,139,.137,()=>{
 shade(10);box(-82,-101,164,205,10,'#3e271f');shade();
 box(-82,-100,163,200,10,'#eee3c9');box(-83,-105,164,201,9,grad(-70,-106,80,98,'#bd7243','#98502c','#703620'));
 c.setLineDash([2.3,2.5]);box(-77,-99,152,190,6,null,'#ebb480aa',.9);c.setLineDash([]);
 box(-70,-104,4,198,2,'#501e1466');box(48,-106,10,207,2,'#3c211a');box(52,-106,3,207,1,'#65442e');
 circle(-7,-23,19,null,gold);circle(-7,-23,16,null,gold,.5);cut([[-17,-20],[-9,-31],[-1,-19],[4,-24]],gold,1.6);
 for(const [w,y] of [[47,9],[29,15]])box(-7-w/2,y,w,1.4,.6,gold);
 });
 loc(536,161,.125,()=>{
 shade(5);box(-6,-75,12,151,6,dark);shade();box(-6,-75,12,142,6,grad(-7,0,6,0,'#182125','#596069','#182125','#141b21'));box(-6,-38,12,2,0,gold);
 box(-1,-73,2,46,1,gold);box(-4,69,8,10,4,'#b78d59')
 });
 // Mirrorless camera
 loc(166,135,-.135,()=>{
 shade(13);box(-104,-59,209,123,12,dark);shade();
 box(-104,-62,209,121,9,steel(-90,80));box(-103,-42,207,92,5,'#242c2e');
 c.fillStyle='#080e11';for(let i=0;i<3500;i++)c.fillRect(noise()*197-99,noise()*83-37,noise()+.4,.61);
 box(-102,-49,38,103,8,grad(-102,0,-65,0,'#151d20','#394041','#131a1d'));box(-100,-68,32,12,3,steel(-85,-56));box(49,-69,40,11,2,'#2f383b');
 for(let i=51;i<89;i+=3)box(i,-69,1,9,0,'#a8afaa');box(-30,-70,67,25,3,'#394044');box(-23,-67,53,16,2,steel(-50,8));circle(79,-16,7,'#aa492d','#eee5d8',1);
 shade(9);circle(4,6,60,dark);shade();
 for(const [rad,col] of [[60,steel(-48,57)],[57,'#181f21'],[53,'#0a1011'],[49,'#242e31'],[47,'#0e1619'],[40,'#424849'],[39,'#121d21'],[34,'#405151'],[32,'#0b1419']])circle(4,4,rad,col);
 for(let k=0;k<90;k++)loc(4,4,k*Math.PI/45,()=>box(-.32,50,.64,2.7,0,k%10?'#788180':'#d5ded0'));
 const g=c.createRadialGradient(-7,-6,3,3,4,29);g.addColorStop(0,'#243840');g.addColorStop(.4,'#0a131f');g.addColorStop(.87,'#305360');g.addColorStop(1,'#0d191f');circle(4,4,29,g);
 circle(4,4,17,null,'#576d8580',1.6);circle(-6,-9,8,'#b9e9e037');circle(-9,-11,3,'#c0f7ff85');circle(14,16,5,'#6187f042');
 });
 // In-ear buds within a charging case
 loc(433,345,-.11,()=>{
 shade(10);box(-62,-46,124,95,28,'#9ca8a1');shade();
 box(-62,-49,124,94,28,grad(-50,-51,31,43,cream,'#d0d6d0'));box(-56,-43,112,82,23,'#ced5d1','#eef4ea',2);
 for(let side of [-1,1])loc(side*24,0,-side*.27,()=>{
 box(-15,-17,30,49,15,'#adb7b2');circle(0,-10,20,'#a4aca8');shade(4);box(-7,-11,14,40,7,'#aab7b0');shade();
 box(-7,-12,14,40,7,grad(-7,0,7,0,cream,light,'#c8d1c8'));circle(0,-10,15,grad(-12,-21,10,1,'#ffffff',light,'#b9c4bf'));box(-7,-17,14,6,3,dark);circle(0,-4,1.7,'#77807d');box(-6,22,12,1.3,1,'#849195')
 });circle(0,34,2,'#53ba8f');
 });
 if(!later)loc(171,323,-.32,()=>{
 const metal=grad(-68,-27,73,73,'#9b8052','#f8dda1','#a17b44','#ffd393','#c29a53');
 shade(4);circle(-39,-20,29,null,steel(-64,16),6);shade();circle(-39,-20,28,null,'#fffcde',.9);
 loc(-13,-24,-.18,()=>{
 const silver=steel(-20,59);shade(5);box(-9,-16,42,32,14,silver);shade();box(17,-8,70,16,1,silver);
 for(let k=0;k<3;k++)box(58+k*10,6,6,6,1,silver);box(34,-5,49,2,1,'#686a65');box(34,0,50,1,1,cream);circle(0,0,4,'#31403a','#666',1.4)
 });
 loc(-27,4,.61,()=>{
 shade(4);box(-11,-21,48,42,11,metal);shade();box(21,-10,82,20,2,metal);
 for(let k=0;k<4;k++)box(67+k*9,5,5,11,1,metal);
 box(35,-7,62,2,1,'#80632b');box(37,-2,60,1.4,1,'#fff4c9');circle(0,0,4,'#313a2a','#fbe3ab',2);box(13,-12,13,24,5,'#92743f60','#e0bc72',1.5)
 });
 });
 if(later){c.fillStyle='#02131218';c.fillRect(-10,-10,630,480)}
 return pic;
}
function diff(a,b){
 if(Math.abs(Math.log(a.width*b.height/(a.height*b.width)))>.09)throw Error('两张图片的宽高比不同，请保持相同的拍摄方向。');
 const k=276/Math.max(a.width,a.height),w=Math.round(k*a.width),h=Math.round(k*a.height),N=w*h;
 if(Math.min(w,h)<80)throw Error('请选两张比例接近的普通照片。');
 function raster(im){
  const c=canvas(w,h).getContext('2d',{willReadFrequently:true});
  c.imageSmoothingQuality='high'; c.drawImage(im,0,0,w,h);const p=c.getImageData(0,0,w,h).data;
  const y=new Float32Array(N),list=[];
  for(let i=0;i<N;i++){y[i]=.23*p[i*4]+.65*p[i*4+1]+.12*p[i*4+2];if(!(i%7))list.push(y[i])}
  list.sort((a,b)=>a-b);
  const q=t=>list[Math.floor(t*list.length)], span=q(.9)-q(.1);
  return {p,y,mid:q(.5),span};
 }
 const A=raster(a),B=raster(b),scale=clamp((A.span+55)/(B.span+55),.76,1.34);
 const Y=A.y,V=B.y;
 for(let i=0;i<N;i++)V[i]=(V[i]-B.mid)*scale+A.mid;
 let dx=0,dy=0,best=Infinity;
 function scan(cx,cy,r,step,stride){
  const pad=23;
  for(let v=cy-r;v<=cy+r;v+=step)for(let u=cx-r;u<=cx+r;u+=step){
   const shift=v*w+u;let score=0;
   for(let y=pad;y<h-pad;y+=stride)for(let i=y*w+pad; i<y*w+w-pad; i+=stride){
    const j=i+shift;
    score+=Math.min(41,Math.abs(Y[i]-V[j]))+.5*Math.min(33,Math.abs(Y[i-1]-Y[i+1]-V[j-1]+V[j+1]));
   }
   score+=.1*(u*u+v*v);
   if(score<best){best=score;dx=u;dy=v}
  }
 }
 scan(0,0,18,3,4);best=Infinity;scan(dx,dy,3,1,2);
 const errors=[],off=dy*w+dx;
 // Match medians within brightness bands. If a white item leaves the frame,
 // its former area should not distort the contrast of the whole scene.
 const bins=Array.from({length:16},()=>[]);
 const median=v=>v.sort((x,y)=>x-y)[Math.floor(v.length/2)];
 for(let y=22;y<h-22;y+=2)for(let i=y*w+22;i<y*w+w-22;i+=2){
  const j=i+off,level=clamp(Math.floor(V[j]/16),0,15);
  bins[level].push([V[j],Y[i]]);
 }
 const fit=bins.filter(z=>z.length>=Math.max(10,N*.0004)).map(z=>[median(z.map(v=>v[0])),median(z.map(v=>v[1]))]);
 const ratios=[];
 for(let a=0;a<fit.length;a++)for(let b=a+1;b<fit.length;b++){
  const delta=fit[b][0]-fit[a][0];
  if(delta>45)ratios.push((fit[b][1]-fit[a][1])/delta);
 }
 if(ratios.length){
  const slope=clamp(median(ratios),.62,1.65);
  const intercept=median(fit.map(([x,y])=>y-x*slope));
  for(let i=0;i<V.length;i++)V[i]=V[i]*slope+intercept;
 }
 for(let y=22;y<h-22;y+=4)for(let i=y*w+22;i<y*w+w-22;i+=4)errors.push(Math.abs(Y[i]-V[i+off]));
 errors.sort((a,b)=>a-b);
 const med=errors[errors.length>>1],lim=clamp(med*2.5+16,24,63);
 if(med>18 || errors[Math.floor(errors.length*.72)]>49)throw Error('两次视角或光线差别较大，请对准原位置重拍。');
 const step=5,W=Math.ceil(w/step),H=Math.ceil(h/step),mask=new Uint8Array(W*H);
 let total=0;
 for(let y=Math.max(2,2-dy);y<Math.min(h-2,h-2-dy);y++)for(let x=Math.max(2,2-dx);x<Math.min(w-2,w-2-dx);x++){
  const i=y*w+x,j=i+off;
  const jump=Math.abs(Y[i]-V[j]);
  const chroma=Math.abs((A.p[4*i]-A.p[4*i+1])-scale*(B.p[4*j]-B.p[4*j+1]))+Math.abs((A.p[4*i+2]-A.p[4*i+1])-scale*(B.p[4*j+2]-B.p[4*j+1]));
  if(jump<lim&&chroma<lim*2.1)continue;
  if(chroma<lim*2.1&&Math.min(Math.abs(Y[i]-V[j-1]),Math.abs(Y[i]-V[j+1]),Math.abs(Y[i]-V[j+w]),Math.abs(Y[i]-V[j-w]))<lim*.46)continue;
  mask[Math.floor(y/step)*W+Math.floor(x/step)]++;total++;
 }
 if(total>N*.265)throw Error('变化范围过大。请保持机位和光线，单独移动一件物品。');
 const boxes=[];
 for(let i=0;i<mask.length;i++){
  if(mask[i]<6)continue;
  const q=[i];let l=W,r=0,t=H,d=0,area=0;
  area+=mask[i];mask[i]=0;
  for(let m=0;m<q.length;m++){
   const u=q[m]%W,v=Math.floor(q[m]/W);
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);d=Math.max(d,v);
   for(let y=Math.max(0,v-1);y<=Math.min(H-1,v+1);y++)for(let x=Math.max(0,u-1);x<=Math.min(W-1,u+1);x++){
    const j=y*W+x;if(mask[j]>=6){area+=mask[j];mask[j]=0;q.push(j)}
   }
  }
  if(area<N*.0018||r===l||d===t)continue;
  boxes.push({x:l*step/w,y:t*step/h,w:(r+1-l)*step/w,h:(d+1-t)*step/h,area});
 }
 if(boxes.length>12)throw Error('画面晃动或物品太多。请固定角度再试。');
 return {dx:dx/w,dy:dy/h,boxes:boxes.sort((p,q)=>q.area-p.area).filter((p,i,a)=>p.area>=a[0].area*.13).slice(0,4)};
}

window.mountDelta=function(container,hud){
 const host=document.createElement('div');host.className='lj-delta';
 host.innerHTML='<style>'+
 '.lj-delta{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(300px,1fr);gap:18px;grid-column:1/-1}.lj-delta>div{background:#191e1f;border:1px solid #303739;border-radius:21px;overflow:hidden;min-width:0;padding:clamp(15px,2vw,24px)}'+
 '.lj-delta .dt-tabs,.lj-delta .dt-item,.lj-delta .dt-fl{display:flex;align-items:center;gap:8px}.lj-delta .dt-tabs{margin-bottom:16px}.lj-delta small{color:#aab4b2;font-size:13px}.lj-delta button{padding:10px 13px;font-size:14px}.lj-delta .dt-tabs small{margin-left:auto}.lj-delta button[aria-pressed=true]{background:#284239;border-color:#3f6a57;color:#9af2c4}.lj-delta canvas{width:100%;height:auto;display:block;border-radius:13px;cursor:crosshair;background:#101617}.lj-delta .dt-focus{display:flex;align-items:center;justify-content:center}.lj-delta .dt-panel{display:flex;flex-direction:column}.lj-delta .dt-status{font-size:14px;margin:14px 0 0;color:#bdd5ca}.lj-delta .dt-item{margin-top:12px}.lj-delta .dt-item label{flex:1;font-size:14px;color:#cad5d1}.lj-delta .dt-item span{display:block;color:#94a39f;font-size:12px}.lj-delta .dt-item b{color:#fff}.lj-delta .dt-wide{width:100%}.lj-delta .dt-result{border-top:1px solid #363d3c;margin:18px 0 14px;padding-top:16px}.lj-delta .dt-result strong{font-size:20px;color:#9af2c4;display:block;margin:3px 0}.lj-delta .dt-result p{font-size:13px;margin:3px 0 8px}.lj-delta .dt-fl{justify-content:space-between}.lj-delta .dt-name{margin-top:9px}.lj-delta input[type=text]{padding:9px 12px;margin:0;flex:1;min-width:0}.lj-delta .dt-areas{flex-wrap:wrap;justify-content:flex-start}.lj-delta .dt-areas button{font-size:13px;padding:7px 10px}.lj-delta .dt-bottom{margin-top:auto}.lj-delta .dt-clear{background:none;color:#b5c7c0;border:0;padding:6px}.lj-delta .dt-piccol{display:flex;flex-direction:column;justify-content:center}.lj-delta .dt-piccol canvas{max-width:100%;object-fit:contain}.lj-delta p{line-height:1.6}.lj-delta .dt-item label b{display:block}.lj-delta .dt-item button{padding:8px 12px}'+
 '@media(max-width:790px){.lj-delta{grid-template-columns:1fr;gap:12px}.lj-delta .dt-tabs{margin-bottom:10px}.lj-delta .dt-status{margin-top:10px;font-size:13px}.lj-delta .dt-piccol canvas{max-height:none}.lj-delta .dt-item button{padding:8px 9px}}'+
 '</style>'+
 '<div class="dt-piccol"><div class="dt-tabs"><button data-x="before">原图</button><button data-x="after">对照图</button><small data-x="badge"></small></div>'+
 '<div class="dt-focus"><canvas data-x="view" width="960" height="720" aria-label="桌面物品对比，点原图标记物品"></canvas></div>'+
 '<div class="dt-status" data-x="hint"></div><div class="dt-fl dt-name" data-x="editor" hidden><input type="text" data-x="name" placeholder="物品名，如钥匙" aria-label="物品名" maxlength="12" autocomplete="off"><button data-x="save">记下</button><button data-x="cancel">取消</button></div></div>'+
 '<div class="dt-panel"><div class="dt-fl"><h2>少了什么</h2><button class="dt-clear" data-x="clear">清空</button></div>'+
 '<p>同一位置拍两张照片，对比桌面变化。点原图上的物品，可以先给它取名。</p>'+
 '<button class="primary dt-wide" data-x="demo">试试示例</button>'+
 [0,1].map(i=>'<div class="dt-item"><label><b>'+(i===0?'01　原图':'02　对照图')+'</b><span data-x="state'+i+'"></span></label><button data-x="pick'+i+'">选照片</button><button data-x="snap'+i+'">拍照</button><input hidden type="file" accept="image/*" data-x="file'+i+'"><input hidden type="file" accept="image/*" capture="environment" data-x="camera'+i+'"></div>').join('')+
 '<div class="dt-result" aria-live="polite"><small data-x="heading"></small><strong data-x="result"></strong><p data-x="note"></p><div class="dt-fl dt-areas" data-x="spots"></div></div><small class="dt-bottom">照片仅在本机内存中比较。光影和移动也会触发提示，请核对原物。</small></div>';
 container.replaceChildren(host);
 const $=n=>host.querySelector('[data-x="'+n+'"]'),cv=$('view');
 let pics=[],active=0,demo=false,boxes=null,index=0,markers=[],pending=null,revision=[0,0],loading=[false,false],closed=false,warning='';
 function notify(title,main,sub){$('heading').textContent=title;$('result').textContent=main;$('note').textContent=sub;if(!closed&&typeof hud==='function')hud(title,main,sub)}
 function title(b){
   const x=b.x+b.w/2,y=b.y+b.h/2;
   const side=x<.36?'左':x>.64?'右':'',band=y<.36?'上方':y>.64?'下方':'侧';
   return !side&&band==='侧'?'中央':side+band;
 }
 function render(){
  if(closed)return;
  const img=pics[active];
  $('before').disabled=!pics[0];$('after').disabled=!pics[1];
  for(let i=0;i<2;i++){
    $(i?'after':'before').setAttribute('aria-pressed',String(active===i));
    $('state'+i).textContent=loading[i]?'正在读取':pics[i]?(demo?'示例图片':'已选照片'):'待添加';
  }
  $('badge').textContent=demo?'示例桌面':'本地对比';
  $('editor').hidden=!pending;
  cv.width=1000;cv.height=img?Math.round(1000*img.height/img.width):750;
  const ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  if(img)ctx.drawImage(img,0,0,W,H);
  const fs=Math.max(18,Math.min(W,H)*.04);
  ctx.font='600 '+fs+'px Han, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  if(!img){ctx.fillStyle='#94a7a3';ctx.fillText('先添加一张照片',W*.5,H*.5)}
  $('hint').textContent=pending?'已选位置，请输入物品名称。':!img?'保持相机角度，尽量拍全桌面。':active?'这里显示原图中的对应位置。切回原图查看细节。':'点选物品命名，最多记住 12 个位置。';
  const shiftX=active&&boxes?boxes.dx:0,shiftY=active&&boxes?boxes.dy:0;
  function spot(m,col){
    const x=(m.x+shiftX)*W,y=(m.y+shiftY)*H;
    ctx.fillStyle=col;ctx.strokeStyle='#0b1715';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(m.name){
     const w=ctx.measureText(m.name).width+30,h=fs+18;
     const cx=clamp(x,w/2+5,W-w/2-5),cy=y>h+17?y-22-h/2:y+22+h/2;
     ctx.beginPath();ctx.roundRect(cx-w/2,cy-h/2,w,h,9);ctx.fillStyle='#0b1d1bdc';ctx.fill();
     ctx.fillStyle='#eafff3';ctx.fillText(m.name,cx,cy);
    }
  }
  $('spots').replaceChildren();
  if(loading.some(Boolean))notify('读取中','正在准备照片','请稍候');
  else if(warning)notify('请检查照片','暂时无法对比',warning);
  else if(!boxes)notify('等待对比',!img?'添加原图和对照图':demo?'看看桌上哪件物品变了':pics[0]?'请添加对照图':'请添加原图',demo?'点击「试试示例」自动对比两张图。':'尽量保持拍摄高度、角度和光线一致。');
  else if(!boxes.boxes.length)notify('对比完成','未发现明显变化','小物件仍需人眼确认。');
  else {
    const candidates=boxes.boxes;
    candidates.forEach((b,i)=>{
      const x=clamp((b.x+shiftX)*W-15,4,W-12),y=clamp((b.y+shiftY)*H-15,4,H-12);
      const w=Math.min(W-x-4,b.w*W+30),h=Math.min(H-y-4,b.h*H+30);
      ctx.beginPath();ctx.roundRect(x,y,w,h,22);ctx.fillStyle=i===index?'#79f9c20f':'#88ccff0a';ctx.fill();
      ctx.lineWidth=10;ctx.strokeStyle='#051c1c88';ctx.stroke();ctx.lineWidth=5;ctx.strokeStyle=i===index?'#9af2c4':'#c5d6fa';ctx.stroke();
      if(candidates.length>1){
       const button=document.createElement('button');button.textContent=(i+1)+' · '+title(b);button.setAttribute('aria-pressed',String(i===index));button.onclick=()=>{index=i;render()};$('spots').append(button);
       ctx.beginPath();ctx.arc(x+21,y+21,20,0,Math.PI*2);ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.fillStyle='#142e28';ctx.fillText(String(i+1),x+21,y+21);
      }
    });
    const b=candidates[index];
    const names=markers.filter(m=>m.x>=b.x-.024&&m.x<=b.x+b.w+.024&&m.y>=b.y-.024&&m.y<=b.y+b.h+.024).map(m=>m.name);
    const txt=names.length?title(b)+' · 请核对'+names.slice(0,2).join('、'):title(b)+'有变化';
    notify('复核区域 '+(index+1)+' / '+candidates.length,txt,'切换原图和对照图确认物品是否移位。');
  }
  if(!active)markers.forEach(m=>spot(m,'#aff8d6'));
  if(pending)spot(pending,'#ffe698');
 }
 function compute(){
  boxes=null;index=0;
  if(pics[0]&&pics[1]&&!loading.some(Boolean)&&!warning){
    try{boxes=diff(pics[0],pics[1])}catch(e){warning=e.message}
  }
  render();
 }
 function reset(sample){
  revision[0]++;revision[1]++;loading=[false,false];demo=sample;
  pics=sample?[still(false)]:[];markers=[];active=0;pending=null;warning='';boxes=null;index=0;$('name').value='';
  $('demo').textContent='试试示例';
 }
 $('clear').onclick=()=>{reset(false);render()};
 $('demo').onclick=()=>{
  if(demo&&pics[1]){reset(true);render();return}
  if(!demo)reset(true);
  if(!markers.some(m=>Math.hypot(m.x-.281,m.y-.735)<.15))markers.push({x:.276,y:.726,name:'钥匙'});
  pics[1]=still(true);active=0;pending=null;$('demo').textContent='重置示例';compute();
 };
 for(const [i,key] of ['before','after'].entries()){
  $(key).onclick=()=>{active=i;pending=null;render()};
  for(const [button,input] of [['pick','file'],['snap','camera']]){
   const el=$(input+i);
   $(button+i).onclick=()=>el.click();
   el.onchange=async()=>{
    const file=el.files&&el.files[0];el.value='';if(!file||closed)return;
    if(demo)reset(false);
    const token=++revision[i];loading[i]=true;warning='';pending=null;boxes=null;pics[i]=null;if(i===0)markers=[];
    let bitmap,url;render();
    try {
     if(file.size>30*1024*1024)throw Error('照片太大，请选小于 30 MB 的照片。');
     if(window.createImageBitmap){try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){}}
     if(!bitmap){url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode()}
     if(closed||token!==revision[i])return;
     const w=bitmap.width,h=bitmap.height;
     if(Math.min(w,h)<100||Math.max(w/h,h/w)>3.3)throw Error('照片分辨率过低或过长，请换一张。');
     const z=Math.min(1,1440/Math.max(w,h));const p=canvas(Math.round(w*z),Math.round(h*z));
     p.getContext('2d').drawImage(bitmap,0,0,p.width,p.height);
     pics[i]=p;active=pics[0]?0:1;
    }catch(e){
     if(!closed&&token===revision[i])warning=e.message.startsWith('照片')?e.message:'无法读取照片，请尝试 JPG 或 PNG。';
    }finally{
     if(url)URL.revokeObjectURL(url);if(bitmap&&bitmap.close)bitmap.close();
     if(!closed&&token===revision[i]){loading[i]=false;compute()}
    }
   }
  }
 }
 cv.onclick=e=>{
  if(!pics[0]||active||loading.some(Boolean))return;
  const b=cv.getBoundingClientRect();
  pending={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};
  $('name').value='';render();$('name').focus();
 };
 $('save').onclick=()=>{
  const value=$('name').value.trim();
  if(!value||!pending){$('name').focus();return}
  markers=markers.filter(m=>Math.hypot(m.x-pending.x,m.y-pending.y)>.04);
  markers.push({...pending,name:value});markers=markers.slice(-12);pending=null;$('name').value='';render();
 };
 $('cancel').onclick=()=>{pending=null;$('name').value='';render()};
 $('name').onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter')$('save').click();if(e.key==='Escape')$('cancel').click()};
 reset(true);render();
 if(window.lensBaseline){
  const config=window.lensBaseline;window.lensBaseline=null;reset(false);
  const token=++revision[0];loading[0]=true;render();
  if(config.point)markers.push({x:config.point[0],y:config.point[1],name:config.name})
  function openImage(src){
    return new Promise((ok,fail)=>{const img=new Image();
     img.onload=()=>{try{const p=canvas(img.width,img.height);p.getContext('2d').drawImage(img,0,0);ok(p)}catch(e){fail(e)}};img.onerror=fail;img.src=src})
  }
  Promise.all([openImage(config.src),config.after?openImage(config.after):null]).then(a=>{
    if(!closed&&token===revision[0]){pics=a;loading[0]=false;compute()}
  }).catch(()=>{if(!closed&&token===revision[0]){loading[0]=false;warning='请重新选取拆前照片。';render()}})
 }
 return ()=>{closed=true;reset(false);cv.width=1;cv.height=1;host.remove()};
};
})();

