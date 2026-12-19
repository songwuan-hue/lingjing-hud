/* SPDX-License-Identifier: MIT */
(function () {
  'use strict';
  const $ = key => document.getElementById(key);
  const esc = text => String(text).replace(/[&<>"']/g, s =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
  const count = n => n.toLocaleString('zh-CN', {maximumFractionDigits: 2});
  const month = s => Number(s.slice(-2)) + ' 月';
  const ratio = n => n == null ? '待核实' : (n > 0 && n < .0001 ? '< 0.01%' : count(n * 100) + '%');
  const span = n => n === null ? '不适用' : n === 0 ? '0' : n < .1 ? '< 0.1' :
        n > 999 ? '> 999' : n < 6 && n >= 5.995 ? '< 6' : count(n);
  const navigation = ['核验结论', '融资材料', '合同台账', '回款流水', '月度资金'];
  let data, a, tab = 0, show = false, filter = 'all', page = 1, uploadId = 0;
  const money = value => show ? count(value) : '••••';
  const arrow = '<svg aria-hidden="true" width="22" height="20" viewBox="0 0 22 20" fill="none"><path d="M3 10H19M12 3L19 10L12 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const clue = '<svg aria-hidden="true" viewBox="0 0 42 42" width="37" height="37"><circle cx="21" cy="21" r="19" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M17 14V28 M25 14V28" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
  function dotChart(){
    const total = a.contracts + a.intents;
    const n = Math.min(total,100);
    const active = Math.round(n * a.signed / total);
    return '<div class="dots" aria-hidden="true">' +
      Array.from({length:n},(_,i)=>'<i'+(i>=active?' class="muted"':'')+'></i>').join('')+'</div>';
  }
  function trend(){
    const vals = [a.flow[0].opening,...a.flow.map(r=>r.closing)];
    const high = Math.max(...vals,1);
    const points = vals.map((v,i)=>[6+i*96, 61-v/high*55]);
    const line = points.map(v=>v.join(',')).join(' ');
    return '<svg class="plot" aria-label="可用现金余额的相对变化" viewBox="0 0 300 66" preserveAspectRatio="none">' +
       '<defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>' +
       '<path stroke="#34534d" stroke-dasharray="4 5" d="M6 24H294M6 47H294"/>' +
       '<polygon points="6,65 '+line+' 294,65" fill="url(#fill)"/>' +
       '<polyline points="'+line+'" fill="none" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke"/>' +
       points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="'+(i===3?'#f4c684':'#112522')+'" stroke="currentColor" stroke-width="1.7"/>').join('')+'</svg>';
  }
  function strips(){
    return '<div class="strips" aria-hidden="true">'+[0,1,2].map((i)=>{
      const on=i<a.netPaid,off=!on&&i<a.paid;
      return '<i class="'+(on?'valid':off?'refund':'empty')+'"><span></span><b></b><em></em></i>';
    }).join('')+'</div>';
  }
  function section(tab,label,value,chart,subtitle,hint){
    return '<button class="stat" data-tab="'+tab+'"><span class="why"><b>'+label+'</b>'+arrow+'</span>'+
      '<span class="value">'+value+'</span><div class="chart">'+chart+'</div><span class="sub">'+subtitle+'</span><span class="caption">'+hint+'</span></button>';
  }
  function shift(n,m){
    return '<s>'+count(n)+'</s>'+arrow+'<strong>'+count(m)+'</strong><small>家</small>';
  }
  function home(){
    const paid = a.paid<=3 ? strips() : '<div class="track"><i style="width:'+100*a.netPaid/a.paid+'%"></i></div>';
    const shortage = a.runway!==null && a.runway<6;
    const alerts = a.flags.length ? a.flags.join(' · ') : '请继续核对原件、客户和资金用途';
    const pre = a.decision==='暂缓投资';
    const when = a.runway === null ? '近三个月未净流出' : show ? '可用资金 '+money(a.cash)+' 元' : '按近三月平均净流出估算';
    const b = a.runway === null ? '无需计算支撑期' : show ? '月均净流出 '+money(a.burn)+' 元' : '假设支出不变，无新增融资';
    return '<div class="intro'+(pre?' warning':'')+'"><div><span class="verdict">'+(pre?clue:'')+
      '<strong id="verdict">'+a.decision+'</strong></span><p>'+alerts+'</p></div>'+
      '<div class="rate"><strong id="rate">'+esc(ratio(a.netPaidRate))+'</strong><span>净付费率 · '+a.netPaid+' / '+a.signed+'</span></div></div>'+
      '<div class="metrics">' +
      section(2,'签约核验',shift(a.claimedSigned,a.signed),dotChart(),
        '台账含 '+a.intents+' 条渠道意向','其中 '+a.repeatedIntents+' 条与签约客户重合')+
      section(3,'打款与退款',shift(a.paid,a.netPaid),paid,
        a.refunded+' 家已全额退款','净回款为正的客户有 '+a.netPaid+' 家')+
      section(4,'现金可支撑时间','<strong>'+esc(span(a.runway))+'</strong>'+(a.runway===null?'':'<small>个月</small>'),
        trend(),when,b)+'</div>'+
      '<section class="questions"><h2>优先追问</h2><div>'+a.questions.map((q,i)=>
        '<button data-tab="'+(i?4:2)+'"><span>0'+(i+1)+'</span><b>'+esc(q)+'</b>'+arrow+'</button>').join('')+
      '</div></section>';
  }
  function title(name, note){
    return '<div class="title"><div><h2>'+name+'</h2><p>'+note+'</p></div><button data-tab="0">返回结论</button></div>';
  }
  function deck(){
    return title('融资材料摘录','来自输入文件中的融资页，原始声明未经核实。')+
     '<article class="sheet"><small>融资路演 · 项目概览</small><h2>'+esc(a.project)+'</h2><p>'+esc(a.product)+'</p>'+
     '<div><span>声称签约<strong>'+count(a.claimedSigned)+' 家</strong></span>'+
     '<span>声称打款<strong>'+count(a.claimedPaid)+' 家</strong></span></div>'+
     '<p>截至 '+a.asOf+'，签约按客户统计，打款按近三个月曾经支付的客户统计。</p></article>';
  }
  function table(headers,rows){
    return '<div class="scroll" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function paged(headers,rows){
    const limit=12, pages=Math.max(1,Math.ceil(rows.length/limit));
    page=Math.min(page,pages);
    return table(headers,rows.slice((page-1)*limit,page*limit))+
      '<div class="pager"><span>共 '+rows.length+' 条</span><button data-page="-1" '+(page===1?'disabled':'')+'>上一页</button><span>'+page+' / '+pages+'</span>'+
      '<button data-page="1" '+(page===pages?'disabled':'')+'>下一页</button></div>';
  }
  function contracts(){
    const match = new Map(),repeated = new Set(a.repeatedIds);
    for(const x of data.contracts)if(x.type==='contract'&&!match.has(x.client))match.set(x.client,x.id);
    const rows = data.contracts.filter(r=>filter==='all'||r.type===filter||filter==='repeat'&&repeated.has(r.id));
    const options=[['all','全部'],['repeat','重复意向 '+a.repeatedIntents],['contract','正式合同 '+a.contracts],['intent','渠道意向 '+a.intents]];
    return title('合同台账','正式合同按客户去重，共 '+a.signed+' 家。意向编号仅用作线索，不计入签约。')+
     '<div class="filter">'+options.map(([id,label])=>'<button data-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+label+'</button>').join('')+'</div>'+
     paged(['记录编号','客户编号','性质','日期','对应正式合同'],
       rows.map(r=>[r.id,r.client,r.type==='contract'?'正式合同':'渠道意向',r.date,r.type==='contract'?'已计入客户去重':match.get(r.client)||'未匹配']));
  }
  function payments(){
    const returned=new Set(a.returned);
    return title('回款流水','按客户编号归集，有 '+a.paid+' 家打款，扣除退款后 '+a.netPaid+' 家净回款为正。金额单位为元。')+
     paged(['流水号','日期','客户','合同','类别','金额','原收款','客户期末状态'],data.payments.map(r=>
       [r.id,r.date,r.client,r.contract,r.kind==='receipt'?'收款':'退款',money(r.amount),r.original||'—',
        returned.has(r.client)?'全额退款':'净回款为正']))+
     '<p class="formula">净付费率　'+a.netPaid+' 家 ÷ '+a.signed+' 家　'+esc(ratio(a.netPaidRate))+'</p>';
  }
  function cash(){
    return title('月度资金表','三个月的期初和期末余额均已衔接，收款、退款与流水一致。金额单位为元。')+
      table(['月份','期初余额','收款','退款','其他经营支出','经营净流出','期末余额'],a.flow.map(r=>
        [r.month,money(r.opening),money(r.receipts),money(r.refunds),money(r.expenses),money(r.outflow),money(r.closing)]))+
      '<div class="cash"><div>'+trend()+'<div class="labels"><span>期初</span>'+a.flow.map(m=>'<span>'+month(m.month)+'末</span>').join('')+'</div></div>'+
      '<div><h2>'+(a.runway===null?'支撑期不适用':'约 '+esc(span(a.runway))+' 个月')+'</h2><p>'+
      (a.runway===null?'三个月经营净流出均值不为正。':'期末可用现金 ÷ 三个月平均经营净流出'+
        (show?'<br>'+money(a.cash)+' 元 ÷ '+money(a.burn)+' 元/月':''))+'</p></div></div>'+
      '<p class="formula">经营净流出 = 其他经营支出 + 退款 − 收款。静态测算不包含新增融资及收入、支出的变化。</p>';
  }
  const render=[home,deck,contracts,payments,cash];
  function display(){
    $('privacy').textContent=show?'隐藏金额':'显示金额';
    $('privacy').setAttribute('aria-pressed',String(show));
    $('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
    $('main').innerHTML=render[tab]();
  }
  function select(input,isDemo){
    const next=LensAudit.analyze(input);
    a=next;data=input;tab=0;page=1;show=false;filter='all';
    $('name').textContent=a.project;$('product').textContent=a.product;
    $('mode').textContent=isDemo?'虚构案例':'本地资料';
    $('asof').textContent='截至 '+a.asOf;
    $('reset').hidden=isDemo;
    $('error').hidden=true;$('main').hidden=false;$('nav').hidden=false;
    display();
  }
  function reset(){++uploadId;select(JSON.parse($('demo').textContent),true);}
  $('nav').innerHTML=navigation.map((s,i)=>'<button data-tab="'+i+'">'+s+'</button>').join('');
  $('load').onclick=()=>$('upload').click();
  $('privacy').onclick=()=>{show=!show;display()};
  $('reset').onclick=reset;
  $('export').onclick=()=>{
    const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=u;link.download='audit-input.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(u),1500);
  };
  $('upload').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    const k=++uploadId;
    try{
      if(file.size>4194304)throw Error('文件超过 4 MB');
      const input=JSON.parse(await file.text());
      if(k===uploadId)select(input,false);
    }catch(err){
      if(k!==uploadId)return;
      $('error').textContent='未导入，仍显示上一次材料。'+(err instanceof SyntaxError?'请检查 JSON 语法。':err.message);
      $('error').hidden=false;
    }
  };
  document.querySelector('main').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('tab' in d){page=1;tab=Number(d.tab);filter=tab===2&&a.repeatedIntents?'repeat':'all';}
    else if('filter' in d){filter=d.filter;page=1;}
    else if('page' in d)page=Math.max(1,page+Number(d.page));
    else return;
    display();
    if($('nav').getBoundingClientRect().top<0)$('nav').scrollIntoView({block:'start'});
  });
  reset();
})();
