import numpy as np
from PIL import Image
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"tex")+"/"
rng=np.random.default_rng(11)
def fnoise(n,scale,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    a=r.standard_normal((n,n)); F=np.fft.fft2(a)
    fx=np.fft.fftfreq(n)[:,None]; fy=np.fft.fftfreq(n)[None,:]
    f=np.sqrt(fx**2+fy**2)+1e-9
    F*= np.exp(-(f*scale)**2)*1.0
    o=np.real(np.fft.ifft2(F)); o=(o-o.min())/(o.max()-o.min()+1e-9); return o
def fbm(n,base=40,octs=5,seed=None):
    tot=np.zeros((n,n)); amp=1; s=0
    for i in range(octs):
        tot+=amp*fnoise(n,base*(2**i)/8.0*0.9+1e-3,None if seed is None else seed+i); s+=amp; amp*=0.5
    t=tot/s; return (t-t.min())/(t.max()-t.min()+1e-9)
def save(name,arr):
    Image.fromarray(np.clip(arr,0,255).astype(np.uint8)).save(OUT+name)
def normal_from_h(h,strength):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*0.5; gr=(np.roll(h,-1,0)-np.roll(h,1,0))*0.5
    nx=-gx*strength; ny=gr*strength; nz=np.ones_like(h)
    L=np.sqrt(nx**2+ny**2+nz**2); nx/=L; ny/=L; nz/=L
    return np.stack([(nx*0.5+0.5)*255,(ny*0.5+0.5)*255,(nz*0.5+0.5)*255],-1)
def blocks(n,courses,wlo,whi,seed):
    """返回 (block_id, mortar_mask, local_u, local_v) ；周期性无缝"""
    r=np.random.default_rng(seed)
    ids=np.zeros((n,n),int); mort=np.zeros((n,n),float); bid=0
    ch=n//courses; yy=np.arange(n)
    h=np.zeros((n,n)); tone=np.zeros((n,n))
    for c in range(courses):
        y0=c*ch; y1=(c+1)*ch if c<courses-1 else n
        # 随机块宽，凑满周期
        widths=[]; tot=0
        while tot<n:
            w=int(r.uniform(wlo,whi)*n); w=max(w,int(0.12*n)); 
            if n-tot-w<int(0.12*n): w=n-tot
            widths.append(w); tot+=w
        x=int(r.uniform(0,n)); 
        for w in widths:
            xs=(np.arange(x,x+w))%n
            ids[y0:y1,xs[0]:xs[0]+1]=bid
            tn=r.uniform(-1,1); hz=r.uniform(0.6,1.0)
            for xx in xs:
                tone[y0:y1,xx]=tn; h[y0:y1,xx]=hz
            # 砂浆缝
            m=max(3,int(n*0.006))
            for k in range(m):
                mort[y0:y1,xs[k%len(xs)]]=1; 
            x=(x+w)%n; bid+=1
        mort[y0:y0+max(3,int(n*0.006)),:]=1
    return tone,h,mort
def stone_tile(name,n=1024,courses=5,face=False,moss_amt=0.35,seed=3,tint=(92,96,104)):
    tone,h,mort=(np.zeros((n,n)),np.ones((n,n)),np.zeros((n,n))) if face else blocks(n,courses,0.22,0.55,seed)
    grain=fbm(n,60,6,seed+10); grain2=fbm(n,200,4,seed+20)
    base=np.array(tint,float)[None,None,:]*(1+0.10*tone[...,None])
    col=base*(0.82+0.34*grain[...,None])*(0.92+0.16*grain2[...,None])
    # 风化斑与青苔
    lowm=fbm(n,18,4,seed+30); moss=np.clip((lowm-(1-moss_amt))*4,0,1)*(0.4+0.6*fbm(n,90,4,seed+31))
    mosscol=np.array([58,76,42],float)[None,None,:]*(0.8+0.5*grain[...,None])
    col=col*(1-moss[...,None])+mosscol*moss[...,None]
    stain=np.clip((fbm(n,30,3,seed+40)-0.55)*2,0,1)[...,None]*0.28
    col=col*(1-stain)
    col=col*(1-0.65*mort[...,None])
    # 高度：块面起伏 + 缝凹陷 + 颗粒
    hh=0.55*grain+0.25*grain2+0.2*h
    hh=hh*(1-0.9*mort)
    # 块边缘倒角：对缝做模糊
    k=fnoise(n,1.0)  # dummy to keep rng use stable
    mb=mort.copy()
    for _ in range(3): mb=(mb+np.roll(mb,1,0)+np.roll(mb,-1,0)+np.roll(mb,1,1)+np.roll(mb,-1,1))/5
    hh=hh*(1-0.5*mb)
    nrm=normal_from_h(hh,5.0 if not face else 4.0)
    rough=np.clip(0.80+0.12*grain-0.25*moss*0+0.1*moss-0.20*mort*0,0,1)
    rough=np.clip(0.78+0.14*grain+0.08*moss,0.3,1.0)
    mr=np.stack([np.full((n,n),255),rough*255,np.zeros((n,n))],-1)
    save(name+"_bc.png",col); save(name+"_n.png",nrm); save(name+"_mr.png",mr)
def paving(name="paving",n=1024,seed=5):
    # 不规则铺石：用 Voronoi 近似
    r=np.random.default_rng(seed); k=34
    pts=r.uniform(0,n,(k,2))
    yy,xx=np.mgrid[0:n,0:n]
    best=np.full((n,n),1e9); second=np.full((n,n),1e9); idx=np.zeros((n,n),int)
    for i,(py,px) in enumerate(pts):
        for oy in (-n,0,n):
            for ox in (-n,0,n):
                d=np.hypot(yy-(py+oy),xx-(px+ox))
                m=d<best; second=np.where(m,best,np.where(d<second,d,second)); idx=np.where(m,i,idx); best=np.minimum(best,d)
    edge=(second-best)
    mort=np.clip(1-edge/ (n*0.012),0,1)
    tn=r.uniform(-1,1,k)[idx]
    grain=fbm(n,70,6,seed+1); g2=fbm(n,220,4,seed+2)
    base=np.array([100,102,106],float)[None,None,:]*(1+0.09*tn[...,None])
    col=base*(0.8+0.4*grain[...,None])*(0.93+0.14*g2[...,None])
    moss=np.clip((fbm(n,20,4,seed+3)-0.62)*4,0,1)*np.clip(mort*1.5+0.3,0,1)
    col=col*(1-moss[...,None])+np.array([54,72,40])[None,None,:]*moss[...,None]*(0.8+0.4*grain[...,None])
    col=col*(1-0.6*mort[...,None])
    wet=np.clip((fbm(n,25,3,seed+4)-0.4)*2.5,0,1)
    col=col*(1-0.18*wet[...,None])
    hh=(0.6*grain+0.25*g2)*(1-0.9*mort)*(0.85+0.15*(edge/ (edge.max()+1e-9)))
    nrm=normal_from_h(hh,4.5)
    rough=np.clip(0.62+0.2*grain-0.28*wet+0.12*moss+0.15*mort,0.25,1)
    mr=np.stack([np.full((n,n),255),rough*255,np.zeros((n,n))],-1)
    save(name+"_bc.png",col); save(name+"_n.png",nrm); save(name+"_mr.png",mr)
def grass(name="grass",n=512,seed=9):
    g=fbm(n,70,5,seed); g2=fbm(n,12,3,seed+1); b=fbm(n,260,3,seed+2)
    col=np.stack([38+30*g+12*g2,56+46*g+14*g2,28+22*g+8*g2],-1)*(0.85+0.3*b[...,None])
    col=col*(0.72)  # 暮色偏暗
    nrm=normal_from_h(0.6*g+0.4*b,2.5)
    mr=np.stack([np.full((n,n),255),np.full((n,n),230)*(0.9+0.1*g),np.zeros((n,n))],-1)
    save(name+"_bc.png",col); save(name+"_n.png",nrm); save(name+"_mr.png",mr)
stone_tile("ashlar",1024,6,False,0.38,3)
stone_tile("stone",512,1,True,0.30,23,(86,90,98))
paving(); grass()
print("textures ok")
