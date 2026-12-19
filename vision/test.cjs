const fs=require('node:fs');
require('./vision.js');
const tests=JSON.parse(fs.readFileSync('./fixtures.json','utf8'));
const bytes=640*480*4;
const data=fs.readFileSync('./fixtures.rgba');
let stats={},times=[];
for(let k=0;k<tests.length;k++){
 const [group,expect]=tests[k],a=performance.now();
 const objects=DiceVision.detect({data:data.subarray(k*bytes,(k+1)*bytes), width:640,height:480});
 const dt=performance.now()-a; times.push(dt);
 const chosen=objects.map(o=>o.value), match=JSON.stringify(chosen)===JSON.stringify(expect);
 if(!stats[group])stats[group]={passed:0,total:0};
 stats[group].total++; stats[group].passed+=Number(match);
 if(!match||k===0)console.log(k,group,expect,objects);
}
times.sort((a,b)=>a-b);console.log(stats,'median',times[times.length>>1].toFixed(1),'ms');


if (Object.values(stats).some(s=>s.passed!==s.total)) process.exitCode=1;
