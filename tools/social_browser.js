// Run inside the built portable page, against an isolated real Blood server.
(async()=>{
  const check=(condition,msg)=>{if(!condition)throw Error(msg)};
  const tokens=[];
  const sleep=()=>new Promise(resolve=>setTimeout(resolve,20));
  const wait=async predicate=>{
    for(let i=0;i<500;i++){if(predicate())return;await sleep()}
    throw Error('timeout '+predicate+' '+app.innerText.slice(-120));
  };
  async function click(text){
    const b=[...app.querySelectorAll('button')].find(n=>n.textContent.split(' · ')[0]===text);
    check(b&&!b.disabled,'button '+text+' '+app.innerText.slice(-120));
    b.click();await wait(()=>!sending);
  }
  for(let i=1;i<=4;i++){
    const c=(await tabletalkApi.envelope('/auth/captcha')).data;
    const [a,,b]=c.question.split(' ');
    const res=await tabletalkApi.authenticate('/auth/login',i===2?'test@example.org':'Player'+i,'Testing123',c.captchaId,String(+a + +b));
    check(res.success,'login');
    tokens[i]=res.data.token;
  }
  async function switchTo(i){
    clearTimeout(polling);revision++;epoch++;
    session={token:tokens[i],username:'Player'+i};
    lobby=null;
    menu();await wait(()=>lobby?.me.id===i);
  }
  await switchTo(1);
  await click('好友');
  check(app.querySelectorAll('.contacts .identity').length===3,'friends');
  menu();await click('创建房间');await click('创建房间');
  await wait(()=>socialPage==='room');
  await click('邀请好友');
  for(let i=0;i<3;i++)await click('选择');
  await click('发送邀请');
  await wait(()=>socialPage==='room'&&lobby.room.invites.length===3);
  for(let i=2;i<=4;i++){
    await switchTo(i);
    await click('邀请');await click('接受并入座');
    await wait(()=>socialPage==='room');
    check(view.seat===i-1&&!view.ready,'seat');
    await click('准备');await wait(()=>view.ready);
  }
  await switchTo(1);
  await click('返回房间');
  for(let k=0;k<32&&!lobby.room.sorted;k++){
    const before=lobby.room.version,next=lobby.room.members.find(m=>!m.dice);
    await switchTo(next.user.id);await click('返回房间');
    await click('掷骰子');
    await wait(()=>lobby.room.version>before);
  }
  await switchTo(1);await click('返回房间');
  await click('开始游戏');
  await wait(()=>view.playing);
  const dealer=lobby.room.position.turn+1;
  await switchTo(dealer);await click('返回房间');
  await wait(()=>app.querySelectorAll('.hand img').length===14);
  await click('计分规则');
  check(document.querySelector('.score-guide').innerText.includes('一炮多响'),'help');
  document.querySelector('.score-guide button').click();
  let started=0;
  const startNode=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){started++;return startNode.apply(this,args)};
  app.querySelector('.hand button').click();
  await wait(()=>!sending&&app.querySelectorAll('.hand img').length===13);
  await wait(()=>started>0);
  check(lobby.room.soundCount===1,'single discard audio');
  for(let i=1;i<=4;i++){
    await switchTo(i);await click('返回房间');
    check(app.querySelectorAll('.hand img').length===lobby.room.position.data[251],'hand count');
    check(app.querySelectorAll('.public-river img').length===1,'discard');
  }
  const table=lobby.room;
  check(!app.querySelector('.room-tools'),'guest cannot manage');
  await switchTo(1);await click('返回房间');
  const manage=()=>{app.querySelector('.room-tools').click();document.querySelector('dialog[open] .danger').click()};
  manage();
  document.querySelector('dialog[open] nav button').click();
  check(lobby.room.status==='playing','cancel keeps table');
  async function closeTable(){
    manage();document.querySelector('dialog[open] .danger').click();
    await wait(()=>!lobby.room);
  }
  if(window.voiceCode)await checkVoice(tokens,table,closeTable);
  if(lobby.room)await closeTable();
  await wait(()=>!lobby.room&&app.querySelector('.room-entry'));
  await switchTo(2);
  check(!lobby.room&&!document.querySelector('.table'),'guest returned to lobby');
  document.title=window.voiceCode?'PASS RTC':'PASS';
})().catch(e=>document.title='FAIL '+e.message+' '+e.stack.slice(0,250));
