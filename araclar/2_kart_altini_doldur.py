import cv2,numpy as np,sys
S=sys.argv[1]; rng=np.random.default_rng(4)
im=cv2.imread('tasarim/uygulama_arkaplan.jpeg').astype(np.float32)
H,W=im.shape[:2]; k=1530/1449
cards=[(191,1886,1258,2078),(191,2119,1258,2275),(191,2322,1258,2512)]
hl=[(728,1908,890,2056),(205,2336,465,2498)]
Y0=int(1640*k)
hole=np.zeros((H,W),np.uint8)
for x0,y0,x1,y1 in cards:
    cv2.rectangle(hole,(int((x0-7)*k),int((y0-7)*k)),(int((x1+7)*k),int((y1+12)*k)),255,-1)
hole[int(2070*k):int(2340*k), int(184*k):int(1266*k)]=255   # thin gaps are shadowed; resynth
hole[int(2505*k):int(2535*k), int(184*k):int(1266*k)]=255
guide=im.copy()
# low-freq guide from glass
def nblur(a,w,s):
    return cv2.GaussianBlur(a*w[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-4)[...,None]
for (x0,y0,x1,y1) in cards:
    X0,Y0_,X1,Y1=[int(v*k) for v in (x0+8,y0+8,x1-8,y1-8)]
    g=im[Y0_:Y1,X0:X1]
    lum=g.mean(2); bl=cv2.GaussianBlur(lum,(0,0),25)
    w=((lum>bl-10)).astype(np.float32); w=cv2.erode(w,np.ones((7,7)))
    for a,b,c,d in hl:
        xa,ya,xb,yb=[int(v*k) for v in (a-8,b-8,c+8,d+8)]
        if ya>=Y0_-20 and yb<=Y1+20: w[max(0,ya-Y0_):yb-Y0_,max(0,xa-X0):xb-X0]=0
    low=nblur(g,w+1e-4,22)
    # map glass->outside using strips above and below
    xs=slice(X0,X1)
    up=cv2.GaussianBlur(im[int(y0*k)-34:int(y0*k)-10,xs].mean(0)[None],(0,0),25)[0]
    dn=cv2.GaussianBlur(im[int(y1*k)+14:int(y1*k)+36,xs].mean(0)[None],(0,0),25)[0]
    src=np.concatenate([low[5],low[-5]]); dst=np.concatenate([up,dn])
    for c in range(3):
        sl=np.clip(dst[:,c].std()/max(src[:,c].std(),1),.8,1.8)
        low[...,c]=(low[...,c]-src[:,c].mean())*sl+dst[:,c].mean()
    guide[Y0_:Y1,X0:X1]=low
gw=(hole==0).astype(np.float32)
for (x0,y0,x1,y1) in cards: gw[int((y0+10)*k):int((y1-10)*k),int((x0+10)*k):int((x1-10)*k)]=1
glow=nblur(guide,gw+1e-5,16)
sm=cv2.GaussianBlur(glow,(0,0),sigmaX=20,sigmaY=48); hm=cv2.GaussianBlur((cv2.erode(hole,np.ones((61,61)))>0).astype(np.float32),(0,0),18)[...,None]; glow=glow*(1-hm)+sm*hm
used=[]
src_ok=(hole==0).astype(np.uint8)
srclow=nblur(im,src_ok.astype(np.float32)+1e-5,16)
P=72; O=24; st=P-O
ok=cv2.erode(src_ok,np.ones((P,P)),anchor=(0,0),borderValue=0)
ok[:int(1760*k)]=0; ok[H-P:]=0; ok[:,W-P:]=0
ys,xs=np.nonzero(ok); print('candidates',len(ys))
out=im.copy(); filled=src_ok.copy()
hy,hx=np.nonzero(hole)
sub=8
wfeat=1
for y in range(hy.min()-O,hy.max()+1,st):
  y=min(y,H-P)
  for x in range(hx.min()-O,hx.max()+1,st):
    x=min(x,W-P)
    if hole[y:y+P,x:x+P].max()==0: continue
    sel=np.abs(ys-y)<230*k
    idx=rng.choice(np.nonzero(sel)[0],1800)
    gl=glow[y:y+P:sub,x:x+P:sub]
    cur=out[y:y+P:3,x:x+P:3]; cm=filled[y:y+P:3,x:x+P:3].astype(np.float32)
    best=[]
    for i in idx:
        a,b=ys[i],xs[i]
        e=((srclow[a:a+P:sub,b:b+P:sub]-gl)**2).mean()
        best.append(e)
    best=np.array(best)
    for (a,b) in used:
        dd=np.hypot(ys[idx]-a,xs[idx]-b); best+=np.where(dd<70,900*(1-dd/70),0)
    o=np.argsort(best)[:140]
    e2=[]
    for j in o:
        a,b=ys[idx[j]],xs[idx[j]]
        d=((im[a:a+P:3,b:b+P:3]-cur)**2).sum(2)*cm
        e2.append(d.sum()/max(cm.sum(),1)+best[j]*.8)
    j=o[int(np.argmin(e2))]; a,b=ys[idx[j]],xs[idx[j]]
    pt=im[a:a+P,b:b+P]+(glow[y:y+P,x:x+P]-srclow[a:a+P,b:b+P])*.85
    used.append((a,b))
    # seam: graph-ish via error-aware feather using min cut approx
    f=filled[y:y+P,x:x+P]
    err=cv2.GaussianBlur(((pt-out[y:y+P,x:x+P])**2).sum(2),(0,0),1.5)
    # min-cost path vertical & horizontal in overlap
    mask=np.ones((P,P),np.float32)
    def seam(E):
        C=E.copy()
        for r in range(1,C.shape[0]):
            p=np.pad(C[r-1],1,constant_values=1e12); C[r]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
        s=[int(np.argmin(C[-1]))]
        for r in range(C.shape[0]-2,-1,-1):
            c=s[-1]; lo=max(0,c-1); s.append(lo+int(np.argmin(C[r,lo:c+2])))
        return s[::-1]
    if f[:,:O].mean()>.5:
        for r,c in enumerate(seam(err[:,:O])): mask[r,:c]=0
    if f[:O].mean()>.5:
        for r,c in enumerate(seam(err[:O].T)): mask[:c,r]=0
    if f[:,-O:].mean()>.9:
        for r,c in enumerate(seam(err[:,-O:])): mask[r,P-O+c:]=0
    if f[-O:].mean()>.9:
        for r,c in enumerate(seam(err[-O:].T)): mask[P-O+c:,r]=0
    mask=np.maximum(mask,1-f)
    mask=cv2.GaussianBlur(mask,(0,0),1.6); mask=np.maximum(mask,1-f)[...,None]
    out[y:y+P,x:x+P]=out[y:y+P,x:x+P]*(1-mask)+pt*mask
    filled[y:y+P,x:x+P]=1
out=np.clip(out,0,255).astype(np.uint8)
cv2.imwrite(f'{S}/filled.png',out); cv2.imwrite(f'{S}/hole.png',hole)
cv2.imwrite(f'{S}/v.jpg',cv2.resize(out[int(1180*k):],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
