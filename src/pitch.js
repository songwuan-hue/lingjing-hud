/* Local pitch review. No persistence or network access. All ratios use [0,1]. */
(function(root){
'use strict';
const demo='创业者：我们已经签约了100家客户。\n投资人：真正付费的有几家？\n创业者：目前只有3家付费。';
const good='创业者：截至本月，已有100家企业签约。其中36家已经付费。\n投资人：有多少家到期后继续付费？\n创业者：续约数据需要会后提供。';
const tidy=s=>String(s??'').normalize('NFKC').trim().replace(/(\d),(?=\d{3}(?!\d))/g,'$1');
const has=s=>tidy(s)!=='';
const clean=s=>tidy(s).replace(/\s+/g,'');
const compact=(s,n)=>s.length<=n?s:s.slice(0,n-1)+'…';
const pct=x=>x==null?'—':x>0&&x<.0001?'<0.01%':x<1&&x>.9999?'>99.99%':+(x*100).toFixed(2)+'%';
function count(raw){
  let s=clean(raw).replace(/[〇两]/g,c=>c==='〇'?'零':'二').replace(/[零一二三四五六七八九]/g,c=>'零一二三四五六七八九'.indexOf(c));
  if(!s||s.length>21)return null;
  function parse(t){
    if(/^\d+$/.test(t))return Number(t);
    if(/^\d+\.\d+[万亿]$/.test(t))return Number(t.slice(0,-1))*(t.endsWith('亿')?1e8:1e4);
    if(/[百千万亿][1-9]$/.test(t))return NaN; // omitted units such as 一百二
    for(const [u,n] of [['亿',1e8],['万',1e4],['千',1e3],['百',100],['十',10]]){
      if(!t.includes(u))continue;
      const [a,b,c]=t.split(u);
      if(c!==undefined||(!a&&u!=='十'))return NaN;
      const left=a?parse(a):1,right=b?parse(b):0;
      return left>0&&right<n?left*n+right:NaN;
    }
    return NaN;
  }
  const v=parse(s);
  return Number.isSafeInteger(v)&&v>=0&&v<=1e12?v:null;
}
const words={signed:'签约|签了约|签单|签下|签订合同|签了合同|签署合同|签合同|签了|签完合同',paid:'付费|付款|付了费|付过费|付了款|付过款|付过钱|付了钱|付钱|买单|已付|缴费|交费|已回款|已到账|已收款'};
const labels=new RegExp('('+words.signed+')|('+words.paid+')','g');
const number=/[0-9零〇一二两三四五六七八九十百千万亿]+(?:\.\d+[万亿]?)?/g;
const approximate=/意向|目标|预计|预期|计划|争取|将会|将要|力争|可能|有望|打算|准备|拟签|快要|尚未|尚无|未能|没有|未签|未付|待签|待付|暂未|未曾|没付|没签|不含|不算|不付|拟付|愿意|愿付|承诺|潜在|有意|至少|至多|不少于|不超过|大约|近乎|近\d|约有|超过|多于|少于|不到|超出|将近|余家|多家|左右|以上|以下|或许|估计|假设|如果|比如|假如/;
function kind(m){return m[1]?'signed':'paid'}
function extract(text){
  const src=tidy(text).replace(/[ \t\r“”"'‘’]/g,'').replace(/(签约|付费|付款)(客户|企业|用户)?(数)?[:：]/g,'$1$2$3')
    // Spoken transcripts can concatenate the question and reply without punctuation.
    .replace(/(?:真正|实际|已经|究竟|到底|请问|那|其中|目前)?(?:付费|付款|付钱|付了钱|付了款)(?:的|客户|公司|企业|的客户|的公司)?(?:到底|究竟|现在|目前)?(?:是|有|还有)?(?:几家|多少家?|几户|几人)(?:呢|呀|啊)?|(?:其中有|到底有|有)?(?:几家|几户|多少家?)(?:是真正|真正|实际|已经|已)?(?:付费|付款|付钱|付了钱|付了款)(?:了|的)?(?:呢|呀|啊)?/g,'。$&？');
  const found={signed:[],paid:[]};
  let pending='',ignored=false;
  const segments=src.replace(/(\d)\.(?=\d)/g,'$1∎').replace(/[。；;，,？?!！、\n.]/g,m=>m+'\x01').split('\x01');
  for(let segment of segments){
    segment=segment.replace(/∎/g,'.').replace(/\.$/,'');
    let part=segment.replace(/[。；;，,？?!！、\n]$/,'').replace(/^(?:发言人\d*|项目方|答|问|创业者|投资人|创始人|投资者|回答|公司|董事长|CEO|甲|乙|[a-zA-Z])[:：]/,'');
    if(!part||/^(?:了|呢|吗|吧|呀|啊|呃|嗯|哦)+$/.test(part))continue;
    const tags=[...part.matchAll(labels)], last=tags[tags.length-1];
    const question=/[?？]$/.test(segment)||/有几家|几家|多少|几位|几名|几户|几个|几人|吗$|呢$/.test(part);
    const prior=pending;
    pending='';
    if(last&&question){pending=kind(last);continue}
    if(question)continue;
    if(!last&&!prior)continue;
    if(approximate.test(part)||/(?:约|超|近)(?:有)?[零一二两三四五六七八九十百千万0-9]/.test(part.replace(/签约/g,''))||/(?:到|至|[-~–—])\d+家/.test(part)){
      ignored=true;continue;
    }
    const nums=[...part.matchAll(number)];
    if(!nums.length&&last&&/(?:签约|付费|付款)(?:客户|用户|客户数|的)?(?:是|有|为)?$/.test(part))pending=kind(last);
    let used=new Set();
    for(let k=0;k<nums.length;k++){
      const m=nums[k], val=count(m[0]), pre=part.slice(0,m.index), post=part.slice(m.index+m[0].length);
      const unit=post.match(/^(个客户|个用户|家|户|名|位|人|个(?!月|亿|万|人次)|客户|用户|企业)/)?.[0];
      if(val===null||/[-负−第约~～+>欧$¥￥><≤≥]$/.test(pre.replace(/签约$/,'签'))||/^(万|多|余|来|[~～+\-%元块美年天日期月周季]|个点|左右|以上|以下)/.test(post)||/百分之$/.test(pre))continue;
      if(unit&&/^(?:未|没|暂未|仍未|尚未|还没|不|不愿|愿意|意向|计划|预计|潜在|申请|准备)/.test(post.slice(unit.length)))continue;
      const previous=nums[k-1], next=nums[k+1];
      const left=tags.slice().reverse().find(x=>x.index<m.index&&x.index>=(previous?previous.index+previous[0].length:0)&&!used.has(x));
      const right=tags.find(x=>x.index>=m.index+m[0].length&&x.index<(next?.index??part.length)&&!used.has(x));
      let label=null;
      if(left&&m.index-left.index-left[0].length<=12&&!/(?:率|金额|销售额|合同额|单价|笔数|比例|营收|收入|成本|订单|每家|意向|试用|免费|增长|预计|预计有|净增|新增|取消|流失)/.test(pre.slice(left.index)))label=left;
      else if(right&&right.index-m.index-m[0].length<=10&&!/^(?:试用|免费|意向|拟|已流失|新增)/.test(post.slice((unit||'').length)))label=right;
      const reply=prior&&!label&&pre.length<=14&&post===''&&/^(?:只有|目前|现在|仅有|一共|就|就有|就只有|是|有|才|才有)*$/.test(pre);
      if(!unit&&!reply&&(!label||post!==''||label!==left))continue;
      if(!label&&(!prior||nums.length!==1||pre.length>14))continue;
      if(label)used.add(label);
      const key=label?kind(label):prior;
      found[key].push({val,unit:unit||'',evidence:compact(part,72)});
    }
  }
  return {found,ignored};
}
function benchmark(input){
  const goal=tidy(input.goal), horizon=tidy(input.horizon),samples=count(input.samples),hits=count(input.hits);
  const bad=message=>({valid:false,rate:null,low:null,high:null,message,goal,horizon,samples,hits});
  if(![goal,horizon,input.samples,input.hits].some(has))return bad('同类样本不足，无法估计项目成功率。');
  if(!goal||!/[0-9一二两三四五六七八九十百半]|本月|下月|本季|下季|年底|年末|明年|次年|当年|本财年|下财年|半年|本周|下周/.test(horizon)||/^(?:成功|目标|达标|无|未知|不详|-+|待定|不确定)$/.test(goal)||/^(?:无|不详|未知|-+|待定|不确定|0+(?:年|个月|月|天)?内?)$/.test(horizon))return bad('先写明可核对的目标和观察期限。');
  if(samples===null||samples<1||hits===null||hits>samples)return bad('样本数须为正整数，达标数须在 0 与样本数之间。');
  // Two-sided Wilson score interval, not an individual prediction.
  const z=1.959963984540054,q=z*z,p=hits/samples;
  const c=(hits+q/2)/(samples+q),e=z*Math.sqrt(hits*(1-p)+q/4)/(samples+q);
  const low=hits===0?0:Math.max(0,c-e),high=hits===samples?1:Math.min(1,c+e);
  const message=(samples<30?'样本较少，结果对个别项目敏感。':'')+'只反映这批项目的历史表现，不能预测单个项目。';
  return {valid:true,rate:p,low,high,message,goal,horizon,samples,hits};
}
function screen(input,signed,paid,conversion,why,unit){
  const raw=clean(input.threshold).replace(/%$/,'');
  const threshold=input.threshold==null?20:/^(?:\d+|\d*\.\d{1,2})$/.test(raw)&&+raw>=0&&+raw<=100?+raw:null;
  const minimum=input.minimum==null?30:count(input.minimum);
  let decision='待核实', reason='', detail='';
  if(threshold===null||minimum===null){
    reason='检查初筛门槛';detail='比例填 0–100，样本填非负整数';
  }else if(conversion===null){
    reason=why.startsWith('缺少同批付费')?'还缺付费数':why.startsWith('缺少同批签约')?'还缺签约数':why.startsWith('未提取')?'还缺客户数':'核对原始数据';
    detail=reason==='还缺付费数'?'签约 '+signed+' '+unit+' · 几'+unit+'已付费？':reason==='还缺签约数'?'付费 '+paid+' '+unit+' · 几'+unit+'签约？':why;
  }else if(signed<minimum){
    reason='样本不足';detail='签约 '+signed+' '+unit+' < '+minimum+' '+unit+' · 转化 '+pct(conversion);
  }else{
    const pass=paid*10000>=signed*Math.round(threshold*100);
    decision=pass?'可投':'暂不投';reason=pass?'进入尽调':'低于门槛';
    const rounded=+(conversion*100).toFixed(2);
    const actual=rounded===threshold&&paid*10000!==signed*Math.round(threshold*100);
    const compare=actual?(pass?'高于 ':'低于 '):pct(conversion)+(pass?' ≥ ':' < ');
    detail='付费 '+paid+'/'+signed+' · '+compare+threshold+'%';
    if(detail.length>40)detail='付费转化 '+compare+threshold+'%';
  }
  return {decision,reason,detail,threshold,minimum};
}
function analyze(data={}){
  const input=typeof data==='string'?{text:data}:data||{}, text=tidy(input.text).slice(0,16000);
  const {found,ignored}=extract(text), risks=[],questions=[],notes=[],manual={},evidence={}, history=benchmark(input);
  function field(key,name){
    const values=[...new Set(found[key].map(a=>a.val))];
    manual[key]=has(input[key]); evidence[key]=found[key].map(a=>a.evidence);
    if(manual[key]){
      const n=count(input[key]);
      if(n===null)notes.push(name+'请填写非负整数');
      else if(values.length&&!values.includes(n))risks.push(name+'已手动改写，与原稿不同，请核对。');
      return n;
    }
    if(values.length>1)notes.push(name+'有多组数字，请选定同一批客户');
    return values.length===1?values[0]:null;
  }
  const signed=field('signed','签约数'),paid=field('paid','付费数');
  const customerUnit=(found.signed[0]?.unit||found.paid[0]?.unit||'家');
  const unit=/^(人|位|名|个用户|用户)$/.test(customerUnit)?'人':customerUnit==='户'?'户':'家';
  if(!manual.signed&&!manual.paid&&signed!=null&&paid!=null){
    const kindOfUnit=x=>/^(家|企业)/.test(x)?1:/^(人|位|名|个用户|用户)/.test(x)?2:0;
    if(kindOfUnit(found.signed[0].unit)*kindOfUnit(found.paid[0].unit)===2)notes.push('客户单位不一致，请统一口径后手填');
  }
  if(signed===0)notes.push('签约数为 0，不能作为分母');
  if(signed!=null&&paid!=null&&paid>signed)notes.push('付费数超过签约数，请核对范围和时间');
  const conversion=!notes.length&&signed!=null&&paid!=null?paid/signed:null;
  const why=notes[0]||(signed==null&&paid==null?'未提取到签约数和付费数':signed==null?'缺少同批签约数':paid==null?'缺少同批付费数':'');
  if(notes.length){
    risks.unshift(...notes);
    questions.push('把同一天、同一批客户的签约数和付费数分别列出来，可以吗？');
  }else if(conversion!=null){
    if(signed>paid)risks.unshift('按同一批客户计算，还有 '+(signed-paid)+' '+unit+'未计入付费。签约数不能直接当作付费数。');
    else risks.unshift('请查验全部付费客户的到账记录，排除试用金、退款和重复账户。');
    if(paid>0)questions.push('这 '+paid+' '+unit+'实收了多少钱？能调出合同和到账记录吗？');
    if(signed>paid)questions.push('剩下的 '+(signed-paid)+' '+unit+'里，几'+unit+'还在试用，几'+unit+'已经到期未付？');
    questions.push('到期的付费客户中，有几'+unit+'按原价续约？');
  }else if(signed!=null){
    risks.unshift('签约不能证明到账。缺少同批付费数，暂不计算转化率。');
    questions.push('这 '+signed+' '+unit+'里，真正付费的有几'+unit+'？');
  }else if(paid!=null){
    risks.unshift('缺少签约总数，无法核对付费转化率。');
    questions.push('这批付费客户对应多少'+unit+'去重后的签约客户？');
  }else if(text){
    questions.push('截至同一天，签约和实际付费各有多少家？');
  }
  function flag(pattern,risk,q){
    if(!pattern.test(text))return;
    risks.push(risk);questions.push(q);
  }
  flag(/GMV|交易额|流水|合同额|合同总额|签约额|订单额|开票额/i,'交易总额、合同金额和实际收入需要分开核对。','扣除退款和代收款后，净收入和银行到账分别是多少？');
  flag(/注册|下载|安装量|累计用户|激活|日活|月活/,'注册或下载量可能包含重复用户，不能直接代表留存。','最近 30 天有多少去重活跃用户？首月留存是多少？');
  flag(/意向|试点|试用|潜在客户|框架协议|免费体验/,'意向、免费试用和正式付费应分别统计。','哪些合同有最低采购承诺？哪些仍在试点？');
  flag(/同比|环比|增速|增长|翻倍|翻了|暴涨/,'增长幅度需要对照起点和统计周期。','上期基数和本期实际值是多少？两期统计范围一致吗？');
  flag(/毛利|利润|盈利|扭亏|赚了/,'利润口径可能遗漏渠道、获客或履约成本。','扣除获客、退货、交付和售后成本后，每单还剩多少？');
  flag(/第一|唯一|垄断|市占|行业领先|市场占有率/,'市场排名要看统计范围和外部依据。','排名由谁统计？覆盖哪些地区、产品和时间段？');
  flag(/跑道|烧钱|融资|现金流|现金余额/,'融资意向与可动用现金需要分开确认。','可用现金有多少？按最近三个月的净支出能撑多久？');
  flag(/必成|稳赚|保证回报|零风险|成功率/,'成功率说法需要独立的同类样本和到期结果。','成功如何定义？样本中是否保留失败和停业项目？');
  if(ignored&&conversion==null)risks.push('含计划、估计或否定说法。请手动核对已发生的数量。');
  if(text&&!risks.length)risks.push('没有提取到可核查的关键指标，请补充原始数字和凭据。');
  if(text&&questions.length<2)questions.push('这些数字统计到哪一天？同一客户是否重复计算？');
  const judge=screen(input,signed,paid,conversion,why,unit);
  const example=[demo,good].some(s=>text===tidy(s))&&!manual.signed&&!manual.paid;
  const pages=[['路演初筛'+(example?' · 示例':''),judge.decision+' · '+judge.reason,judge.detail]];
  const summary=conversion==null?(signed!=null?'签约 '+signed+' '+unit:paid!=null?'付费 '+paid+' '+unit:'待核对客户数'):'付费转化 '+pct(conversion);
  const detail=conversion==null?(signed>0&&paid==null&&!notes.length?'真正付费的有几家？':compact(why,24)):'签约 '+signed+' '+unit+' · 付费 '+paid+' '+unit;
  pages.push(['客户口径 · 非项目成功率',summary,detail]);
  for(const [k,q] of questions.entries())pages.push(['尽调追问 '+(k+1)+' / '+questions.length,compact(q,28),q.length>28?q.slice(27):'以原始凭据为准']);
  for(const [k,r] of risks.entries()){
    const breakAt=r.match(/^.{7,30}?[。？，]/)?.[0].length||Math.min(36,r.length);
    pages.push(['待核对 '+(k+1)+' / '+risks.length,r.slice(0,breakAt),r.slice(breakAt)||'回到原稿核对口径']);
  }
  if(history.valid){
    pages.push(['同类项目 · 历史达标率',pct(history.rate)+' · '+history.hits+'/'+history.samples,compact(history.horizon,10)+' '+compact(history.goal,16)]);
    pages.push(['历史达标率 · 95% 置信区间',pct(history.low)+' – '+pct(history.high),'仅供对照，不能预测单个项目']);
  }else pages.push(['同类项目 · 历史达标率','资料不足',history.message]);
  for(const p of pages){p[1]=compact(p[1],40);p[2]=compact(p[2],40)}
  return {signed,paid,unit,conversion,history,risks,questions,pages,why,manual,evidence,example,...judge};
}
root.LensPitch=Object.freeze({analyze,count,demo,good});
let saved=null;
root.mountPitch=function(container,hud){
  const el=document.createElement('div');
  el.className='ljp';
  el.innerHTML=`<style>.ljp{container:ljp / inline-size;font-size:15px;font-family:Han,sans-serif;line-height:1.55;color:#f1f5f2;font-variant-numeric:tabular-nums;--lp-accent:#ffcd90;--lp-meter:#6c4224;--lp-mint:#9af2c4;--lp-dim:#a9b7b6;--lp-line:#33403f}
.ljp[data-state="可投"]{--lp-accent:#9af2c4;--lp-meter:#194836}
.ljp[data-state="待核实"]{--lp-accent:#b7ceff;--lp-meter:#384861}
.ljp *{box-sizing:border-box;min-width:0}
.ljp .lp-grid{display:grid;grid-template-columns:1fr;gap:16px}
@media (min-width:960px){.ljp .lp-grid{grid-template-columns:minmax(0,1.26fr) minmax(0,1fr)}}
.ljp .lp-card{border:1px solid #303c3b;border-radius:21px;background:#191f20;overflow-wrap:anywhere;padding:20px;padding:clamp(18px,2cqw,30px);min-width:0}
.ljp .lp-hero{display:flex;flex-direction:column;justify-content:space-between;gap:17px;position:relative;background:radial-gradient(ellipse at 105% -22%,var(--lp-meter) 0,transparent 65%),#141c1d}
.ljp .lp-head,.ljp .lp-row,.ljp .lp-ends{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.ljp .lp-head,.ljp .lp-ends{justify-content:space-between}
.ljp .lp-head>h2,.ljp .lp-head>label{margin:0;font-size:18px;font-weight:700;line-height:1.5;color:#f1f5f2}
.ljp .lp-head button{background:none;border:0;padding:4px 1px}
.ljp h3{font-size:15px;line-height:1.6;margin:0;color:#ebefec}
.ljp p,.ljp small,.ljp summary,.ljp label,.ljp .lp-ends{color:var(--lp-dim);font-size:13px;line-height:1.65;margin:0}
.ljp p,.ljp .lp-blurb{margin-top:8px}
.ljp label{display:block}
.ljp button{display:inline-flex;align-items:center;justify-content:center;background:#283232;border:1px solid #3c4848;color:#dceae6;font-family:inherit;font-size:13px;line-height:1.5;min-height:34px;padding:8px 12px;border-radius:10px;cursor:pointer;white-space:normal}
.ljp button:hover{background:#384645}
.ljp button.lp-key{background:var(--lp-mint);border-color:var(--lp-mint);font-size:14px;color:#123526;padding:10px 17px}
.ljp button.lp-key:hover{background:#c5ffdf}
.ljp .lp-toggle{color:var(--lp-mint);font-size:13px;padding:1px 0}
.ljp .lp-source{color:#c8d7d4;font-size:13px;letter-spacing:.06em}
.ljp .lp-source:before{content:'';display:inline-block;background:var(--lp-accent);width:7px;height:7px;border-radius:50%;margin:0 8px 2px 0}
.ljp .lp-verdict{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.ljp .lp-verdict strong{line-height:1.16;font-size:36px;font-size:clamp(34px,4.2cqw,58px);letter-spacing:.02em;color:var(--lp-accent)}
.ljp .lp-verdict b{font-size:19px;font-weight:600}
.ljp .lp-numbers{display:grid;grid-template-columns:1fr 1fr 1.13fr;gap:12px}
.ljp .lp-numbers b{display:block;font-size:23px;font-size:clamp(22px,2.7cqw,32px);line-height:1.4;font-weight:600}
.ljp .lp-numbers>div:nth-child(3){text-align:right;color:var(--lp-accent)}
.ljp .lp-bar{margin:12px 0 9px;height:8px;position:relative;border-radius:8px;background:#40504f}
.ljp .lp-bar span{height:100%;display:block;background:var(--lp-accent);border-radius:8px}
.ljp .lp-bar i{position:absolute;top:-4px;bottom:-4px;display:block;width:2px;background:white;box-shadow:0 0 1px #101917}
.ljp input,.ljp textarea{display:block;margin:5px 0 0;border:1px solid #3a4848;background:#111718;color:#ecf6f4;font-size:15px;line-height:1.65;width:100%;border-radius:10px;padding:9px 12px;font-family:inherit;min-height:40px}
.ljp textarea{min-height:116px;margin:12px 0;resize:vertical}
.ljp input::placeholder,.ljp textarea::placeholder{color:#93a5a4;opacity:1}
.ljp .lp-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:10px 0 0}
.ljp #pitchActions{margin-top:14px}
.ljp #pitchActions button:not(:first-child){font-weight:400}
.ljp .lp-section{border:0;border-top:1px solid var(--lp-line);margin:17px 0 0;padding:14px 0 0}
.ljp .lp-section summary{font-size:14px;cursor:pointer;color:#dff3ed;font-weight:600}
.ljp .lp-questions,.ljp .lp-risks{margin-top:9px;display:grid;gap:8px}
.ljp .lp-questions button{display:grid;grid-template-columns:24px 1fr;align-items:baseline;gap:6px;text-align:left;justify-content:start;font-size:14px;font-weight:400;line-height:1.6;background:#1f2c2b;border:1px solid #344645;padding:10px 12px}
.ljp .lp-questions button b{color:var(--lp-mint);font-size:12px}
.ljp .lp-questions button[aria-pressed=true],.ljp .lp-questions button:hover{background:#1f3932;border-color:#71bf9a}
.ljp .lp-risks p{position:relative;padding-left:15px;font-size:14px;color:#cbd8d5;margin:0}
.ljp .lp-risks p:before{position:absolute;top:9px;left:0;content:'';width:5px;height:5px;border-radius:50%;background:#deb78a}
.ljp .lp-hist{color:var(--lp-mint);font-size:18px;font-weight:700;margin-top:12px}
.ljp .lp-result{color:var(--lp-accent);font-size:14px;line-height:1.55}
.ljp .lp-controls{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.ljp .lp-controls button{border:1px solid var(--lp-line);padding:5px 9px}
.ljp [hidden]{display:none!important}
@container ljp (max-width:810px){
 .ljp .lp-grid{grid-template-columns:1fr;gap:12px}
 .ljp .lp-card{padding:17px;border-radius:16px}
 .ljp .lp-hero{gap:12px}
 .ljp .lp-numbers{gap:6px}
 .ljp .lp-card button{font-size:13px;padding:7px 9px}
 .ljp .lp-head .lp-toggle{padding:3px 0}
 .ljp .lp-verdict b{font-size:16px}
 .ljp input,.ljp textarea{padding:8px;font-size:14px}
 .ljp .lp-fields{gap:9px}
 .ljp .lp-ends{gap:3px}
 .ljp .lp-fields label,.ljp .lp-numbers small{font-size:12px}
}
@container ljp (max-width:340px){
 .ljp .lp-card{padding:13px}
 .ljp .lp-hero{gap:9px}
 .ljp .lp-hero .lp-head{gap:0}
 .ljp .lp-numbers b{font-size:20px}
 .ljp .lp-card button{padding:7px 8px}
 .ljp .lp-source{font-size:12px}
 .ljp .lp-card .lp-head>label{font-size:16px}
}</style><div class="lp-grid">
<div class="lp-card lp-hero">
 <div class="lp-head"><span id="pitchSource" class="lp-source"></span><button id="pitchView" class="lp-toggle" type="button">镜片摘要 ↗</button></div>
 <div><div class="lp-verdict" role="status"><strong id="pitchDecision"></strong><b id="pitchReason"></b></div>
 <p id="pitchDetail" class="lp-result"></p></div>
 <div>
  <div class="lp-numbers">
   <div><small>签约客户</small><b id="pitchSignedN"></b></div>
   <div><small>其中付费</small><b id="pitchPaidN"></b></div>
   <div><small>付费转化率</small><b id="pitchRate"></b></div>
  </div>
  <div class="lp-bar" aria-hidden="true"><span id="pitchBar"></span><i id="pitchMark"></i></div>
  <div class="lp-ends"><small id="pitchScale"></small><button id="pitchEdit" type="button" class="lp-toggle">调整门槛</button></div>
 </div>
 <small>“可投”仅表示进入尽调。付费转化率不代表项目成功率。</small>
</div>
<div class="lp-card">
 <div class="lp-head"><label for="pitchText">路演稿或转写文字</label><button type="button" id="pitchClear" class="lp-toggle">清空</button></div>
 <textarea id="pitchText" rows="4" maxlength="16000" placeholder="粘贴已脱敏的发言和问答，例如：签约 80 家，其中 25 家已付费。" spellcheck="false" autocomplete="off"></textarea>
 <div id="pitchActions" class="lp-row">
  <button type="button" class="lp-key" id="pitchAnalyze">分析路演</button>
  <button type="button" id="pitchDemo">影片示例</button>
  <button type="button" id="pitchGood">达标示例</button>
 </div>
 <div class="lp-fields">
  <label>签约数 · 可手填<input id="pitchSigned" inputmode="numeric" maxlength="20" autocomplete="off"></label>
  <label>付费数 · 可手填<input id="pitchPaid" inputmode="numeric" maxlength="20" autocomplete="off"></label>
 </div>
 <p>手填优先，修改原稿后重新提取。请核实统计日期、范围和单位一致。</p>
 <details class="lp-section"><summary>核对原文</summary><p id="pitchEvidenceS"></p><p id="pitchEvidenceP"></p></details>
</div>
<div class="lp-card">
 <div class="lp-head"><h2>尽调追问</h2><small>选一条送到镜片</small></div>
 <div id="pitchQuestions" class="lp-questions"></div>
 <div class="lp-section"><h3>需要核实</h3><div class="lp-risks" id="pitchRisks"></div></div>
</div>
<div class="lp-card">
 <div class="lp-head"><h2>初筛门槛</h2><button class="lp-toggle" type="button" id="pitchReset">恢复默认</button></div>
 <div class="lp-fields">
  <label>最低转化率（%）<input id="pitchThreshold" value="20" inputmode="decimal" maxlength="8"></label>
  <label>最少签约客户数<input id="pitchMinimum" value="30" inputmode="numeric" maxlength="13"></label>
 </div>
 <p id="pitchRule"></p>
 <details class="lp-section" id="pitchRules"><summary>查看判断依据</summary><p>转化率 = 已付费客户数 ÷ 同批签约客户数。按未舍入的值比较。达到最低样本量且转化率达到门槛，列为可投，进入尽调。样本足够但转化率偏低则暂不投。数字缺失、矛盾或样本不足，先核实。</p><p>门槛仅用于演示，可以按项目阶段调整。最少签约数设为 0 可关闭样本量要求，分母仍须大于 0。系统按文字规则提示，不核验凭证，也不提供投资建议。</p></details>
 <details class="lp-section" id="pitchBench"><summary>同类项目历史达标率</summary>
  <p>只统计同一阶段、同一目标且观察期已结束的可比项目。保留失败案例，不重复计数。此项不参与初筛。</p>
  <div class="lp-fields">
   <label>达标目标<input id="pitchGoal" placeholder="年收入超百万元" maxlength="70" autocomplete="off"></label>
   <label>观察期限<input id="pitchHorizon" placeholder="融资后 12 个月" maxlength="40" autocomplete="off"></label>
   <label>同类项目数<input id="pitchSamples" placeholder="填入总数" inputmode="numeric" maxlength="13"></label>
   <label>其中达标数<input id="pitchHits" placeholder="填入达标数" inputmode="numeric" maxlength="13"></label>
  </div>
  <div id="pitchHistory" class="lp-hist"></div>
  <p id="pitchCI"></p>
  <p>区间按独立、可比的二项样本计算，无法校正样本偏差。</p>
 </details>
 <p id="pitchNote"></p>
</div>
</div>`;
  container.replaceChildren(el);
  const get=name=>el.querySelector('#pitch'+name);
  const write=(name,text)=>{get(name).textContent=text};
  const names=['Text','Signed','Paid','Threshold','Minimum','Goal','Horizon','Samples','Hits'];
  const read=()=>Object.fromEntries(names.map(name=>[name[0].toLowerCase()+name.slice(1),get(name).value]));
  get('Text').value=demo;
  if(saved)for(const name of names)get(name).value=saved[name];
  let current,at=0,lastText=get('Text').value,closed=false;
  const show=n=>{
    if(closed)return;
    at=(n+current.pages.length)%current.pages.length;
    if(typeof hud==='function')hud(...current.pages[at],next);
    const buttons=get('Questions').querySelectorAll('button');
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k+2===at)));
  };
  function next(){show(at+1)}
  function refresh(){
    if(closed)return;
    if(lastText!==get('Text').value){
      get('Signed').value=get('Paid').value='';
      lastText=get('Text').value;
    }
    const r=current=analyze(read());
    el.dataset.state=r.decision;
    write('Source','路演初筛 · '+(r.example?'示例数据':'本机分析'));
    write('Decision',r.decision);write('Reason',r.reason);
    write('Detail',r.detail);write('SignedN',r.signed??'—');write('PaidN',r.paid??'—');write('Rate',pct(r.conversion));
    get('Bar').style.width=(r.conversion||0)*100+'%';
    get('Mark').hidden=r.threshold===null;get('Mark').style.left=(r.threshold||0)+'%';
    write('Scale',r.threshold===null||r.minimum===null?'请检查门槛':'门槛 '+r.threshold+'% · '+(r.minimum?'签约至少 '+r.minimum+' '+r.unit:'不限最低样本'));
    write('Rule',r.conversion==null||r.decision==='待核实'?r.detail:'付费 '+r.paid+' ÷ 签约 '+r.signed+' = '+pct(r.conversion)+'。'+(r.decision==='可投'?'两项均达标，需继续核验。':'样本达标，转化率低于门槛。'));
    for(const [key,n] of [['signed','Signed'],['paid','Paid']]){
      get(n).placeholder=r[key]==null?'待补充':'识别到 '+r[key];
      const evidence=[...new Set(r.evidence[key])].slice(0,4);
      write('Evidence'+n[0],(key==='signed'?'签约':'付费')+(r.manual[key]?'（采用手填）':'')+'　'+(evidence.join(' / ')||'未提取到明确数量'));
    }
    const qs=get('Questions');qs.replaceChildren();
    for(const [i,q] of r.questions.entries()){
      const button=document.createElement('button');
      button.type='button';button.onclick=()=>show(i+2);
      const b=document.createElement('b');b.textContent=String(i+1).padStart(2,'0');
      const span=document.createElement('span');span.textContent=q;
      button.append(b,span);qs.append(button);
    }
    if(!r.questions.length)qs.textContent='输入路演稿，或填入签约和付费数量。';
    const list=get('Risks');list.replaceChildren();
    for(const s of r.risks){const p=document.createElement('p');p.textContent=s;list.append(p)}
    if(!r.risks.length)list.textContent='等待输入';
    const h=r.history;
    write('History',h.valid?'历史达标率 '+pct(h.rate)+' · '+h.hits+' / '+h.samples:'');
    write('CI',h.valid?'Wilson 95% 置信区间 '+pct(h.low)+' – '+pct(h.high):'');
    write('Note',h.message);
    show(0);
  }
  const load=text=>{
    get('Text').value=text;get('Signed').value=get('Paid').value='';
    for(const field of ['Goal','Horizon','Samples','Hits'])get(field).value='';
    refresh();
  };
  get('Demo').onclick=()=>load(demo);
  get('Good').onclick=()=>load(good);
  get('Clear').onclick=()=>{load('');get('Text').focus()};
  get('Reset').onclick=()=>{get('Minimum').value='30';get('Threshold').value='20';refresh()};
  get('Edit').onclick=()=>{get('Rules').open=true;get('Threshold').focus();get('Threshold').select()};
  get('Analyze').onclick=()=>{
    refresh();get('Decision').scrollIntoView({block:'nearest'});
  };
  const showLens=document.getElementById('showlens');
  if(!showLens)get('View').textContent='显示摘要';
  get('View').onclick=()=>{show(0);if(showLens)showLens.click()};
  for(const n of names)get(n).addEventListener('input',refresh);
  refresh();
  const cleanup=()=>{
    if(closed)return;
    saved=Object.fromEntries(names.map(name=>[name,get(name).value]));
    closed=true;el.remove();
  };
  cleanup.next=next;cleanup.prev=()=>show(at-1);
  return cleanup;
};
})(typeof window==='undefined'?globalThis:window);

