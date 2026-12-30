// Each rail has 17 fixed stacks. Never compact gaps left by the deal.
function drawWalls(table,head,tail,previous,seat){
  const moving=[];
  for(let side=0;side<4;side++){
    const rail=el('div',table,'rail');
    rail.style.transform='rotate('+side*90+'deg)';
    for(let i=0;i<17;i++){
      const start=side*34+i*2;
      const stack=el('div',rail,'stack');
      for(let j=start;j<start+2;j++){
        if(j>=head && j<tail) el('i',stack,j===head?'next':'');
        else if(previous && j>=previous[0] && j<previous[1]) moving.push(stack);
      }
    }
  }
  if(!moving.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target=table.querySelector('.s'+seat+' .hand-line').getBoundingClientRect();
  const rect=table.getBoundingClientRect();
  moving.forEach((stack,i)=>{
    const from=stack.getBoundingClientRect();
    const ghost=el('i',table,'drawing');
    ghost.style.left=from.x+from.width/2-rect.x+'px';
    ghost.style.top=from.y+from.height/2-rect.y+'px';
    const x=target.x+target.width/2-from.x-from.width/2;
    const y=target.y+target.height/2-from.y-from.height/2;
    ghost.animate([{transform:'translate(-50%,-50%)'},
      {transform:'translate('+x+'px,'+y+'px) scale(1.2)',opacity:0}],
      {duration:300,delay:i*120,fill:'backwards'}).onfinish=()=>ghost.remove();
  });
}

function drawRiver(table,o,phase){
  const n=o[77], river=el('div',table,'public-river');
  // Leave a square aperture around the counter, including at wall exhaustion.
  const [cols,rows,hole]=n<=44?[8,6,2]:n<=72?[10,8,4]:[12,10,4];
  river.style.gridTemplateColumns='repeat('+cols+',1fr)';
  river.style.gridTemplateRows='repeat('+rows+',1fr)';
  let k=0;
  for(let r=0;r<rows && k<n;r++) for(let c=0;c<cols && k<n;c++){
    if(Math.abs(2*c+1-cols)<hole && Math.abs(2*r+1-rows)<(rows===10?4:2)) continue;
    const id=o[800+k++];
    const slot=el('div',river,k===n && (phase===2||phase===3)?'latest':'');
    slot.style.gridArea=(r+1)+' / '+(c+1);
    image(slot,media.mj[id],tile(id));
  }
  const mid=el('div',table,'center');
  el('small',mid,'','余牌');
  el('strong',mid,'remaining',o[2]);
}

function drawSeats(table,o,active,names){
  for(let p=0;p<4;p++){
    const base=80+p*180;
    const zone=el('div',table,'seat s'+p+(active===p?' active':''));
    const count=o[base+171];
    const title=el('div',zone,'seat-title',names[p]+' · '+count+'张');
    title.title='手牌 '+count+' 张 · 牌组 '+o[base+172]+' 张';
    const line=el('div',zone,'hand-line');
    if(p){
      const backs=el('div',line,'hand-backs');
      for(let j=0;j<count;j++) image(backs,media.mj[35],'牌背');
    }
    for(let i=0;i<34;i++){
      const size=o[base+137+i];
      if(!size) continue;
      const label=names[p]+' · '+(size===3?'碰':size>=5?'暗杠':'杠')+(size===5?'':' '+tile(i));
      const group=button(line,'',()=>{
        const dialog=el('dialog',app,'meld-view',label);
        const faces=el('div',dialog);
        for(const face of group.children) faces.append(face.cloneNode());
        const close=button(dialog,'返回牌桌',()=>dialog.close());
        dialog.onclose=()=>dialog.remove();
        dialog.onclick=e=>{if(e.target===dialog) close.click()};
        dialog.showModal();
      },'sets');
      group.title=label;
      group.setAttribute('aria-label',label);
      for(let j=0;j<Math.min(size,4);j++){
        const hidden=size===5 || (size===6 && (j===0||j===3));
        image(group,media.mj[hidden?35:i],hidden?'暗杠':tile(i));
      }
    }
  }
}
