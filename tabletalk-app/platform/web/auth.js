// Transport one short-lived event to Blood, returning only the next view state.
function clientBridge(e){
  const capacity=131072, ptr=e.blood_alloc(capacity*2,16);
  if(!ptr) throw Error('无法分配认证内存');
  return event=>{
    const input=new TextEncoder().encode(typeof event==='string'?event:JSON.stringify(event));
    if(input.length>capacity) throw Error('输入内容过长');
    try {
      new Uint8Array(e.memory.buffer,ptr,input.length).set(input);
      const n=e.tt_client(ptr,input.length,ptr+capacity,capacity);
      if(!n || n>capacity) throw Error('无法处理认证事件');
      return JSON.parse(new TextDecoder().decode(new Uint8Array(e.memory.buffer,ptr+capacity,n)));
    } finally {
      new Uint8Array(e.memory.buffer,ptr,input.length).fill(0);
      input.fill(0);
    }
  };
}

function authScreen(mode, state=dispatchClient(mode), initialAccount=''){
  clear();
  app.classList.add('auth-page');
  const shell=el('main',app,'auth-shell');
  const brand=el('div',shell,'auth-brand');
  el('div',brand,'brand-mark','手');
  el('span',brand,'','TABLETALK · 手谈');
  const card=el('section',shell,'auth-card');
  const top=el('div',card,'auth-top');
  button(top,'‹ 返回大厅',menu,'back-link');
  el('span',top,'auth-kicker','熟人棋牌 · 安心对局');
  el('h1',card,'',state.title);
  el('p',card,'auth-lead',state.lead);
  const tabs=el('div',card,'auth-tabs');
  button(tabs,'登录',()=>authScreen('login'),mode==='login'?'active':'');
  button(tabs,'注册',()=>authScreen('register'),mode==='register'?'active':'');
  const form=el('form',card,'account-form');
  form.noValidate=true;
  const account=el('label',form,'field');
  el('span',account,'','用户名或邮箱');
  const accountInput=el('input',account); accountInput.name='account'; accountInput.placeholder=mode==='login'?'输入用户名或邮箱':'设置用户名或邮箱'; accountInput.autocomplete=mode==='login'?'username':'off'; accountInput.required=true;
  const password=el('label',form,'field');
  el('span',password,'','密码');
  const passwordInput=el('input',password); passwordInput.name='password'; passwordInput.type='password'; passwordInput.placeholder=mode==='login'?'输入密码':'设置登录密码'; passwordInput.autocomplete=mode==='login'?'current-password':'new-password'; passwordInput.required=true;
  accountInput.value=initialAccount;
  if(state.confirm){
    const confirm=el('label',form,'field');
    el('span',confirm,'','确认密码');
    const confirmInput=el('input',confirm); confirmInput.name='confirm'; confirmInput.type='password'; confirmInput.placeholder='再次输入密码'; confirmInput.required=true;
    confirmInput.autocomplete='new-password';
  }
  const captcha=el('div',form,'captcha-group');
  const captchaHead=el('div',captcha,'field-head');
  el('span',captchaHead,'','图形验证码');
  const refresh=button(captchaHead,'换一张',null,'captcha-refresh');
  const captchaRow=el('div',captcha,'captcha-row');
  const canvas=el('canvas',captchaRow,'captcha-image'); canvas.width=180; canvas.height=56;
  const code=el('input',captchaRow); code.placeholder='输入图中答案'; code.inputMode='numeric'; code.autocomplete='off'; code.required=true;

  function paintCaptcha(question){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#fff8ea'; ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let i=0;i<18;i++){ctx.strokeStyle=`hsla(${30+i*7},70%,55%,.22)`;ctx.beginPath();ctx.moveTo(Math.random()*180,Math.random()*56);ctx.lineTo(Math.random()*180,Math.random()*56);ctx.stroke()}
    ctx.font='700 26px ui-rounded, system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
    [...question].forEach((ch,i)=>{ctx.save();ctx.translate(38+i*34,28);ctx.rotate((Math.random()-.5)*.22);ctx.fillStyle=['#0f6554','#c47a35','#244d72','#9b4b47'][i%4];ctx.fillText(ch,0,0);ctx.restore()});
  }
  const message=el('p',form,'form-message',state.message);
  message.setAttribute('role','status');
  const submit=el('button',form,'primary auth-submit',state.submit);
  submit.type='submit';
  refresh.type='button';
  function send(action,fields={}){
    state=dispatchClient({state,action,account:'',password:'',confirm:'',answer:'',detail:'',...fields});
    render();
  }
  function render(){
    message.textContent=state.message;
    submit.disabled=refresh.disabled=state.phase!=='ready';
    submit.textContent=state.phase==='sending'?'提交中…':state.submit;
  }
  async function load(){
    render();
    code.value='';
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    let detail='';
    try{
      const r=await window.tabletalkApi.envelope(state.effect);
      if(!form.isConnected) return;
      if(r.success && r.data.captchaId){
        paintCaptcha(r.data.question.replace(' = ?','').replace(/\s/g,''));
        detail=r.data.captchaId;
      }
    }catch{}
    send('loaded',{detail});
  }
  refresh.onclick=()=>{send('refresh');load()};
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled) return;
    const account=accountInput.value.trim(), password=passwordInput.value, answer=code.value.trim();
    try{
      send('submit',{account,password,answer,confirm:form.elements.namedItem('confirm')?.value||''});
    }catch{
      message.textContent='表单无法处理，请检查输入长度后重试';
      return;
    }
    if(!state.effect) return;
    let r;
    try{
      r=await window.tabletalkApi.authenticate(state.effect,account,password,state.challenge,answer);
    }catch{
      send('failed',{detail:'network'});
      return;
    }
    if(!form.isConnected) return;
    const ok=r.success && (state.confirm || (typeof r.data.token==='string' && r.data.token.length>0));
    send(ok?'success':'failed',{detail:ok?r.data.token||'':r.message});
    if(state.effect==='menu'){
      session={username:r.data.username,email:r.data.email,token:state.session};
      menu();
    }else if(state.page!==mode) authScreen(state.page,state,account);
  };
  load();
}
