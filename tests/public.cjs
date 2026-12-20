// Offline fixtures for the portable public build. No browser or network required.
'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict');
const vm = require('node:vm'), zlib = require('node:zlib');
const text = file => fs.readFileSync(file, 'utf8');
for (const name of ['灵镜体验台','灵镜-投资人版','灵镜-投前核验','材料/01_融资材料']) {
  const doc = text('dist/' + name + '.html');
  assert.ok(doc.includes('SIL OPEN FONT LICENSE') && doc.includes('MIT License'));
  assert.equal((doc.match(/data:font\/woff2;base64,/g) || []).length, 2);
  assert.ok(!doc.includes('/*TIMELINE*/') && !doc.includes('EMBEDDED_AUDIO'));
  for (const script of doc.matchAll(/<script>([\s\S]*?)<\/script>/gi)) new vm.Script(script[1]);
}
const html = text('dist/灵镜体验台.html');
assert.ok(html.includes("location.hash.slice(1)||'blackjack'"));
assert.ok(text('dist/灵镜-投资人版.html').includes("location.hash.slice(1)||'pitch'"));
const audit = text('dist/灵镜-投前核验.html');
assert.deepEqual(JSON.parse(audit.match(/id="demo">([^<]+)<\/script>/)[1]), require('../audit/demo.json'));
assert.deepEqual(JSON.parse(text('risks/state.json')), require('../risks/risk.js').example);

require('../src/pitch.js');
const events = require('../assets/pitch-story.json');
assert.equal(events.length,4);
const stages = events.map((_,i) => {
  const text = events.slice(0,i+1).map(e=>e[2]).join('。');
  return LensPitch.analyze({text});
});
assert.deepEqual(stages.map(s=>s.decision), ['待核实','待核实','暂不投','暂不投']);
assert.equal(stages[3].paid,3);
assert.equal(stages[3].signed,100);
assert.equal(stages[3].conversion,.03);

// Decode our own unfiltered, single-IDAT PNG and feed its pixels to the real detector.
const source = html.match(/loadPic\('data:image\/png;base64,([^']+)'\)/)[1];
const file = Buffer.from(source,'base64');
const width=file.readUInt32BE(16), height=file.readUInt32BE(20), start=file.indexOf('IDAT');
const raw=zlib.inflateSync(file.subarray(start+4,start+4+file.readUInt32BE(start-4)));
const stride=width*4+1, data=Buffer.alloc(width*height*4);
assert.equal(raw.length,height*stride);
for(let row=0;row<height;row++){
  assert.equal(raw[row*stride],0);
  raw.copy(data,row*width*4,row*stride+1,(row+1)*stride);
}
require('../vision/vision.js');
assert.deepEqual(DiceVision.detect({data,width,height}).map(x=>x.value),[4,6,3]);
console.log('Portable demos, audit data, project screening and visible-face detection verified.');
