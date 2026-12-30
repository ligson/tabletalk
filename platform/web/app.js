'use strict';
function engine(bytes) {
  const e = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  e.__wasm_call_ctors?.();
  const ptr = e.blood_alloc(5296,16);
  if (!ptr) throw Error('无法分配棋局内存');
  return (game,seed,input) => {
    if (input.length > 4096) throw Error('本局操作已达上限，请重新开局');
    new Uint8Array(e.memory.buffer,ptr,4096).set(input);
    const code = e.tt_step(game,seed,ptr,input.length,ptr+4096,1200);
    if (!code) throw Error('棋局无法计算，请重新开局');
    return [code,new Uint8Array(e.memory.buffer,ptr+4096,1200).slice()];
  };
}
const app = document.querySelector('#app');
const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const wasm = decode(media.wasm);
let step,worker,timer,audio,source,muted=false;
const scores = {五子棋:[0,0,0],麻将:[0,0,0]};
const levels=['简单','中级','困难'];
function el(tag,parent,cls='',text=''){
  const n=document.createElement(tag);
  n.className=cls;
  n.textContent=text;
  parent.append(n);
  return n;
}
function button(parent,label,action,cls=''){
  const b=el('button',parent,cls,label);
  b.onclick=action;
  return b;
}
function image(parent,url,alt=''){
  const img=el('img',parent);
  img.src=url;
  img.alt=alt;
  img.draggable=false;
}
function sound(id){
  source?.disconnect();
  source=null;
  if (muted || !media.sounds[id] || !audio) return;
  const node=source=audio.createBufferSource();
  audio.decodeAudioData(decode(media.sounds[id]).buffer).then(buf=>{
    if (node!==source) return;
    node.buffer=buf;
    node.connect(audio.destination);
    node.start();
  }).catch(()=>{source=null});
}
function actionSound(kind){
  if (muted || !audio) return;
  const patterns={
    peng:[[185,0,.11],[145,.1,.12]],
    gang:[[120,0,.12],[165,.1,.12],[215,.2,.14],[270,.31,.18]],
    hu:[[330,0,.15],[440,.12,.16],[660,.25,.24]],
    pass:[[240,0,.08]]
  };
  const now=audio.currentTime;
  for(const [frequency,offset,duration] of patterns[kind]||patterns.pass){
    const oscillator=audio.createOscillator();
    const gain=audio.createGain();
    oscillator.type=kind==='pass'?'sine':'triangle';
    oscillator.frequency.setValueAtTime(frequency,now+offset);
    gain.gain.setValueAtTime(0.0001,now+offset);
    gain.gain.exponentialRampToValueAtTime(kind==='hu'?0.075:0.055,now+offset+0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+offset+duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now+offset);
    oscillator.stop(now+offset+duration+0.02);
  }
}
app.addEventListener('click',()=>{
  if (!audio && window.AudioContext) audio=new AudioContext();
  if (audio?.state==='suspended') audio.resume();
},true);
function clear(){
  clearTimeout(timer);
  worker?.terminate();
  worker=null;
  sound(68);
  app.replaceChildren();
}
function header(title,restart){
  clear();
  const bar=el('header',app);
  button(bar,'‹ 大厅',menu);
  el('h2',bar,'',title);
  const tools=el('nav',bar);
  if (restart) button(tools,'重开',restart);
  const toggle=button(tools,'',()=>{
    muted=!muted;
    if(muted) sound(68);
    toggle.textContent=muted?'开声音':'静音';
  });
  toggle.textContent=muted?'开声音':'静音';
}
function menu(){
  clear();
  el('h1',app,'','手谈');
  el('small',app,'','T A B L E T A L K　 ·　离线棋室');
  const games=el('div',app,'games');
  function card(name,hint,icon,start){
    const b=button(games,'',start);
    const cover=el('div',b,'icon');
    if(icon.startsWith('data:')) image(cover,icon);
    else cover.textContent=icon;
    el('span',b,'',name);
    el('small',b,'',hint);
  }
  card('五子棋','人机 · 三档难度','●○',()=>{
    header('五子棋');
    el('p',app,'','执黑先行 · 选择人机难度');
    const nav=el('nav',app);
    levels.forEach((l,i)=>button(nav,l,()=>stones(15,i)));
  });
  card('围棋','同屏 · 19 路摆棋','囲',()=>stones(19));
  card('中国象棋','同屏 · 双人',media.xq[1],xiangqi);
  card('麻将','十三张 · 不可吃',media.mj[27],mahjong);
  el('small',app,'','象棋图像改编自 Francesc Fort《Escacs Xinesos》 · CC BY-SA 4.0');
  el('small',app,'',' · 牌桌纹理 Poly Haven');
}
function result(name,code){
  const s=scores[name];
  s[code-1]++;
  return ['你赢了','你输了','和局'][code-1]+' · 本次 '+s[0]+' 胜 '+s[1]+' 负 '+s[2]+' 和';
}
function stones(n,level){
  const go=n===19;
  header(go?'围棋':'五子棋 · '+levels[level],()=>stones(n,level));
  const b=new Uint8Array(n*n), cells=[];
  const board=el('div',app,'board');
  board.style.setProperty('--n',n+2);
  const info=el('p',app,'',go?'黑方落子 · 自由摆棋，暂不提子':'你执黑先行');
  let busy=false,turn=1,last;
  for(let r=-1;r<=n;r++) for(let c=-1;c<=n;c++){
    if(r<0||c<0||r===n||c===n){
      el('span',board,'axis',c>=0&&c<n?String.fromCharCode(65+c):r>=0&&r<n?r+1:'');
      continue;
    }
    const i=r*n+c;
    const cell=cells[i]=button(board,'',()=>play(i),'point');
    cell.setAttribute('aria-label',String.fromCharCode(65+c)+(r+1));
    const line='linear-gradient(#623f23,#623f23)';
    const axis=k=>k===0?'100%':k===n-1?'0%':'50%';
    const size=k=>k===0||k===n-1?'50%':'100%';
    cell.style.background=line+' '+axis(c)+' 50% / '+size(c)+' 1px no-repeat,'+
      line+' 50% '+axis(r)+' / 1px '+size(r)+' no-repeat';
  }
  function place(i,side){
    b[i]=side;
    last?.classList.remove('mark');
    last=cells[i];
    last.classList.add('mark');
    el('i',last,side===1?'stone':'stone white');
  }
  function finish(code){
    busy=true;
    info.textContent=result('五子棋',code);
  }
  function play(i){
    if(busy||b[i]) return;
    place(i,turn);
    if(go){
      turn=3-turn;
      info.textContent=turn===1?'黑方落子':'白方落子';
      return;
    }
    busy=true;
    info.textContent='白方思考中…';
    worker.postMessage({wasm,b,level});
  }
  if(!go){
    const url=URL.createObjectURL(new Blob([engine.toString(),
      ' ;let solve; onmessage=({data})=>{solve??=engine(data.wasm);postMessage(solve(1,data.level,data.b))}'],{type:'text/javascript'}));
    worker=new Worker(url);
    URL.revokeObjectURL(url);
    worker.onerror=()=>{info.textContent='计算失败，请重新开局'};
    worker.onmessage=({data:[code,out]})=>{
      if(code!==4) return finish(code);
      place(out[0],2);
      const [after]=step(1,3,b);
      if(after!==4) return finish(after);
      busy=false;
      info.textContent='轮到你落子';
    };
  }
}
function xiangqi(){
  header('中国象棋',xiangqi);
  const history=[];
  const board=el('div',app,'board xq');
  board.style.backgroundImage='url('+media.xq[0]+')';
  const grid=el('div',board,'grid');
  const info=el('p',app);
  function paint(){
    const [fx,o]=step(2,0,history);
    sound(fx);
    grid.replaceChildren();
    info.textContent=(o[183]||o[180])===1?'红方':'黑方';
    info.textContent+=o[183]?'胜':o[184]?'应将':'走棋';
    for(let i=0;i<90;i++){
      const p=o[i];
      const mark=i===o[181]?'chosen':o[90+i]?p?'target':'legal':i===o[182]?'recent':'';
      const cell=button(grid,'',()=>{
        if(o[183]||(!o[90+i]&&(!p||(p>10?2:1)!==o[180]))) return;
        history.push(i);
        paint();
      },'point '+mark);
      cell.setAttribute('aria-label','交叉点 '+i);
      if(p) image(cell,media.xq[p>10?p-3:p]);
    }
  }
  paint();
}
const tile=i=>i<27?(i%9+1)+'万饼条'[Math.floor(i/9)]:'东南西北中发白'[i-27];
function mahjong(){
  header('麻将',mahjong);
  const seed=crypto.getRandomValues(new Uint32Array(1))[0],history=[];
  const table=el('div',app,'table');
  table.style.backgroundImage='url('+media.mj[34]+')';
  const hand=el('div',app,'tiles hand'),nav=el('nav',app,'mahjong-actions'),info=el('p',app);
  function act(v){
    history.push(v);
    paint();
  }
  function paint(){
    const [phase,o]=step(3,seed,history);
    const [seat,last,left,winner]=o;
    for(const n of [table,hand,nav]) n.replaceChildren();
    const names=['我','南家','西家','北家'];
    for(let p=0;p<4;p++){
      const base=80+p*180;
      const zone=el('div',table,'seat s'+p);
      el('div',zone,'',(p===seat?'◆ ':'')+names[p]);
      const sets=el('div',zone,'tiles sets');
      for(let i=0;i<34;i++){
        const count=o[base+137+i];
        for(let j=0;j<Math.min(count,4);j++){
          const hidden=count===5 || (count===6 && (j===0||j===3));
          image(sets,media.mj[hidden?35:i]);
        }
      }
      const river=el('div',zone,'tiles');
      for(let i=Math.max(0,o[base]-9);i<o[base];i++) image(river,media.mj[o[base+1+i]]);
    }
    const mid=el('div',table,'center','余 '+left);
    if(last<34) image(mid,media.mj[last],tile(last));
    function addTile(i){
      const b=button(hand,'',()=>act(i));
      b.disabled=phase!==1;
      image(b,media.mj[i],tile(i));
    }
    const drawn=seat===0 && phase===1 ? o[74] : 34;
    for(let i=0;i<34;i++){
      for(let j=0;j<o[40+i]-(i===drawn?1:0);j++) addTile(i);
      if((phase===1||phase===3)&&o[6+i]) button(nav,'杠 · '+tile(i),()=>{actionSound('gang');act(34+i)},'action-btn action-gang');
    }
    if(drawn<34){
      addTile(drawn);
      hand.lastElementChild.style.transform='translateY(-5px)';
    }
    if(phase===3&&o[4]) button(nav,'碰',()=>{actionSound('peng');act(68)},'action-btn action-peng');
    if((phase===1||phase===3)&&o[5]) button(nav,'胡',()=>{actionSound('hu');act(70)},'action-btn action-hu');
    if(phase===3) button(nav,'过',()=>{actionSound('pass');act(69)},'action-btn action-pass');
    if(phase===2){
      sound(last+seat%2*34);
      timer=setTimeout(()=>act(71),950);
    }
    info.textContent=phase===1?'点击手牌出牌':phase===2?names[seat]+'打出'+tile(last):
      phase===3?'请选择操作':phase===4?names[winner]+'胡牌 · '+result('麻将',winner?2:1):'流局 · '+result('麻将',3);
  }
  paint();
}
try { step=engine(wasm); menu() }
catch(err){ app.textContent='无法启动手谈，请更新浏览器或系统 WebView。'+err.message }
