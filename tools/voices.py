"""Mix two offline call sets. Input directory contains 0..67.mp3."""
from pathlib import Path
import subprocess, sys, wave
import numpy as np
out=Path('tabletalk-app/assets/mahjong')
rate=24000
rng=np.random.default_rng(23)
for i in range(68):
    path=Path(sys.argv[1])/f'{i}.mp3'
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ar',str(rate),'-ac','1','-f','s16le','-']),'<i2').astype(float)
    x/=max(abs(x))
    active=np.where(abs(x)>.005)[0]
    x=x[max(0,active[0]-600):active[-1]+1600]
    x*=min(.86,.122/np.sqrt(np.mean(x*x)))
    y=np.pad(x,(1280,0))
    t=np.arange(1800)/rate
    for start,amp in [(0,.105),(rng.integers(640,990),.037)]:
        tone=rng.uniform(.91,1.12)*t
        impact=(np.sin(7700*tone)+.53*np.sin(14700*tone)+.8*rng.normal(size=len(t)))
        y[start:start+len(t)]+=amp*np.exp(-92*t)*impact
    with wave.open(str(out/f'{i}.wav'),'wb') as w:
        w.setparams((1,2,rate,0,'NONE',''))
        w.writeframes((np.clip(y,-1,1)*32000).astype('<i2').tobytes())
    print(len(y)/rate,i)
