import { createContext, useContext } from 'react';

export type Tema = {
  koyu: boolean;
  cam: string; camDuz: string; camOpak: string; camKenar: string; secili: string;
  yazi: string; soluk: string; vurgu: string; cizgi: string;
  ray: string; dolgu: string;
};
export const ACIK: Tema = {
  koyu: false,
  cam: 'rgba(252,248,240,0.42)', camDuz: 'rgba(252,248,240,0.62)', camOpak: 'rgba(252,248,240,0.94)', camKenar: 'rgba(255,255,255,0.62)',
  secili: 'rgba(255,255,255,0.66)', yazi: '#1d211f', soluk: 'rgba(29,33,31,0.86)', vurgu: '#96451c',
  cizgi: 'rgba(29,33,31,0.12)', ray: 'rgba(70,56,44,0.22)', dolgu: '#fff0c9',
};
export const OGLE: Tema = { ...ACIK, vurgu: '#1f5680' };
export const KOYU: Tema = {
  koyu: true,
  cam: 'rgba(17,30,58,0.42)', camDuz: 'rgba(17,30,58,0.58)', camOpak: 'rgba(17,29,54,0.95)', camKenar: 'rgba(190,212,255,0.20)',
  secili: 'rgba(190,212,255,0.17)', yazi: '#f3efe4', soluk: 'rgba(236,236,232,0.84)', vurgu: '#ffd795',
  cizgi: 'rgba(220,230,255,0.13)', ray: 'rgba(210,225,255,0.20)', dolgu: '#f7dfae',
};
/** Doğrudan manzaranın üstüne, kutusuz yazılan metinlerin rengi; vurgu rengi kullanıcı ayarıdır (gorunum.ts) */
export const USTYAZI = '#ffffff';
export const TemaBaglami = createContext<Tema>(ACIK);
export const useTema = () => useContext(TemaBaglami);

export const YAZI = {
  normal: 'Inter_400Regular', orta: 'Inter_500Medium', yari: 'Inter_600SemiBold', kalin: 'Inter_700Bold',
  baslik: 'CinzelDecorative_700Bold', arapca: 'Amiri_400Regular',
};
/** Tablet ve katlanır ekranlarda içerik bu genişlikte ortalanır */
export const EN_GENIS = 520;
