const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict'), {pathToFileURL}=require('node:url')
const {chromium}=require('playwright');
(async()=>{
 const {validateEvenHubPageContainer}=await import('@evenrealities/even_hub_sdk')
 const {getAdvW,measureTextWrap}=await import('@evenrealities/pretext');
 const {page}=await import('./src/core.js');
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-first-run','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps']});
 let errors=[],width=0,height=0,unrecog=new Set();
 try{
  const p=await b.newPage({viewport:{width:390,height:824},locale:'zh-CN',offline:true});p.setDefaultTimeout(4000);
  p.on('pageerror',e=>{console.log('Page',e.message);errors.push(e.message)});
  await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort())
  await p.addInitScript(()=>{window.commands=[];window.flutter_inappwebview={async callHandler(name,cmd){let entry=JSON.parse(cmd);commands.push(entry);return entry.method==='createStartUpPageContainer'?0:true;}};});
  const url=pathToFileURL(path.resolve('web/index.html')).href;await p.goto(url);await p.locator('.screen summary').click()
  async function check(caseName,save=false){
   await p.waitForTimeout(100)
   let d=await p.evaluate(()=>{const e=window.commands.at(-1);return [document.querySelector('#lens').textContent,e?.data?.content??e?.data?.textObject?.[0]?.content,document.body.scrollWidth,window.innerWidth]})
   console.log(caseName,d[2],d[3],d[0].replace(/\s+/g,' '));
   if(d[2]>d[3])errors.push('overflow '+caseName)
   assert.ok(d[0]);assert.equal(d[0],d[1]);
   const g=page(d[0]),size=measureTextWrap(d[0],544)
   assert.ok(validateEvenHubPageContainer(g).valid)
   width=Math.max(width,...size.lineWidths);height=Math.max(height,size.height)
   for(let c of d[0].replace(/\s/g,''))if(!getAdvW(c.codePointAt(0)))unrecog.add(c)
   if(size.height>266||Math.max(...size.lineWidths)>544)errors.push('measure '+caseName)
   return d[0]
  }
  const nav=i=>p.locator('#mainNav button[data-tab="'+['mjDeck','bjDeck','quote','steps','dice','prompt','pitch'][i]+'"]').click()
  const tap=async (kind,n=0)=>await p.evaluate(([k,n])=>window.dispatchEvent(new CustomEvent('evenHubEvent',{detail:{[k]:{eventType:n,containerID:1,containerName:'lingjing'}}})),[kind,n]);
  const mj=x=>p.click('[data-mj="'+x+'"]'),bj=x=>p.click('[data-bj="'+x+'"]');
  const board=id=>p.locator(id).textContent()
  assert.match(await check('first'),/暂不投 · 低于门槛/);
  assert.match(await board('#lens'),/3% < 20%/);
  assert.equal(await board('#pitchDecision'),'暂不投');
  await tap('sysEvent');assert.match(await check('tap'),/付费转化 3%/);
  await tap('textEvent',1);assert.match(await check('scrollUp'),/暂不投/);
  await tap('sysEvent',2);assert.match(await check('scrollDown'),/付费转化 3%/);
  await p.click('#tapPrev');assert.match(await check('prev'),/暂不投/);
  await p.click('#pitchGood');assert.match(await check('positive'),/可投 · 进入尽调/);
  await p.click('#pitchClear');assert.match(await check('clear'),/待核实/);
  await p.fill('#pitchText','签约100家，付费3家。');await p.click('#pitchAnalyze');
  assert.match(await check('edited'),/3% < 20%/);
  await p.fill('#pitchPaid','36');assert.match(await check('manual'),/可投 · 进入尽调/);
  await p.fill('#pitchMinimum','101');assert.match(await check('few'),/待核实/);
  await p.fill('#pitchMinimum','30');await p.fill('#pitchThreshold','40');
  assert.match(await check('threshold'),/36% < 40%/);
  await p.click('#pitchReset');assert.match(await check('reset'),/可投 · 进入尽调/);
  await p.locator('#pitchQuestions button').first().click();assert.match(await check('question'),/尽调追问/);
  await p.locator('.screen summary').click();await p.click('#pitchView');assert.ok(await p.isVisible('#lens'));
  assert.match(await check('view'),/可投 · 进入尽调/);
  await p.click('#pitchBench summary');
  for(const [k,v] of Object.entries({Goal:'年收入超百万元',Horizon:'融资后 12 个月',Samples:'100',Hits:'35'}))await p.fill('#pitch'+k,v);
  assert.match(await board('#pitchHistory'),/35%/);assert.match(await board('#pitchCI'),/Wilson 95%/);
  await p.click('#tapPrev');assert.match(await check('Wilson'),/95%/);
  await p.click('#tapPrev');assert.match(await check('history'),/35%/);
  await p.fill('#pitchHits','105');assert.equal(await board('#pitchHistory'),'');
  await p.click('#tapPrev');assert.match(await check('badHistory'),/资料不足/);
  await p.click('#pitchBench summary');
  for(const n of [390,320,1100]){
   await p.setViewportSize({width:n,height:800})
   await nav(6);await p.click('#pitchDemo');await check('pitch'+n,true);
   await nav(0);const m=await check('mahjong'+n,true),s=await board('#mjDeck')
   await tap('sysEvent');const m2=await check('M2');
   assert.notEqual(m,m2);assert.equal(s,await board('#mjDeck'));
   await mj('edit');await check('editor'+n,true);await mj('play');
   await nav(1);const v=await check('blackjack'+n,true),u=await board('#bjDeck')
   await tap('textEvent');const v2=await check('B2')
   assert.notEqual(v,v2);assert.equal(u,await board('#bjDeck'))
   await p.click('#tapPage');await check('B3');assert.equal(u,await board('#bjDeck'))
   await bj('edit');await bj('soft');await check('manual'+n,true);await bj('cancel');
  }
  await bj('stand');await check('stand');await bj('again');await bj('hit');await check('hit')
  await nav(0);await mj('suggest');await mj('out');await p.waitForTimeout(1900);await check('turn')
  await nav(2);assert.match(await check('报价'),/变更/);await tap('sysEvent');await check('报价2')
  await nav(3);await p.click('#reverse');await check('组装')
  await nav(4);for(let i=0;i<3;i++)await p.locator('#choices button').nth(i*7+6).click()
  assert.match(await check('骰子'),/围骰\s*100%/)
  await nav(5);await p.click('#next');assert.match(await check('提词'),/2 \/ 4/)
  console.log('validated',await p.evaluate(()=>commands.length),{width,height,missing:[...unrecog],errors})
  assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.log(e.message,e.stack.slice(-430));process.exitCode=1})

