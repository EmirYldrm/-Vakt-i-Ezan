import cv2,numpy as np,sys
S=sys.argv[1]
k=1530/1449; base=cv2.imread(S+'/filled.png'); H,W=base.shape[:2]; T=int(1180*k)
gece=cv2.imread('assets/sahne/gece.webp',cv2.IMREAD_UNCHANGED)
mask=cv2.imread(S+'/mask.png',0)
sw=np.zeros((H,W),np.float32); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def blob(x0,y0,x1,y1,by,amp,soft=10):
    """ellipse-ish canopy; weight rises with height over the ground line"""
    global sw
    cx,cy=(x0+x1)/2*k,(y0+y1)/2*k; rx,ry=(x1-x0)/2*k,(y1-y0)/2*k
    d=((np.abs(xx-cx)/rx)**2.6+(np.abs(yy-cy)/ry)**2.6)
    a=cv2.GaussianBlur((d<1).astype(np.float32),(0,0),soft*k)
    h=np.clip((by*k-yy)/((by-y0)*k),0,1)**1.3
    sw=np.maximum(sw,a*h*amp)
blob(18,1435,290,1660,1705,1.0,12)          # left tree
blob(225,1600,470,1750,1760,.55)            # left bushes
blob(-60,1550,90,1720,1740,.4)
blob(795,1465,985,1640,1655,.7,9)           # tree behind mosque
blob(1284,1378,1340,1600,1615,.75,5); blob(1338,1428,1388,1600,1615,.7,5)   # cypresses
blob(1385,1480,1520,1640,1650,.5,9); blob(1290,1575,1449,1680,1695,.3,8)
blob(557,1570,602,1680,1690,.5,5); blob(595,1585,700,1690,1700,.4,6); blob(695,1580,800,1670,1680,.4,6)
blob(1140,1690,1520,1900,1915,.85,12)       # right bush
# foreground plants: hue-based greenness/flowers, growing toward the viewer
fg=np.clip((yy/k-1890)/420,0,1)
side=np.maximum(np.clip((260-xx/k)/120,0,1),np.clip((xx/k-1200)/120,0,1))
hsv=cv2.cvtColor(base,cv2.COLOR_BGR2HSV).astype(np.float32)
green=cv2.GaussianBlur(((hsv[...,0]>24)&(hsv[...,1]>70)).astype(np.float32),(0,0),45*k); green=np.clip(green*1.5-.15,0,1)
grass=np.clip((yy/k-1740)/500,0,1)*.45*green
plants=fg*(.35+.65*side)*np.clip(green*1.3,0,1)*.95
# rocks stay put
rock=cv2.GaussianBlur(((xx/k>1290)&(yy/k>1985)&(yy/k<2075)).astype(np.float32),(0,0),12)
stone=cv2.GaussianBlur(((xx/k<330)&(yy/k>2500)).astype(np.float32),(0,0),20)
sw=np.maximum(sw,np.maximum(grass,plants)*(1-rock)*(1-stone*.9))
sw=cv2.GaussianBlur(sw,(0,0),4)
# lights at night
g=gece[...,:3].astype(np.float32); li=np.zeros((H,W),np.float32)
warm=np.clip((g[...,2]-g[...,0]-12)/60,0,1)*np.clip((g[...,2]-85)/70,0,1)*(gece[...,3]>250)
li[T:]=warm; zone=np.zeros((H,W),np.float32)
for a,b,c,d in ((880,1300,1330,1680),(345,1470,500,1560),(850,1410,1000,1460)):
    zone[int(b*k):int(d*k),int(a*k):int(c*k)]=1
li=cv2.GaussianBlur(li*zone,(0,0),1.5)
# depth: far 0 -> near 1
dep=np.clip((yy/k-1290)/(2500-1290),0,1)**.7
mq=np.zeros((H,W),np.float32); cv2.rectangle(mq,(int(880*k),int(1190*k)),(int(1320*k),int(1700*k)),1,-1)
out=np.dstack([dep*255,li*255,sw*255]).clip(0,255)[T:].astype(np.uint8)  # BGR: B=depth G=light R=sway
o=cv2.resize(out,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); cv2.imwrite('assets/sahne/harita.png',o); print(o.shape)
cv2.imwrite(S+'/v.jpg',np.hstack([cv2.cvtColor(o[...,2],cv2.COLOR_GRAY2BGR),cv2.cvtColor(o[...,1],cv2.COLOR_GRAY2BGR),cv2.resize(gece[...,:3],(o.shape[1],o.shape[0]))]))
