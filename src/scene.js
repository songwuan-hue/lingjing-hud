function tableScene(host) {
 const T=window.THREE, PI=Math.PI;
 let r;
 try {r=new T.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"})}
 catch(e){host.classList.add('simple');return {set(a){host.textContent=a.map(v=>v?'⚀⚁⚂⚃⚄⚅'[v-1]:'?').join('  ')},animate(){host.textContent='• • •'},stop(){}}}
 const S=new T.Scene(),cam=new T.OrthographicCamera(-5,5,3,-3,.1,100);
 cam.position.set(0,11,7.2);cam.lookAt(0,.2,.47)
 r.setPixelRatio(Math.min(devicePixelRatio,2));r.outputColorSpace=T.SRGBColorSpace;
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
 host.appendChild(r.domElement);
 function texture(w,h,fn){let v=document.createElement('canvas');v.width=w;v.height=h;fn(v.getContext('2d'),w,h);let map=new T.CanvasTexture(v);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map}
 function geom(g,mat,gr,x,y,z){let ob=new T.Mesh(g,mat);gr.add(ob);ob.position.set(x,y,z);ob.receiveShadow=true;ob.castShadow=true;return ob}
 function mat(color,roughness=.5,metalness=.1,opt={}){return new T.MeshStandardMaterial({color,roughness,metalness,...opt})}
 function cylinder(a,b,h,y,m,gr=S){return geom(new T.CylinderGeometry(a,b,h,128,1),m,gr,0,y,0)}
 function torus(radius,d,y,m,gr=S){const o=geom(new T.TorusGeometry(radius,d,12,160),m,gr,0,y,0);o.rotation.x=PI/2;return o}
 let env=texture(1024,512,(c,w,h)=>{
  c.fillStyle='#0e1719';c.fillRect(0,0,w,h);
  for(let [x,a,b,clr] of [[80,62,370,'#edddc0'],[248,90,295,'#b7d7de'],[570,115,285,'#fffadf'],[731,60,400,'#59bea6'],[954,23,470,'#ffffff']]){c.fillStyle=clr;c.fillRect(x,35,a,b)}
  c.fillStyle='#897454';c.fillRect(0,16,w,38)
 });env.mapping=T.EquirectangularReflectionMapping;S.environment=env;
 let hemi=new T.HemisphereLight(0xe6ffff,0x477681,1.05);S.add(hemi);
 const key=new T.DirectionalLight(0xffeed7,2.3);key.position.set(-3,7,2.5);key.castShadow=true;
 Object.assign(key.shadow.camera,{top:5,bottom:-5,left:-6,right:6,near:1,far:23});key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00025;key.shadow.normalBias=.011;S.add(key)
 let rim=new T.DirectionalLight(0x83ffe0,1.75);rim.position.set(3,2,-4);S.add(rim);
 const gold=mat(0xd2ae72,.27,.83),brass=mat(0x897451,.36,.77),black=mat(0x172222,.43,.53);
 let felt=texture(768,768,(c,w,h)=>{
  let img=c.createImageData(w,h);for(let i=0;i<w*h;i++){let p=4*i,l=18*(Math.random()-.5)+3*Math.sin((i%w)*2.3);img.data.set([16+l*.61,55+l,50+l*.85,255],p)}c.putImageData(img,0,0)
 });felt.wrapS=felt.wrapT=T.RepeatWrapping;felt.repeat.set(3,3)
 cylinder(18,18,.1,-.35,mat(0x0c191a,.76,0))
 cylinder(4.9,5.01,.35,-.13,black)
 cylinder(4.66,4.8,.1,-.058,mat(0xf1f4f2,.97,.01,{map:felt,bumpMap:felt,bumpScale:.008}))
 torus(4.91,.044,.035,brass);torus(4.67,.058,.026,gold);torus(4.81,.12,.052,mat(0x382f28,.32,.22))
 torus(4.32,.011,.004,mat(0x947e4a,.6,.45))
 torus(4.24,.008,.004,mat(0x846d41,.6,.4))
 const lineM=mat(0xd0c09a,.4,.65)
 for(let j=0;j<80;j++){let a=2*PI*j/80,l=j%5===0?.15:.068;let o=geom(new T.BoxGeometry(.016,.006,l),lineM,S,4.49*Math.sin(a),.005,4.49*Math.cos(a));o.rotation.y=a;o.castShadow=false}
 const shade=texture(256,256,c=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(0,0,0,.87)');g.addColorStop(.6,'rgba(0,0,0,.56)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,256,256)})
 function shadow(w){let o=geom(new T.PlaneGeometry(w,w),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),S,0,.016,0);o.castShadow=false;o.rotation.x=-PI/2;return o}
 const cup=new T.Group();S.add(cup);const sh=shadow(3.58);
 let rib=texture(1024,256,(c,w,h)=>{
  let dat=c.createImageData(w,h);for(let j=0;j<w*h;j++){let n=Math.random()*11+3*Math.sin((j%1024)*.82);dat.data.set([28+n,36+n,35+n,255],4*j)} c.putImageData(dat,0,0)
  c.textAlign="center";c.fillStyle="#ecd39d";c.font='bold 31px sans-serif';c.fillText("L E N S",512,144)
 })
 cylinder(1.11,1.31,2.35,1.20,mat(0xffffff,.48,.23,{map:rib,bumpMap:rib,bumpScale:.019}),cup)
 cylinder(1.096,1.11,.12,2.394,black,cup)
 for(let y of [.055,.11,.215,2.16,2.22,2.36,2.41])torus(1.315-.085*y,y==.11||y==2.36?.041:.016,y,gold,cup)
 torus(.965,.018,2.463,brass,cup)
 const lid=texture(512,512,(c,w,h)=>{
  c.fillStyle='#152120';c.fillRect(0,0,w,h);c.lineWidth=9;c.strokeStyle='#deb875'
  for(let j=0;j<6;j++){let t=j*PI/3;c.beginPath();c.arc(256+48*Math.cos(t),256+48*Math.sin(t),70,t-.94,t+2.44);c.stroke()}
  c.lineWidth=2;c.beginPath();c.arc(256,256,208,0,2*PI);c.stroke()
 })
 let top=geom(new T.CircleGeometry(1.068,96),mat(0xffffff,.45,.29,{map:lid}),cup,0,2.457,0);top.rotation.x=-PI/2;
 const pipset=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[-1,1],[1,-1],[1,1]],[[-1,-1],[-1,1],[1,-1],[1,1],[0,0]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]]
 let M=pipset.map((pp,idx)=>{
  let tex=texture(384,384,(c,w,h)=>{
   c.fillStyle='#fff6df';c.fillRect(0,0,w,h)
   for(const [x,y] of pp){let X=192+99*x,Y=192+99*y,R=idx===1?59:32;let g=c.createRadialGradient(X-7,Y-8,2,X,Y,R);
   g.addColorStop(0,idx===4||idx===1?'#ad1621':'#070e19');g.addColorStop(.75,idx===4||idx===1?'#c6292f':'#18232e');g.addColorStop(.94,'#5f514b');g.addColorStop(1,'#fffdfa');c.fillStyle=g;c.beginPath();c.arc(X,Y,R+1,0,PI*2);c.fill()}
  })
  return mat(0xffffff,.34,.041,{map:tex,bumpMap:tex,bumpScale:.016})
 })
 let g=new T.BoxGeometry(1.21,1.21,1.21,16,16,16);let pos=g.attributes.position,norm=g.attributes.normal;
 for(let i=0;i<pos.count;i++){let p=new T.Vector3().fromBufferAttribute(pos,i),q=p.clone().clampScalar(-.452,.452),NN=p.sub(q).normalize();q.addScaledVector(NN,.153);pos.setXYZ(i,q.x,q.y,q.z);norm.setXYZ(i,NN.x,NN.y,NN.z)}
 const dice=[0,1,2].map(()=>{let mesh=geom(g,[2,5,1,6,3,4].map(n=>M[n]),S,0,.616,0);return {mesh,sh:shadow(1.99)}})
 const orientations={1:[0,0],2:[0,PI/2],3:[-PI/2,0],4:[PI/2,0],5:[0,-PI/2],6:[PI,0]}
 const layouts=[[],[[-1.82,.42]], [[-2.25,.75],[-.68,-.31]],[[-1.87,.59],[-.07,-.6],[1.76,.54]]]
 let values=[2,4,0],anim=0,seq=0,idle=true;
 const draw=()=>r.render(S,cam);
 function size(){if(!host.clientWidth||!host.clientHeight)return;let a=host.clientWidth/host.clientHeight,z=Math.max(6.16,8.0/a);cam.left=-z*a/2;cam.right=-cam.left;cam.top=z/2;cam.bottom=-z/2;cam.updateProjectionMatrix();r.setSize(host.clientWidth,host.clientHeight,false);draw()}
 new ResizeObserver(size).observe(host);
 function frame(vals,mode,pr){
  let faces=vals.filter(Boolean),k=faces.length;
  let x=[0,1.05,1.54,6.65][k],y=.012,z=.23,rx=0,rz=0
  if(mode==='shake'){
   let e=Math.sin(pr*PI);x=1.02*Math.sin(pr*7*PI)*Math.pow(e,.61);z+=.47*Math.cos(pr*7*PI)*e;y+=.275*e+.31*Math.abs(Math.sin(6*PI*pr))*e;rz=-x*.142;rx=.127*Math.cos(7*PI*pr)*e;
  }
  if(mode==='peek'){
   let j=[0,0,1.05,1.54][k],ease=1-Math.pow(1-pr,3)
   x=j+(x-j)*ease;y+=.58*Math.sin(pr*PI);rz=-.11*Math.sin(pr*PI);
  }
  cup.visible=x<5.42;cup.position.set(x,y,z);cup.rotation.set(rx,-.14+rz,rz);sh.position.set(x,.019,z);sh.visible=cup.visible;sh.material.opacity=Math.max(0,.86-y*.85);
  dice.forEach(({mesh,sh},i)=>{
   sh.visible=mesh.visible=i<k;if(i>=k)return;
   let [u,v]=layouts[k][i];let [X,Z]=orientations[faces[i]];let h=.619;let yaw=[.28,-.21,.16][i]
   if(mode==='peek'){
    let e=1-Math.pow(1-pr,3);
    let last=i===k-1;let [sx,sz]=last?[[0,.39],[1.05,.59],[1.54,.42]][i]:layouts[k-1][i]
    u=sx+(u-sx)*e;v=sz+(v-sz)*e
    if(last){h+=.09*Math.sin(PI*pr);yaw+=.66*(1-e);X+=.12*Math.sin(pr*PI)}
   }
   mesh.position.set(u,h,v);mesh.rotation.set(X,yaw,Z,'YXZ');sh.position.set(u,.021,v)
  })
  draw()
 }
 function set(a,peek=false){
   cancelAnimationFrame(anim);values=a.slice();const f=++seq;
   if(!peek||!a.some(Boolean))return frame(a,'',1);
   let start=performance.now();function update(now){if(seq!==f)return;let p=Math.min(1,(now-start)/450);frame(a,'peek',p);if(p<1)anim=requestAnimationFrame(update)}
   anim=requestAnimationFrame(update)
 }
 function animate(){
  cancelAnimationFrame(anim);let f=++seq;let start=performance.now();
  function loop(now){if(seq!==f)return;let p=Math.min(1,(now-start)/1020);frame([0,0,0],'shake',p);if(p<1)anim=requestAnimationFrame(loop)}
  anim=requestAnimationFrame(loop)
 }
 size();set(values);return {set,animate,stop(){cancelAnimationFrame(anim);seq++}}
}
