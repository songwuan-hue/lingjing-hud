'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const MJ=require('../../src/mj-engine.js');
let seed=91768;
function r(){return seed=(Math.imul(seed,1664525)+1013904223)>>>0}
const w={MJ};
let source=fs.readFileSync(path.resolve(__dirname,'../../src/mahjong.js'),'utf8').replace('window.mountMahjong=mount','window.engine={game,exposed,check,discard,respond,kongOptions,kong,bot,finish,botpick};window.mountMahjong=mount');
vm.runInNewContext(source,{window:w,crypto:{getRandomValues(u){u[0]=r();return u}}});
const e=w.engine;
const counts={},incr=k=>counts[k]=(counts[k]||0)+1;
const n=Number(process.argv[2]||250);
for(let i=0;i<n;i++){
  let g=e.game(i%8===0), steps=0;
  for(;;){
    assert(++steps<210);
    let all=g.wall.concat(g.hold.flat(),e.exposed(g)),c=Array(34).fill(0);
    assert.equal(all.length,136);
    for(const x of all)c[x]++;
    assert(c.every(x=>x===4));
    if(g.phase==='end'){
      incr(g.win===0?'won':g.win<0?'draw':'bot won');
      if(g.win>=0){
        let cards=g.hold[g.win].slice();
        if(g.winningTile!==null)cards.push(g.winningTile);
        assert.equal(e.check(cards,g.win===0?g.calls.length:0),-1);
      }
      break;
    }
    const hand=g.hold[0],m=g.calls.length;
    assert.equal(hand.length,(g.phase==='self'?14:13)-3*m);
    for(let j=1;j<=3;j++)assert.equal(g.hold[j].length,13);
    if(g.phase==='self'){
      if(e.check(hand,m)===-1){e.finish(g,0,'test');continue;}
      let ko=e.kongOptions(g);
      if(ko.length){incr(ko[0].kind);e.kong(g,ko[0]);}
      else{
        let an=MJ.analyze(hand,e.exposed(g),{melds:m});
        assert(an.choices.length);
        e.discard(g,0,an.choices[0].id);
      }
    }else if(g.phase==='react'){
      assert(g.offered.length);
      let j=g.offered[0].name==='胡'||r()%10<7?0:-1;
      incr(j<0?'pass':g.offered[0].name);
      e.respond(g,j);
    }else{assert.equal(g.phase,'bot');e.bot(g);}
  }
}
assert.equal((counts.won||0)+(counts.draw||0)+(counts['bot won']||0),n);
console.log('Verified complete games',n,counts);
