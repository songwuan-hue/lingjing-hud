import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path
import random, json
rng=np.random.default_rng(317)
random.seed(34)
def clip(v):return np.clip(v,0,1)
def rndbox(x,y,side,r):
    dx=np.abs(x)-side/2+r; dy=np.abs(y)-side/2+r
    return np.hypot(np.maximum(dx,0), np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0)-r
def render(cols,bright=1.,blur=0.,noise=1.,size=(640,480),pitch=1.,off=0):
    xx,yy=size
    Y,X=np.mgrid[:yy,:xx].astype('f')
    vignette=clip(1.08-.3*((X-xx*.41)/(.7*xx))**2-.47*((Y-yy*.37)/(.78*yy))**2)
    grain=rng.normal(0,6,(yy,xx)).astype('f')+np.sin(X+Y*2.53)*1.9+np.cos(X*2.64-Y)*2.3
    bg=np.float32([21,94,77])*vignette[...,None]+grain[...,None]*np.float32([.7,1,.9])
    for (x,y,n,a,s) in cols:
        r=int(s*1.08)
        l=max(0,x-r); t=max(0,y-r); h=min(y+r,yy); w=min(x+r,xx)
        X1=X[t:h,l:w]-x;Y1=Y[t:h,l:w]-y
        angle=np.radians(float(a));u,v=np.float32([np.cos(angle),np.sin(angle)])
        xf=X1*u+Y1*v; yf=(Y1*u-X1*v)/pitch
        dist=rndbox(xf,yf,s,s*.177)
        shadow=rndbox(xf-(.08*u+.116*v)*s,yf-(.116*u-.08*v)*s,s,s*.166)
        part=bg[t:h,l:w]
        part*=1.-.67*np.exp(-np.maximum(shadow,0)[...,None]**2/(s*s*.032))
        rim=rndbox(xf-(.026*u+.046*v)*s,yf-(.046*u-.026*v)*s,s,s*.177)
        part+=clip(1.-rim)[...,None]*(np.float32([134,125,117])-part)
        gy,gx=np.gradient(dist)
        tone=.973-.082*X1/s-.077*Y1/s-.09*clip(1.+dist/(s*.1))
        tone-=(gx*.27+gy*.26)*clip(1.+dist/(s*.083))
        tone+=np.exp(-((dist+s*.04)**2)/(s*s*.00018))*.09
        surface=tone[...,None]*np.float32([250,244,229])
        if n>=0:
            ps=[]
            if n%2==1:ps+=[(0,0)]
            if n>=2:ps+=[(-1,-1),(1,1)]
            if n>=4:ps+=[(1,-1),(-1,1)]
            if n>=6:ps+=[(-1,0),(1,0)]
        else:
            ps={-1:[(-1,-1),(1,-1)],-2:[(1,-1)],-3:[(0,-1),(0,1),(-1,0),(1,0)],-4:[(-1,-1),(1,1),(0,-1)]}[n]
        for dx,dy in ps:
            du=xf-s*.267*dx;dv=yf-s*.267*dy
            R=(.139 if n==1 else .083)*s
            d=np.hypot(du,dv)-R
            side=(du*(u-v)+dv*(v+u))/R
            color=np.float32([184,27,29] if n in (1,4) else [14,18,20])
            dot=color*(.9+.22*side[...,None])
            dot+=np.exp(-d[...,None]**2/(R*R*.032))*(21.+side[...,None]*19.)
            shade=np.exp(-((d+.33*R)/(.225*R))**2)*np.exp(-((side-.91)/.46)**2)
            dot+=shade[...,None]*25
            surface+=clip(.7-d)[...,None]*(dot-surface)
        part+=clip(.55-dist)[...,None]*(surface-part)
    rgb=bg*bright+rng.normal(0,noise,(yy,xx)).astype('f')[...,None]+off
    im=Image.fromarray(np.clip(rgb,0,255).astype('u1'))
    if blur>.01:im=im.filter(ImageFilter.GaussianBlur(blur))
    return im
s=render([(155,270,4,16,131),(319,147,6,-29,126),(462,290,3,36,136)],blur=.57,noise=1.1,pitch=.968)
s.save('sample.png')
tests=[]
with open('fixtures.rgba','wb') as out:
    def case(scene,expected,name):
        out.write(scene.convert('RGBA').tobytes()); tests.append((name,expected))
    case(s,[4,6,3],'sample')
    for j in range(30):
        arr=[]
        for i,(x,y) in enumerate([(132,211),(327,160),(499,303)]):
            n=random.randint(1,6)
            arr.append((x,y,n,random.uniform(-90,90),random.randint(61,116)))
        case(render(arr,random.uniform(.48,1.1),random.uniform(.3,1.15),random.uniform(.5,3),pitch=random.uniform(.87,1.03)),[q[2] for q in arr],'normal')
    for j in range(10):
        arr=[]
        for i,(x,y) in enumerate([(132,211),(327,160),(499,303)]):
            n=random.randint(1,6)
            arr.append((x,y,n,random.uniform(-90,90),random.randint(35,79)))
        case(render(arr,random.uniform(.35,.7),random.uniform(.8,1.25),random.uniform(1,5),pitch=random.uniform(.82,.9)),[q[2] for q in arr],'tiny')
    for j in range(4):
        arr=[(132,211,-j-1,14,74),(327,160,0,30,98)]
        case(render(arr),[],'bad geometry')
    case(render([]),[],'no dice')
    case(render([(0,0,3,14,69),(632,450,4,20,113)]),[],'cropped')
Path('fixtures.json').write_text(json.dumps(tests))

