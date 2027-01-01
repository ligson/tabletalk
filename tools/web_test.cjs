// Load the exact engine adapter and payload shipped inside the offline page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('dist/web/index.html','utf8');
const media = JSON.parse(html.split('const media=')[1].split(';\n')[0]);
const engine = vm.runInNewContext('('+html.slice(html.indexOf('function engine('),html.indexOf('const app ='))+')');
const bytes=fs.readFileSync('dist/web/tabletalk.wasm');
assert.equal(media.wasm,undefined);
const offline=fs.readFileSync('dist/web/offline.html','utf8');
assert.deepEqual(Buffer.from(JSON.parse(offline.split('const media=')[1].split(';\n')[0]).wasm,'base64'),bytes);
const step=engine(bytes);
const auth=vm.runInNewContext('('+html.slice(html.indexOf('function clientBridge('),html.indexOf('function authScreen('))+')',{TextEncoder,TextDecoder})(step.exports);
let state=auth('register');
function send(action, fields={}){
  state=auth({state,action,account:'admin123',password:'secret1',confirm:'secret1',answer:'5',detail:'',...fields});
  assert.ok(!JSON.stringify(state).includes('secret1'));
  return state;
}
assert.equal(state.effect,'/auth/captcha');
send('loaded',{detail:'id'});
assert.match(send('submit',{account:'bad-name'}).message,/用户名/);
assert.match(send('submit',{account:'a@@b.com'}).message,/邮箱/);
assert.match(send('submit',{password:'中文'}).message,/6/);
assert.match(send('submit',{confirm:'x'}).message,/不一致/);
assert.equal(send('submit').effect,'/auth/register');
assert.equal(send('submit').effect,'');
for(const [detail,message] of [
  ['username or email is required',/服务端未收到账号/],
  ['username or email is invalid',/只填写/],
  ['请求格式错误或数据不完整',/数据不完整/],
]){
  assert.match(send('failed',{detail}).message,message);
  assert.equal(state.page,'register');
  assert.equal(send('submit').effect,'/auth/register');
}
assert.match(send('failed',{detail:'username or email already exists'}).message,/已存在/);
assert.equal(send('submit',{account:'test@example.com'}).effect,'/auth/register');
assert.equal(send('success').page,'login');
send('loaded',{detail:'id2'});
assert.equal(send('submit').effect,'/auth/login');
assert.equal(send('success',{detail:'test-session'}).effect,'menu');
assert.equal(state.session,'test-session');
console.log('Blood auth states and offline parity passed');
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

// Compare the chronological river against the four hands after every claim.
let longest=0, supplements=0;
for(let seed=1;seed<=60;seed++){
  const actions=[];
  let head=53,tail=136;
  for(;;){
    const [phase,o]=step(3,seed,actions);
    assert.ok(o[75]>=head && o[76]<=tail && o[76]>=o[75]);
    supplements+=tail-o[76];
    [head,tail]=o.slice(75,77);
    assert.equal(tail-head,o[2]);
    const discards=[];
    for(let base=80;base<800;base+=180)
      discards.push(...o.slice(base+1,base+1+o[base]));
    const river=o.slice(800,800+o[77]);
    assert.deepEqual([...river].sort(),discards.sort());
    if(phase===2||phase===3) assert.equal(river.at(-1),o[1]);
    longest=Math.max(longest,river.length);
    if(phase>=4) break;
    assert.ok(actions.length<500);
    const kong=o.slice(6,40).findIndex(Boolean);
    actions.push(phase===2?71:kong>=0?34+kong:phase===3?69:o.slice(40,74).findIndex(Boolean));
  }
}
assert.ok(supplements>0);
assert.ok(longest>72);

// Use the same packets as the UI, including 16-bit Go points above 255.
for(let level=0;level<3;level++){
  const history=[64,67];
  const red=step(2,0,history)[1];
  const [src,dst]=step(4,level,red.slice(0,90))[1];
  assert.ok(red[src]>10 && step(2,0,[...history,src])[1][90+dst]);
  assert.equal(step(2,0,[...history,src,dst])[1][180],1);

  const g=new Uint8Array(367);
  g.set([1,105,1,0,104,1],361);
  const [code,human]=step(5,3,g);
  assert.equal(code,1);
  assert.equal(human[360],1);
  const [answer,ai]=step(5,level,human.slice(0,367));
  assert.equal(answer,1);
  assert.equal(ai[361],1);
  assert.equal(ai[ai[365]+256*ai[366]],2);
  const pass=ai.slice(0,367);
  pass.set([105,1],365);
  const next=step(5,3,pass)[1];
  assert.equal(step(5,3,next.slice(0,367))[0],3);
}
console.log('Go and Xiangqi AI passed at all three levels');
