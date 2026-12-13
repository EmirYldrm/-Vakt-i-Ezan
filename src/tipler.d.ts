// Yalnızca güncel manyetik model alınır; paketin ana girişi eski modelleri de uygulamaya katar
declare module 'geomagnetism/lib/model' {
  type Nokta = { decl: number; incl: number; f: number };
  export default class Model {
    constructor(veri: unknown);
    start_date: Date;
    end_date: Date;
    getTimedModel(an: Date): Model;
    point(enlemBoylam: [number, number]): Nokta;
  }
}
declare module 'geomagnetism/data/wmm-2025.json' {
  const veri: unknown;
  export default veri;
}
