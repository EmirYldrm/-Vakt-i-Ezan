import cv2,numpy as np,sys
S=sys.argv[1]
im=cv2.imread('tasarim/uygulama_arkaplan.jpeg')
p=cv2.imread('tasarim/Uygulama_arkaplan_zamanlar.jpeg')
print(p.shape)
# panels: displayed 1500x2000 -> 1752x2336
k=1752/1500
box={'sabah':(129,176,705,982),'ogle':(795,176,1371,982),'aksam':(129,1152,705,1938),'gece':(795,1152,1371,1938)}
sift=cv2.SIFT_create(6000)
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
small=cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
m=np.zeros(small.shape[:2],np.uint8); m[690:990]=255
k1,d1=sift.detectAndCompute(cv2.cvtColor(small,cv2.COLOR_BGR2GRAY),m)
for n,b in box.items():
    x0,y0,x1,y1=[int(v*k) for v in b]
    c=p[y0:y1,x0:x1]; cv2.imwrite(f'{S}/panel_{n}.png',c)
    k2,d2=sift.detectAndCompute(cv2.cvtColor(c,cv2.COLOR_BGR2GRAY),None)
    mm=cv2.BFMatcher().knnMatch(d1,d2,k=2)
    good=[a for a,b2 in mm if a.distance<.8*b2.distance]
    H,inl=cv2.findHomography(np.float32([k1[a.queryIdx].pt for a in good]),np.float32([k2[a.trainIdx].pt for a in good]),cv2.RANSAC,4)
    print(n,len(good),int(inl.sum()) if inl is not None else 0); print(H)
