// Dinero con referencias reales de 2026, en euros y en bruto por jugador.
// Cambio usado: 1 USD = 0,87 € · 1 AUD = 0,60 € · 1 GBP = 1,16 €. Orden: derrota en 1.ª ronda → título.
const _x = (a, k) => a.map(v => Math.round(v * k / 10) * 10);
const US = .87, AU = .6, GB = 1.16;
const PREMIO = {
  m: {
    '15': _x([156, 258, 438, 753, 1272, 2160], US), '25': _x([299, 535, 905, 1550, 2701, 4612], US),
    '75': _x([1045, 1740, 3095, 5510, 9600, 17000], US), '125': _x([2255, 3895, 6800, 11705, 19700, 33650], US),
    '250': [6570, 10750, 18515, 31955, 54360, 93175], '500': [22770, 41590, 78950, 151150, 291450, 546400],
    '1000': [21285, 54110, 92470, 169375, 297550, 535585, 1007165],
    fin: _x([338000, 743000, 1148000, 2354000, 4766000], US)
  },
  w: { // 500 y 75 femeninos: estimación a partir de la bolsa total
    '15': _x([156, 258, 438, 753, 1272, 2160], US), '25': _x([299, 535, 905, 1550, 2701, 4612], US),
    '75': _x([577, 926, 1535, 2683, 4886, 9142], US), '125': _x([1200, 2000, 3450, 5300, 8400, 15500], US),
    '250': _x([2850, 4000, 6600, 12200, 22100, 37400], US), '500': _x([12300, 17600, 32100, 66700, 114000, 185500], US),
    '1000': [21285, 54110, 92470, 169375, 297550, 535585, 1007165],
    fin: _x([220000, 450000, 680000, 1500000, 3140000], US)
  },
  gs: {
    Melbourne: _x([150000, 225000, 327750, 480000, 750000, 1250000, 2150000, 4150000], AU),
    'París': [87000, 130000, 187000, 285000, 470000, 750000, 1400000, 2800000],
    Londres: _x([80000, 126000, 185000, 300000, 480000, 900000, 1800000, 3600000], GB),
    'Nueva York': _x([140000, 190000, 290000, 480000, 780000, 1450000, 2800000, 5500000], US)
  }
};
const PREVIA = { gs: { Melbourne: _x([40500, 57000, 83500], AU), 'París': [24000, 33000, 48000], Londres: _x([20000, 32000, 50000], GB), 'Nueva York': _x([32000, 48000, 66000], US) }, '1000': [6650, 12800], '500': [5500, 10000], '250': [1800, 3290], '125': [350, 600], '75': [180, 320] };
const premioDe = (s, l, i, n) => l === 'gs' ? PREMIO.gs[Object.keys(PREMIO.gs).find(k => (n || '').includes(k)) || 'París'][i] : PREMIO[s.sex][l][i];
const previaDe = (l, j, n) => l === 'gs' ? PREVIA.gs[Object.keys(PREVIA.gs).find(k => (n || '').includes(k)) || 'París'][j] : (PREVIA[l] || [0, 0])[j];
const IMP = .25; // impuestos y retenciones, aproximados
const neto = (s, b) => Math.round(b * (1 - IMP - (s.coach ? .1 : 0)));

// Vuelos: ida y vuelta en turista entre zonas (precios medios aproximados)
const ZP = 'EU SA MX SA SA SA SA EU EU EU NA OC EU EU EU EU EU EU AS AS SA NA AF ZA'.split(' ');
const ZC = {
  SA: 'Santa Cruz,Córdoba,Lima,Asunción,Tucumán,Río de Janeiro,Buenos Aires,Santiago', AF: 'Casablanca,Monastir,Sharm el-Sheij,Marrakech', MX: 'Cancún,Acapulco',
  NA: 'Phoenix,Winnipeg,Dallas,Houston,Newport,Washington,Winston-Salem,Miami,Canadá,Nueva York', OC: 'Canberra,Mildura,Auckland,Adelaida,Melbourne', AS: 'Bangkok,Nagoya,Bangalore,Hong Kong,Dubái,Chengdu,Shanghái,Tokio'
};
const zona = n => { for (const z in ZC) if (ZC[z].split(',').some(c => n.includes(c))) return z; return 'EU'; };
const VU = { EU: { EU: 190, AF: 240, NA: 620, MX: 780, SA: 930, AS: 820, OC: 1400, ZA: 850 }, SA: { SA: 380, MX: 560, NA: 720, AF: 1100, AS: 1500, OC: 1500, ZA: 1100 }, MX: { MX: 170, NA: 380, AF: 1000, AS: 1200, OC: 1600, ZA: 1400 }, NA: { NA: 340, AF: 900, AS: 1050, OC: 1450, ZA: 1300 }, AS: { AS: 390, AF: 850, OC: 750, ZA: 950 }, OC: { OC: 330, AF: 1500, ZA: 1350 }, AF: { AF: 180, ZA: 700 }, ZA: { ZA: 150 } };
const vuelo = (p, n) => { const a = ZP[p], b = zona(n); return (VU[a][b] || VU[b][a]) * rf(.85, 1.2); };
function coste(s, l, n, sem) { // vuelo, estancia y equipo que viaja
  const v = vuelo(s.pais, n), bus = s.rank <= 40 ? 3.2 : 1, itf = l === '15' || l === '25';
  const viajan = (s.coach && s.rank <= 300 ? 1 : 0) + (s.rank <= 110 ? s.team.fisio + s.team.prep : 0);
  const r = x => Math.round(x / 10) * 10, vu = r(v * bus), es = r((itf ? 470 : l === '75' || l === '125' ? 270 : 420) * sem * rf(.9, 1.15)), eq = r(viajan * (v + (itf ? 420 : 680) * sem));
  return { vu, es, eq, c: vu + es + eq };
}
const ingresoClub = s => s.out ? 0 : s.rank > 250 ? 1000 : s.rank > 110 ? 1200 : 0; // clases y liga por equipos
