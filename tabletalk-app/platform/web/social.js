// DOM and HTTP adapter. Blood computes the authenticated player's seat and controls.
let socialPage='', lobby=null, view=null, polling, epoch=0, sending=false, revision=0;
const titles={mahjong:'麻将',gomoku:'五子棋',go:'围棋',xiangqi:'中国象棋'};
const rulesText={mahjong:'十三张 · 不吃，可碰杠胡',gomoku:'15 路 · 黑先',go:'19 路 · 白贴 7.5 目',xiangqi:'红先 · 将死或困毙获胜'};
const rulesLabel=r=>rulesText[r.game]+' ｜ '+r.initialChips+' 筹码 / 人 ｜ '+(r.roundLimit?r.roundLimit+' 局':'手动结束');
const roomPath=r=>'/rooms/'+r.code;
const signed=n=>n>0?'+'+n:String(n);
const requestKey=()=>crypto.getRandomValues(new Uint32Array(4)).join('-');
function notice(msg){
  document.querySelector('.toast')?.remove();
  const t=el('div',document.body,'toast',msg);
  t.setAttribute('role','status');
  setTimeout(()=>t.remove(),3600);
}
function confirmAction(text,accept){
  const dialog=el('dialog',document.body,'club-confirm');
  if(lobby?.room)dialog.dataset.room=lobby.room.code;
  el('p',dialog,'',text);
  const nav=el('nav',dialog);
  button(nav,'取消',()=>dialog.close());
  button(nav,'确定',()=>{dialog.close();accept()},'gold');
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
}
function logout(){
  leaveCall();
  document.querySelector('.network-warning')?.remove();
  if(session) onlineApi('/auth/logout',{}).catch(()=>{});
  session=null; lobby=view=null; sending=false; epoch++; revision++;
  clearTimeout(polling);
  menu();
}
async function onlineApi(path,data,method){
  const r=await window.tabletalkApi.envelope(path,{
    headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},
    method:method||(data?'POST':'GET'),body:data?JSON.stringify(data):undefined,
    signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(8000):undefined
  });
  if(!r.success) throw Object.assign(Error(r.message),{status:r.httpCode});
  return r.data;
}
const lobbyIcons={
  friends:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M16 4a4 4 0 0 1 0 7 M18 15q4 1 4 5',
  inbox:'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M3 7l9 6 9-6',
  history:'M3 21h18 M5 17v-6h3v6z M11 17V4h3v13z M17 17V8h3v9z',
  create:'M12 5v14M5 12h14',
  room:'M4 12h16m-6-6 6 6-6 6',
  more:'M6 9l6 6 6-6',
  tools:'M5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2 M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2 M19 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2'
};
function glyph(parent,key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',lobbyIcons[key]);
  svg.append(path);parent.append(svg);
}
function profileDialog(){
  const d=el('dialog',document.body,'club-confirm profile-sheet');
  const name=session.username||session.email;
  el('b',d,'avatar',name[0].toUpperCase());
  el('h2',d,'',name);
  if(lobby)el('p',d,'','手谈号　'+lobby.me.number);
  const actions=el('nav',d);
  button(actions,'返回大厅',()=>d.close());
  button(actions,'退出登录',()=>{d.close();logout()},'danger');
  d.onclose=()=>d.remove();d.showModal();
}
function socialMenu(){
  const bar=el('div',app,'lobby-bar');
  app.prepend(bar);
  const name=session.username||session.email;
  const profile=button(bar,'',profileDialog,'profile-trigger');
  profile.setAttribute('aria-label','我的账号');
  el('b',profile,'avatar',name[0].toUpperCase());
  el('span',profile,'',name);
  glyph(profile,'more');
  const nav=el('nav',bar,'lobby-links');
  nav.setAttribute('aria-label','好友与战绩');
  for(const [key,label] of [['friends','好友'],['inbox','邀请'],['history','战绩']]){
    const b=button(nav,'',()=>openSocial(key),'lobby-link');
    b.dataset.page=key;
    glyph(b,key);
    el('span',b,'',label);
  }
  const rail=el('div',app,'game-rail');
  el('h2',rail,'','选择游戏');
  button(rail,'',()=>openSocial(lobby?.room?'room':'create'),'room-entry gold');
  menuLinks();
  refreshLobby();
}
function menuLinks(){
  const entry=app.querySelector('.room-entry');
  if(!entry)return;
  for(const b of app.querySelectorAll('.lobby-link')){
    const n=b.dataset.page==='friends'?lobby?.requests.filter(x=>x.incoming).length:
      b.dataset.page==='inbox'?lobby?.invites.length:0;
    if(n)b.dataset.count=n>99?'99+':n;
    else delete b.dataset.count;
    b.setAttribute('aria-label',b.textContent+(n?'，'+n+' 条未处理':''));
  }
  const key=lobby?.room?'room':'create';
  if(entry.dataset.mode===key)return;
  entry.dataset.mode=key;
  entry.replaceChildren();
  glyph(entry,key);
  el('span',entry,'',lobby?.room?'返回房间':'创建房间');
}
async function refreshLobby(force=false){
  clearTimeout(polling);
  if(!session||sending)return;
  const ticket=++revision;
  try{
    const data=await onlineApi('/lobby');
    if(ticket!==revision||!session||!data.me)return;
    const prev=lobby, old=prev?.room, r=data.room;
    view=dispatchClient('social:'+JSON.stringify({me:data.me,room:r}));
    lobby=data;
    if(call&&(!r||call.path!==roomPath(r)+'/voice'))leaveCall();
    if(call?.lk&&r&&call.mediaEpoch!==r.mediaEpoch){
      leaveCall();
      notice('房间成员已变更，请重新加入语音');
    }
    if(socialPage==='room'&&old?.matchId)playEvents(old,r||data.lastRoom);
    if(old?.matchId&&r?.matchId&&r.matchId!==old.matchId&&old.roundNo===r.roundNo)notice('房主已重新开始本局');
    document.querySelector('.network-warning')?.remove();
    if(prev){
      if(data.invites.some(x=>!prev.invites.some(y=>x.id===y.id)))notice('收到新的房间邀请');
      if(data.requests.some(x=>x.incoming&&!prev.requests.some(y=>x.id===y.id)))notice('收到新的好友申请');
      if(old&&r&&r.canStart&&!old.canStart&&view.host)notice('好友已全部准备，可以开始游戏');
      if(old&&r&&(old.initialChips!==r.initialChips||old.roundLimit!==r.roundLimit))notice('房规已更新 · '+old.initialChips+' → '+r.initialChips+' 筹码，局数 '+(old.roundLimit||'不限')+' → '+(r.roundLimit||'不限')+'，请重新准备');
      if(old&&!r){
        for(const d of document.querySelectorAll('dialog[data-room]'))d.close();
        if(socialPage==='invite'||socialPage==='setup'){notice('房间已关闭');menu();return}
      }
      if(old&&!r&&socialPage==='room'){
        const last=data.history.at(-1);
        if(old.matchId&&last?.matchId===old.matchId){
          const box=section('results','本桌已结束 · 第 '+old.roundNo+' 局');

          if(data.lastRoom?.code===old.code){
            for(const m of data.lastRoom.members){
              const row=person(box,m.user);
              el('strong',row,'',m.result+' '+signed(m.delta)+'　余 '+m.chips);
            }
          }else el('p',box,'','本局 '+signed(last.delta)+' ｜ 剩余 '+last.balance);
          button(box,'查看战绩',()=>openSocial('history'),'gold');
          return;
        }
        notice('房间已关闭或你已离座');
        menu();return;
      }
    }
    menuLinks();
    if(socialPage==='room'&&r&&(force||old?.version!==r.version||old?.code!==r.code)){
      showRoom();
    }else if(socialPage==='friends')paintContacts();
    else if(socialPage==='inbox')paintInbox();
    else if(socialPage==='invite')paintInviteList();
    else if(socialPage==='history')paintHistory();
    for(const n of app.querySelectorAll('[data-expiry]')){
      const x=r?.invites.find(x=>String(x.id)===n.dataset.expiry);
      if(x)n.textContent='已邀请 · '+x.seconds+' 秒';
    }
  }catch(e){
    if(ticket!==revision)return;
    if(e.status===401){logout();notice('请重新登录');return}
    if(!document.querySelector('.network-warning'))el('div',document.body,'network-warning','联机中断，正在重连…');
  }finally{
    if(ticket===revision&&session)polling=setTimeout(refreshLobby,view?.playing?950:2000);
  }
}
async function sendOnline(path,body,next,method){
  if(sending||!session)return;
  const key=epoch;
  sending=true;revision++;
  clearTimeout(polling);
  try{
    const result=await onlineApi(path,body,method);
    if(key!==epoch)return;
    sending=false;
    await refreshLobby(true);
    if(result?.mediaClosed===false)notice('房间数据已删除，语音服务未确认断开');
    if(next&&key===epoch)openSocial(next);
  }catch(e){
    if(key!==epoch)return;
    sending=false;
    notice(e.status?e.message:'请求未完成，正在同步最新状态');
    await refreshLobby(true);
  }
}
function section(page,title){
  if(page!=="room")leaveCall();
  header(title);
  socialPage=page;
  return el('section',app,'club');
}
function openSocial(page){
  if(!lobby){notice('正在连接好友服务，请稍后重试');refreshLobby();return}
  if(page==='room'&&lobby.room)return showRoom();
  if(page==='create'&&!lobby.room)return setupRoom();
  if(page==='friends'){
    const box=section(page,'我的好友');
    const self=el('div',box,'club-row');
    el('strong',self,'','我的手谈号　'+lobby.me.number);
    button(self,'复制',async()=>{try{await navigator.clipboard.writeText(lobby.me.number);notice('已复制手谈号')}catch{notice(lobby.me.number)}});
    const form=el('form',box,'club-row'),input=el('input',form);
    input.placeholder='精确输入用户名或手谈号';input.required=true;
    el('button',form,'gold','查找');
    const result=el('div',box);
    form.onsubmit=async e=>{
      e.preventDefault();result.replaceChildren();
      try{
        const u=await onlineApi('/users/lookup?key='+encodeURIComponent(input.value.trim()));
        const row=person(result,u);
        button(row,'添加好友',()=>{result.replaceChildren();sendOnline('/friend-requests',{targetUserId:u.id})},'gold');
      }catch(e){notice(e.status?e.message:'查找失败，请重试')}
    };
    el('div',box,'contacts');
    paintContacts();return;
  }
  if(page==='inbox'){section(page,'房间邀请');paintInbox();return}
  if(page==='history'){section(page,'最近十局 · 好友战绩');paintHistory();return}
  menu();
}
function person(box,u,hint=''){
  const row=el('div',box,'club-row');
  el('b',row,'avatar',u.name[0].toUpperCase());
  const who=el('div',row,'identity');
  el('strong',who,'',u.name);
  el('small',who,'',u.number+' '+hint);
  return row;
}
function paintContacts(){
  const box=app.querySelector('.contacts');
  box.replaceChildren();
  if(lobby.requests.length)el('h3',box,'','好友申请');
  for(const x of lobby.requests){
    const row=person(box,x.user,x.incoming?'申请加你':'已发送');
    const decide=decision=>sendOnline('/friend-requests/'+x.id+'/decision',{decision});
    if(x.incoming)button(row,'同意',()=>decide('accept'),'gold');
    button(row,x.incoming?'拒绝':'撤回',()=>decide(x.incoming?'decline':'cancel'));
  }
  el('h3',box,'','好友 · '+lobby.friends.length);
  for(const x of sortedFriends()){
    const row=person(box,x.user,availability(x));
    button(row,'删除',()=>{confirmAction('删除好友 '+x.user.name+'？',()=>sendOnline('/friends/'+x.user.id,null,null,'DELETE'))});
  }
  if(!lobby.friends.length)el('p',box,'','把你的手谈号分享给好友，或在上方查找对方。');
}
function paintInbox(){
  const box=app.querySelector('.club');
  box.replaceChildren();
  if(!lobby.invites.length)el('p',box,'','暂时没有待处理的邀请');
  for(const x of lobby.invites){
    const card=el('article',box,'club-item');
    el('strong',card,'',x.owner.name+' 邀你玩'+titles[x.game]+'　·　'+x.seconds+' 秒');
    el('p',card,'',rulesLabel(x)+' ｜ 已入座 '+x.occupiedCount+' 人');
    const row=el('nav',card);
    const path='/room-invites/'+x.id+'/decision';
    button(row,'婉拒',()=>sendOnline(path,{decision:'decline'}));
    button(row,'接受并入座',()=>lobby.room?notice('请先退出当前房间'):sendOnline(path,{decision:'accept'},'room'),'gold');
  }
}
function paintHistory(){
  const box=app.querySelector('.club');
  box.replaceChildren();
  if(!lobby.history.length)el('p',box,'','还没有完成的好友对局');
  for(const x of [...lobby.history].reverse()){
    const row=el('div',box,'club-row');
    el('strong',row,'',titles[x.game]+'　'+(x.game==='mahjong'?'净分':x.delta>0?'胜':x.delta<0?'负':'和'));
    el('small',row,'',x.matchId);
    el('span',row,'',signed(x.delta)+' ｜ 余 '+x.balance);
  }
}
function setupRoom(r){
  const box=section('setup',r?'修改房规':'创建好友房间');
  let game=r?.game||'mahjong';
  const grid=el('nav',box);
  const hint=el('p',box);
  function select(key){
    game=key;
    hint.textContent=rulesText[key]+' · '+(key==='mahjong'?'四人':'双人');
    for(const b of grid.children)b.classList.toggle('gold',b.textContent===titles[key]);
  }
  for(const key of Object.keys(titles))if(!r||r.game===key)button(grid,titles[key],()=>select(key));
  select(game);
  function field(label,val,min,max){
    const row=el('label',box,'club-row',label);
    const input=el('input',row);Object.assign(input,{type:'number',value:val,min,max,required:true});
    return input;
  }
  const chips=field('每人初始筹码',r?.initialChips??100,1,100000);
  const limit=field('局数 · 0 为手动结束',r?.roundLimit??0,0,100);
  el('p',box,'','双人棋负者扣 5，和局不变。麻将按五分底结算。筹码仅用于本桌记分。');
  button(box,'麻将计分规则',scoringHelp);
  const row=el('nav',box);
  if(r)button(row,'返回房间',showRoom);
  button(row,r?'保存并重置准备':'创建房间',()=>{
    if(!chips.reportValidity()||!limit.reportValidity())return;
    sendOnline(r?roomPath(r)+'/rules':'/rooms',{game,initialChips:+chips.value,roundLimit:+limit.value,expectedVersion:r?.version},'room');
  },'gold');
}
const availability=x=>x.busy?'对局中':x.online?'在线':'离线';
function sortedFriends(){
  const rank=x=>x.busy?2:x.online?0:1;
  return [...lobby.friends].sort((a,b)=>rank(a)-rank(b));
}
let picking;
function chooseFriends(seat){
  const box=section('invite','邀请好友');
  picking={seat,selected:new Set(),code:lobby.room.code};
  el('div',box,'invite-list');
  const row=el('nav',box);
  button(row,'返回房间',showRoom);
  button(row,'发送邀请',()=>{
    const userIds=[...picking.selected];
    if(!userIds.length)return notice('请先选择好友');
    sendOnline(roomPath(lobby.room)+'/invites',{seat,userIds,requestId:requestKey()},'room');
  },'gold');
  paintInviteList();
}
function paintInviteList(){
  const r=lobby.room;
  if(!r||r.code!==picking.code)return menu();
  if(view.playing)return showRoom();
  const box=app.querySelector('.invite-list');
  box.replaceChildren();
  const max=picking.seat===undefined?view.free:1;
  el('p',box,'','已选 '+picking.selected.size+' / '+max+' · 邀请保留 120 秒');
  for(const x of sortedFriends()){
    const id=x.user.id;
    if(r.invites.some(y=>y.user.id===id)||r.members.some(y=>y.user.id===id))continue;
    const row=person(box,x.user,availability(x));
    const chosen=picking.selected.has(id);
    button(row,chosen?'✓ 已选':'选择',()=>{
      if(chosen)picking.selected.delete(id);else picking.selected.add(id);
      paintInviteList();
    },chosen?'gold':'').disabled=!chosen&&(x.busy||picking.selected.size>=max);
  }
  if(box.children.length===1)el('p',box,'','暂无可邀请的好友，请先在大厅添加好友。');
}
function showRoom(){
  const r=lobby.room,v=view;
  if(!r)return menu();
  const path=roomPath(r),expectedVersion=r.version;
  if(v.playing)return onlineGame(r,v);
  const box=section('room',titles[r.game]+' · 第 '+r.roundNo+' 局');
  roomTools(r,v);
  const rolling=r.game==='mahjong'&&!r.sorted;
  const me=r.members.find(m=>m.seat===v.seat);
  if(r.roundNo>1)el('p',box,'','上一局结算 · '+r.members.map(m=>m.user.name+' '+m.result+' '+signed(m.delta)).join('　'));
  el('small',box,'',r.code+' ｜ '+rulesLabel(r));
  el('h3',box,'','已入座 '+r.occupiedCount+'/'+r.maxPlayers+'　·　好友准备 '+r.readyCount+'/'+r.requiredReady);
  const seats=el('div',box,'chairs size'+r.maxPlayers);
  const winds=r.maxPlayers===4?'东南西北':r.game==='xiangqi'?'红黑':'黑白';
  for(let i=0;i<r.maxPlayers;i++){
    const m=r.members.find(x=>x.seat===i),x=r.invites.find(x=>x.seat===i);
    const offset=r.sorted?m.wind-me.wind:i-v.seat;
    const slot=el('article',seats,'chair pos'+((offset+r.maxPlayers)%r.maxPlayers));
    el('b',slot,'',(rolling?'':winds[r.sorted?m.wind:i]+' · ')+(m?m.user.name+(i===v.seat?'（我）':''):x?x.user.name:'空位'));
    if(m){
      slot.dataset.speaker='player-'+m.user.id;
      el('small',slot,'',(!m.online?'掉线':m.host?'房主':m.ready?'✓ 已准备':'待准备')+' ｜ '+m.chips+(r.roundNo>1?' ('+signed(m.delta)+')':''));
      if(r.game==='mahjong'&&r.roundNo===1){
        const a=Math.floor(m.dice/10),b=m.dice%10;
        el('div',slot,'dice',m.dice?'⚀⚁⚂⚃⚄⚅'[a-1]+'⚀⚁⚂⚃⚄⚅'[b-1]+' '+(a+b):'待掷骰');
      }
      if(v.host&&i&&r.roundNo===1)button(slot,'移除',()=>sendOnline(path+'/remove',{expectedVersion,userId:m.user.id}));
    }else if(x){
      el('small',slot,'','已邀请 · '+x.seconds+' 秒').dataset.expiry=x.id;
      button(slot,'撤回邀请',()=>sendOnline('/room-invites/'+x.id+'/decision',{decision:'cancel'}));
    }else if(v.host)button(slot,'＋ 邀请',()=>chooseFriends(i));
  }
  const waiting=r.members.filter(m=>r.waitingFor.includes(m.user.id)).map(m=>m.user.name);
  if(rolling){
    const unrolled=r.members.filter(m=>!m.dice).map(m=>m.user.name);
    const all=r.occupiedCount===4&&!v.paused;
    el('p',box,'',all?(r.rollRound>1&&r.members.some(m=>m.dice)?'同点加掷':'双骰定座')+' · 等待 '+unrolled.join('、'):'四人到齐后掷骰定座，点数最高者坐庄');
    if(!me.dice)button(box,'掷骰子',()=>sendOnline(path+'/roll',{rollRound:r.rollRound}),'gold').disabled=!all;
  }else el('p',box,'',v.prompt+(waiting.length?' · '+waiting.join('、'):''));
  const nav=el('nav',box);
  if(v.host&&v.free)button(nav,'邀请好友',()=>chooseFriends(),'gold');
  if(v.host&&r.roundNo===1)button(nav,'修改房规',()=>setupRoom(r));
  button(nav,v.action,()=>v.host?sendOnline(path+'/start',{expectedVersion,requestId:requestKey()}):
    sendOnline(path+'/ready',{ready:!v.ready,roundNo:r.roundNo,rulesVersion:r.rulesVersion}),'gold').disabled=v.host&&!v.canStart;
  if(v.host)button(nav,'解散房间',()=>dissolve(r),'danger');
  else button(nav,'离座',()=>{
    confirmAction(v.host||r.roundNo>1?'确定结束本桌？':'确定离座？',()=>sendOnline(path+'/leave',{}));
  });
}
function onlineGame(r,v){
  const p=r.position, o=p.data;
  const move=(action,from)=>sendOnline(roomPath(r)+'/actions',{action,from,sequence:p.sequence+1,expectedVersion:r.version});
  const prompt=v.paused?v.prompt:v.mine?v.prompt:'等待 '+r.members[p.turn].user.name+' 操作';
  header(titles[r.game]+' · 第 '+r.roundNo+' 局');
  socialPage='room';
  roomTools(r,v);
  if(r.game!=='mahjong'){
    button(app.querySelector('header nav'),'认输',()=>{confirmAction('确认本局认输？',()=>move(1000))});
    el('p',app,'',r.members.map(m=>(r.game==='xiangqi'?'红黑':'黑白')[m.seat]+' · '+m.user.name+(v.seat===m.seat?'（我）':'')).join('　'));
    if(r.game!=='xiangqi')return stones(r.game==='go'?19:15,3,{...p,mine:v.mine,prompt,move});
    const board=el('div',app,'board xq');
    board.style.backgroundImage='url('+media.xq[0]+')';
    const grid=el('div',board,'grid');
    let selected;
    for(let j=0;j<90;j++){
      const i=v.seat?89-j:j, piece=o[i];
      const cell=button(grid,'',()=>{
        if(!v.mine)return;
        if(piece&&Number(piece>10)===v.seat){
          selected=i;
          grid.querySelector('.chosen')?.classList.remove('chosen');
          cell.classList.add('chosen');sound(69);
        }else if(selected!==undefined)move(i,selected);
      },'point'+(p.last===i?' recent':''));
      if(piece)image(cell,media.xq[piece>10?piece-3:piece]);
    }
    el('p',app,'',prompt);return;
  }
  app.classList.add('mahjong');
  const table=el('div',el('div',app,'stage'),'table');
  table.style.setProperty('--felt','url('+media.felt+')');
  const names=r.members.map((_,k)=>{
    const i=(k+r.members[v.seat].wind)%4;
    const player=r.members.find(m=>m.wind===i);
    return '东南西北'[i]+'·'+(k?player.user.name.slice(0,3):'我');
  });
  drawSeats(table,o,o[0],names);
  r.members.forEach(m=>{
    const k=(m.wind+4-r.members[v.seat].wind)%4;
    table.querySelector('.s'+k+' .seat-title').dataset.speaker='player-'+m.user.id;
  });
  button(app.querySelector('header nav'),'本局分值',()=>{
    const d=el('dialog',document.body,'club-confirm');
    d.dataset.room=r.code;
    for(const m of r.members)el('p',d,'','东南西北'[m.wind]+' · '+m.user.name+'　'+m.chips+'　杠分 '+signed(m.pending));
    button(d,'返回',()=>d.close());d.onclose=()=>d.remove();d.showModal();
  });
  drawWalls(table,o[75],o[76],null,o[0]);
  drawRiver(table,o,p.last<34?3:1);
  const footer=el('div',app,'decision');
  el('p',footer,'',prompt+(v.mine?' · 请选择操作':''));
  const nav=el('nav',footer,'mahjong-actions');
  const hand=el('div',app,'hand');
  function add(i){
    const b=button(hand,'',()=>move(i));
    b.disabled=!v.mine||!p.choices.includes(i);
    image(b,media.mj[i],tile(i));
  }
  for(let i=0;i<34;i++)for(let k=0;k<o[40+i]-Number(i===o[74]);k++)add(i);
  if(o[74]<34){add(o[74]);hand.lastChild.style.transform='translateY(-5px)'}
  if(v.mine)for(const a of p.choices){
    if(a<34)continue;
    const [name,cls]=({68:['碰','peng'],69:['过','pass'],70:['胡','hu']})[a]||['杠 · '+tile(a-34),'gang'];
    button(nav,name,()=>move(a),'action-btn action-'+cls);
  }
}

function scoringHelp(){
  const d=el('dialog',document.body,'club-confirm score-guide');
  if(lobby?.room)d.dataset.room=lobby.room.code;
  el('h2',d,'','麻将 · 五分底');
  el('p',d,'','四人各掷两骰，合计从大到小排东、南、西、北。同点者单独加掷。东家坐庄，每局结束后由南家接庄，流局也轮庄。');
  for(const [label,amount] of [
    ['普通点炮','点炮者付 5'],
    ['庄家点炮或庄家胡炮','点炮者付 10'],
    ['一炮多响','每位胡牌者得 5，庄家不加倍'],
    ['明杠、补杠','另外三家各付 5'],
    ['暗杠','另外三家各付 10'],
    ['庄家自摸','另外三家各付 20'],
    ['闲家自摸','另外三家各付 10']
  ]){
    const row=el('div',d,'club-row');
    el('b',row,'',label);el('span',row,'',amount);
  }
  el('p',d,'','胡牌优先，其他可胡者依次确认。杠分累计，流局保留。重开撤销本局得分，不换庄、不计战绩。仅限本桌娱乐记分。');
  button(d,'知道了',()=>d.close(),'gold');
  d.onclose=()=>d.remove();d.showModal();
}
function roomTools(r,v){
  const nav=app.querySelector('header nav');
  if(r.game==='mahjong')button(nav,'计分规则',scoringHelp);
  if(v.playing&&v.host){
    const tools=button(nav,'',()=>hostActions(r),'room-tools');
    tools.setAttribute('aria-label','房间管理');
    tools.title='房间管理';
    glyph(tools,'tools');
  }
  el('span',nav,'call-controls');
  callUI();
}
function hostActions(r){
  const d=el('dialog',document.body,'club-confirm host-actions');
  d.dataset.room=r.code;
  el('h2',d,'','房间管理');
  el('p',d,'',titles[r.game]+' · 第 '+r.roundNo+' 局');
  button(d,'重新开始',()=>{
    d.close();
    const latest=lobby.room;
    if(latest?.matchId!==r.matchId)return notice('对局已变更，请重新确认');
    confirmAction(
    '确定重开本局？本局不计分，保留之前的余额和座次。所有人将重新开始。',()=>{
      sendOnline(roomPath(r)+'/restart',{expectedVersion:latest.version,requestId:requestKey()});
    });
  });
  button(d,'解散房间',()=>{d.close();dissolve(r)},'danger');
  button(d,'取消',()=>d.close());
  d.onclose=()=>d.remove();d.showModal();
}
function dissolve(r){
  const d=el('dialog',document.body,'club-confirm host-actions');
  d.dataset.room=r.code;
  el('h2',d,'','确定解散房间？');
  el('p',d,'','所有玩家将退出本桌并断开语音。本桌的邀请、牌局、筹码及所有已结算战绩都会删除，无法恢复。');
  const actions=el('nav',d);
  button(actions,'取消',()=>d.close()).autofocus=true;
  button(actions,'确认解散',()=>{
    if(sending)return;
    d.close();
    if(lobby?.room?.code===r.code)sendOnline(roomPath(r),null,null,'DELETE');
  },'danger');
  d.onclose=()=>d.remove();d.showModal();
}

// Queue newly observed public events even when several moves arrive in one poll.
let broadcast=Promise.resolve(),soundEpoch=0,playingSample;
function cancelEvents(){
  soundEpoch++;
  playingSample?.stop();
  playingSample=null;
}
function playEvents(old,r){
  if(!r||!old||old.code!==r.code||muted||!audio)return;
  const epoch=soundEpoch;
  for(const id of r.sounds.slice(Math.max(0,r.sounds.length-(r.soundCount-old.soundCount)))){
    const sample=id<100?media.sounds[id]:media.actions[({101:'peng',102:'minggang',103:'angang',104:'hu',106:'bugang'})[id]];
    if(!sample)continue;
    broadcast=broadcast.then(async()=>{
      if(muted||epoch!==soundEpoch)return;
      const buf=await audio.decodeAudioData(decode(sample).buffer);
      if(muted||epoch!==soundEpoch)return;
      const node=playingSample=audio.createBufferSource();
      node.buffer=buf;node.connect(audio.destination);
      await new Promise(done=>{node.onended=done;node.start()});
      node.disconnect();
      if(playingSample===node)playingSample=null;
    }).catch(()=>{});
  }
}
