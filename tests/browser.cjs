// Optional offline smoke test. Do not grant device permissions.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function smoke(){
  const browser=await chromium.launch({
    channel:process.env.BROWSER_CHANNEL || undefined, headless:true,
    args:['--disable-background-networking','--disable-component-update','--disable-sync']
  });
  try {
    const p=await browser.newPage({viewport:{width:1350,height:800},locale:'zh-CN'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(/^https?:\/\//,route=>route.abort());
    p.setDefaultTimeout(8000);
    const home=pathToFileURL(path.resolve('dist','灵镜体验台.html')).href;
    await p.goto(home);
    const mode=x=>p.click('[data-mode="'+x+'"]');
    const bj=x=>p.click('[data-bj="'+x+'"]');
    const mj=x=>p.click('[data-mj="'+x+'"]');
    assert.match(await p.textContent('.bj-big'),/59\.18%/);
    await bj('edit'); await bj('sixteen'); await bj('pick-4'); await bj('apply');
    assert.equal(await p.textContent('.bj-big'),'21 点');
    await bj('edit'); await bj('both'); await bj('apply');
    assert.equal(await p.textContent('.bj-big'),'自然 21');
    await mode('mahjong');
    assert.match(await p.textContent('#optic'),/九筒/);
    await p.click('#showlens'); await p.click('#step');
    assert.match(await p.textContent('#optic'),/8 张未见/);
    await p.click('#quit');
    await mj('edit'); await mj('clear');
    for(const x of [0,1,2,3,4,5,12,13,14,21,22,27,27]) await mj('add:'+x);
    await mj('seen'); await mj('add:20');
    assert.match(await p.textContent('.mjSide'),/7 张/);
    await mode('dice'); await p.click('#reset'); await p.click('#shot');
    await p.waitForFunction(()=>!document.querySelector('#confirm').disabled);
    assert.match(await p.textContent('#camstatus'),/4\D+6\D+3/);
    await p.click('#confirm');
    await mode('quote');
    assert.match(await p.textContent('#optic'),/变更/);
    await p.click('#showlens'); await p.click('#step');
    assert.match(await p.textContent('#optic'),/30%/);
    await p.click('#quit');
    for (const width of [390,1350]){
      await p.setViewportSize({width,height:800});
      const tabs=await p.locator('#modes button').evaluateAll(items=>items.map(b=>b.dataset.mode));
      assert.equal(tabs.length,11);
      for(const key of tabs){
        await mode(key);
        const current=await p.locator('#modes .active').getAttribute('data-mode');
        assert.equal(current,key);
        await p.evaluate(()=>document.fonts.ready);
        const overflow=await p.evaluate(()=>document.body.scrollWidth-innerWidth);
        assert.ok(overflow<=1,key+' overflow by '+overflow+' px');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Desktop and mobile web smoke test passed.');
  } finally { await browser.close(); }
}
smoke().catch(e=>{console.error(e);process.exitCode=1;});
