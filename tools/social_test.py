"""Run the built server on an isolated port and a fresh SQLite database."""
from concurrent.futures import ThreadPoolExecutor
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

root = Path(__file__).resolve().parents[1]
binary = Path(sys.argv[1]).resolve()
with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0))
    port = sock.getsockname()[1]
tokens = {}


def api(i, path, data=None, status=200, method=None):
    req = Request(f'http://127.0.0.1:{port}/api/v1'+path,
                  json.dumps(data).encode() if data is not None else None,
                  {'Authorization': 'Bearer '+tokens.get(i, 'none'),
                   'Content-Type': 'application/json'}, method=method)
    try:
        res = urlopen(req, timeout=10)
    except HTTPError as error:
        res = error
    obj = json.load(res)
    assert obj['httpCode'] == res.status == status and obj['success'] == (status < 400), (path, obj)
    return obj['data']


def account(i, register=False):
    name = 'Player'+str(i) if i != 2 else 'test@example.org'
    for action in (['register', 'login'] if register else ['login']):
        c = api(0, '/auth/captcha')
        a, _, b, *_ = c['question'].split()
        user = api(0, '/auth/'+action, dict(identifier=name, password='Testing123',
                   captchaId=c['captchaId'], captchaCode=str(int(a)+int(b))), 201 if action == 'register' else 200)
    tokens[i] = user['token']


def test():
    for i in range(1, 6):
        account(i, True)
    assert 'email' not in api(1, '/users/lookup?key=T-2')
    for i in range(2, 5):
        api(1, '/friend-requests', dict(targetUserId=i))
        api(i, '/friend-requests', dict(targetUserId=1), 409)
        req = api(i, '/friend-requests')[0]
        api(i, '/friend-requests/%s/decision' % req['id'], dict(decision='accept'))
    assert len(api(1, '/friends')) == 3
    room=api(1,'/rooms',dict(game='gomoku',roundLimit=1),201)
    path='/rooms/'+room['code']
    api(1,path+'/invites',dict(userIds=[2],requestId='limited'))
    invite=api(2,'/room-invites')[0]
    decision='/room-invites/%s/decision'%invite['id']
    api(2,decision,dict(decision='accept'))
    api(2,decision,dict(decision='accept'),410)
    api(2,path+'/ready',dict(ready=True,roundNo=1,rulesVersion=1))
    api(2,'/auth/logout',{})
    api(2,'/lobby',status=401)
    assert not api(1,path)['canStart']
    account(2)
    assert not api(2,path)['readyCount']
    api(2,path+'/ready',dict(ready=True,roundNo=1,rulesVersion=1))
    match=api(1,path+'/start',dict(expectedVersion=api(1,path)['version'],requestId='only'))
    api(2,path+'/actions',dict(action=1000,sequence=1,expectedVersion=match['version']))
    assert api(1,'/lobby')['room'] is None and api(2,'/lobby')['lastRoom']['members'][1]['chips']==95
    for game in ('mahjong', 'gomoku', 'go', 'xiangqi'):
        n = 4 if game == 'mahjong' else 2
        room = api(1, '/rooms', dict(game=game,roundLimit=0),201)
        path = '/rooms/'+room['code']
        assert api(5, '/rooms') == []
        api(5, path, status=403)
        batch=dict(userIds=list(range(2,n+1)),requestId='a')
        results=api(1,path+'/invites',batch)
        assert results==api(1,path+'/invites',batch)
        api(1,path+'/invites',dict(userIds=[2],requestId='extra'),409)
        for i in range(2,n+1):
            def invitation():
                return '/room-invites/%s/decision' % api(i, '/room-invites')[0]['id']
            if i == 2:
                api(5, invitation(), dict(decision='accept'),403)
                api(i, invitation(), dict(decision='decline'))
                api(1,path+'/invites',dict(userIds=[i],requestId='b'))
            api(i, invitation(), dict(decision='accept'))
            api(i, path+'/ready',dict(ready=True,roundNo=1,rulesVersion=1))
        def snapshot(i=1):
            return api(i,'/lobby')['room']
        if n==4:
            assert not snapshot()['canStart']
            for attempt in range(32):
                before=snapshot()
                if before['sorted']:
                    break
                for m in before['members']:
                    if not m['dice']:
                        api(m['user']['id'],path+'/roll',dict(rollRound=before['rollRound']))
            winds=[m['wind'] for m in snapshot()['members']]
            assert sorted(winds)==[0,1,2,3]
            api(5,path+'/voice/token',{},403)
            ticket=api(1,path+'/voice/token',{})
            if os.environ.get('LIVEKIT_TEST'):
                import base64, hmac
                assert ticket['provider']=='livekit'
                head,claims,signature=ticket['token'].split('.')
                sig=hmac.digest(env['LIVEKIT_API_SECRET'].encode(),(head+'.'+claims).encode(),'sha256')
                assert base64.urlsafe_b64encode(sig).decode().rstrip('=')==signature
                data=json.loads(base64.urlsafe_b64decode(claims+'==='))
                assert data['sub']=='player-1' and data['video']['canPublishSources']==['microphone']
                assert data['video']['room']=='tt-'+room['code']+'-1' and 0<data['exp']-time.time()<=121
                api(1,path+'/voice',dict(action='join'),409)
            else:
                assert ticket['provider']=='direct'
                a=api(1,path+'/voice',dict(action='join'))['peers'][0]
                b=api(2,path+'/voice',dict(action='join'))['peers'][1]
                api(5,path+'/voice',dict(action='join'),403)
                api(1,path+'/voice',dict(action='signal',generation=a,target=b,to=1,payload='test'))
                assert api(2,path+'/voice',dict(action='poll',generation=b))['messages'][0]['payload']=='test'
                api(2,path+'/voice',dict(action='leave',generation=b))
        ready = snapshot()
        start = dict(expectedVersion=ready['version'],requestId='first')
        assert ready['canStart'] and ready['status']=='waiting'
        api(2,path+'/start',start,403)
        api(2,path+'/ready',dict(ready=False,roundNo=1,rulesVersion=1))
        api(1,path+'/start',start,409)
        api(1,path+'/rules',dict(initialChips=110,expectedVersion=snapshot()['version']))
        assert snapshot()['readyCount']==0
        for i in range(2,n+1):
            api(i,path+'/ready',dict(ready=True,roundNo=1,rulesVersion=2))
        start['expectedVersion']=snapshot()['version']
        with ThreadPoolExecutor(2) as pool:
            matches=list(pool.map(lambda _:api(1,path+'/start',start),range(2)))
        match=matches[0]
        assert match==matches[1]
        assert api(1,path+'/start',start)==match
        restart=dict(expectedVersion=snapshot()['version'],requestId='restart1')
        api(2,path+'/restart',restart,403)
        new=api(1,path+'/restart',restart)
        assert new==api(1,path+'/restart',restart) and new['matchId']!=match['matchId']
        match=new
        for i in range(1,n+1):
            r=snapshot(i)
            assert r['matchId']==match['matchId']
            if n==4:
                assert sum(r['position']['data'][40:74])==(14 if winds[i-1]==0 else 13)
                assert 'wall' not in str(r)
        moves = {'gomoku':[0,15,1,16,2,17,3,18,4], 'go':[361,361], 'xiangqi':[45,1000]}
        for step in range(200):
            r=snapshot()
            if r['status']!='playing':
                break
            turn=r['position']['turn']+1
            p=snapshot(turn)['position']
            action=(69 if 69 in p['choices'] else min(p['choices'])) if n==4 else moves[game][step]
            body={'action':action,'from':54,'expectedVersion':r['version'],'sequence':p['sequence']+1}
            if step==0:
                api(turn%n+1,path+'/actions',body,409)
            api(turn,path+'/actions',body)
            api(turn,path+'/actions',body,409)
        assert r['roundNo']==2 and not r['canStart'] and sum(m['chips'] for m in r['members'])==n*110
        if n==4:
            assert [m['wind'] for m in r['members']]==[(w+3)%4 for w in winds]
        if game=='gomoku':
            for i in range(2,n+1):
                api(i,path+'/ready',dict(ready=True,roundNo=2,rulesVersion=2))
            second=api(1,path+'/start',dict(expectedVersion=snapshot()['version'],requestId='second'))
            assert second['matchId']!=match['matchId']
            assert snapshot()['members'][0]['chips']==115
            api(1,path+'/actions',dict(action=1000,sequence=1,expectedVersion=second['version']))
            assert snapshot()['members'][0]['chips']==110
        if game=='gomoku':
            api(2,path+'/ready',dict(ready=True,roundNo=3,rulesVersion=2))
            api(1,path+'/start',dict(expectedVersion=snapshot()['version'],requestId='third'))
            api(2,path,status=403,method='DELETE')
            assert snapshot()['status']=='playing'
            assert api(1,path,method='DELETE')=={}
            api(1,path,status=404)
            for player in (1,2):
                state=api(player,'/lobby')
                assert not state['room']
                assert all(not x['matchId'].startswith(room['code']+'-') for x in state['history'])
                assert any(x['game']=='mahjong' for x in state['history'])
        else:
            api(1,path+'/leave',{})
        print(game, 'passed', step, flush=True)


with tempfile.TemporaryDirectory() as tmp:
    env = dict(os.environ,TABLETALK_PORT=str(port),TABLETALK_WEB_ROOT=tmp,TABLETALK_BIND_ALL='0',TABLETALK_DATABASE_URL='')
    for name in ('TABLETALK_MEDIA_FILE','LIVEKIT_API_KEY','LIVEKIT_API_SECRET','LIVEKIT_URL'):
        env.pop(name,None)
    if os.environ.get('LIVEKIT_TEST'):
        env.update(LIVEKIT_API_KEY='tabletalklocal',LIVEKIT_URL='ws://127.0.0.1:7880',
                   LIVEKIT_API_SECRET=(root/'.dev/livekit.key').read_text().strip())
    files = {'index.html': b'hello', 'tabletalk.wasm': b'\x00asm\xff'}
    for filename, content in files.items():
        (Path(tmp)/filename).write_bytes(content)
    for phase in range(2):
        server=subprocess.Popen([binary], cwd=tmp,env=env)
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError('server exited')
                try:
                    api(0,'/healthz')
                    break
                except OSError:
                    time.sleep(.05)
            base = f'http://127.0.0.1:{port}/'
            for path in ('', 'index.html', 'tabletalk.wasm'):
                with urlopen(base+path+'?v=1',timeout=5) as r:
                    assert r.read()==files[path or 'index.html']
                with urlopen(Request(base+path,method='HEAD'),timeout=5) as r:
                    assert int(r.headers['Content-Length'])==len(files[path or 'index.html']) and not r.read()
            try:
                urlopen(base+'.tabletalk.sqlite3',timeout=5)
                raise AssertionError('database exposed')
            except HTTPError as e:
                assert e.code==404
            if phase==0:
                test()
            else:
                account(1)
                lobby=api(1,'/lobby')
                assert len(lobby['friends'])==3 and len(lobby['history'])==4
                print('SQL restart passed')
                if os.environ.get('CHROME'):
                    page=(root/'dist/web/offline.html').read_text()
                    script=(root/'tools/social_browser.js').read_text()
                    if os.environ.get('VOICE_TEST'):
                        adapter=(root/'tabletalk-app/platform/web/voice.js').read_text()
                        script='window.lkTest='+json.dumps(bool(os.environ.get('LIVEKIT_TEST')))+';'+"window.voiceCode="+json.dumps(adapter)+";"+(root/'tools/voice_test.js').read_text()+script
                    from http.server import BaseHTTPRequestHandler, HTTPServer
                    class Result(BaseHTTPRequestHandler):
                        def log_message(self,*args):
                            pass
                        def do_POST(self):
                            self.server.title=self.rfile.read(min(1024,int(self.headers['Content-Length']))).decode()
                            self.send_response(204)
                            self.end_headers()
                    path=Path(tmp)/'test.html'
                    page=page.replace('http://127.0.0.1:8080',f'http://127.0.0.1:{port}')
                    with HTTPServer(('127.0.0.1',0),Result) as callback:
                        callback.timeout=65
                        report="""setInterval(()=>{if(/^(PASS|FAIL)/.test(document.title))fetch('http://127.0.0.1:PORT/',{method:'POST',mode:'no-cors',body:document.title})},100);"""
                        path.write_text(page.replace('</html>','<script>'+report.replace('PORT',str(callback.server_port))+script+'</script></html>'))
                        chrome=subprocess.Popen([env['CHROME'],'--headless','--user-data-dir='+tmp,
                            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required',
                            '--no-first-run','--disable-background-networking','--window-size=390,844',path.as_uri()],stderr=subprocess.DEVNULL)
                        try:
                            callback.handle_request()
                            title=getattr(callback,'title','timeout')
                        finally:
                            chrome.terminate()
                            chrome.wait(timeout=10)
                    assert title==('PASS RTC' if os.environ.get('VOICE_TEST') else 'PASS'),title
                    print('Browser four-seat flow, audio and help',title)
        finally:
            server.terminate()
            server.wait()
