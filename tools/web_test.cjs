// Load the exact engine adapter and payload shipped inside the offline page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('dist/web/index.html','utf8');
const media = JSON.parse(html.split('const media=')[1].split(';\n')[0]);
const engine = vm.runInNewContext('('+html.slice(html.indexOf('function engine('),html.indexOf('const app ='))+')');
const step = engine(Buffer.from(media.wasm,'base64'));
assert.equal(media.mj.length,36);
assert.equal(media.xq.length,15);
assert.ok(media.icon.length>100);
assert.match(html,/data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+/);
assert.deepEqual(Object.keys(media.actions).sort(),['angang','bugang','hu','minggang','pass','peng']);
assert.match(html,/seat-title/);
assert.match(html,/hand-backs/);
assert.equal(media.sounds.filter(Boolean).length,71);
assert.match(html,/function voice\(kind\)/);
for (const cls of ['action-peng','action-gang','action-hu','action-pass']) {
  assert.match(html,new RegExp(cls));
}
for (const level of [0,1,2]) {
  const b=new Uint8Array(225);
  b.fill(1,15,19);
  b.fill(1,33,36);
  assert.equal(step(1,level,b)[1][0],19);
  b[19]=1;
  assert.equal(step(1,level,b)[0],1);
}
assert.equal(step(2,0,[])[1].slice(0,90).filter(Boolean).length,32);
assert.equal(step(2,0,[54])[0],69);
const [fx,xq]=step(2,0,[54,45]);
assert.equal(fx,70);
assert.equal(xq[45],7);
assert.equal(xq[180],2);
for (let seed=1;seed<=15;seed++){
  const actions=[];
  for(;;){
    const [phase,o]=step(3,seed,actions);
    if(phase>=4) break;
    assert.ok(actions.length<500);
    if(phase===2) actions.push(71);
    else if(phase===3) actions.push(o[5]?70:o[4]?68:69);
    else {
      const hand=o.slice(40,74);
      if (!actions.length) assert.equal(hand.reduce((a,b)=>a+b),14);
      const i=hand.findIndex(Boolean);
      assert.ok(i>=0);
      actions.push(i);
    }
  }
}
console.log('WASM rules, media, and 15 Mahjong rounds passed');
