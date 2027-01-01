// Blood chooses one transport for the entire table. Never split a room on failure.
let call=null;
function callUI(){
  const box=app.querySelector('.call-controls');
  if(!box)return;
  box.replaceChildren();
  if(!call){button(box,'加入语音',joinCall);return}
  const c=call;
  if(c.lk&&c.connected){
    const local=c.lk.localParticipant;
    const label=c.reconnecting?'重连中':(local.isMicrophoneEnabled?'关麦':'开麦');
    const mic=button(box,label+' · '+(1+c.lk.remoteParticipants.size)+'人',async()=>{
      mic.disabled=true;
      try{await local.setMicrophoneEnabled(!local.isMicrophoneEnabled)}
      catch{notice('请检查麦克风权限')}
      if(call===c)callUI();
    });
    mic.disabled=c.reconnecting;
    mic.title='LiveKit 房间语音';
    button(box,c.quiet?'开扬声器':'关扬声器',()=>{
      c.quiet=!c.quiet;
      for(const player of c.players.values())player.muted=c.quiet;
      if(!c.quiet)c.lk.startAudio().catch(()=>notice('暂时无法播放语音'));
      callUI();
    });
    button(box,'退出语音',leaveCall);
    return;
  }
  if(!c.stream){button(box,'取消连接',leaveCall);return}
  const count=[...c.links.values()].filter(x=>x.pc.connectionState==='connected').length;
  button(box,(c.muted?'开麦':'关麦')+' · '+(count+1)+'人',()=>{
    c.muted=!c.muted;
    for(const t of c.stream.getAudioTracks())t.enabled=!c.muted;
    callUI();
  });
  button(box,'退出语音',leaveCall);
}
function closeLink(link){
  link.pc.onconnectionstatechange=null;
  link.pc.close();
  link.player.srcObject=null;
  link.player.remove();
}
function leaveCall(){
  const c=call;
  if(!c)return;
  call=null;
  app.querySelectorAll?.(".speaking").forEach(n=>n.classList.remove("speaking"));
  clearTimeout(c.timer);
  if(c.lk){
    for(const player of c.players.values()){player.srcObject=null;player.remove()}
    c.players.clear();
    c.lk.disconnect().catch(()=>{});
  }
  c.stream?.getTracks().forEach(t=>t.stop());
  for(const link of c.links.values())closeLink(link);
  if(c.generation&&session)onlineApi(c.path,{action:'leave',generation:c.generation}).catch(()=>{});
  callUI();
}
window.addEventListener('pagehide',leaveCall);
async function joinCall(){
  if(call||!lobby?.room)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
    notice('当前环境无法使用麦克风，请使用 HTTPS 或本机浏览器');return;
  }
  const c=call={path:roomPath(lobby.room)+'/voice',seat:view.seat,links:new Map(),ack:0};
  callUI();
  try{
    // Older direct-only room snapshots predate mediaEpoch and /voice/token.
    const ticket=lobby.room.mediaEpoch===undefined?{provider:'direct'}:
      await onlineApi(c.path+'/token',{});
    if(call!==c)return;
    if(ticket.provider==='livekit'){
      await connectLiveKit(c,ticket);
      return;
    }
    if(ticket.provider!=='direct')throw Error('未知语音服务');
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    if(call!==c){stream.getTracks().forEach(t=>t.stop());return}
    c.stream=stream;
    stream.getAudioTracks()[0].onended=()=>{if(call===c)leaveCall()};
    const data=await onlineApi(c.path,{action:'join'});
    if(call!==c)return;
    c.generation=data.peers[c.seat];
    callUI();
    exchange(c,data);
  }catch(e){
    if(call===c){leaveCall();notice(e.status?e.message:e.name==='NotAllowedError'?'请允许麦克风权限后再加入':c.lk?'LiveKit 连接失败，请检查语音服务和麦克风':'无法加入语音，请检查麦克风和网络')}
  }
}
async function exchange(c,data){
  try{
    data??=await onlineApi(c.path,{action:'poll',ack:c.ack,generation:c.generation});
    if(call!==c)return;
    for(let i=0;i<data.peers.length;i++){
      const target=data.peers[i], previous=c.links.get(i);
      if(i===c.seat||previous?.target===target)continue;
      if(previous){closeLink(previous);c.links.delete(i)}
      if(!target)continue;
      const pc=new RTCPeerConnection({iceServers:window.TABLETALK_ICE_SERVERS||[]});
      const player=el('audio',document.body);
      player.autoplay=true;
      const send=payload=>onlineApi(c.path,{action:'signal',generation:c.generation,to:i,target,payload:JSON.stringify(payload)});
      const link={pc,target,player,send,ice:[]};
      c.links.set(i,link);
      pc.onicecandidate=e=>{
        if(e.candidate&&call===c)send({candidate:e.candidate}).catch(()=>{});
      };
      pc.ontrack=e=>{
        if(e.track.kind!=='audio')return;
        player.srcObject=new MediaStream([e.track]);
        player.play().catch(()=>notice('请点击页面允许播放语音'));
      };
      pc.onconnectionstatechange=()=>{
        if(pc.connectionState==='failed')notice('语音连接失败，请重进语音或检查中继配置');
        callUI();
      };
      for(const t of c.stream.getTracks())pc.addTrack(t,c.stream);
      if(c.seat<i){
        await pc.setLocalDescription(await pc.createOffer());
        await send({description:pc.localDescription});
      }
    }
    for(const msg of data.messages){
      c.ack=msg.serial;
      const link=c.links.get(msg.sender);
      if(!link||link.target!==msg.generation)continue;
      const {pc,ice,send}=link, {description,candidate}=JSON.parse(msg.payload);
      if(description){
        await pc.setRemoteDescription(description);
        if(description.type==='offer'){
          await pc.setLocalDescription(await pc.createAnswer());
          await send({description:pc.localDescription});
        }
      }
      if(candidate)ice.push(candidate);
      if(pc.remoteDescription)while(ice.length)await pc.addIceCandidate(ice.shift());
    }
    if(call===c)c.timer=setTimeout(()=>exchange(c),900);
  }catch(e){
    if(call===c){leaveCall();notice('语音已断开，请重新加入')}
  }
}

async function connectLiveKit(c,ticket){
  const {Room,RoomEvent:E,Track}=window.LivekitClient;
  const room=c.lk=new Room({
    audioCaptureDefaults:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},
    publishDefaults:{dtx:true,red:true}
  });
  c.mediaEpoch=ticket.epoch;
  c.players=new Map();
  const update=()=>{if(call===c)callUI()};
  const reconnecting=()=>{c.reconnecting=true;update()};
  room.on(E.TrackSubscribed,track=>{
    if(call!==c||track.kind!==Track.Kind.Audio)return;
    const player=track.attach();
    player.muted=!!c.quiet;
    player.autoplay=true;
    c.players.set(track.sid,player);
    document.body.append(player);
    player.play().catch(()=>{if(call===c)notice('请点击开扬声器恢复语音')});
    update();
  }).on(E.TrackUnsubscribed,track=>{
    for(const player of track.detach())player.remove();
    c.players.delete(track.sid);
    update();
  }).on(E.ParticipantConnected,update)
    .on(E.ParticipantDisconnected,update)
    .on(E.Reconnecting,reconnecting)
    .on(E.Reconnected,()=>{c.reconnecting=false;update()})
    .on(E.ActiveSpeakersChanged,speakers=>{
      if(call!==c)return;
      const active=new Set(speakers.map(p=>p.identity));
      app.querySelectorAll('[data-speaker]').forEach(n=>n.classList.toggle('speaking',active.has(n.dataset.speaker)));
    }).on(E.Disconnected,()=>{
      if(call===c){leaveCall();notice('语音连接已断开，请重新加入')}
    });
  await room.connect(ticket.url,ticket.token);
  if(call!==c){await room.disconnect();return}
  await room.localParticipant.setMicrophoneEnabled(true);
  if(call!==c){await room.disconnect();return}
  c.connected=true;
  update();
}
