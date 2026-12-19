(function(){
'use strict';
const defs=[
 ['sum','总价','money','报价金额|成交金额|投标报价|合同总金额|合同总价|合同金额|总报价|合计金额|总费用|工程款总额|总金额|总价款|总价|报价|总计|合计|总款|总额|价款|一共|总共|总成本|预算|成交价|金额|价格'],
 ['unit','单价','money','每套价格|每台价格|单价|每台|每套'],
 ['pre','首付','mix','预付金额|首付款金额|首付金额|预付款金额|预付款比例|首付款比例|首付比例|预付比例|首付款|预付款|首期款|首笔款|首付|预付|先付|先交|预交'],
 ['deposit','定金','mix','定金金额|定金'],['booking','订金','mix','订金'],['balance','尾款','mix','尾款金额|尾款比例|尾款|余款|尾付'],
 ['retain','质保金','mix','质量保证金|质保金|保修金'],
 ['time','工期','time','施工周期|施工期|施工时长|安装周期|工程周期|项目周期|建设周期|工期|周期'],
 ['ship','交期','time','交付周期|交货周期|交货期|交付时间|交货时间|交付期|交期|交货|交付|到货|发货期|发货'],
 ['tax','税率','rate','增值税税率|税率|税点|开票点数|开票税率|增值税|开票'],
 ['fix','保修','time','免费保修期|免费保修|保修期|质保期|质保|保修|保质期'],
 ['pay','账期','time','付款周期|结算周期|回款周期|付款期限|付款期|账期|结算期|回款期|支付期限'],
 ['freight','运费','money','运输费|运费|配送费'],
 ['vat','含税口径','vat','不含税|未含税|不含增值税|含增值税|包税|不包税|未税|含税|税前|税后|税另计|另加税']
];
const aliases=new Map();
for(const d of defs)for(const key of d[3].split('|'))aliases.set(key,d);
const terms=new RegExp([...aliases.keys()].sort((a,b)=>b.length-a.length).join('|'),'gu');
const numeral='[零〇一二两三四五六七八九十百千万亿0-9]+(?:[.点][零〇一二三四五六七八九0-9]+)?(?:万|亿)?';
const numbers=new RegExp('(百分之)?(?:¥)?('+numeral+')(成半|成[一二三四五六七八九0-9]?|%|个百分点|个点|点|人民币|块钱|元|块|工作日|工作天|自然日|日历天|天|日|星期|周|个半月|个月|月|年半|年)?','gu');
const digits='零一二三四五六七八九';
const traditional={'〇':'零','两':'二','壹':'一','贰':'二','叁':'三','肆':'四','伍':'五','陆':'六','柒':'七','捌':'八','玖':'九','拾':'十','佰':'百','仟':'千','萬':'万','億':'亿','圓':'元','圆':'元'};
function norm(x){
 return x.normalize('NFKC').replace(/[〇两壹贰叁肆伍陆柒捌玖拾佰仟萬億圓圆]/gu,c=>traditional[c])
 .replace(/(\d),(?=\d{3}(?!\d))/g,'$1').replace(/[ \t\u00a0]+/g,'').replace(/人民幣/g,'人民币').replace(/个(工作日|工作天|自然日|日历天)/g,'$1');
}
function numeric(s){
 s=s.replace(/[零一二三四五六七八九]/g,c=>digits.indexOf(c)).replace('点','.');
 if(/^\d+(?:\.\d+)?$/.test(s))return Number(s);
 if(/^[0-9]+[百千万]([1-9])$/.test(s))return NaN; // “一万二” 等略写需确认
 for(const [unit,base] of [['亿',1e8],['万',1e4],['千',1e3],['百',100],['十',10]]){
   if(!s.includes(unit))continue;
   const parts=s.split(unit); if(parts.length!==2)return NaN;
   const [a,b]=parts;
   return (a?numeric(a):unit==='十'?1:NaN)*base+(b?numeric(b):0);
 }
 return NaN;
}
function parseValue(mode,part){
 if(mode==='time'){
   part=part.replace(/([零一二三四五六七八九十百0-9]+)年零?([零一二三四五六七八九十0-9]+)个?月/g,(m,a,b)=>{
     const y=numeric(a),mo=numeric(b);
     return y<1000&&mo<12?(12*y+mo)+'个月':m;
   }).replace(/^半年/,'6个月');
 }
 const out=[];
 for(const m of part.matchAll(numbers)){
   const [,prefix,raw,suffix='']=m;
   let n=numeric(raw), u='';
   if(!Number.isFinite(n)||n<0||n>1e12)continue;
   const lead=part.slice(Math.max(0,m.index-3),m.index);
   if(/[−负]$/.test(lead)&&m.index>0)continue;
   if(prefix||/^(%|个点|点|个百分点)$/.test(suffix))u='%';
   else if(suffix.startsWith('成')){
     n=n*10+(suffix[1]==='半'?5:suffix[1]?numeric(suffix[1]):0);u='%';
   }else if(/^(元|块|块钱|人民币)$/.test(suffix)||/[万亿]/.test(raw)||m[0].includes('¥'))u='元';
   else if(suffix==='工作日'||suffix==='工作天')u='工作日';
   else if(['日','天','自然日','日历天'].includes(suffix))u='天';
   else if(suffix==='星期'||suffix==='周'){n*=7;u='天';}
   else if(suffix==='年'||suffix==='年半'){n=n*12+(suffix==='年半'?6:0);u='个月';}
   else if(['个半月','个月','月'].includes(suffix)){n+=suffix==='个半月'?.5:0;u='个月';}
   else if(suffix===''&&mode==='rate'&&n<=100)u='%';
   else if(suffix===''&&mode==='money'&&!/^[一二三四五六七八九]$/.test(raw))u='元';
   else if(suffix===''&&mode==='mix'&&n>100)u='元';
   if(!u)continue;
   if(mode==='time' && !['天','工作日','个月'].includes(u))continue;
   if(mode==='rate'&&u!=='%'||mode==='money'&&u!=='元'||mode==='mix'&&!['元','%'].includes(u))continue;
   if(u==='%'&&n>100)continue;
   n=+n.toFixed(6);
   out.push({n,u,text:format(n,u)});
 }
 return out;
}
function format(n,u){
 if(u==='元'&&n>=10000&&Number.isInteger(n/100))return +(n/10000).toFixed(4)+'万元';
 if(u==='元')return n.toLocaleString('zh-CN',{maximumFractionDigits:6})+u;
 return n+u;
}
function extract(src){
 const all=new Map();
 const insert=(d,raw,values,uncertain=false)=>{
   const key=d[0];
   if(!all.has(key))all.set(key,{refs:[],values:new Map(),uncertain:false});
   const x=all.get(key);
   x.refs.push(raw.trim());
   x.uncertain||=uncertain;
   for(const v of values)x.values.set(v.u+'_'+v.n,v);
 };
 const lines=src.split(/[\n\r;；。!！?？、]|[,，](?![0-9０-９]{3}(?![0-9０-９]))/u).map(x=>x.trim()).filter(Boolean);
 for(const raw of lines){
   const part=norm(raw);
   const hits=[...part.matchAll(terms)];
   if(!hits.length){
     if(/(元|万|¥)/.test(part)&&/^([¥0-9零一二三四五六七八九十百千万亿]|人民币)/.test(part))insert(defs[0],raw,parseValue('money',part));
     continue;
   }
   for(let i=0;i<hits.length;i++){
     const hit=hits[i],d=aliases.get(hit[0]),mode=d[2];
     const next=hits[i+1]?.index??part.length;
     if(mode==='vat'){
       const inclusive=['含税','包税','税后','含增值税'].includes(hit[0]);
       insert(d,raw,[{n:+inclusive,u:'税',text:inclusive?'含税':'未含税'}]);
       const vatValue=part.slice(hit.index+hit[0].length,next);
       if(/[%]|个点|百分之/.test(vatValue)){
         const tax=parseValue('rate',vatValue);
         if(tax.length)insert(defs.find(([k])=>k==='tax'),raw,tax);
       }
       continue;
     }
     const after=part.slice(hit.index+hit[0].length,next);
     const fragment=i===0?part.slice(0,hit.index):i===hits.length-1?part.slice(hits[i-1].index,hit.index):'';
     let s=after;
     if(!s&&i===0)s=fragment;
     if(!s&&i>0&&i===hits.length-1&&aliases.get(hits[i-1][0])[2]==='vat')s=fragment;
     if(i===0&&hit.index>0&&!parseValue(mode,s).length&&/[0-9零一二三四五六七八九十]/.test(fragment))s=fragment;
     const unsure=/[~～至–—]|[0-9万千百十%元天]+(?:到|-)[0-9一二三四五六七八九十]|起算|约(?!定)|(?:再|要|增|外|另|多|上|下)?加(?!税)|减少|增加|上调|下调|压缩|缩短|延期|不超过|不少于|最多|至少|以上|以内|约为|暂定|大约|不低于|不高于|上下|美元|美金|港币|欧元/.test(s)
       ||/[0-9]{4}年[0-9]/.test(s)||/^\D*[负−-]\d/.test(s)
       ||(/[0-9]{1,2}月[0-9]{1,2}[号日]/.test(s));
     const vals=parseValue(mode,s);
     if(!vals.length&&mode==='money'&&i===0&&hits[1]&&aliases.get(hits[1][0])[2]==='vat'){
       vals.push(...parseValue(mode,part.slice(hits[1].index+hits[1][0].length,hits[2]?.index??part.length)));
     }
     insert(d,raw,vals,unsure);
   }
 }
 return all;
}
function getCell(bucket){
 if(!bucket)return {missing:true,text:'未提及',raw:''};
 const values=[...bucket.values.values()],raw=[...new Set(bucket.refs)].join('；');
 if(values.length!==1||bucket.uncertain)return {ambiguous:true,text:values.length>1?'多个数值':values[0]?'需核实':'未匹配数值',raw};
 return {...values[0],raw};
}
function compare(a,b){
 const A=extract(a),B=extract(b),rows=[];
 for(const [key,name] of defs){
   if(!A.has(key)&&!B.has(key))continue;
   const x=getCell(A.get(key)),y=getCell(B.get(key));
   let kind='same',note='一致',q='双方都按'+x.text+'执行吗？';
   if(x.ambiguous||y.ambiguous){
     kind='ask';note='待核对';q=name+'的确切约定是什么？';
   }else if(x.missing||y.missing){
     kind='miss';note=x.missing?'新增提及':'现场未提';
     q=x.missing?name+'应补写为'+y.text+'吗？':name+'仍按'+x.text+'执行吗？';
   }else if(x.u!==y.u){
     kind='ask';note='口径不同';q=name+'按什么单位核算？';
   }else if(x.n!==y.n){
     kind='diff';
     const diff=+(y.n-x.n).toFixed(6);
     note=x.u==='税'?'口径变化':(diff>0?'+':'−')+format(Math.abs(diff),x.u==='%'?' 个百分点':x.u);
     q=name+'确定改为'+y.text+'吗？';
     if(key==='sum')q='总价改为'+y.text+'，还有额外费用吗？';
     if(key==='time'||key==='ship')q=name+'改为'+y.text+'，从哪天起算？';
     if(key==='pre')q='首付调整为'+y.text+'，何时支付？';
     if(key==='fix')q='保修改为'+y.text+'，何时起算？';
     if(key==='vat')q='最终总价是否包含税费？';
   }
   rows.push({key,name,x,y,kind,note,q});
 }
 return rows.sort((a,b)=>['diff','ask','miss','same'].indexOf(a.kind)-['diff','ask','miss','same'].indexOf(b.kind));
}

function mountQuote(container,hud){
 const samples=[
   ['含税总价 128,000 元，工期 45 天。首付 30%，税率 13%，保修两年。','含税总价 13.8 万元，工期六十天。预付四成，税率 13%，质保一年。'],
   ['设备报价 8.6 万元（未含税），交货期 20 个工作日。首付百分之二十，质保 24 个月。','报价 86,000 元含税，交货 20 天，首付两成，另收运费 600 元。']
 ];
 const root=document.createElement('div');
 root.className='ljQuote';
 const make=(parent,tag,cls='',txt='')=>{
   const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=txt;parent.append(e);return e;
 };
 const click=(par,cls,txt,fn)=>{const el=make(par,'button',cls,txt);el.type='button';el.onclick=fn;return el;};
 make(root,'style','',css);
 const layout=make(root,'div','q-layout');
 const main=make(layout,'section','q-card');
 const head=make(main,'div','q-head');
 make(head,'h2','','谈单核对');
 const action=make(head,'div','q-tools');
 const sampleA=click(action,'','装修示例',()=>load(0));
 const sampleB=click(action,'','设备示例',()=>load(1));
 click(action,'q-clear','清空',()=>{load(-1);inputs[0].focus();});
 make(main,'p','q-intro','粘贴两份文字，核对数字变化。只在本机处理，无需录音。');
 const boxes=make(main,'div','q-inputs');
 const inputs=['原报价或协议','现场新说法'].map((hint,i)=>{
   const label=make(boxes,'label','q-entry');
   make(label,'span','',hint);
   const field=make(label,'textarea');
   field.rows=4;field.placeholder=i?'例如：总价 8.5 万元，首付三成。':'例如：总价 80,000 元，首付 20%。';
   field.spellcheck=false;field.autocomplete='off';field.maxLength=24000;
   field.oninput=()=>{selected='';seen=-1;refresh();};
   return field;
 });
 const heading=make(main,'div','q-head q-title');
 make(heading,'h3','','逐项对照');
 const tally=make(heading,'span','q-counter');
 tally.setAttribute('role','status');
 const cols=make(main,'div','q-grid q-cols');
 ['项目','原报价','现场说法','差异'].forEach(x=>make(cols,'span','',x));
 const list=make(main,'div','q-items');
 const guide=make(main,'small','q-foot','点击一行同步到镜片。只比较识别出的条款，请对照原文确认。');
 const side=make(layout,'section','q-card q-side');
 const top=make(side,'div','q-head');
 make(top,'h3','','镜片预览');const number=make(top,'small','q-counter');
 const lens=make(side,'div','q-lens');
 const name=make(lens,'span');const big=make(lens,'strong');const delta=make(lens,'span');
 make(side,'h3','q-ask','追问一句');
 const follow=make(side,'p','q-follow');
 const next=click(side,'primary q-next','下一条',()=>step());
 const source=make(side,'div','q-source');
 make(source,'h3','','原文核对');
 const refs=['原报价','现场说法'].map(x=>{make(source,'small','',x);return make(source,'div','q-raw');});
 const details=make(side,'details','q-help');make(details,'summary','','核对范围与限制');
 make(details,'p','','识别总价、单价、定金、首付、尾款、运费、税率、含税口径、工期、交期、保修和账期等。建议每条写明名称、数值和单位，并用逗号或换行分开。');
 make(details,'p','','按人民币计算。1 年折为 12 个月，周按 7 天，工作日与自然日分开。不能自动换算月与天，也不能推断税费是否已计入其他金额。多项目、日期、区间、同一字段多次改口请人工核实。每栏最多 24,000 字。');
 container.replaceChildren(root);
 let rows=[],priority=[],buttons=[],selected='',seen=0,disposed=false;
 function select(key){
   if(disposed)return;
   const r=rows.find(item=>item.key===key);
   selected=r?.key||'';
   buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(rows[i].key===selected)));
   if(!r){
     number.textContent='';name.textContent='等待核对';big.textContent='暂无可核对条款';
     delta.textContent='输入带单位的金额或期限';
     follow.textContent='比如「总价是多少，包含税费吗？」';
     source.hidden=true;next.disabled=true;next.textContent='下一条';
     hud('谈单核对','暂无可核对条款','请补充条款名、数字和单位');
     return;
   }
   const idx=priority.indexOf(r);
   const label=({same:'一致',miss:'缺项',diff:'变更',ask:'待核对'})[r.kind];
   number.textContent=idx>=0?(idx+1)+' / '+priority.length:'已核对';
   name.textContent=r.name+'  ·  '+label;
   big.textContent=r.kind==='same'?r.y.text:r.x.text+' → '+r.y.text;
   delta.textContent=r.note;
   follow.textContent=r.q;
   source.hidden=false;
   refs[0].textContent=r.x.raw||'没有找到该条款';refs[1].textContent=r.y.raw||'没有找到该条款';
   next.disabled=priority.length<2&&idx===0;
   next.textContent=priority.length<2&&idx===0?'已核对这一项':(idx<0?'返回待核对项':(priority[0]?.kind==='same'?'下一条':'下一处待核对'));
   const hudTitle=idx>=0?label+' '+(idx+1)+' / '+priority.length:label;
   hud(hudTitle,r.name+'  '+big.textContent,r.q);
 }
 function step(){
   if(!priority.length||disposed)return;
   const idx=priority.findIndex(r=>r.key===selected);
   select(priority[(idx+1)%priority.length].key);
 }
 function refresh(){
   [sampleA,sampleB].forEach((b,i)=>b.setAttribute('aria-pressed',String(seen===i)));
   const [a,b]=inputs.map(x=>x.value.trim());
   rows=compare(a,b);
   priority=rows.filter(r=>r.kind!=='same');
   const changes=rows.filter(r=>r.kind==='diff').length;
   const pending=priority.length-changes;
   tally.textContent=rows.length?changes+' 处变化 · '+pending+' 项待核对 · '+(rows.length-priority.length)+' 项一致':'未匹配';
   if(!priority.length)priority=rows.slice();
   list.replaceChildren();cols.hidden=!rows.length;guide.hidden=!rows.length;
   buttons=rows.map(r=>{
     const el=click(list,'q-grid q-item q-'+r.kind,'',()=>select(r.key));
     make(el,'strong','',r.name);make(el,'span','',r.x.text);make(el,'span','q-y',r.y.text);make(el,'b','q-note',r.note);
     return el;
   });
   if(!rows.length)make(list,'p','q-empty',a||b?'没有匹配到条款。试试「总价 12 万元，工期 30 天」。':'输入两份文字，或点击上方示例体验。');
   select(selected||priority[0]?.key);
 }
 function load(i){
   seen=i;selected='';inputs.forEach((x,k)=>{x.value=samples[i]?.[k]||'';});refresh();
 }
 load(0);
 const cleanup=()=>{disposed=true;root.remove();};
 cleanup.next=step;return cleanup;
}
const css=`
.ljQuote{container-type:inline-size;min-width:0;width:100%;grid-column:1/-1;color:#f6f8f7;font:inherit}
.ljQuote *{box-sizing:border-box}
.ljQuote .q-layout{display:grid;grid-template-columns:minmax(0,1.95fr) minmax(260px,1fr);align-items:start;gap:16px}
.ljQuote .q-card{min-width:0;border:1px solid #323939;background:#191e1f;padding:clamp(15px,2cqw,26px);border-radius:22px}
.ljQuote .q-head,.ljQuote .q-tools{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.ljQuote .q-tools{gap:5px;justify-content:flex-start}
.ljQuote .q-tools button{font-size:13px;padding:7px 11px;background:#252e2d;border-radius:9px;color:#e4eeeb;border:1px solid #374340}
.ljQuote .q-tools button[aria-pressed=true]{background:#21372f;color:#9af2c4;border-color:#416252}
.ljQuote .q-tools button:hover{border-color:#88d1ad}
.ljQuote .q-tools .q-clear{color:#aebbb6;background:transparent;border-color:transparent}
.ljQuote .q-intro{line-height:1.6;margin:9px 0 17px;color:#a5b4b1;font-size:14px}
.ljQuote .q-inputs{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ljQuote .q-entry{display:block;min-width:0;font-size:14px;color:#d1dfda}
.ljQuote .q-entry textarea{display:block;margin:7px 0 0;background:#0e1415;border:1px solid #374442;border-radius:13px;color:#e8f4ee;width:100%;resize:vertical;padding:13px;min-height:110px;line-height:1.65;font:inherit;line-height:1.65}
.ljQuote .q-entry textarea:focus{outline:1px solid #9af2c4}
.ljQuote .q-title{margin:23px 0 12px}
.ljQuote .q-counter{color:#9af2c4;font-size:13px}
.ljQuote .q-grid{display:grid;grid-template-columns:0.72fr 1fr 1fr 1.08fr;gap:7px;align-items:center;text-align:left;padding:11px 12px}
.ljQuote .q-cols{color:#98a6a4;font-size:13px;padding-top:0;padding-bottom:6px}
.ljQuote .q-items{display:grid;gap:5px}
.ljQuote .q-item{min-height:49px;width:100%;background:#202728;border:1px solid transparent;border-radius:10px;color:#e3eeea;font:inherit;font-size:14px;white-space:normal;overflow-wrap:anywhere}
.ljQuote .q-item span{color:#b0bfbb}.ljQuote .q-item .q-y{color:#eff8f6}
.ljQuote .q-item:hover{border-color:#4b5c58}
.ljQuote .q-item[aria-pressed=true]{background:#1f332d;border-color:#6aa78a}
.ljQuote .q-item .q-note{color:#ffce89;font-size:13px;font-weight:600}
.ljQuote .q-same .q-note{color:#9bb5aa}.ljQuote .q-ask .q-note,.ljQuote .q-miss .q-note{color:#a0c9fc}
.ljQuote .q-foot,.ljQuote .q-source small{display:block;font-size:13px;color:#99aaa6;margin-top:12px}
.ljQuote .q-empty{border:1px dashed #444d4a;color:#c0d4ca;padding:24px;border-radius:11px;margin:0}
.ljQuote .q-lens{display:flex;align-items:center;flex-direction:column;text-align:center;gap:12px;margin-top:17px;padding:20px 12px;border:1px solid #2b4339;border-radius:16px;color:#8ed9ac;background:radial-gradient(ellipse at 50% 50%,#14271f,#09110f);font-size:14px;overflow-wrap:anywhere}
.ljQuote .q-lens strong{font-size:clamp(20px,2.15cqw,27px);color:#a3ffd3;line-height:1.4;text-wrap:balance}
.ljQuote .q-side>.q-ask{margin:23px 0 7px;color:#adbfba;font-size:14px}
.ljQuote .q-follow{font-size:18px;color:#f6fbf9;min-height:55px;line-height:1.56;margin:0 0 12px}
.ljQuote .q-next{display:block;width:100%;padding:12px;border:none;background:#9af2c4;color:#0a3023;border-radius:12px;font-weight:700}
.ljQuote .q-next:disabled{opacity:.55}
.ljQuote .q-source,.ljQuote .q-help{border-top:1px solid #343d3c;margin:18px 0 0;padding-top:16px}
.ljQuote .q-raw{margin-top:3px;font-size:14px;color:#dae6e1;overflow-wrap:anywhere;max-height:144px;overflow:auto}
.ljQuote .q-help summary{font-size:13px;color:#a8bbb3;cursor:pointer}
.ljQuote .q-help p{font-size:13px;color:#b1c5bf;margin:10px 0}
@container (max-width:815px){.ljQuote .q-layout{grid-template-columns:1fr}.ljQuote .q-card{padding:16px}.ljQuote .q-follow{min-height:0}}
@container (max-width:510px){.ljQuote .q-inputs{grid-template-columns:1fr}.ljQuote .q-entry textarea{min-height:86px;height:98px;padding:9px}.ljQuote .q-grid{padding:10px 6px;gap:5px;grid-template-columns:.8fr 1fr 1fr 1fr;font-size:13px}.ljQuote .q-item .q-note{font-size:12px}.ljQuote .q-card{padding:13px}.ljQuote .q-head h2{font-size:21px}.ljQuote .q-tools button{font-size:12px;padding:7px 8px}.ljQuote .q-title{gap:5px;margin:17px 0 7px}.ljQuote .q-counter{font-size:12px}}
`;
window.mountQuote=mountQuote;
})();