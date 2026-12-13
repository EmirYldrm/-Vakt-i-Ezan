import cv2,numpy as np,sys
S=sys.argv[1]
im=cv2.imread('tasarim/uygulama_arkaplan.jpeg')
H,W=im.shape[:2]; k=1530/1449
# sky segmentation via grabcut
Y0,Y1=int(1180*k),int(1700*k)
r=im[Y0:Y1].copy()
def P(pts): return np.int32([[x*k,y*k-Y0] for x,y in pts])
m=np.full(r.shape[:2],cv2.GC_BGD,np.uint8)  # BGD = sky
# definitely land
land=P([(0,1420),(90,1400),(250,1410),(350,1440),(420,1440),(640,1375),(860,1400),(1000,1390),(1100,1340),(1240,1320),(1449,1350),(1449,1700),(0,1700)])
prob=P([(0,1325),(80,1330),(200,1320),(330,1370),(620,1305),(900,1345),(1060,1320),(1230,1270),(1340,1270),(1449,1290),(1449,1700),(0,1700)])
cv2.fillPoly(m,[prob],cv2.GC_PR_FGD)
cv2.fillPoly(m,[land],cv2.GC_FGD)
# minaret
mina=P([(1032,1190),(1055,1190),(1080,1310),(1080,1400),(1008,1400),(1008,1310)])
cv2.fillPoly(m,[mina],cv2.GC_PR_FGD)
core=P([(1043,1215),(1058,1300),(1056,1400),(1032,1400),(1032,1300)])
cv2.fillPoly(m,[core],cv2.GC_FGD)
bg=np.zeros((1,65));fg=np.zeros((1,65))
cv2.grabCut(r,m,None,bg,fg,8,cv2.GC_INIT_WITH_MASK)
a=((m==1)|(m==3)).astype(np.uint8)
# keep largest component, fill holes
n,l,st,_=cv2.connectedComponentsWithStats(a); a=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
inv=1-a; n,l,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4); a=1-(l==1+np.argmax(st[1:,4])).astype(np.uint8)
full=np.zeros((H,W),np.uint8); full[Y0:Y1]=a*255; full[Y1:]=255
cv2.imwrite(f'{S}/mask.png',full)
v=im.copy(); v[full==0]=(255,0,255); cv2.imwrite(f'{S}/v.png',v[Y0:Y0+int(330*k)])
