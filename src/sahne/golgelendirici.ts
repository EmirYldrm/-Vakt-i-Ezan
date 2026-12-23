/**
 * Canlı arka planın tamamı tek bir GPU gölgelendiricisinde (SkSL) çizilir:
 * gökyüzü → yıldızlar → ay → güneş → bulutlar → manzara (rüzgârla salınır) → pus, ışıklar → ön bitkiler → uçuşan tozlar.
 * Telefon eğilince her katman uzaklığına göre kayar (par).
 */
import { EZAN_SURESI } from './ezan';

export type SahneKod = {
  /** Manzara dokusunun ölçüsü; haritalar bunun yarısıdır */
  g: number; y: number;
  /** Bulut gölgesinin başladığı ve tam düştüğü yükseklik */
  golge: [number, number];
  /** Eğilen çimenin ışığı yansıttığı çayır bandı */
  cayir?: [number, number];
  /** Asılı ince pus: yükseklik, kalınlık, yoğunluk */
  pus?: [number, number, number];
  /** Bacalar: x, y, dumanın boyu */
  duman: [number, number, number][];
  /** Su: genlik, akış x, akış y (doku pikseli/sn), parıltı, gök yansıması; suyun uzak kıyısı ve öne kadar boyu */
  su?: { dalga: number; akis: [number, number]; parilti: number; gok: number; ust: number; boy: number };
  /** Yağmur halkaları bu yükseklikten aşağıda görünür */
  yer: number;
  /** En öndeki çim ve çiçekler */
  onBitki: boolean;
  /** Polen ve ateş böcekleri */
  bocek: boolean;
  /** Şerefe şerefe kandiller: ana şerefeye göre yerleri (görsel pikseli) ve ışıklarının büyüklüğü */
  kandil: { boy: number; yer: [number, number][] }[];
  /** Renkler vakte göre burada dönüştürülür; hazır vakit dokuları olan manzarada gerekmez */
  ton: boolean;
};
const s = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));

/** Her manzaranın kendi gölgelendiricisi üretilir: onda bulunmayan öğelerin hesabı koda hiç girmez */
export const sahneSksl = (a: SahneKod) => `
uniform shader dokuA;
uniform shader dokuB;
uniform shader harita;     // R: rüzgârda salınma, G: gece ışıkları, B: yakınlık
uniform shader bulutYakin; // R: ışık alan yüz, G: yoğunluk
uniform shader bulutUzak;
uniform shader on;         // en öndeki çim ve çiçekler: üst yarı arka sıra, alt yarı ön sıra

uniform shader ortu;       // R: karın tutunma payı, G: sis için yakınlık

uniform float2 res;
uniform float t;
uniform float olcek;       // manzara dokusu → ekran
uniform float2 kaydir;
uniform float ufukY;
uniform float karisim;
uniform float2 gunes;
uniform float2 ay;
uniform float ayEvre;
uniform float gece;
uniform float alcak;
uniform float ruzgar;
uniform float2 par;        // derinlik kayması, -1..1 çarpı eğim kademesi (en çok 4)
uniform float ezan;        // vakit girdiğinden beri geçen saniye; kutlama yokken büyük bir sayı
uniform float kandil;      // şerefe kandilleri: 0 sönük, 1 yanık
uniform float2 cami;       // şerefenin ekrandaki yeri
uniform float onBoy;       // ön bitkilerin yükselme payı, 0..1
uniform float3 onRenk;     // ön bitkilerin vakte göre rengi
uniform float2 bulut;      // uzak ve yakın bulut katmanının görünürlüğü
uniform float4 hava;       // kapalılık, yağmur, kar, sis (0..1)
uniform float2 havaEk;     // fırtına, bulut miktarı
uniform float3 ust; uniform float3 orta; uniform float3 alt; uniform float3 ufuk;
uniform float3 ton0; uniform float3 ton1; uniform float3 ton2;   // vakit renk dönüşümünün satırları
uniform float3 bIsik; uniform float3 bGolge; uniform float3 gRenk;

float hash(float2 p){
  float3 k=fract(float3(p.x,p.y,p.x)*0.1031);
  float3 m=k+dot(k,float3(k.y,k.z,k.x)+33.33);
  return fract((m.x+m.y)*m.z);
}
float gurultu(float2 p){
  float2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+float2(1,0)),f.x),mix(hash(i+float2(0,1)),hash(i+float2(1,1)),f.x),f.y);
}

float fbm(float2 p){
  float2x2 d=float2x2(0.8,0.6,-0.6,0.8); float s=0.0, a=0.5;
  for(int i=0;i<4;i++){ s+=a*gurultu(p); p=d*p*2.03+17.3; a*=0.5; }
  return s;
}

// Çapraz gezinen esinti kümeleri, 0..1. Düz bir cephe olmadığı için çizgi gibi görünmez
float esinti(float2 w){
  float2 k=w*float2(0.0021,0.0047);
  float a=gurultu(k-float2(t*0.26,t*0.05));
  float b=gurultu(k*2.3+float2(9.0-t*0.52,9.0+t*0.07));
  return smoothstep(0.22,0.92,a*0.66+b*0.34);
}

// Ön bitkilerin bir sırası: kök sabit, tepe rüzgârla eğilir. Renk alfa ile çarpılmış döner
half4 onSira(float2 p,float2 k,float sira){
  float olc=min(res.x*1.08/1600.0,0.5);
  float2 o=float2((p.x-k.x-res.x*0.5)/olc+800.0,440.0-(res.y+4.0-p.y+k.y+(onBoy*(1.0-0.45*hava.z)-1.0)*(245.0-50.0*sira)*olc)/olc);
  if(o.y<1.0) return half4(0.0);
  float yuk=clamp(1.0-o.y/440.0,0.0,1.0);
  float es=esinti(float2(o.x+sira*170.0,1500.0+sira*260.0));
  float faz=gurultu(float2(o.x*0.0026,3.0+sira*7.0))*6.0+sira*2.0;
  float eg=(es*1.6-0.35)*56.0+(sin(t*1.55+faz)*22.0+sin(t*2.7+faz*1.6)*8.0)*(0.6+es);
  o.x-=eg*pow(yuk,1.45)*ruzgar; o.y-=abs(eg)*yuk*yuk*0.20*ruzgar;
  if(o.y<1.0) return half4(0.0);
  float ox=clamp(1600.0-abs(mod(o.x,3200.0)-1600.0),1.0,1599.0);   // çok kayınca kenarda aynalanarak sürer
  return on.eval(float2(ox,min(o.y,438.0)+sira*440.0));
}

float yildizlar(float2 p, float boy, float esik, float parlama){
  float2 g=p/boy; float2 id=floor(g); float h=hash(id+7.0);
  if(h<esik) return 0.0;
  float2 m=0.2+0.6*float2(hash(id+3.1),hash(id+9.7));
  float2 d=(g-id-m)*boy;
  float r=length(d);
  float nefes=0.62+0.38*sin(t*(0.5+1.6*hash(id+1.3))+h*400.0);
  float buyuk=smoothstep(0.988,1.0,h);
  float c=exp(-r*r*(2.4-1.5*buyuk));
  // en parlak birkaç yıldızda ince dört kollu ışıltı
  float kol=buyuk*(exp(-abs(d.x)*2.2)*exp(-abs(d.y)*0.42)+exp(-abs(d.y)*2.2)*exp(-abs(d.x)*0.42))*0.6*nefes;
  return (c*(0.35+0.65*hash(id+5.5))+kol)*nefes*parlama;
}

// Rüzgârla hafif yatık yağmur çizgileri. s: damla aralığı, hiz: düşüş hızı, yog: yoğunluk
float damla(float2 p,float s,float hiz,float yog){
  float2 u=float2((p.x+p.y*(0.10+0.07*ruzgar))/s,p.y/(s*7.0));
  float kol=floor(u.x);
  u.y-=t*hiz*(0.85+0.3*hash(float2(kol,s)))+hash(float2(kol,s+3.0))*9.0;
  float2 id=float2(kol,floor(u.y)); float2 f=fract(u);
  if(hash(id+s)>yog) return 0.0;
  float d=(f.x-0.15-0.7*hash(id+7.0))*s;
  return exp(-d*d*2.6)*smoothstep(0.12,0.52,f.y)*(1.0-smoothstep(0.52,0.58,f.y));
}
// Salınarak süzülen kar taneleri
float tane(float2 p,float s,float hiz,float r,float yog){
  float2 u=p/s; u.x+=t*hiz*0.22*ruzgar+sin(t*0.5+p.y*0.012+s)*0.22; u.y-=t*hiz;
  float2 id=floor(u), f=fract(u);
  if(hash(id+s)>yog) return 0.0;
  float2 m=0.5+0.26*float2(sin(t*0.9+hash(id+1.0)*6.3),hash(id+4.0)*2.0-1.0);
  float d=length(f-m)*s/r;
  return exp(-d*d*1.3)*(0.6+0.4*hash(id+9.0));
}

// şerefedeki tek kandil: d ışığın büyüklüğüne bölünmüş uzaklık
float3 kandilIsigi(float2 d,float fi,float karanlik){
  float r=length(d); if(r>42.0||kandil<0.003) return float3(0.0);
  float yan=smoothstep(fi*0.62+0.4,fi*0.62+0.95,ezan)*kandil*(0.92+0.08*sin(t*2.3+fi*1.9));
  float parla=exp(-pow((ezan-fi*0.62-0.95)*1.6,2.0));      // tutuşurken bir an daha parlak
  return (float3(1.0,0.95,0.80)*exp(-r*r*0.75)*1.1+float3(1.0,0.66,0.28)*(exp(-r*0.42)*0.30+exp(-r*0.12)*(0.05+0.05*karanlik)))*yan*(1.0+parla*1.2);
}
half4 main(float2 p){
  float gen=res.x;
  float kap=hava.x; float acik=1.0-kap;
  float alc=alcak*(1.0-0.88*kap);        // bulut kapatınca ufuk kızıllığı söner
  float2 q0=(p-kaydir)/olcek;           // manzara dokusu koordinatı
  float2 kayma=par*gen*0.030;           // telefon eğilince en öndeki çayırın kayacağı yol

  // ---- derinlik: yakın yerler çok, uzak tepeler az kayar. Yakınlık haritası birkaç adımda izlenir
  // Manzaranın hiç uzanamayacağı gök pikselleri bu bölümün tamamını atlar
  float2 q=q0; float3 h=float3(0.0); float yakin=0.0, es=0.0; float2 hv=float2(0.0); half4 man=half4(0.0); float su=0.0, dal1=0.0, dal2=0.0;
  float2 pg=p+kayma*0.22;               // gök cisimleri hafifçe ters yönde kalır
  if(p.y>kaydir.y-abs(kayma.y)-24.0*olcek){
  for(int i=0;i<3;i++) q=q0-kayma*harita.eval(clamp(q,float2(1.0),float2(${s(a.g - 2)},${s(a.y - 2)}))*0.5).b/olcek;

  // ---- rüzgâr: çayırda gezinen yumuşak esintiler, her bitki kendi ritminde yaylanır
  h=harita.eval(clamp(q,float2(1.0),float2(${s(a.g - 2)},${s(a.y - 2)}))*0.5).rgb;
  yakin=h.b;
  es=esinti(q);
  float faz=gurultu(q*0.0055+4.0)*7.0;
  float yay=sin(t*1.75+faz)*0.62+sin(t*2.9+faz*1.7)*0.26;
  float titre=sin(t*4.6+gurultu(q*0.045)*9.0);
  float egil=(es*1.6-0.35)*(9.0+12.0*yakin)+yay*(5.0+8.0*yakin)*(0.55+es)+titre*1.6*(0.3+es);
  ${a.su ? `float3 hu=ortu.eval(clamp(q,float2(1.0),float2(${s(a.g - 2)},${s(a.y - 2)}))*0.5).rgb; hv=hu.rg; su=hu.b;`
    : `if(hava.z+hava.w>0.01) hv=ortu.eval(clamp(q,float2(1.0),float2(${s(a.g - 2)},${s(a.y - 2)}))*0.5).rg;`}
  float2 sal=float2(egil,abs(egil)*0.16+titre*0.5*es)*h.r*ruzgar;
  ${a.su ? `if(su>0.01){                            // su: yakında iri, uzakta sık dalgacıklar; akan suda desen akıntıyla gider
    float u=${a.su.akis[1] ? '0.7' : `0.30+0.90*clamp((q.y-${s(a.su.ust)})/${s(a.su.boy)},0.0,1.0)`};
    // uzaklaştıkça sıklaşan yatay desen: yatay ölçek sabit kalır ki dalgalar çaprazlamasın
    float2 w=${a.su.akis[1] ? `(q-float2(${s(a.su.akis[0])},${s(a.su.akis[1])})*t)*0.058` : `float2(q.x*0.019,log(u)*${s(Math.round(a.su.boy * 0.05))})`};
    dal1=gurultu(w+float2(t*0.30,-t*0.42)); dal2=gurultu(w*2.07+float2(-t*0.46,t*0.55)+11.0);
    sal-=float2(dal1+dal2-1.0,(dal2-dal1)*0.45)*${s(a.su.dalga)}*u*su*(0.75+0.25*ruzgar);
  }` : ''}
  float2 qs=clamp(q-sal,float2(1.0),float2(${s(a.g - 1.5)},${s(a.y - 1.5)}));
  if(q.y>=1.0){
    if(karisim<0.995) man=dokuA.eval(qs);
    if(karisim>0.005) man=mix(man,dokuB.eval(qs),karisim<0.995 ? karisim : 1.0);
  }
  }

  float3 col=float3(0.0);
  if(man.a<0.995){
    // ---- gökyüzü
    float y=clamp(p.y/ufukY,0.0,1.0);
    col=mix(ust,orta,smoothstep(0.0,0.5,y));
    col=mix(col,alt,smoothstep(0.38,0.8,y));
    col=mix(col,ufuk,smoothstep(0.7,1.0,y));
    col+=(gurultu(p*0.012+float2(t*0.004,0.0))-0.5)*0.025;

    float2 dg=(pg-gunes)/gen;
    float rg=length(dg);
    if(kap>0.01){                          // kapalı gök: renkler grileşir, üstünde ağır bulut kümeleri gezer
      float l=dot(col,float3(0.30,0.55,0.15));
      col=mix(col,mix(float3(l),col,0.22)*float3(0.94,0.98,1.05)*(0.90-0.14*hava.y),kap);
      float2 bu=float2(p.x/gen*2.6+t*0.012,y*5.5)+float2(31.0,57.0);
      float n=fbm(bu+float2(0.0,t*0.006))*0.65+fbm(bu*2.1+float2(t*0.010,9.0))*0.35;
      float koy=smoothstep(0.22,0.70,n);
      float3 acr=mix(bIsik,float3(dot(bIsik,float3(0.333))),0.75), kor=mix(bGolge,float3(dot(bGolge,float3(0.333))),0.70);
      col=mix(col,mix(acr*0.96,kor*(0.94-0.16*hava.y),koy),kap*(0.72-0.25*y)*(1.0-0.25*gece));
      // uzak şimşek: bulutun içinden yumuşak bir aydınlanma, göz yakmaz
      float sk=floor(t/11.0), st=fract(t/11.0)*11.0;
      float sim=havaEk.x*smoothstep(0.0,0.18,st)*exp(-st*2.6)*step(0.35,hash(float2(sk,8.0)));
      float2 sy=float2((0.15+0.7*hash(float2(sk,3.0)))*gen,ufukY*0.55);
      col+=float3(0.62,0.68,0.90)*sim*exp(-length(p-sy)/gen*2.4)*(0.35+0.4*n);
    }
    float gunVar=smoothstep(0.35,-0.05,(gunes.y-ufukY)/gen)*(1.0-0.96*kap);   // ufkun altına indikçe söner
    col+=gRenk*(exp(-rg*rg*9.0)*(0.06+0.20*alc)+exp(-rg*6.0)*0.20)*gunVar*(1.0-col*0.55);
    // ufka yakınken ışık yatay yayılır
    col=mix(col,ufuk*1.04+0.02,alc*exp(-dg.x*dg.x*2.6-dg.y*dg.y*26.0)*0.55);

    float2 da=(pg-ay)/gen;
    float ra=length(da);
    float ayUst=smoothstep(0.04,-0.05,(ay.y-ufukY)/gen)*(1.0-0.94*kap);

    if(gece>0.01&&kap<0.98){
      float ufukSonum=smoothstep(1.0,0.55,y);
      float2 ps=pg+float2(t*0.10,0.0);   // gök kubbe belli belirsiz döner
      float yl=yildizlar(ps,17.0,0.80,0.55)+yildizlar(ps+53.0,31.0,0.72,0.9)+yildizlar(ps+211.0,74.0,0.70,1.0);
      // samanyolu
      float b=(p.x*0.62+p.y*0.5)/gen-0.62;
      float smy=exp(-b*b*15.0)*smoothstep(0.22,0.85,fbm(p*0.011+3.0));
      float ayYakin=smoothstep(0.06,0.22,ra)*ayUst+(1.0-ayUst);
      col+=(float3(0.86,0.92,1.0)*yl*ayYakin+float3(0.30,0.36,0.58)*smy*0.40)*gece*ufukSonum*acik*acik;
      // ara sıra kayan yıldız
      float ks=floor(t/19.0); float kt=fract(t/19.0)*19.0;
      if(kt<1.1){
        float2 bas=float2(0.15+0.6*hash(float2(ks,2.0)),0.06+0.22*hash(float2(ks,5.0)))*float2(gen,ufukY);
        float2 yon=normalize(float2(1.0,0.42));
        float2 k=p-bas-yon*kt*gen*0.42;
        float boyu=dot(k,-yon); float en=length(k+yon*boyu);
        float iz=step(0.0,boyu)*exp(-boyu*0.045)*exp(-en*en*1.6);
        col+=iz*gece*acik*sin(min(kt/1.1,1.0)*3.1416)*0.9;
      }
    }

    // ---- ay: gerçek evresiyle
    float R=0.052;
    if(ra<0.6 && ayUst>0.0){
      float gor=ayUst*mix(0.35,1.0,gece);
      float dolu=0.5-0.5*cos(ayEvre*6.28318);
      col+=float3(0.62,0.74,1.0)*(exp(-ra*9.0)*0.20+exp(-ra*26.0)*0.22)*(0.35+0.65*dolu)*gor*(0.25+0.75*gece);
      float e=0.42;
      float2 l=float2(cos(e)*da.x-sin(e)*da.y, sin(e)*da.x+cos(e)*da.y)/R;
      float r2=length(l);
      if(r2<1.08){
        float kenar=smoothstep(1.0+0.9/(R*gen),1.0-0.9/(R*gen),r2);
        float yy=sqrt(max(0.0,1.0-l.y*l.y));
        float c=cos(ayEvre*6.28318);
        float s=ayEvre<0.5 ? l.x-c*yy : -l.x-c*yy;
        float aydin=smoothstep(-0.05,0.13,s);
        float krater=gurultu(l*2.3+11.0)*0.6+gurultu(l*5.1+4.0)*0.4;
        float3 yuz=float3(1.0,0.975,0.90)*(0.80+0.24*krater)*(1.0-0.16*r2*r2);
        float3 karanlik=mix(col,float3(0.20,0.27,0.42),0.35*gece);   // dünya ışığı
        col=mix(col,mix(karanlik,yuz,aydin),kenar*gor);
      }
    }

    // ---- güneş
    float gR=0.062+0.012*alc;
    float kursu=smoothstep(gR,gR*0.86,rg);
    col=mix(col,mix(gRenk,float3(1.0,0.995,0.94),0.55),kursu*gunVar);
    col+=gRenk*exp(-max(rg-gR,0.0)*24.0)*0.28*gunVar;

    // ---- bulutlar: iki katman, iki hız
    float bk=0.5+gen/2600.0;            // geniş ekranda bulutlar da büyür
    float isilti=exp(-rg*3.6)*gunVar;
    float ayIsilti=exp(-ra*7.0)*ayUst*gece;
    float2 pu=p+kayma*0.14; float2 pb=p+kayma*0.04;   // uzak ve yakın bulutlar ayrı hızda kayar
    float2 uz=float2(pu.x/bk*0.95+t*1.25, 250.0-(ufukY*1.0-pu.y)/bk*0.95);
    if(uz.y>1.0 && uz.y<255.0){
      uz.x+=sin(t*0.07+uz.y*0.03)*1.5;
      float2 c=bulutUzak.eval(uz).rg;
      float3 cr=mix(bGolge,bIsik,c.r); cr=mix(cr,ufuk,0.28);
      cr+=gRenk*isilti*0.22+float3(0.35,0.42,0.6)*ayIsilti*0.3;
      col=mix(col,cr,c.g*(0.86-0.40*gece)*bulut.x*havaEk.y*(1.0-0.6*kap));
    }
    float2 yk=float2(pb.x/bk*1.28+t*3.0+300.0, (pb.y-ufukY*0.10)/(ufukY*0.80)*640.0);
    float oran=(640.0/(ufukY*0.80))/(1.28/bk);           // en-boy oranını koru
    yk.y=320.0+(yk.y-320.0)/oran;
    if(yk.y>1.0 && yk.y<639.0){
      yk+=float2(sin(t*0.09+yk.y*0.018),cos(t*0.08+yk.x*0.013))*2.2;   // kıyılar yavaşça nefes alır
      float2 c=bulutYakin.eval(yk).rg;
      float3 cr=mix(bGolge,bIsik,c.r);
      float ince=c.g*(1.0-c.g)*4.0;
      cr+=gRenk*isilti*(0.20+0.5*ince)+float3(0.45,0.53,0.72)*ayIsilti*(0.25+0.6*ince);
      col=mix(col,cr,c.g*(0.94-0.56*gece)*bulut.y*havaEk.y*(1.0-0.72*kap)*smoothstep(1.0,50.0,yk.y));   // şeridin üst kenarı belli olmasın
    }

    // ---- alçak güneşte ışık huzmeleri
    if(alc>0.02){
      float2 yon=dg/max(rg,0.001);      // açı yerine yön: atan'ın ±180° kırılması gökte çizgi bırakıyordu
      float hz=gurultu(yon*7.0+float2(t*0.035,20.0))*gurultu(yon*17.0+float2(40.0,60.0-t*0.05));
      col+=gRenk*hz*alc*0.30*exp(-rg*2.3)*smoothstep(0.05,0.2,rg)*gunVar;
    }
  }

  // ---- manzara
  if(man.a>0.001){
    float3 m=man.rgb/max(man.a,0.001);
    float gunduz=1.0-gece;
    ${a.ton ? 'm=clamp(float3(dot(ton0,m),dot(ton1,m),dot(ton2,m)),0.0,1.0);' : ''}
    // çayırda süzülen bulut gölgeleri
    float gl=gurultu(float2(q.x*0.0021+t*0.018,q.y*0.0048+t*0.004));
    m*=1.0-0.20*smoothstep(0.5,0.78,gl)*gunduz*acik*smoothstep(${s(a.golge[0])},${s(a.golge[1])},q.y);
    // eğilen çimen ışığı biraz daha fazla yansıtır
    ${a.cayir ? `float cim=smoothstep(${s(a.cayir[0])},${s(a.cayir[1])},q.y)*(1.0-h.r*0.4);` : 'float cim=h.r*0.8;'}
    m*=1.0+0.15*(es-0.4)*cim*ruzgar*(0.35+0.65*gunduz);
    if(kap>0.01){                          // kapalı havada ışık yumuşar, renkler dinlenir
      float l=dot(m,float3(0.30,0.55,0.15));
      m=mix(m,mix(float3(l),m,0.62)*float3(0.90,0.94,0.99)*(0.92-0.10*hava.y),kap);
    }
    if(hava.z>0.01){                       // kar örtüsü: düz yerlerde dolgun, duvar ve gövdelerde ince
      float l=dot(m,float3(0.30,0.55,0.15));
      float ort=smoothstep(0.10,0.72,hv.r*(0.86+0.28*gurultu(q*0.03)));
      float3 kr=mix(mix(float3(0.93,0.95,1.0),ufuk,0.16+0.22*alc),float3(0.30,0.38,0.58),gece*0.82)*(0.72+0.45*min(l*(1.0+1.2*gece),0.75));
      m=mix(m,kr,smoothstep(0.0,0.6,hava.z)*ort*0.86);
    }
    // güneşe ve aya dönük taraf
    float gx=abs(p.x-gunes.x)/gen;
    m+=gRenk*alc*0.16*exp(-gx*2.2)*(1.0-yakin*0.75);
    float axx=abs(p.x-ay.x)/gen;
    m+=float3(0.10,0.14,0.22)*gece*0.35*exp(-axx*2.0)*smoothstep(0.04,-0.1,(ay.y-ufukY)/gen);
    ${a.su ? `if(su>0.01){                          // su göğün rengini alır; güneşin ve ayın altında dalga sırtları parlar
      float l=dot(m,float3(0.30,0.55,0.15));
      m=mix(m,mix(mix(orta,ufuk,0.35),ust,0.35)*(0.42+0.95*l),su*${s(a.su.gok)});
      float sirt=smoothstep(0.50,0.82,dal1*0.55+dal2*0.45+0.10*(l-0.5));
      float gs=exp(-pow((p.x-gunes.x)/gen,2.0)*16.0)*smoothstep(0.10,-0.10,(gunes.y-ufukY)/gen)*acik;
      float as=exp(-pow((p.x-ay.x)/gen,2.0)*26.0)*smoothstep(0.02,-0.08,(ay.y-ufukY)/gen)*gece*acik;
      m+=(gRenk*gs*(0.15+0.60*alc)*gunduz+float3(0.55,0.64,0.80)*as*0.65+mix(ufuk,float3(1.0),0.4)*0.10*(1.0-0.7*gece))*sirt*su*${s(a.su.parilti)};
    }` : ''}
    ${a.pus ? `// vadide asılı ince pus
    float ps=gurultu(float2(q.x*0.004-t*0.02,q.y*0.016))*0.6+gurultu(float2(q.x*0.009+t*0.015,q.y*0.03))*0.4;
    float vadi=exp(-pow((q.y-${s(a.pus[0])})/${s(a.pus[1])},2.0));
    m=mix(m,mix(ufuk,alt,0.4),vadi*smoothstep(0.34,0.85,ps)*(0.10+0.24*alc+0.10*gece)*${s(a.pus[2])});` : ''}
    // pencere ve kandil ışığı
    float alev=0.90+0.10*sin(t*2.1+floor(q.x*0.03)*1.7)*sin(t*1.3+floor(q.y*0.05));
${a.ton ? `// zayıf ışık yüzeyin kendi rengini açar (siyah siyah kalır), kuvvetli ışık kaynağın kendisidir
    float kn=kandil*0.75;
    // lambalar alacakaranlıkta yanar; duvarları aydınlatan zayıf ışık ancak hava karardıkça belli olur
    float isi=h.g*max(1.0-pow(1.0-gece,4.0),kn)*alev;
    m+=mix(m*float3(8.0,4.1,1.1)*gece,float3(0.95,0.63,0.25),smoothstep(0.30,0.80,h.g))*isi;`
    : 'm+=float3(1.0,0.66,0.26)*h.g*max(gece,kandil*0.75)*0.55*alev;'}
    // bacalardan tüten ince duman
    ${a.duman.map(([x, y, b]) => { const k = b / 170; return `{
    float2 dm=float2(q.x-${s(x)},${s(y)}-q.y)/${s(k)};
    if(dm.y>0.0&&dm.y<170.0&&abs(dm.x-30.0)<90.0){
      float yk=dm.y/170.0;
      float ek=dm.x-dm.y*0.20-(gurultu(float2(dm.y*0.022-t*0.35,5.0+${s(x)}))-0.5)*44.0*yk;
      float dn=exp(-pow(ek/(3.0+17.0*yk),2.0))*(1.0-yk)*smoothstep(0.0,0.06,yk)*(0.5+0.7*gurultu(float2(dm.x*0.05,dm.y*0.04-t*0.8)));
      m=mix(m,mix(ufuk,float3(0.93),0.5*gunduz),dn*(0.30+0.30*alc)*(1.0-0.45*gece));
    }}`; }).join('\n    ')}
    col=mix(col,m,man.a);
  }

  // ---- sis ve yağış pusu: uzaklaştıkça yoğunlaşır, vadide ağır ağır kayar
  float pus=max(hava.w,0.22*hava.z);
  if(pus>0.01){
    float uzk=man.a>0.5 ? 1.0-smoothstep(0.05,0.95,hv.g) : smoothstep(0.25,1.0,p.y/ufukY);
    float dal=gurultu(float2(p.x/gen*3.0-t*0.03,p.y/gen*7.0))*0.6+gurultu(float2(p.x/gen*7.0+t*0.02,p.y/gen*15.0))*0.4;
    float l=dot(ufuk,float3(0.333));
    float3 sr=mix(mix(ufuk,float3(l),0.6),float3(0.88,0.90,0.93),0.35*(1.0-gece))*(1.0-0.35*gece);
    col=mix(col,sr,clamp(pus*(0.12+0.95*uzk)*(0.72+0.5*dal),0.0,0.90));
  }

  // ---- ezan vakti: şerefede sırayla yanan kandiller ve camiden yayılan ışık halesi
  if(kandil>0.003){
    float b=gen/390.0; float2 c=p-cami-kayma*${s(a.ton ? 0.30 : 0.36)};
${a.kandil.map(({ boy, yer }) => { const [x0, y0] = yer[0], [x1, y1] = yer[6], X = (x0 + x1) / 2, Y = (y0 + y1) / 2; return `    if(abs(c.x-(${s(X)})*olcek)<${s((x1 - x0) / 2)}*olcek+40.0*b&&abs(c.y-(${s(Y)})*olcek)<20.0*olcek+40.0*b){
${yer.map(([x, y], i) => `      col+=kandilIsigi((c-float2(${s(x)},${s(y)})*olcek)/(b*${s(boy)}),${s(i)},gece);`).join('\n')}
    }`; }).join('\n')}
    if(ezan<16.0){
      float r=length(c)/gen;
      float guc=smoothstep(0.3,3.5,ezan)*(1.0-smoothstep(8.0,15.5,ezan));
      float w1=0.10+0.028*ezan, w2=0.10+0.028*max(ezan-3.5,0.0);
      float hale=exp(-pow((r-ezan*0.135)/w1,2.0))+0.7*exp(-pow((r-max(ezan-3.5,0.0)*0.135)/w2,2.0))*smoothstep(3.5,5.0,ezan)+0.9*exp(-r*4.2);
      col+=float3(1.0,0.86,0.58)*hale*guc*(0.26-0.04*gece)*(1.1-col);
    }
    // ilk dalgadan sonra camide soluk alır gibi süren ışık
    if(ezan>8.0&&ezan<${s(EZAN_SURESI)}){
      float r=length(c)/gen;
      float guc=smoothstep(8.0,16.0,ezan)*(1.0-smoothstep(${s(EZAN_SURESI - 12)},${s(EZAN_SURESI)},ezan))*(0.75+0.25*sin(t*0.9));
      col+=float3(1.0,0.86,0.58)*exp(-r*4.2)*guc*(0.20-0.03*gece)*(1.1-col);
    }
  }

  ${a.onBitki ? `  // ---- en öndeki çim ve çiçekler; eğince çayırdan da çok kayar
  if(p.y>res.y-min(res.x*1.08/1600.0,0.5)*470.0){
    for(int i=0;i<2;i++){
      float fi=float(i);
      half4 b=onSira(p,kayma*float2(1.0,0.5)*(1.25+0.6*fi),fi);
      float3 r=b.rgb*onRenk*(1.0+0.16*(es-0.4)*ruzgar)*(1.0-0.18*kap);
      r=mix(r,float3(dot(r,float3(0.333)))*0.9+float3(0.50,0.53,0.58)*b.a*(1.0-0.75*gece),0.80*smoothstep(0.0,0.6,hava.z));
      r+=gRenk*alc*0.10*b.a*exp(-abs(p.x-gunes.x)/gen*2.2);
      col=col*(1.0-b.a)+r;
    }
  }` : ''}

  float yagis=max(hava.y,hava.z);
  ${a.bocek ? `  // ---- havada uçuşanlar: gündüz polen, gece ateş böcekleri
  if(p.y>ufukY*0.98&&yagis<0.5){
    float bc=gen/5.2; float2 g=p/bc; float2 id=floor(g);
    for(int i=0;i<2;i++){
      float fi=float(i); float2 c=id+fi*19.0; float hh=hash(c+2.0);
      if(hh>0.38){
        float2 m=0.5+0.34*float2(sin(t*(0.16+0.2*hh)+hh*40.0+fi),cos(t*(0.21+0.17*hh)+hh*71.0));
        float d=length((g-id-m)*bc);
        float yan=pow(0.5+0.5*sin(t*(0.9+hh)+hh*90.0),3.0);
        float bocek=(exp(-d*d*0.55)+exp(-d*0.42)*0.34)*yan*gece;
        float polen=exp(-d*d*1.1)*0.42*(1.0-gece);
        col+=(float3(1.0,0.90,0.42)*bocek+float3(1.0,0.97,0.84)*polen)*(1.0-2.0*yagis);
      }
    }
  }` : ''}

  // ---- yağmur: uzakta ince ve sık, yakında seyrek; toprağa değen damlalar küçük halkalar bırakır
  if(hava.y>0.01){
    float yo=0.25+0.60*hava.y;
    float d=damla(p,11.0,5.2,yo)*0.42+damla(p+31.0,19.0,4.2,yo*0.85)*0.62+damla(p+77.0,37.0,3.1,yo*0.55)*0.80;
    col=mix(col,mix(float3(0.86,0.91,0.97),float3(0.46,0.56,0.74),gece),clamp(d*0.46,0.0,0.6)*smoothstep(0.0,0.25,hava.y));
    if(q.y>${s(a.yer)}){
      float2 c=p/float2(27.0,17.0); float2 id=floor(c); float hz=t*1.5+hash(id)*7.0; float2 k=id+floor(hz)*3.1;
      if(hash(k)<0.30+0.55*hava.y){
        float a=fract(hz); float r=length((fract(c)-0.3-0.4*float2(hash(k+2.0),hash(k+5.0)))*float2(27.0,30.0));
        col+=float3(0.75,0.83,0.92)*exp(-pow((r-a*6.0)*1.5,2.0))*(1.0-a)*(1.0-a)*0.26*(1.0-0.5*gece);
      }
    }
  }
  // ---- kar: dört uzaklık
  if(hava.z>0.01){
    float yo=0.25+0.60*hava.z;
    float d=tane(p,17.0,1.5,0.9,yo)*0.45+tane(p+13.0,29.0,1.15,1.4,yo)*0.65+tane(p+41.0,47.0,0.95,2.1,yo)*0.85+tane(p+97.0,83.0,0.75,3.3,yo*0.7)*0.80;
    col=mix(col,mix(float3(1.0),float3(0.74,0.81,0.95),gece),clamp(d,0.0,0.92)*smoothstep(0.0,0.2,hava.z));
  }

  col+=(hash(p+fract(t))-0.5)/255.0;   // geçişlerde bantlaşmayı önler
  return half4(half3(clamp(col,0.0,1.0)),1.0);
}
`;
