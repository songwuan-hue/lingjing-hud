function analyze(known) {
 if (known.length!==3 || known.some(v=>!Number.isInteger(v)||v<0||v>6)) throw Error('点数须为 1 到 6 或未知');
 let total=0,small=0,big=0,triple=0,hist=Array(19).fill(0);
 const choices=x=>x?[x]:[1,2,3,4,5,6]
 for(const a of choices(known[0]))for(const b of choices(known[1]))for(const c of choices(known[2])){
   let k=a+b+c;hist[k]++;total++;if(a===b&&b===c)triple++;else if(k<=10)small++;else big++;
 }
 const max=Math.max(...hist), top=hist.map((v,i)=>v===max?i:0).filter(Boolean)
 return {total,small,big,triple,hist,max,top,visible:known.filter(Boolean).length}
}
function fmt(n,t){return +(n*100/t).toFixed(2)+'%'}
function rand6(){let a=new Uint8Array(1);do crypto.getRandomValues(a);while(a[0]>=252);return 1+a[0]%6}

