// 按顺序枚举各枚公平且独立的骰子。0 表示未知，已知的骰子固定点数。
export function calc(dice) {
  if (!Array.isArray(dice) || dice.length!==3 || !Array.from(dice).every(n=>Number.isInteger(n) && n>=0 && n<=6))
    throw new RangeError('需要三个 0 至 6 的整数');
  const bins=Array(19).fill(0), counts=[0,0,0];
  const [A,B,C]=dice.map(n=>n?[n]:[1,2,3,4,5,6]);
  for (const a of A) for (const b of B) for (const c of C){
    const sum=a+b+c;
    bins[sum]++;
    counts[a===b && b===c ? 2 : sum<=10?0:1]++;
  }
  const total=A.length*B.length*C.length;
  const max=Math.max(...bins);
  const modes=bins.flatMap((n,i)=>n===max?[i]:[]);
  return {bins,counts,modes,max,total};
}
export const tags=['小','大','围骰'];
export const pct=(n,total)=>((n/total*100).toFixed(1).replace(/\.0$/,''))+'%';
export function summary({modes,max,total}){
  if(total===1) return '和值  '+modes[0];
  if(modes.length===6) return '和值  '+modes[0]+' 至 '+modes[modes.length-1]+' 等可能';
  return '最常见和值  '+modes.join('、');
}
export function panel(dice,state,detail){
  const {total,modes,max,counts}=state;
  const heading='灵镜    '+dice.map(x=>x||'?').join('   ')+'      '+total+' 种组合';
  const sums=total===1?'全部已知':(modes.length>1?'每项 ':'占比 ')+pct(max,total);
  const rows=detail?[summary(state),sums,'小 4 至 10    大 11 至 17','三枚相同优先计为围骰']:
                     [counts.map((n,i)=>tags[i]+' '+pct(n,total)).join('    '),summary(state)+'    '+sums];
  return [heading,'',...rows,'','概率演示，不能预测点数','轻触换页    双击退出'].join('\n');
}
export const id={containerID:1,containerName:'lingjing'};
export function page(content){
  return {containerTotalNum:1,textObject:[{...id,xPosition:16,yPosition:11,width:544,height:266,
    isEventCapture:1,textColor:4,paddingLength:0,borderWidth:0,content}]};
}