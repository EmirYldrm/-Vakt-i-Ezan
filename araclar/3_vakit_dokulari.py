import cv2,numpy as np,sys,os
S=sys.argv[1]
base=cv2.imread(S+'/filled.png').astype(np.float32); mask=cv2.imread(S+'/mask.png',0)
H,W=mask.shape; k=1530/1449; kp=1752/1500; T=int(1180*k)
box={'sabah':(129,176),'ogle':(795,176),'aksam':(129,1152),'gece':(795,1152)}
sz={'sabah':(576,806),'ogle':(576,806),'aksam':(576,786),'gece':(576,786)}
sift=cv2.SIFT_create(6000)
small=cv2.imread('tasarim/uygulama_arkaplan.jpeg',0); small=cv2.resize(small,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
m=np.zeros(small.shape,np.uint8); m[690:990]=255
k1,d1=sift.detectAndCompute(small,m)
land=(cv2.erode(mask,np.ones((3,3)))>0).astype(np.float32)
def nb(a,w,s): return cv2.GaussianBlur(a*w[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-5)[...,None], cv2.GaussianBlur(w,(0,0),s)
alpha=cv2.GaussianBlur(mask,(0,0),.9).astype(np.float32); alpha=np.clip((alpha-70)/(255-70)*255,0,255)
os.makedirs('assets/sahne',exist_ok=True)
vis=[]
cv2.imwrite('assets/sahne/ikindi.webp',np.dstack([np.where(land[...,None]>0,base,nb(base,land,4)[0]),alpha])[T:].clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
for n in box:
    c=cv2.imread(f'{S}/panel_{n}.png'); ch,cw=c.shape[:2]
    k2,d2=sift.detectAndCompute(cv2.cvtColor(c,cv2.COLOR_BGR2GRAY),None)
    mm=cv2.BFMatcher().knnMatch(d1,d2,k=2); good=[a for a,b in mm if a.distance<.8*b.distance]
    A=np.float32([np.array(k1[a.queryIdx].pt)*2 for a in good]);B=np.float32([k2[a.trainIdx].pt for a in good])
    # axis-aligned scale+translate is enough & stable when extrapolating to foreground
    Hm,inl=cv2.findHomography(A,B,cv2.RANSAC,4); i=inl.ravel()>0
    sx,tx=np.polyfit(A[i,0],B[i,0],1); sy,ty=np.polyfit(A[i,1],B[i,1],1)
    M=np.float32([[sx,0,tx],[0,sy,ty]]); print(n,M.ravel(),np.abs(A[i]*[sx,sy]+[tx,ty]-B[i]).mean())
    w=cv2.warpAffine(c,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    val=np.ones((ch,cw),np.uint8)
    top=box[n][1]
    off=0 if top==176 else 976-19
    for (y0,y1) in ((770,831),(842,893),(906,967)):
        yy0=(y0+off-top)*kp; yy1=(y1+off-top)*kp
        if top!=176: yy0+=0; yy1+=3
        cv2.rectangle(val,(int(92*kp),int(yy0-5*kp)),(int(488*kp),int(yy1+6*kp)),0,-1)
    R=int(40*kp); cr=np.zeros_like(val); cv2.rectangle(cr,(R,0),(cw-R,ch),1,-1); cv2.rectangle(cr,(0,R),(cw,ch-R),1,-1)
    for cx,cy in ((R,ch-R),(cw-R,ch-R)): cv2.circle(cr,(cx,cy),R-6,1,-1)
    val&=cr; val[-8:]=0; val[:,:3]=0; val[:,-3:]=0
    v=cv2.warpAffine(val,M,(W,H),flags=cv2.INTER_NEAREST|cv2.WARP_INVERSE_MAP,borderValue=0).astype(np.float32)
    vv=cv2.erode(v,np.ones((9,9)))*land
    r=None
    for s in (320,90,40,16,6):
        pa,_=nb(w,vv,s); ba,wt=nb(base,vv,s)
        q=(pa+4)/(ba+4)
        conf=np.clip(wt*2.2-.5,0,1)[...,None]
        if s<20: conf=conf*np.clip((1840*k-np.arange(H))/(60*k),0,1)[:,None,None]
        r=q if r is None else r*(1-conf)+q*conf
    out=np.clip((base+4)*np.clip(r,.02,3.2)-4,0,255)
    # fill rgb beneath transparent edge
    e,_=nb(out,land,4); out=np.where(land[...,None]>0,out,e)
    rgba=np.dstack([out,alpha])[T:].astype(np.uint8)
    cv2.imwrite(f'assets/sahne/{n}.webp',rgba,[cv2.IMWRITE_WEBP_QUALITY,88])
    bgc={'sabah':(170,200,250),'ogle':(230,180,110),'aksam':(90,150,250),'gece':(70,45,25)}[n]
    a=rgba[...,3:]/255.; vis.append(cv2.resize((rgba[...,:3]*a+np.array(bgc)*(1-a)).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
cv2.imwrite(S+'/v.jpg',np.vstack([np.hstack(vis[:2]),np.hstack(vis[2:])]))
