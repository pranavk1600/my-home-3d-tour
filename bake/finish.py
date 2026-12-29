# Cleans, extends and encodes the baked light as a small image.
import numpy as np, json, sys
DRAFT='draft' in sys.argv  # first pass: only prepares the gather cache
from PIL import Image
W=2048; raw=np.fromfile('bake/out.bin',np.float32).reshape(-1,W,4); H=raw.shape[0]
sc=np.fromfile('bake/scene.bin',np.float32); nb,nc=int(sc[0]),int(sc[1]); ch=sc[4+nb*10:4+nb*10+nc*16].reshape(nc,16)
out=np.zeros((H,W,3),np.float32); hidden=[]
def blur(a,m,s):
    # edge-aware smoothing inside one patch
    for r in ((1,2,4,8) if DRAFT else (1,2,4)):
        acc=np.zeros_like(a); wt=np.zeros(m.shape,np.float32); L=np.log(a.mean(2)+.03)
        for dy in(-r,0,r):
            for dx in(-r,0,r):
                ay=np.clip(np.arange(a.shape[0])+dy,0,a.shape[0]-1); ax=np.clip(np.arange(a.shape[1])+dx,0,a.shape[1]-1)
                b=a[ay][:,ax]; mm=m[ay][:,ax]; w=mm*np.exp(-((L[ay][:,ax]-L)**2)/s)*(1 if dx==0 and dy==0 else .6)
                acc+=b*w[...,None]; wt+=w
        a=np.where((wt>0)[...,None],acc/np.maximum(wt,1e-6)[...,None],a)
    return a
for i,c in enumerate(ch):
    x,y,w,h=map(int,c[:4]); p=raw[y:y+h,x:x+w]; m=(p[...,3]==2).astype(np.float32)
    if m.sum()==0: hidden.append(i); continue
    a=p[...,:3].copy(); 
    # fill cells covered by touching solids from their neighbours
    k=m.copy()
    while k.min()==0:
        P=np.pad(a*k[...,None],((1,1),(1,1),(0,0))); K=np.pad(k,1)
        s=P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:]; q=K[:-2,1:-1]+K[2:,1:-1]+K[1:-1,:-2]+K[1:-1,2:]
        n=(k==0)&(q>0); a[n]=s[n]/q[n][:,None]; k[n]=1
    if w*h>1: a=blur(a,np.ones_like(m),.12 if DRAFT else .02)
    yy=np.clip(np.arange(-1,h+1),0,h-1); xx=np.clip(np.arange(-1,w+1),0,w-1)
    out[y-1:y+h+1,x-1:x+w+1]=a[yy][:,xx]
if DRAFT: out.astype(np.float32).tofile('bake/cache.bin'); sys.exit()
g=out.mean(2,keepdims=True); out=g+(out-g)*.55  # white balance: keep only part of the warm bounce
# 12-bit brightness plus 8-bit colour, so dim corners stay smooth
MAX=4.0; s=out.sum(2); L=np.clip(s/3/MAX,0,1)**(1/3); L12=np.round(L*4095).astype(int)
U=np.where(s>1e-6,out[...,0]/np.maximum(s,1e-6),1/3); V=np.where(s>1e-6,out[...,2]/np.maximum(s,1e-6),1/3)
Hp=H; full=np.stack([L12>>4,np.clip(U*510-42,0,255).round(),np.clip(V*510-42,0,255).round()],2).astype(np.uint8)
Image.fromarray(full).save('src/light.png',optimize=True); Image.fromarray(((L12&15)*16).astype(np.uint8)).save('src/light-fine.png',optimize=True)
# furniture light: one pixel per vertex, cube root of red, green and blue
v=np.fromfile('bake/vertices.bin',np.float32).reshape(-1,3); m=v.mean(1,keepdims=True); v=m+(v-m)*.55; VW=512; vh=-(-len(v)//VW); px=np.zeros((vh*VW,3),np.uint8); px[:len(v)]=np.round(np.clip(v/MAX,0,1)**(1/3)*255); Image.fromarray(px.reshape(vh,VW,3)).save('src/light-furniture.png',optimize=True)
pr=np.array(open('bake/probes.txt').read().split(),float)
json.dump({'height':Hp,'max':MAX,'hidden':hidden,'probes':[round(v,3) for v in pr]},open('src/light.json','w'),separators=(',',':'))
print('hidden faces',len(hidden),'of',nc); import os; print(os.path.getsize('src/light.png')//1024, os.path.getsize('src/light-fine.png')//1024,'KB')
