"""Uygulama ikonlarını gece manzarasından üretir."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N=1024
gece=Image.open('assets/sahne/gece.webp').convert('RGBA')
def gok(n=N):
    y=np.linspace(0,1,n)[:,None,None]; a,b,c=[np.array(x,float) for x in ((10,23,48),(33,63,105),(74,104,142))]
    g=np.where(y<.6,a+(b-a)*y/.6,b+(c-b)*(y-.6)/.4); return Image.fromarray(np.repeat(g,n,1).astype(np.uint8)).convert('RGBA')
def hilal(im,cx,cy,r):
    k=4; m=Image.new('L',(im.width*k//2,im.height*k//2),0); s=k/2; d=ImageDraw.Draw(m)
    d.ellipse([(cx-r)*s,(cy-r)*s,(cx+r)*s,(cy+r)*s],fill=255); o=r*.46
    d.ellipse([(cx-r*.86-o)*s,(cy-r*.86-o*.5)*s,(cx+r*.86-o)*s,(cy+r*.86-o*.5)*s],fill=0)
    m=m.resize(im.size,Image.LANCZOS); halo=m.filter(ImageFilter.GaussianBlur(r*.5)).point(lambda v:int(v*.5))
    im.paste(Image.new('RGBA',im.size,(190,210,255,255)),(0,0),halo); im.paste(Image.new('RGBA',im.size,(255,243,214,255)),(0,0),m); return im
def yildiz(im,pts):
    d=ImageDraw.Draw(im)
    for x,y,r in pts: d.ellipse([x-r,y-r,x+r,y+r],fill=(235,242,255,230))
def sahne(olcek,kx,ky,ay):
    im=hilal(gok(),*ay); yildiz(im,[(520,150,5),(160,520,5),(470,420,4),(890,180,5),(640,300,3),(95,200,4)])
    s=gece.resize((int(gece.width*olcek),int(gece.height*olcek)),Image.LANCZOS); im.paste(s,(kx,ky),s); return im
sahne(1.42,-1148,250,(232,262,112)).convert('RGB').save('assets/icon.png')
# Android uyarlanır ikon: kenarlardan kırpılacağı için aynı sahne biraz küçük
sahne(1.18,-781,330,(352,342,88)).convert('RGB').save('assets/android-icon-foreground.png')
# tek renkli: hilal + kubbe silueti
def tekrenk(renk,n=N):
    k=2; m=Image.new('L',(n*k,n*k),0); d=ImageDraw.Draw(m); u=n*k/1024
    R=lambda *a:[v*u for v in a]
    d.pieslice(R(330,440,690,800),180,360,fill=255); d.rectangle(R(310,632,710,690),fill=255); d.rounded_rectangle(R(290,684,730,730),12*u,fill=255)
    d.rectangle(R(505,395,515,450),fill=255); d.rectangle(R(752,420,796,730),fill=255); d.polygon([v for v in R(744,424,774,290,804,424)],fill=255); d.rectangle(R(740,500,808,524),fill=255)
    d.ellipse(R(463,290,557,384),fill=255); d.ellipse(R(486,276,566,356),fill=0)
    m=m.resize((n,n),Image.LANCZOS); im=Image.new('RGBA',(n,n),renk+(0,)); im.putalpha(m); return im
tekrenk((255,255,255)).save('assets/android-icon-monochrome.png')
tekrenk((255,243,214)).save('assets/splash-icon.png')
Image.open('assets/icon.png').resize((48,48),Image.LANCZOS).save('assets/favicon.png')
