// Test four independent copies of the actual room voice adapter. The browser
// must be launched with --use-fake-device-for-media-stream and fake UI.
async function checkVoice(tokens,room,onConnected){
  const clients=[];
  for(let i=0;i<4;i++){
    const app=document.createElement('div');
    app.innerHTML='<div class="call-controls"></div>';
    const api=async(path,data)=>{
      const res=await tabletalkApi.envelope(path,{method:'POST',headers:{Authorization:'Bearer '+tokens[i+1],'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(!res.success)throw Error(res.message);
      return res.data;
    };
    const make=new Function('app','session','view','lobby','onlineApi','notice',
      window.voiceCode+'\nreturn {joinCall,leaveCall,status:()=>call};');
    const c=make(app,true,{seat:i},{room},api,msg=>window.voiceError=msg);
    c.app=app;
    clients.push(c);
    await c.joinCall();
  }
  try{
    for(let k=0;k<100;k++){
      if(window.voiceError)throw Error(window.voiceError);
      if(window.lkTest){
        const calls=clients.map(c=>c.status());
        if(calls.every(c=>c?.connected&&c.lk.remoteParticipants.size===3&&c.players.size===3)){
          const tracks=calls.flatMap(c=>[...c.lk.remoteParticipants.values()].flatMap(p=>[...p.audioTrackPublications.values()].map(pub=>pub.track)));
          const stats=await Promise.all(tracks.map(t=>t.getRTCStatsReport()));
          if(stats.length===12&&stats.every(report=>report&&[...report.values()].some(row=>row.type==='inbound-rtp'&&row.bytesReceived>0))){
            const first=clients[0], c=first.status();
            const click=text=>{
              const b=[...first.app.querySelectorAll('button')].find(b=>b.textContent.startsWith(text));
              if(!b)throw Error('missing '+text);
              return b.onclick();
            };
            await click('关麦');
            if(c.lk.localParticipant.isMicrophoneEnabled)throw Error('mic still active');
            await click('关扬声器');
            if([...c.players.values()].some(p=>!p.muted))throw Error('speaker still active');
            await click('开扬声器');
            await click('开麦');
            if(!c.lk.localParticipant.isMicrophoneEnabled)throw Error('mic still muted');
            await click('退出语音');
            if(first.status()||c.players.size)throw Error('failed to leave');
            if(onConnected){
              await onConnected();
              for(let n=0;n<50&&clients.some(client=>client.status());n++)
                await new Promise(resolve=>setTimeout(resolve,100));
              if(clients.some(client=>client.status()))throw Error('LiveKit room still active');
            }
            return;
          }
        }
        await new Promise(resolve=>setTimeout(resolve,150));
        continue;
      }
      const links=clients.flatMap(c=>[...c.status().links.values()]);
      if(links.length===12&&links.every(x=>x.pc.connectionState==='connected'&&x.player.srcObject)){
        const stats=await Promise.all(links.map(x=>x.pc.getStats()));
        if(stats.every(report=>[...report.values()].some(row=>row.type==='inbound-rtp'&&row.bytesReceived>0)))return;
      }
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    throw Error('RTC states '+clients.map(c=>[...c.status().links.values()].map(l=>l.pc.connectionState)));
  }finally{clients.forEach(c=>c.leaveCall())}
}
