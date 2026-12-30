"""Run the offline page's self-test with a temporary headless Chrome profile."""
import os
import subprocess
import tempfile
from pathlib import Path

page = Path('dist/web/index.html').read_text()
test = """
<script>
(async () => {
  const check = (v,label) => { if(!v) throw Error(label) };
  const click = selector => {
    check(document.documentElement.scrollWidth<=innerWidth,'horizontal overflow');
    document.querySelector(selector).click();
  };
  check(document.querySelectorAll('.games button').length===4,'menu');
  click('.games button');
  click('main > nav button');
  click('[aria-label="H8"]');
  for(let i=0;i<100 && !document.querySelector('.white');i++)
    await new Promise(resolve=>setTimeout(resolve,50));
  check(document.querySelectorAll('.stone').length===2,'AI');
  click('header button');
  click('.games button:nth-child(2)');
  click('[aria-label="S19"]');
  check(document.querySelectorAll('.point').length===361,'go');
  menu(); xiangqi();
  click('[aria-label="交叉点 54"]');
  click('[aria-label="交叉点 45"]');
  check(document.querySelector('.recent img'),'xiangqi');
  menu(); mahjong();
  check(document.querySelectorAll('.hand img').length===14,'deal');
  click('.hand button');
  check(document.querySelectorAll('.hand img').length===13,'discard');
  await Promise.all(Array.from(document.images,img=>img.decode()));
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
        '--window-size='+os.environ.get('WINDOW_SIZE','390,844'), '--virtual-time-budget=9000', '--dump-dom', path.as_uri()], timeout=45)
    title = output.split(b'<title>')[1].split(b'</title>')[0]
    print(title)
    assert title == b'PASS'
