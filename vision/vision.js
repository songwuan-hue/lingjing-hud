/* LingJing, entirely local. Expects an upright RGBA ImageData.
   Intended for separated pale dice with dark/red pips on a matte dark table.
   Confidence is a geometric fit score, not the probability the result is true. */
(function (root) {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x));
  const patterns = [
    [],
    [[0,0]],
    [[-1,-1],[1,1]],
    [[-1,-1],[0,0],[1,1]],
    [[-1,-1],[1,-1],[-1,1],[1,1]],
    [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
    [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]
  ];
  const angles = Array.from({length: 46}, (_, i) => [Math.cos(i*Math.PI/90), Math.sin(i*Math.PI/90)]);

  function fitPips(dots) {
    let best = 2, n = dots.length;
    // For 2 and 3 the other diagonal is also valid; 6 can face either way.
    for (let turn=0; turn<2; turn++) {
      let err = 0, used=0;
      for (const [tx, ty] of patterns[n]) {
        const u=(turn?-ty:tx)*0.265, v=(turn?tx:ty)*0.265;
        let j=-1, nearest=.148*.148;
        for(let i=0; i<n; i++) if(!(used & (1<<i))) {
          const d=(dots[i].u-u)**2+(dots[i].v-v)**2;
          if(d<nearest) {nearest=d; j=i;}
        }
        if(j<0) { err=10; break; }
        used|=1<<j; err+=nearest;
      }
      best=Math.min(best,Math.sqrt(err/n));
    }
    return best;
  }

  function rotatedBox(border) {
    let best=Infinity, b;
    for(const [c,s] of angles) {
      let l=Infinity, r=-Infinity, t=Infinity, d=-Infinity;
      for(let i=0; i<border.length; i+=2) {
        const x=border[i], y=border[i+1], u=x*c+y*s, v=y*c-x*s;
        if(u<l)l=u; if(u>r)r=u; if(v<t)t=v; if(v>d)d=v;
      }
      const w=r-l+1, h=d-t+1;
      if(w*h<best) { b={c,s,cx:(l+r)/2,cy:(t+d)/2,w,h}; best=w*h; }
    }
    return b;
  }

  function collectDots(Y, W, bounds, b, cutoff, fifo, marked, epoch) {
    const [x0,y0,x1,y1]=bounds, face=b.w*b.h;
    const dots=[];
    let defects=0;
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const start=y*W+x;
      if (Y[start]>=cutoff || marked[start]===epoch) continue;
      let front=0,end=1,edge=false,px=0,py=0,l=x,r=x,t=y,d=y,shade=0;
      fifo[0]=start; marked[start]=epoch;
      while(front<end) {
        const i=fifo[front++], xx=i%W, yy=(i/W)|0;
        px+=xx; py+=yy; shade+=Y[i];
        if(xx<l) l=xx; if(xx>r) r=xx; if(yy>d) d=yy;
        if(xx===x0 || yy===y0 || xx===x1 || yy===y1) edge=true;
        for(let k=0;k<4;k++) {
          if((k===0&&xx===x0)||(k===1&&xx===x1)||(k===2&&yy===y0)||(k===3&&yy===y1))continue;
          const j=i+(k===0?-1:k===1?1:k===2?-W:W);
          if(marked[j]!==epoch && Y[j]<cutoff) {marked[j]=epoch;fifo[end++]=j;}
        }
      }
      if(edge || end<Math.max(5,face*.0028)) continue;
      const u=((px*b.c+py*b.s)/end-b.cx)/b.w, v=((py*b.c-px*b.s)/end-b.cy)/b.h;
      if(Math.max(Math.abs(u),Math.abs(v))>.433)continue;
      const dw=r-l+1,dh=d-t+1;
      const ratio=Math.min(dw,dh)/Math.max(dw,dh);
      const fill=end/(dw*dh);
      if(ratio<.54 || fill<.45 || end>face*.125 || end<face*.0044 ||
         shade/end>cutoff-8 || (fill>.949 && Math.min(dw,dh)>=7)) {
        if (end>face*.005) defects++;
        continue;
      }
      dots.push({u,v,area:end,ratio,fill});
      if(dots.length>6)return null;
    }
    if(defects || !dots.length) return null;
    const sizes=dots.map(q=>q.area);
    if(Math.max(...sizes)/Math.min(...sizes)>2.75)return null;
    const err=fitPips(dots);
    if(err>(dots.length===1 ? .098 : .108))return null;
    return {n:dots.length,err,shape:dots.reduce((v,p)=>v+p.ratio,0)/dots.length};
  }

  function detect(input) {
    const {data,width,height} = input || {};
    if(!data || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
       width<24 || height<24 || data.length!==width*height*4) return [];
    const scale=Math.max(1,width/960,height/960);
    const W=Math.floor(width/scale), H=Math.floor(height/scale), N=W*H;
    const Y=new Uint8Array(N), hist=new Uint32Array(256);
    let sum=0;
    for(let y=0,k=0;y<H;y++) {
      const row=width*Math.floor(y*scale);
      for(let x=0;x<W;x++,k++) {
        const i=4*(row+Math.floor(x*scale));
        // Favor green for crimson pips on Chinese dice.
        const v=data[i+3]<130?0:(data[i]*47+data[i+1]*158+data[i+2]*51)>>8;
        Y[k]=v; hist[v]++; sum+=v;
      }
    }
    let n=0,s=0,maxBetween=0,otsu=118,low=0,high=255;
    for(let i=0;i<255;i++) {
      n+=hist[i];s+=i*hist[i];if(n===0||n===N)continue;
      const a=s/n,b=(sum-s)/(N-n),between=n*(N-n)*(b-a)**2;
      if(between>maxBetween){otsu=i;maxBetween=between;low=a;high=b;}
    }
    if(high-low<24 || high<55)return [];
    const levels=[Math.round(.5*(low+high)), Math.round(.25*low+.75*high),Math.round(.69*low+.31*high),otsu+1]
      .map(t=>Math.max(42,Math.min(233,t))).filter((t,i,a)=>a.slice(0,i).every(v=>Math.abs(t-v)>=9));
    const visited=new Uint8Array(N), marked=new Uint32Array(N);
    const fifo=new Int32Array(N), candidates=[];
    const minSide=Math.max(22,Math.floor(Math.min(W,H)*.046));
    const maxSide=Math.min(W,H)*.69;
    let epoch=0;
    for (let pass=0;pass<levels.length;pass++) {
      const level=levels[pass];
      visited.fill(0);
      for(let k=0;k<N;k++) {
        if(visited[k] || Y[k]<level)continue;
        let front=0,end=1,x0=k%W,x1=x0,y0=(k/W)|0,y1=y0,lum=0;
        visited[k]=1;fifo[0]=k;
        while(front<end) {
          const i=fifo[front++], x=i%W,y=(i/W)|0;
          if(x<x0)x0=x; if(x>x1)x1=x; if(y>y1)y1=y;
          lum+=Y[i];
          for(let m=0;m<4;m++){
            if((m===0&&x===0)||(m===1&&x===W-1))continue;
            const j=i+(m===0?-1:m===1?1:m===2?-W:W);
            if(j>=0 && j<N && !visited[j] && Y[j]>=level) {visited[j]=1;fifo[end++]=j;}
          }
        }
        const w=x1-x0+1,h=y1-y0+1;
        if(x0<2||y0<2||x1>W-3||y1>H-3||w<minSide||h<minSide||w>maxSide||h>maxSide||
           Math.min(w,h)/Math.max(w,h)<.67 || end<w*h*.31)continue;
        const border=[];
        for(let j=0;j<end;j++){
          const i=fifo[j];
          if(Y[i-1]<level||Y[i+1]<level||Y[i-W]<level||Y[i+W]<level) border.push(i%W,(i/W)|0);
        }
        const b=rotatedBox(border);
        const squareness=Math.min(b.w,b.h)/Math.max(b.w,b.h), full=end/(b.w*b.h);
        if(squareness<.743 || full<.593 || full>1.025)continue;
        const dots=collectDots(Y,W,[x0-1,y0-1,x1+1,y1+1],b,lum/end*.68,fifo,marked,++epoch);
        if(!dots || full+dots.n*.018<.795)continue;
        const conf=.53+.18*clamp(1-dots.err/.12)+.14*clamp((squareness-.7)/.3)+.11*dots.shape;
        // Combine votes across exposure levels, reject ambiguous counts.
        const cx=(x0+x1)/2,cy=(y0+y1)/2;
        let c=candidates.find(c=>Math.hypot(c.cx-cx,c.cy-cy)<.33*Math.min(w,h,c.w,c.h));
        if(!c) {c={cx,cy,w,h,counts:new Set(),passes:new Set(),best:null};candidates.push(c);}
        c.counts.add(dots.n);c.passes.add(pass);
        if(!c.best||conf>c.best.confidence)c.best={value:dots.n,x:Math.round(x0*scale),y:Math.round(y0*scale),
          w:Math.round(w*scale),h:Math.round(h*scale),confidence:conf};
      }
    }
    return candidates.filter(c=>c.counts.size===1 && (c.passes.size>=2 || c.best.confidence>.875))
      .map(c=>({...c.best,confidence:Math.round(Math.min(.99,c.best.confidence+(c.passes.size>1 ? .03 : -.07))*100)/100}))
      .filter(c=>c.confidence>=.78)
      .sort((a,b)=>b.confidence-a.confidence).slice(0,3).sort((a,b)=>a.x-b.x);
  }
  root.DiceVision=Object.freeze({detect});
})(typeof window==='object'?window:globalThis);


