'use strict';
function engine(bytes) {
  const e = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  e.__wasm_call_ctors?.();
  const ptr = e.blood_alloc(5296,16);
  if (!ptr) throw Error('无法分配棋局内存');
  const run = (game,seed,input) => {
    if (input.length > 4096) throw Error('本局操作已达上限，请重新开局');
    new Uint8Array(e.memory.buffer,ptr,4096).set(input);
    const code = e.tt_step(game,seed,ptr,input.length,ptr+4096,1200);
    if (!code) throw Error('棋局无法计算，请重新开局');
    return [code,new Uint8Array(e.memory.buffer,ptr+4096,1200).slice()];
  };
  run.exports=e;
  return run;
}
const app = document.querySelector('#app');
const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let wasm,dispatchClient,session;
let step,worker,timer,audio,source,muted=false;
const scores = {五子棋:[0,0,0],麻将:[0,0,0]};
let levels;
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
function playAudio(data){
  source?.disconnect();
  source=null;
  if (muted || !data || !audio) return;
  const node=source=audio.createBufferSource();
  audio.decodeAudioData(decode(data).buffer).then(buf=>{
    if (node!==source) return;
    node.buffer=buf;
    node.connect(audio.destination);
    node.start();
  }).catch(()=>{source=null});
}
function sound(id){playAudio(media.sounds[id]);}
function voice(kind){playAudio(media.actions[kind]);}
app.addEventListener('click',()=>{
  if (!audio && window.AudioContext) audio=new AudioContext();
  if (audio?.state==='suspended') audio.resume();
},true);
function clear(){
  socialPage="";
  clearTimeout(timer);
  worker?.terminate();
  worker=null;
  sound(68);
  app.classList.remove('mahjong');
  app.classList.remove('auth-page');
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
    if(muted){cancelEvents();sound(68)}
    toggle.textContent=muted?'开音效':'关音效';
  });
  toggle.textContent=muted?'开音效':'关音效';
}
function menu(){
  leaveCall();cancelEvents();
  clear();
  el('h1',app,'','手谈');
  el('small',app,'','T A B L E T A L K　 ·　'+(session?'好友大厅':'离线棋室'));
  if(session){
    socialMenu();
  }else{
    const account=el('section',app,'account');
    button(account,'登录',()=>authScreen('login'),'primary');
    button(account,'注册',()=>authScreen('register'),'ghost');
    el('small',account,'','不登录也能离线游玩');
  }
  const games=el('div',app,'games');
  function card(name,hint,icon,start){
    const b=button(games,'',start);
    const cover=el('div',b,'icon');
    if(icon.startsWith('data:')) image(cover,icon);
    else cover.textContent=icon;
    el('span',b,'',name);
    el('small',b,'',hint);
  }
  function choose(name,first,start,dual){
    header(name);
    el('p',app,'','你执'+first+'先行 · 选择人机难度');
    const nav=el('nav',app);
    levels.forEach((l,i)=>button(nav,l,()=>start(i)));
    if(dual) button(nav,'同屏双人',()=>start(3));
  }
  const icons={gomoku:'●○',go:'囲',xiangqi:media.xq[1],mahjong:media.mj[27]};
  const play={gomoku:i=>stones(15,i),go:i=>stones(19,i),xiangqi,mahjong};
  for(const {id,title,hint,first,dual} of dispatchClient('games')){
    card(title,hint,icons[id],()=>first?choose(title,first,play[id],dual):play[id]());
  }
}
function result(name,code){
  const s=scores[name];
  s[code-1]++;
  return ['你赢了','你输了','和局'][code-1]+' · 本次 '+s[0]+' 胜 '+s[1]+' 负 '+s[2]+' 和';
}
function opponent(game,level,info,receive){
  const url=URL.createObjectURL(new Blob([engine.toString(),
    ' ;let solve; onmessage=({data})=>{solve??=engine(data.wasm);postMessage(solve(data.game,data.level,data.b))}'],{type:'text/javascript'}));
  const task=worker=new Worker(url);
  URL.revokeObjectURL(url);
  task.onerror=()=>{if(worker===task) info.textContent='计算失败，请重新开局'};
  task.onmessage=({data})=>{
    if(worker===task) timer=setTimeout(()=>{if(worker===task) receive(...data)},260);
  };
  return b=>task.postMessage({wasm,b,level,game});
}
function stones(n,level,net){
  const go=n===19;
  if(!net) header((go?'围棋':'五子棋')+' · '+(levels[level]||'双人'),()=>stones(n,level));
  const b=new Uint8Array(n*n), cells=[];
  const board=el('div',app,'board');
  board.style.setProperty('--n',n+2);
  const info=el('p',app,'',level===3?'黑方落子':'你执黑先行');
  let busy=false,last,ask;
  for(let r=-1;r<=n;r++) for(let c=-1;c<=n;c++){
    if(r<0||c<0||r===n||c===n){
      el('span',board,'axis',c>=0&&c<n?String.fromCharCode(65+c):r>=0&&r<n?r+1:'');
      continue;
    }
    const i=r*n+c;
    const cell=cells[i]=button(board,'',()=>play(i),'point');
    if(go && r%6===3 && c%6===3) cell.classList.add('star');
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
    if(go) return goMove(i);
    place(i,1);
    busy=true;
    info.textContent='白方思考中…';
    ask(b);
  }
  if(net){
    net.data.forEach((side,i)=>{if(side)place(i,side)});
    last?.classList.remove('mark');
    cells[net.last]?.classList.add('mark');
    cells.forEach((cell,i)=>{cell.onclick=()=>net.move(i);cell.disabled=!net.mine||!!b[i]});
    info.textContent=net.prompt+(net.last===361?' · 上手停一手':'');
    if(go) button(app,'停一手',()=>net.move(361)).disabled=!net.mine;
    return;
  }
  const state=new Uint8Array(367);
  state.set([1,105,1],361);
  function goMove(i){
    if(busy) return;
    state[365]=i%256;
    state[366]=i>>8;
    goUpdate(...step(5,3,state));
  }
  function goUpdate(code,out){
    if(code===2){info.textContent='此处禁入或不能立即回提，请换一个位置';return}
    state.set(out.subarray(0,367));
    const read=i=>out[i]+256*out[i+1];
    const move=read(365);
    last?.classList.remove('mark');
    for(let j=0;j<361;j++){
      if(b[j]===out[j]) continue;
      if(out[j]) place(j,out[j]);
      else { b[j]=0;cells[j].replaceChildren() }
    }
    const turn=out[361];
    busy=code===3 || (turn===2 && level!==3);
    pass.disabled=busy;
    if(code===3){
      const black=read(367),white=read(369)+7.5;
      info.textContent='终局 · 黑 '+black+'　白 '+white+'（含贴目） · '+(black>white?'黑':'白')+'胜';
      return;
    }
    info.textContent=(move===361?(turn===1?'白':'黑')+'方停一手 · ':'')+
      (busy?'白方思考中…':turn===1?'黑方落子':'白方落子');
    if(busy) ask(state);
  }
  let pass;
  if(go){
    const bar=el('nav',app);
    pass=button(bar,'停一手',()=>goMove(361));
    el('small',bar,'','双方连续停一手后数子 · 白贴 7.5 目');
    if(level!==3) ask=opponent(5,level,info,goUpdate);
  }else{
    ask=opponent(1,level,info,(code,out)=>{
      if(code!==4) return finish(code);
      place(out[0],2);
      const [after]=step(1,3,b);
      if(after!==4) return finish(after);
      busy=false;
      info.textContent='轮到你落子';
    });
  }
}
function xiangqi(level=3){
  header('中国象棋 · '+(levels[level]||'双人'),()=>xiangqi(level));
  const history=[];
  const board=el('div',app,'board xq');
  board.style.backgroundImage='url('+media.xq[0]+')';
  const grid=el('div',board,'grid');
  const info=el('p',app);
  const ask=level===3?null:opponent(4,level,info,(_,move)=>{
    history.push(move[0],move[1]);
    paint();
  });
  function paint(){
    const [fx,o]=step(2,0,history);
    sound(fx);
    grid.replaceChildren();
    info.textContent=(o[183]||o[180])===1?'红方':'黑方';
    info.textContent+=o[183]?'胜':o[184]?'应将':'走棋';
    const thinking=ask && o[180]===2 && !o[183];
    if(thinking){
      info.textContent=o[184]?'将军 · 黑方应将中…':'黑方思考中…';
      ask(o.slice(0,90));
    }
    for(let i=0;i<90;i++){
      const p=o[i];
      const mark=i===o[181]?'chosen':o[90+i]?p?'target':'legal':i===o[182]?'recent':'';
      const cell=button(grid,'',()=>{
        if(thinking||o[183]||(!o[90+i]&&(!p||(p>10?2:1)!==o[180]))) return;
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
  app.classList.add('mahjong');
  let previous;
  const table=el('div',el('div',app,'stage'),'table');
  table.style.setProperty('--felt','url('+media.felt+')');
  const footer=el('div',app,'decision'),info=el('p',footer),nav=el('nav',footer,'mahjong-actions');
  const hand=el('div',app,'hand');
  function act(v){
    history.push(v);
    paint();
  }
  function paint(){
    const [phase,o]=step(3,seed,history);
    const [seat,last,left,winner]=o;
    const eventNames={1:'peng',2:'minggang',3:'angang',4:'hu',5:'pass',6:'bugang'};
    const event=eventNames[o[78]];
    if(event) voice(event);
    for(const n of [table,hand,nav]) n.replaceChildren();
    const names=['我','南家','西家','北家'];
    drawSeats(table,o,phase===4?winner:phase===3?0:seat,names);
    drawWalls(table,o[75],o[76],previous,seat);
    previous=[o[75],o[76]];
    drawRiver(table,o,phase);
    function addTile(i){
      const b=button(hand,'',()=>act(i));
      b.disabled=phase!==1;
      image(b,media.mj[i],tile(i));
    }
    const drawn=seat===0 && phase===1 ? o[74] : 34;
    for(let i=0;i<34;i++){
      for(let j=0;j<o[40+i]-(i===drawn?1:0);j++) addTile(i);
      if((phase===1||phase===3)&&o[6+i]) button(nav,'杠 · '+tile(i),()=>act(34+i),'action-btn action-gang');
    }
    if(drawn<34){
      addTile(drawn);
      hand.lastElementChild.style.transform='translateY(-5px)';
    }
    if(phase===3&&o[4]) button(nav,'碰',()=>act(68),'action-btn action-peng');
    if((phase===1||phase===3)&&o[5]) button(nav,'胡',()=>act(70),'action-btn action-hu');
    if(phase===3) button(nav,'过',()=>act(69),'action-btn action-pass');
    if(phase===2){
      const announce=()=>{sound(last+seat%2*34);timer=setTimeout(()=>act(71),950)};
      if(event) timer=setTimeout(announce,800); else announce();
    }
    info.textContent=phase===1?'点击手牌出牌':phase===2?names[seat]+'打出'+tile(last):
      phase===3?'请选择操作':phase===4?names[winner]+'胡牌 · '+result('麻将',winner?2:1):'流局 · '+result('麻将',3);
  }
  paint();
}
async function boot(){
  try {
    if(media.wasm){
      wasm=decode(media.wasm);
    }else{
      const response=await fetch(media.wasm_url,{cache:'no-cache'});
      if(!response.ok) throw Error('WASM HTTP '+response.status);
      wasm=new Uint8Array(await response.arrayBuffer());
    }
    step=engine(wasm);
    dispatchClient=clientBridge(step.exports);
    levels=dispatchClient("levels");
    menu();
  } catch(err){ app.textContent='无法启动手谈，请检查客户端资源。'+err.message }
}
boot();
