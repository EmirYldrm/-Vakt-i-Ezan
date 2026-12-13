import cv2,numpy as np,sys
S=sys.argv[1]; k=1530/1449; rng=np.random.default_rng(2)
im=cv2.imread('tasarim/uygulama_arkaplan.jpeg').astype(np.float32)
def crop(x0,y0,x1,y1): return im[int(y0*k):int(y1*k),int(x0*k):int(x1*k)].copy()
def noise(h,w,s):
    n=np.zeros((h,w),np.float32); a=1
    for i in range(4):
        n+=a*cv2.resize(rng.random((max(2,int(h/s)+2),max(2,int(w/s)+2))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); s/=2;a/=2
        if s<4: break
    return (n-n.min())/(n.max()-n.min())
def sep(c,lo=-34,hi=8):
    c=cv2.bilateralFilter(c,7,18,4)
    a=np.clip((c[...,2]-c[...,0]-lo)/(hi-lo),0,1); a=a*a*(3-2*a)
    l=cv2.cvtColor(c.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    return np.dstack([np.clip((l-.5)/(.9-.5),0,1),a])
def fade(sp,l=0,t=0,r=0,b=0,rag=.6):
    h,w=sp.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); f=np.ones((h,w),np.float32)
    for d,n in ((x,l),(y,t),(w-1-x,r),(h-1-y,b)):
        if n: f=np.minimum(f,np.clip(d/n,0,1.5))
    n=noise(h,w,70); f=np.clip((f-n*rag)/(1-rag*.75),0,1); f=f*f*(3-2*f)
    o=sp.copy(); o[...,1]*=f; return o
top=fade(sep(crop(880,452,1215,610)),b=60,r=46,rag=.6); top[:30,:90,1]=0; top[-60:,:,1]*=np.clip(np.arange(top.shape[1])/60,0,1)
# --- big cumulus: the corner hidden by the card is covered with billows from the same cloud
A=sep(crop(880,452,1449,900)); h,w=A.shape[:2]
A[:40,:90,1]=0; A[:,545:,1]=0; A[:92,352:,1]=0
hole=np.zeros((h,w),bool); hole[158:,:200]=True
A[...,1][hole]=0; A[...,0]=np.where(hole,.45,A[...,0])
inv=(A[...,1]<.5).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4)
for i in range(1,n):
    if st[i,0]>0 and st[i,1]>0 and st[i,0]+st[i,2]<w and st[i,1]+st[i,3]<h and st[i,4]<9000: A[...,1][l==i]=1
A=fade(A,b=150,r=1,rag=.5)
C=np.zeros((h+60,w+140,2),np.float32); C[:h,110:110+w]=A
def put(C,sp,cx,by,s,fl,sy=1):
    q=sp[:,::-1] if fl else sp; q=cv2.resize(q,None,fx=s,fy=s*sy,interpolation=cv2.INTER_CUBIC).clip(0,1); hh,ww=q.shape[:2]; x0=int(cx-ww/2); y0=int(by-hh)
    sx=max(0,-x0); q=q[:,sx:]; x0+=sx; q=q[:min(hh,C.shape[0]-y0),:C.shape[1]-x0]; r=C[y0:y0+q.shape[0],x0:x0+q.shape[1]]; a=q[...,1:]
    na=a[...,0]+r[...,1]*(1-a[...,0]); r[...,0]=np.where(na>1e-3,(q[...,0]*a[...,0]+r[...,0]*r[...,1]*(1-a[...,0]))/np.maximum(na,1e-3),r[...,0]); r[...,1]=na
core=np.zeros(C.shape[:2],np.uint8); cv2.ellipse(core,(285,300),(130,170),0,0,360,1,-1); core=cv2.GaussianBlur(core.astype(np.float32),(0,0),8)
C[...,1]=np.maximum(C[...,1],core)
put(C,top,190,232,.72,1); put(C,top,245,305,1.0,0); put(C,top,255,400,1.15,1); put(C,top,170,480,1.05,0,.9); put(C,top,380,500,1.2,0,.8)
big=fade(C[:, :665],r=70,b=90,rag=.5)
left=fade(sep(crop(0,338,420,604)),l=130,t=90,r=20,b=34,rag=.5)
n_,l_,st_,_=cv2.connectedComponentsWithStats((left[...,1]>.3).astype(np.uint8)); left[...,1]*=cv2.GaussianBlur(cv2.dilate((l_==1+np.argmax(st_[1:,4])).astype(np.uint8),np.ones((7,7))).astype(np.float32),(0,0),3)
wisp=fade(sep(crop(1185,355,1449,520),-40,40),l=30,r=60,t=20,b=20,rag=.5)
small=cv2.resize(top,None,fx=.42,fy=.36,interpolation=cv2.INTER_AREA)
def strip(W,H,items):
    o=np.zeros((H,W,2),np.float32)
    for sp,cx,by,s,sy,fl,al in items:
        q=sp[:,::-1] if fl else sp
        q=cv2.resize(q,None,fx=s,fy=s*sy,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC).clip(0,1)
        h,w=q.shape[:2]; y0=int(by-h); x0=int(cx-w/2)
        for i in range(h):
            yy=y0+i
            if 0<=yy<H:
                xs=(x0+np.arange(w))%W; a=q[i,:,1]*al; a0=o[yy,xs,1]; na=a+a0*(1-a)
                o[yy,xs,0]=np.where(na>1e-3,(q[i,:,0]*a+o[yy,xs,0]*a0*(1-a))/np.maximum(na,1e-3),o[yy,xs,0]); o[yy,xs,1]=na
    # spread shade outwards so filtering never darkens the rim
    w=o[...,1]; sh=cv2.GaussianBlur(o[...,0]*w,(0,0),6)/np.maximum(cv2.GaussianBlur(w,(0,0),6),1e-3)
    o[...,0]=np.where(w>.35,o[...,0],sh.clip(0,1)); return np.dstack([np.zeros((H,W),np.float32),o[...,1],o[...,0]])*255
near=strip(2048,640,[(wisp,1010,190,1.3,.9,0,.8),(wisp,1900,600,1.2,.8,1,.7),(wisp,520,620,1.1,.7,0,.6),(left,300,400,1.25,1,0,1),(big,1440,590,1.12,1,0,1),(top,850,520,.8,.9,1,1),(small,640,180,1.1,1,0,.9),(small,1890,300,1.2,1,1,.9)])
far=strip(2048,256,[(wisp,200,235,1.2,.45,0,.8),(wisp,900,240,1.5,.4,1,.8),(wisp,1500,200,1.3,.45,0,.7),(wisp,1850,245,1.4,.4,1,.7),(top,420,235,.5,.75,0,.95),(big,760,240,.42,.8,1,.95),(left,1130,240,.6,.7,0,.9),(top,1370,240,.62,.7,1,.95),(big,1700,245,.36,.85,0,.95),(small,60,220,.9,.8,0,.9),(small,1960,170,.8,.8,1,.8)])
cv2.imwrite('assets/sahne/bulut_yakin.png',near.astype(np.uint8)); cv2.imwrite('assets/sahne/bulut_uzak.png',far.astype(np.uint8))
def comp(t,sky,lo,hi):
    a=t[...,1:2]/255; s=t[...,2:3]/255; return np.array(sky)*(1-a)+((1-s)*np.array(lo)+s*np.array(hi))*a
v=np.vstack([comp(near,(225,165,90),(215,185,165),(255,253,250)),comp(far,(90,150,245),(140,105,190),(150,205,255))]); cv2.imwrite(S+'/v.jpg',v.astype(np.uint8))
