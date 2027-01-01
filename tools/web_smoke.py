"""Run the offline page's self-test with a temporary headless Chrome profile."""
import os
import subprocess
import tempfile
from pathlib import Path

page = Path('dist/web/offline.html').read_text()
test = """
<script>
(async () => {
  const check = (v,label) => { if(!v) throw Error(label) };
  const click = selector => {
    check(document.documentElement.scrollWidth<=innerWidth,'horizontal overflow');
    document.querySelector(selector).click();
  };
  check(document.querySelectorAll('.games button').length===4,'menu');
  const api=window.tabletalkApi;
  let submissions=0;
  window.tabletalkApi={
    envelope:async()=>({success:true,data:{captchaId:'test',question:'test'}}),
    authenticate:async path=>{
      submissions++;
      if(submissions===1) return {success:false,message:'username or email already exists'};
      return {success:true,message:'ok',data:{username:'testUser',token:'test-session'}};
    }
  };
  click('.account .ghost');
  await Promise.resolve();
  const field=name=>document.querySelector('[name="'+name+'"]');
  field('account').value='testUser';
  field('password').value='example';
  field('confirm').value='example';
  document.querySelector('.captcha-row input').value='test';
  click('.captcha-refresh');
  await Promise.resolve();
  check(submissions===0,'refresh submitted form');
  document.querySelector('.captcha-row input').value='test';
  click('.auth-submit');
  await Promise.resolve();
  check(field('confirm') && document.querySelector('.form-message').textContent.includes('已存在'),'register error');
  click('.auth-submit');
  await Promise.resolve();
  await Promise.resolve();
  check(!field('confirm') && field('account').value==='testUser','registration transition');
  field('password').value='example';
  document.querySelector('.captcha-row input').value='test';
  click('.auth-submit');
  await Promise.resolve();
  check(document.querySelector('.profile-trigger').textContent.includes('testUser'),'login');
  click('.profile-trigger');click('.profile-sheet .danger');
  window.tabletalkApi=api;
  click('.games button');
  click('main > nav button');
  click('[aria-label="H8"]');
  for(let i=0;i<2000 && !document.querySelector('.white');i++)
    await new Promise(resolve=>setTimeout(resolve,50));
  check(document.querySelectorAll('.stone').length===2,'AI');
  click('header button');
  click('.games button:nth-child(2)');
  check(document.querySelectorAll('main > nav button').length===4,'go modes');
  click('main > nav button:nth-child(3)');
  click('[aria-label="S19"]');
  click('[aria-label="D4"]');
  check(document.querySelectorAll('.stone').length===1,'locked');
  for(let i=0;i<2000 && !document.querySelector('.white');i++)
    await new Promise(resolve=>setTimeout(resolve,50));
  check(document.querySelectorAll('.stone').length===2,'go reply');
  check(document.querySelectorAll('.point').length===361,'go');
  menu(); stones(19,3);
  click('main > nav button');
  click('main > nav button');
  check(document.querySelector('p').textContent.includes('终局'),'score');
  menu(); click('.games button:nth-child(3)');
  click('main > nav button');
  click('[aria-label="交叉点 54"]');
  click('[aria-label="交叉点 45"]');
  for(let i=0;i<2000 && !document.querySelector('p').textContent.startsWith('红方');i++)
    await new Promise(resolve=>setTimeout(resolve,50));
  check(document.querySelector('p').textContent.startsWith('红方'),'xiangqi reply');
  menu(); xiangqi();
  click('[aria-label="交叉点 54"]');
  click('[aria-label="交叉点 45"]');
  check(document.querySelector('.recent img'),'xiangqi');
  menu(); mahjong();
  check(document.querySelectorAll('.hand img').length===14,'deal');
  const box=s=>document.querySelector(s).getBoundingClientRect();
  check(Math.abs(box('.table').width-box('.table').height)<1,'square');
  check(box('.hand').bottom<=innerHeight,'hand overflow');
  check(document.querySelectorAll('.stack i').length===83,'wall');
  check(document.querySelectorAll('.s3 .hand-backs img').length===13,'north');
  click('.hand button');
  check(document.querySelectorAll('.public-river img').length===1,'first discard');
  check(document.querySelectorAll('.hand img').length===13,'discard');
  await Promise.all(Array.from(document.images,img=>img.decode()));
  const sample=new Uint8Array(1200);
  sample[77]=84;
  const table=document.querySelector('.table');
  table.replaceChildren();
  drawRiver(table,sample,2);
  const mid=box('.center');
  check(document.querySelectorAll('.public-river img').length===84,'full river');
  for(const card of table.querySelectorAll('.public-river img')){
    const r=card.getBoundingClientRect();
    check(r.right<=mid.left||r.left>=mid.right||r.bottom<=mid.top||r.top>=mid.bottom,'counter overlap');
  }
  menu();
  document.title='PASS';
})().catch(e=>document.title='FAIL '+e.message);
</script>
"""
with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp)/'test.html'
    path.write_text(page.replace('</html>',test+'</html>'))
    output = subprocess.check_output([os.environ.get('CHROME','google-chrome'), '--headless',
        '--user-data-dir='+tmp, '--no-first-run', '--disable-background-networking',
        '--window-size='+os.environ.get('WINDOW_SIZE','390,844'), '--virtual-time-budget=350000', '--dump-dom', path.as_uri()], timeout=45)
    title = output.split(b'<title>')[1].split(b'</title>')[0]
    print(title)
    assert title == b'PASS'
