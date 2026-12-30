"""Adapt Francesc Fort's Escacs Xinesos (CC BY-SA 4.0). See doc/中国象棋.md."""
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
import numpy as np
from pathlib import Path
import sys
root=Path('tabletalk-app/assets/xiangqi')
im=Image.open(sys.argv[1]).convert('RGB')
a=[];b=[]
for (x,y),(u,v) in zip([(0,0),(800,0),(800,900),(0,900)],[(412,90),(730,174),(515,551),(151,372)]):
    u*=im.width/1000;v*=im.height/750
    a.extend([[x,y,1,0,0,0,-x*u,-y*u],[0,0,0,x,y,1,-x*v,-y*v]])
    b.extend([u,v])
M=np.linalg.solve(a,b)
def warp(x,y,w,h):
    m=np.r_[M,1].reshape(3,3)@np.array([[1,0,x],[0,1,y],[0,0,1]])
    return im.transform((w,h),Image.Transform.PERSPECTIVE,(m/m[2,2]).flatten()[:8],Image.Resampling.BICUBIC)
photo=warp(-100,-100,1000,1100)
from PIL import ImageFont
import glob, wave
root.mkdir(exist_ok=True)
faces=[(377,970,-35),(490,864,15),(694,986,0),(293,777,0),(802,986,0),(396,770,0),(471,576,0),
       (478,66,180),(379,60,90),(277,68,180),(266,262,-90),(382,166,180),(572,267,90),(271,483,90)]
y,x=np.indices((104,104))
r=np.hypot(x-51.5,y-48)
def piece(cx,cy,angle):
    face=photo.crop((cx-42,cy-41,cx+42,cy+41)).resize((84,84)).rotate(angle,Image.Resampling.BICUBIC)
    wood=np.array(face.resize((104,104)),float)*0+[215,162,98]
    wood[7:91,10:94]=np.array(face,float)*1.18-21
    wood[r>40]=[226,174,111]
    light=np.where(r>41, np.where(r>44,-42,24)-(x+y-100)*.5, 6)
    light=np.where(r>46,-76+22*np.cos(x/8),light)
    mask=np.clip(46.5-np.hypot(x-51.5,np.clip(y,48,52)-y),0,1)
    disk=Image.fromarray(np.uint8(np.clip(np.dstack((wood+light[:,:,None],mask*255)),0,255)))
    shade=Image.new('RGBA',(104,104))
    ImageDraw.Draw(shade).ellipse((6,10,99,102),fill=(44,17,6,160))
    return Image.alpha_composite(shade.filter(ImageFilter.GaussianBlur(2)),disk)
pieces=[piece(*f) for f in faces]
# Stretch and mirror a clear area of the photographed board.
texture=np.array(photo.crop((612,415,687,486)))
texture=np.vstack([texture,texture[::-1]])
texture=np.hstack([texture,texture[:,::-1],texture,texture[:,::-1]])
board=Image.fromarray(np.uint8(np.clip(np.tile(texture,(8,1,1)).astype(float)*[1.04,1.02,.96]+[9,3,0],0,255))).resize((1000,1104)).convert('RGBA')
d=ImageDraw.Draw(board)
ink='#522a15'
for offset,color,width in [(0,'#633519',6),(6,'#b36f37',6),(12,'#ffdf9d',3),(66,ink,6),(76,ink,2)]:
    d.rectangle((offset,offset,999-offset,1103-offset),outline=color,width=width)
def line(a,b,c,e):
    d.line((84+104*a,84+104*b,84+104*c,84+104*e),ink,3)
for j in range(10):line(0,j,8,j)
for i in range(9):
    line(i,0,i,4)
    line(i,5,i,9)
for i in (0,8):line(i,4,i,5)
for j in (0,7):
    line(3,j,5,j+2)
    line(5,j,3,j+2)
for j in (2,3,6,7):
    for i in ((1,7) if j in (2,7) else range(0,9,2)):
        for dx in (-1,1):
            if not 0<=i+dx<=8: continue
            for dy in (-1,1):
                u,v=84+i*104+dx*9,84+j*104+dy*9
                d.line((u+dx*17,v,u,v,u,v+dy*17),ink,3)
font=ImageFont.truetype(glob.glob('/System/Library/AssetsV2/*Font*/*/AssetData/Xingkai.ttc')[0],75)
for u,char in zip([233,351,649,767],'楚河汉界'):
    l,t,right,bottom=d.textbbox((0,0),char,font=font)
    d.text((u-(l+right)/2,552-(t+bottom)/2),char,ink,font)
with (root/'table.rgba').open('wb') as out:
    for item in [board]+pieces:out.write(item.tobytes())

# Short, independently damped wood resonances and contact noise.
rng=np.random.default_rng(55)
rate=44100
for name,hits in [('select',[(0,1.45,.26)]),('move',[(0,1,.66)]),('capture',[(0,1.27,.55),(.079,.86,.78)])]:
    samples=np.zeros(int(.32*rate))
    for delay,pitch,gain in hits:
        start=int(delay*rate)
        t=np.arange(len(samples)-start)/rate
        click=rng.normal(0,.24,len(t))*np.exp(-t*450)
        for hz,amp,decay in [(330,.36,33),(686,.39,47),(1260,.32,69),(2230,.21,93),(3620,.16,155)]:
            click+=amp*np.sin(2*np.pi*hz*t*pitch)*np.exp(-t*decay)
        samples[start:]+=gain*click
    with wave.open(str(root/(name+'.wav')),'wb') as output:
        output.setparams((1,2,rate,0,'NONE','NONE'))
        output.writeframes((np.tanh(samples)*31000).astype('<i2').tobytes())
