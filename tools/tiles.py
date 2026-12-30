from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np
root=Path('tabletalk-app/assets/mahjong')
src=Image.open(root/'source.png').convert('RGB')
atlas=Image.new('RGB',(600,400),'#095442')
with (root/'table.rgba').open('wb') as f:
 for i in range(34):
    r,c=divmod(i,9)
    if r==3: c=[5,2,6,0,3,4,1][c]
    y=[0,104,204,304][[0,2,1,3][r]]
    tile=src.crop((round(c*600/9)+1,y+1,round((c+1)*600/9)-1,y+95)).resize((64,92),Image.Resampling.LANCZOS)
    atlas.paste(tile,(i%9*66,i//9*99))
    f.write(tile.convert('RGBA').tobytes())
 atlas.save('/tmp/tt-tiles.png')
 # Rounded rosewood rail, brass inlay and recessed green velvet.
 y,x=np.indices((784,1604))
 u=np.maximum(abs(x-802)-744,0)
 v=np.maximum(abs(y-392)-334,0)
 d=58-np.hypot(u,v)
 def material(name):
    a=np.array(Image.open(root/name).convert('L').resize((1604,784)),float)
    return np.clip((a-a.mean())/a.std(),-3,3)
 light=np.exp(-((x-770)/719)**2-((y-308)/523)**2)
 velvet=material('velvet.jpg')
 grain=material('wood.jpg')
 felt=np.stack([6+12*light,55+66*light,50+47*light],axis=-1)
 felt*=(1+.050*velvet-.53*np.exp(-np.maximum(d-30,0)/16))[...,None]
 edge=16*grain+55*np.exp(-((d-7)/4)**2)-33*np.exp(-((d-27)/4)**2)
 wood=np.stack([93+edge,43+edge*.67,22+edge*.43],axis=-1)
 a=np.where((d<30)[...,None],wood,felt)
 a[(d>18)&(d<21)]=[205,154,76]
 a[d<0]=[9,36,34]
 table=Image.fromarray(a.clip(0,255).astype('uint8')).convert('RGBA')
 draw=ImageDraw.Draw(table)
 for k,c in [(47,'#356d57'),(50,'#26604e')]:
    draw.rounded_rectangle((k,k,1603-k,783-k),22,outline=c,width=1)
 for cx in [60,1544]:
    for cy in [60,724]:
        draw.polygon([(cx-6,cy),(cx,cy-6),(cx+6,cy),(cx,cy+6)],fill='#ba9d61')
 for r,c in [(120,'#074536'),(117,'#ab925d'),(114,'#184d40'),(109,'#886f45'),(107,'#0e4138')]:
    draw.rounded_rectangle((802-r,392-r,802+r,392+r),r//3,fill=c)
 for i in range(4):
    for j in range(2):
        x0,y0=[(802,493),(903,392),(802,291),(701,392)][i]
        draw.ellipse((x0-3,y0-3,x0+3,y0+3),fill='#b4945c')
 f.write(table.tobytes())
 back=Image.new('RGBA',(52,72),(0,0,0,0))
 b=ImageDraw.Draw(back)
 for y1,y2,color in [(1,71,'#042b26'),(0,68,'#bea77a'),(0,65,'#fff3cd'),(0,58,'#00403e'),(1,55,'#69c59c'),(4,54,'#0c886f')]:
    b.rounded_rectangle((1,y1,50,y2),6,fill=color)
 b.rounded_rectangle((6,7,45,49),5,outline='#51b598',width=2)
 b.polygon([(17,28),(26,18),(35,28),(26,38)],outline='#63c49b',width=2)
 f.write(back.tobytes())
