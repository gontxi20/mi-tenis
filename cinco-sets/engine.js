// Motor del juego: estado, decisiones, partidos y ranking. Sin DOM.
const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), rf = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuf = a => a.map(v => [R(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const SK = ['saq', 'res', 'fon', 'fis', 'men'], RELK = ['fam', 'am', 'ch', 'st', 'pa', 'co'], SFK = ['clay', 'hard', 'grass', 'ind'];
const WGT = { clay: [.07, .22, .31, .27, .13], hard: [.24, .2, .25, .16, .15], grass: [.38, .2, .16, .1, .16], ind: [.34, .2, .22, .08, .16] };
const NAC = i => PAIS[i];
function nombre(sex, pais) { const p = PAIS[pais ?? ri(0, PAIS.length - 1)]; return pick(p[sex === 'm' ? 4 : 5].split(' ')) + ' ' + pick(p[6].split(/ (?!Wyk)/).flatMap(x => x === 'van' ? [] : [x])).replace(/^van$/, 'Botha'); }

const LV = { // puntos por ronda alcanzada, premios, rango de rivales
  '15': { m: 'M15', w: 'W15', r: 5, p: [0, 1, 2, 4, 8, 15], d: [100, 170, 300, 500, 900, 1800], o: [450, 1500] },
  '25': { m: 'M25', w: 'W35', r: 5, p: [0, 1, 4, 8, 16, 27], d: [200, 350, 600, 1100, 2000, 3600], o: [260, 950] },
  '75': { m: 'Challenger 75', w: 'W75', r: 5, p: [0, 7, 13, 24, 46, 75], d: [700, 1100, 1900, 3200, 5500, 9500], o: [125, 480] },
  '125': { m: 'Challenger 125', w: 'WTA 125', r: 5, p: [0, 9, 18, 37, 68, 125], d: [1300, 2200, 3800, 6500, 11000, 19000], o: [70, 270] },
  '250': { m: 'ATP 250', w: 'WTA 250', r: 5, p: [0, 25, 50, 100, 165, 250], d: [6500, 10500, 18000, 31000, 53000, 95000], o: [14, 140] },
  '500': { m: 'ATP 500', w: 'WTA 500', r: 5, p: [0, 50, 100, 200, 330, 500], d: [13000, 24000, 45000, 90000, 170000, 330000], o: [4, 85] },
  '1000': { m: 'Masters 1000', w: 'WTA 1000', r: 6, p: [10, 50, 100, 200, 400, 650, 1000], d: [22000, 35000, 60000, 110000, 200000, 350000, 650000], o: [1, 80] },
  'gs': { m: 'Grand Slam', w: 'Grand Slam', r: 7, p: [10, 50, 100, 200, 400, 800, 1300, 2000], d: [75000, 110000, 160000, 250000, 430000, 800000, 1500000, 2800000], o: [1, 115] },
  'fin': { m: 'Torneo de Maestros', w: 'Torneo de Maestras', r: 4, p: [0, 200, 400, 800, 1500], d: [300000, 600000, 900000, 1900000, 4000000], o: [1, 9] }
};
const LVO = ['15', '25', '75', '125', '250', '500', '1000', 'gs', 'fin'];
const lvn = (s, l) => LV[l][s.sex === 'm' ? 'm' : 'w'];
const RONDA = (l, i) => { const f = LV[l].r - i; return f === 1 ? 'Final' : f === 2 ? 'Semifinal' : f === 3 ? 'Cuartos' : f === 4 && LV[l].r > 4 ? (LV[l].r > 5 ? 'Octavos' : 'Octavos') : `${i + 1}.ª ronda`; };
const RT = [[0, 2100], [1, 1750], [4, 1380], [12, 1020], [30, 740], [60, 540], [110, 390], [180, 285], [280, 205], [420, 145], [600, 101], [900, 62], [1300, 37], [2000, 21], [3000, 12], [4000, 8], [5200, 5], [6300, 3], [7400, 2], [8600, 1]];
function rankDe(s, v) {
  if (v > 2000) v = 2000 + (v - 2000) * (8600 - 2000) / (s.n1 - 2000);
  for (let i = RT.length - 1; i >= 0; i--) if (v >= RT[i][0]) {
    if (i === RT.length - 1) return 1;
    const [a, x] = RT[i], [b, y] = RT[i + 1], t = (v - a) / (b - a);
    return Math.max(1, Math.round(Math.exp(Math.log(x) * (1 - t) + Math.log(y) * t)));
  }
}
const puntos = s => s.pts.reduce((a, p) => a + (p[1] > s.t - 12 ? p[0] : 0), 0);
function reRank(s) {
  s.pts = s.pts.filter(p => p[1] > s.t - 12);
  s.rank = rankDe(s, puntos(s));
  if (s.rank < s.best) { s.best = s.rank; s.bestAge = s.age; }
}
const nivelDe = r => 95.5 - 6.15 * Math.log(r);
function fuerza(s, surf) {
  const w = WGT[surf], b = SK.reduce((a, k, i) => a + s.sk[k] * w[i], 0);
  let v = b + s.sf[surf] * .45 + s.form * .75 + clamp((s.mo - 60) * .13, -6.5, 3.5) - Math.max(0, 55 - s.en) * .17 - Math.max(0, s.load - 60) * .08;
  if (s.coach) v += s.coach.q * .35 + (s.rel.co - 50) * .015;
  if (s.pa && s.rel.pa > 60) v += .9;
  if (s.f.amEquipo) v += .7;
  return v;
}

function nuevo(o) {
  const s = {
    v: 1, id: Date.now().toString(36), name: o.name, sex: o.sex, pais: o.pais, age: o.age, debut: o.age, rom: o.rom, ritmo: o.ritmo, look: o.look, estilo: o.estilo,
    season: 1, m: -1, t: -1, rank: 2100, best: 2100, bestAge: o.age, prev: 2100, n1: ri(7600, 9600), dec: 0,
    sk: {}, sf: { clay: 0, hard: 0, grass: 0, ind: 0 }, pot: rf(51, 85), form: 0, mo: 66, en: 85, load: 8, $: 0, fame: 0, rep: 50, spon: 0,
    rel: { fam: 60, am: 55, ch: 0, st: 0, pa: 0, co: 50 }, coach: null, team: { fisio: 0, prep: 0, psico: 0 }, pa: null, ex: null, foc: null, inv: [],
    f: {}, cnt: {}, seen: {}, sch: [], pts: [], out: 0, q: [], cur: null, T: null, tit: [], hist: [], diario: [], w: 0, l: 0, w1: 0, l1: 0, earn: 0, n1w: 0, h2h: {}, fin: 0
  };
  const base = 45.5 + (o.age - 16) * .75;
  SK.forEach(k => s.sk[k] = base + rf(-2, 2));
  s.sk.men += (o.age - 16) * .4;
  s.sf[PAIS[o.pais][2]] += 3; s.sf[o.surf] += 4;
  SFK.filter(k => k !== o.surf).forEach(k => s.sf[k] -= 1);
  s.$ = (o.age - 16) * 900;
  const es = { saque: 'saq', fondo: 'fon', piernas: 'fis', resto: 'res', cabeza: 'men' }[o.estilo]; s.sk[es] += 3.5;
  ORIG.find(x => x[0] === o.orig)[3] && ef(s, ORIG.find(x => x[0] === o.orig)[3]);
  s.am = nombre(o.sex, o.pais).split(' '); if (s.am.join(' ') === o.name) s.am[0] = o.sex === 'm' ? 'Nico' : 'Nina'; s.am = s.am.join(' ');
  s.ch = o.sex === 'm' ? pick(['Dario Krantz', 'Viktor Sallow', 'Bruno Mazzari']) : pick(['Darya Krantz', 'Vika Sallow', 'Bruna Mazzari']);
  s.st = o.sex === 'm' ? pick(['Aurel Lindqvist', 'Elias Thornvald', 'Mateus Avelar']) : pick(['Astrid Lindqvist', 'Elin Thornvald', 'Marina Avelar']);
  s.elite = Array.from({ length: 14 }, () => { const p = ri(0, PAIS.length - 1); return [nombre(o.sex, p), p, pick(Object.keys(STY))]; });
  s.q = ['pre1', 'coach', 'tramo'];
  return s;
}

/* ── texto ── */
const corto = n => n ? n.split(' ')[0] : '';
function fmt(s, t, x) {
  const p = s.pa || s.cand, f = s.sex === 'm' ? 0 : 1, pf = p ? (p.sex === 'm' ? 0 : 1) : 0, cf = s.coach ? (s.coach.sex === 'm' ? 0 : 1) : 0;
  return t.replace(/%N/g, s.name).replace(/%F/g, corto(s.am)).replace(/%C/g, s.ch).replace(/%S/g, s.st).replace(/%P/g, p ? corto(p.n) : 'Alguien')
    .replace(/%K/g, s.coach ? corto(s.coach.n) : 'tu padre').replace(/%Y/g, PAIS[s.pais][1]).replace(/%M/g, PAIS[s.pais][3]).replace(/%O/g, x?.n || '').replace(/%E/g, x?.e || '')
    .replace(/\[([^\]|[]*)\|([^\]]*)\]/g, (_, a, b) => f ? b : a).replace(/\{([^}|]*)\|([^}]*)\}/g, (_, a, b) => pf ? b : a).replace(/~([^~|]*)\|([^~]*)~/g, (_, a, b) => cf ? b : a);
}
const diario = (s, t) => { s.diario.push([s.season, s.age, t]); if (s.diario.length > 60) s.diario.shift(); };

/* ── efectos ── */
function ef(s, e) {
  const g = (k, v) => typeof v === 'function' ? v(s) : v; let m0 = s.$;
  for (const k in e) {
    const v = g(k, e[k]);
    if (SK.includes(k)) s.sk[k] = clamp(s.sk[k] + v * (v > 0 ? clamp((s.pot + 3 - s.sk[k]) / 34, .02, 1) * .5 : 1), 20, 99);
    else if (SFK.includes(k)) s.sf[k] = clamp(s.sf[k] + v * .55, -6, 10);
    else if (RELK.includes(k)) { if (k !== 'pa' || s.pa) if (k !== 'co' || s.coach) s.rel[k] = clamp(s.rel[k] + v, 0, 100); }
    else if (k === 'en' || k === 'mo' || k === 'load' || k === 'rep' || k === 'fame') s[k] = clamp(s[k] + v, 0, 100);
    else if (k === 'form') s.form = clamp(s.form + v, -6, 6);
    else if (k === 'pot') s.pot = Math.min(96, s.pot + v);
    else if (k === '$') s.$ += Math.round(v);
    else if (k === '$p') s.$ += Math.round(Math.max(0, s.$) * v);
    else if (k === 'spon') s.spon = v < 0 ? s.spon + v : Math.max(s.spon, v);
    else if (k === 'f') [].concat(v).forEach(x => x[0] === '-' ? delete s.f[x.slice(1)] : s.f[x] = 1);
    else if (k === 'cnt') s.cnt[v] = (s.cnt[v] || 0) + 1;
    else if (k === 'later') s.sch.push([s.t + v[1], v[0]]);
    else if (k === 'out') s.out = Math.max(s.out, v), s.why = 'lesion';
    else if (k === 'ban') s.out = Math.max(s.out, v), s.why = 'sancion';
    else if (k === 'outd') s.out = Math.max(0, s.out + v);
    else if (k === 'wc') s.f.wc = 1;
    else if (k === 'foc') s.foc = v;
    else if (k === 'inv') { const am = v[1] <= 1 ? Math.round(m0 * v[1]) : v[1]; s.inv.push([fmt(s, v[0]), am, am, v[2]]); }
    else if (k === 'meet') { s.pa = Object.assign({}, s.cand, { st: v, d: s.t }); s.rel.pa = 55; delete s.f.infiel; diario(s, v > 1 ? `Vuelve a tu vida ${s.pa.n}.` : fmt(s, `Conoces a ${s.pa.n}, ${s.pa.j}.`)); }
    else if (k === 'stage') { if (s.pa) { s.pa.st = v; diario(s, [, , `Empieza lo tuyo con ${corto(s.pa.n)}.`, `Te vas a vivir con ${corto(s.pa.n)}.`, `Te casas con ${corto(s.pa.n)}.`][v]); } }
    else if (k === 'brk') { if (s.pa) { diario(s, `Se acaba lo tuyo con ${corto(s.pa.n)}.`); s.ex = { n: s.pa.n, sex: s.pa.sex, j: s.pa.j }; s.pa = null; s.rel.pa = 0; s.f.ex = 1; s.cnt.brk = (s.cnt.brk || 0) + 1; } }
    else if (k === 'coachOut') { diario(s, `Tu camino y el de ${s.coach?.n || 'tu equipo'} se separan.`); s.coach = null; }
    else if (k === 'coachRaise') { if (s.coach) s.coach.sal = Math.round(s.coach.sal * v / 10) * 10; }
  }
}

/* ── generación de decisiones ── */
const TIPOK = [
  ['tirano', 'Exige puntualidad militar. Dos de sus pupilos llegaron muy alto; otros tres dejaron el tenis.', 4, 1, { fis: 2, mo: -1.6 }],
  ['sabio', 'Habla poco, escucha mucho y siempre lleva un termo.', 3, .8, { men: 2, mo: .7 }],
  ['datos', 'Entiende el tenis como una hoja de cálculo. Duerme poco, sabe todo.', 3, .9, { res: 2 }],
  ['ex', 'Fue top 20. Lo cuenta. A menudo.', 4, 1.7, { fon: 1.6, fame: .4 }],
  ['barrio', 'Lleva toda la vida en un club pequeño. Te trata como a su familia.', 2, .45, { mo: 1.5 }],
  ['loco', 'Entrena con música, frontones y pelotas de ping-pong. Nadie sabe si es un genio.', 0, .7, { mo: .8, saq: 1.2 }]
];
function mkCoach(s) {
  const base = s.rank > 700 ? 550 : s.rank > 300 ? 1300 : s.rank > 110 ? 2800 : s.rank > 40 ? 4500 : s.rank > 12 ? 9000 : 16000;
  return shuf(TIPOK).slice(0, 3).map(k => { const sex = R() < .65 ? 'm' : 'w', q = (k[2] || ri(1, 5)) + pick([-.7, 0, .7]); return { n: nombre(sex), sex, tipo: k[0], d: k[1], q: clamp(q, .8, 5), sal: Math.round(base * k[3] * rf(.8, 1.25) / 10) * 10 }; });
}
function mkGira(s) {
  const c = CAL[s.m], r = s.rank, o = [];
  const cut = { 15: 9999, 25: 1500, 75: 480, 125: 260, 250: 135, 500: 72, 1000: 78, gs: 104 }, qcut = { 75: 620, 125: 340, 250: 230, 500: 130, 1000: 130, gs: 240 };
  const add = (l, n, sf, warm, wild) => { const q = !wild && r > cut[l]; if (q && !(r <= (qcut[l] || 0))) return; if (o.some(x => x.n === n)) return; const k = coste(s, l, n, warm ? 2 : 1); o.push({ l, n, sf, q, wild, warm, c: k.c, k }); };
  const [l, n, sf] = c[1], w = c[2];
  if (s.f.wc) { add(l === 'gs' || l === '1000' ? l : '250', n, sf, null, 1); }
  add(l, n, sf, r <= 135 ? w : null);
  if (r <= 230) shuf(c[3]).slice(0, r <= 30 ? 2 : 1).forEach(a => add(a[0], a[1], a[2], r <= 100 ? ['250', '', a[2]] : null));
  const sfs = shuf(['clay', 'hard', 'ind', s.m > 4 && s.m < 8 ? 'grass' : 'clay', 'hard']);
  const hz = ZP[s.pais], ci = (f, cerca) => { const L = CIU[f].filter(c => zona(c) === hz); return cerca && L.length ? pick(L) : pick(CIU[f]); };
  const uniq = [...new Set(sfs)];
  if (r > 60 && r <= 340) { const f = uniq[0]; add('125', ci(f, R() < .5), f, ['75', '', f]); }
  if (r > 95 && r <= 620) { const f = uniq[1]; add('75', ci(f, R() < .5), f, [r > 300 ? '25' : '75', '', f]); }
  if (r > 280 && r <= 1500) { const f = uniq[2 % uniq.length]; add('25', ci(f, R() < .6), f, ['25', '', f]); }
  if (r > 420) { const u2 = uniq.slice().sort((a, b) => CIU[b].some(c => zona(c) === hz) - CIU[a].some(c => zona(c) === hz)); u2.slice(0, r > 620 ? 3 : 1).forEach((f, i) => add('15', ci(f, i < 2), f, ['15', '', f])); }
  let res = o.slice(0, 4);
  if (o.length > 4) res = o.slice(0, 2).concat(shuf(o.slice(2)).slice(0, 2));
  if (r > 420 && !res.some(x => x.l === '15')) res[res.length - 1] = o.find(x => x.l === '15') || res[res.length - 1];
  return res;
}
function mkOpp(s, T, i) {
  const L = LV[T.l], n = L.r, tq = i / (n - 1);
  const t = clamp(tq * .62 + R() * .42, 0, 1);
  let rk = Math.max(1, Math.round(Math.exp(Math.log(L.o[1]) * (1 - t) + Math.log(L.o[0]) * t)));
  if (rk === s.rank) rk++;
  let e = pick(Object.keys(STY)), nm, p = ri(0, PAIS.length - 1), sp = 0;
  if (rk <= 26 && R() < .85) { const x = s.elite[clamp(Math.floor(rk / 2 + rf(-1, 2)), 0, 13)]; nm = x[0]; p = x[1]; e = x[2]; } else nm = nombre(s.sex, p);
  const big = LVO.indexOf(T.l) > 4, u = i > 0 || R() < .5;
  if (s.f.chOn && !s.f.chCaido && u && !T.esp && R() < .11) { sp = 'ch'; nm = s.ch; e = 'veter'; rk = clamp(Math.round(s.rank * rf(.75, 1.25)), 5, 1500); }
  else if (s.t > 8 && !T.esp && !s.f.amEquipo && !s.f.amEstudia && !(s.seen.am4 != null) && s.rank > 60 && s.rel.am > 10 && R() < .05) { sp = 'am'; nm = s.am; e = 'muro'; rk = Math.round(clamp(s.rank * 1.3, 90, 1500)); }
  else if (big && !(s.seen.st3 != null) && !T.esp && i >= n - 3 && R() < .35) { sp = 'st'; nm = s.st; e = 'toro'; rk = ri(1, 3); }
  if (sp) T.esp = 1;
  return { n: nm, p, rk, e, sp };
}
const pWin = (s, T, op, d = 0) => 1 / (1 + Math.exp(-(fuerza(s, T.sf) + d - nivelDe(op.rk) - (T.bias || 0)) / (T.l === 'gs' && s.sex === 'm' ? 9.6 : 11)));
const APK = { ataque: 'fon', paciencia: 'fis', red: 'saq', variar: 'res', calma: 'men', fuego: 'men', largo: 'fis', saque: 'saq' };
function dEnf(s, T, op, a) {
  const av = SK.reduce((x, k) => x + s.sk[k], 0) / 5; let d = STY[op.e][1][a] * .95 + clamp((s.sk[APK[a]] - av) * .4, -3, 3);
  if (T.sf === 'grass') d += { red: 2.5, saque: 2.5, paciencia: -2, largo: -2 }[a] || 0;
  if (T.sf === 'clay') d += { red: -2, saque: -1.5, paciencia: 2, largo: 1.5 }[a] || 0;
  if (T.sf === 'ind') d += { saque: 2, ataque: 1, largo: -1 }[a] || 0;
  if (a === 'largo') d += (s.en - 55) * .07; if (a === 'fuego') d += (s.mo - 50) * .06 + rf(-3, 3); if (a === 'ataque') d += s.form * .5;
  if (op.sp === 'ch') d += { calma: 2, fuego: -1 }[a] || 0;
  return d + 1;
}

/* ── flujo ── */
function elegible(s, e, g) {
  if (e.g !== g) return 0; if (e.c && !e.c(s)) return 0;
  const u = s.seen[e.id]; if (u != null && (e.once || s.t - u < e.cd)) return 0;
  return e.w * (u != null ? .55 : 1.15);
}
function sorteoEv(s, g) {
  const L = Object.values(EV).map(e => [e, elegible(s, e, g)]).filter(x => x[1] > 0); if (!L.length) return null;
  let r = R() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((r -= x[1]) <= 0) return x[0].id; return L[0][0].id;
}
function abrirEv(s, id) {
  const e = EV[id]; s.seen[id] = s.t; s.cand = null;
  if (e.cand) {
    if (e.cand === 'ex') s.cand = Object.assign({}, s.ex);
    else { const sx = s.rom === 'a' ? pick(['m', 'w']) : s.rom; s.cand = { n: nombre(sx, R() < .5 ? s.pais : undefined), sex: sx, j: e.cand }; }
  }
  if (id === 'rorec') s.seen[id] = s.t;
  s.cur = { k: 'ev', id };
}
function sig(s) { // avanza hasta la siguiente pantalla con decisión
  for (let guard = 0; guard < 400; guard++) {
    if (s.fin) return s.cur = { k: 'fin' };
    const n = s.q.shift() || 'tramo';
    if (n === 'tramo') { nuevoTramo(s); continue; }
    if (n === 'life') {
      const due = s.sch.findIndex(x => x[0] <= s.t);
      if (due >= 0) { const [, id] = s.sch.splice(due, 1)[0]; if (id === 'investiga' && !s.f.fix) continue; if (id === 'peque1' && !s.pa) continue; return abrirEv(s, id); }
      if (s.pa && s.rel.pa < 14 && s.pa.st > 1) return abrirEv(s, 'rofin');
      const id = sorteoEv(s, 'life'); if (id) return abrirEv(s, id); continue;
    }
    if (n === 'rehab' || n === 'pre2' || n === 'les') { const id = sorteoEv(s, n) || (n === 'rehab' ? 'reh1' : null); if (id) return abrirEv(s, id); continue; }
    if (EV[n]) return abrirEv(s, n);
    if (n === 'prep') {
      const ok = PREP.filter(p => !p[4] || p[4](s)), g = k => shuf(ok.filter(p => p[5] === k));
      return s.cur = { k: 'prep', ids: shuf([...g('e').slice(0, 2), ...g('s').slice(0, 1), ...g('d').slice(0, 2)]).map(p => p[0]) };
    }
    if (n === 'coach') return s.cur = { k: 'coach', o: mkCoach(s) };
    if (n === 'equipo') return s.cur = { k: 'equipo' };
    if (n === 'gira') return s.cur = { k: 'gira', o: mkGira(s) };
    if (n === 'jugar') { const c = jugar(s); if (c) { if (c.k === 'anim') s.q.unshift('jugar'); return c; } continue; }
    if (n === 'maestros') { if (s.rank <= 8 && !s.out) { torneo(s, { l: 'fin', n: lvn(s, 'fin'), sf: 'ind', c: 0 }); return s.cur = { k: 'info', tit: lvn(s, 'fin'), sc: 'ind', x: fmt(s, 'Solo ocho personas en el mundo juegan este torneo. Tú eres una de ellas. Te ponen un traje, te hacen una foto en una escalera y te dicen que sonrías. No hace falta que te lo pidan.') }; } continue; }
    if (n === 'tor') { if (s.nx) torneo(s, s.nx); s.nx = null; continue; }
    if (n === 'cierre') { cierre(s); continue; }
    if (n === 'finaño') { finAno(s); return s.cur; }
    if (n === 'retiro') { return s.cur = { k: 'retiro' }; }
  }
}
function nuevoTramo(s) {
  s.m++; s.t++; if (s.m > 11) s.m = 0; reRank(s);
  if (s.out > 0) { s.q.push('rehab', ...(s.ritmo === 'larga' && s.out < 4 ? ['life'] : []), 'cierre'); }
  else {
    const a = s.ritmo === 'larga' ? ['life', 'prep', 'gira', 'jugar', 'life', 'cierre'] : (s.m % 2 ? ['prep', 'gira', 'jugar', 'cierre'] : ['life', 'gira', 'jugar', 'cierre']);
    s.q.push(...a);
  }
  if (s.m === 5 && !s.coach) s.q.unshift('coach');
  if (s.m === 11) s.q.push('maestros', 'finaño'); else s.q.push('tramo');
}
function cierre(s) { // paso del tiempo entre giras
  const c = s.coach, T = s.team;
  s.en = clamp(s.en + 13 + (s.f.pocos ? 3 : 0) - (s.f.muchos ? 3 : 0) - Math.max(0, s.age - 30) * .5, 0, 100);
  s.load = clamp(s.load * (T.fisio ? .68 : .8) - 1, 0, 100);
  s.mo = clamp(s.mo + (60 - s.mo) * .1 + (s.pa && s.rel.pa > 60 ? 1.6 : 0) + (s.f.perro ? .8 : 0) + (T.psico ? 1 : 0), 0, 100);
  s.form *= .8; s.fame = clamp(s.fame * .985, 0, 100);
  if (s.pa) s.rel.pa = clamp(s.rel.pa - 1.7, 0, 100); s.rel.am = clamp(s.rel.am - .5, 0, 100); s.rel.fam = clamp(s.rel.fam - .7, 0, 100);
  // aprendizaje
  const af = s.age < 19 ? 1.25 : s.age < 23 ? 1.1 : s.age < 26 ? .85 : s.age < 29 ? .55 : s.age < 32 ? .28 : .1;
  const g = .44 * af * (.6 + (c ? c.q * .17 * (.6 + s.rel.co / 125) : 0)) * (s.mo > 45 ? 1 : .55) * (s.en > 35 ? 1 : .6) * (s.out ? .25 : 1) * ({ e: 1.12, s: 1, d: .5 }[s.lp] || .8); s.lp = 0;
  SK.forEach(k => { const cap = s.pot + (k === s.foc ? 4 : k === 'men' ? 2 : 0); s.sk[k] = clamp(s.sk[k] + g * (k === s.foc ? 1.45 : 1) * clamp((cap - s.sk[k]) / 24, 0, 1.35), 20, 99); });
  if (T.prep) s.sk.fis = clamp(s.sk.fis + .16 * clamp((s.pot + 6 - s.sk.fis) / 20, 0, 1), 0, 99);
  if (T.psico) s.sk.men = clamp(s.sk.men + .14 * clamp((s.pot + 8 - s.sk.men) / 20, 0, 1), 0, 99);
  if (c) { const k = TIPOK.find(x => x[0] === c.tipo); for (const q in k[4]) ef(s, { [q]: k[4][q] * .22 }); }
  if (s.age > 30) { const d = (s.age - 30) * (T.prep ? .05 : .075); s.sk.fis -= d; s.sk.fon -= d * .45; s.sk.saq -= d * .3; s.sk.res -= d * .45; }
  // dinero
  s.$ += Math.round(s.spon + ingresoClub(s) - costeEquipo(s) - (s.rank < 100 ? 2500 : s.rank < 300 ? 700 : 250));
  if (s.rank === 1) s.n1w++;
  if (s.out > 0) { s.out--; s.pts.forEach(p => p[1]++); if (!s.out) { s.mo = clamp(s.mo + 10, 0, 100); s.en = clamp(s.en + 20, 0, 100); s.load = 0; s.volver = 1; } return; }
  const rk = .012 + Math.max(0, s.load - 38) * .0042 + Math.max(0, 28 - s.en) * .004 + Math.max(0, s.age - 29) * .004;
  if (R() < rk * (T.fisio ? .65 : 1)) s.q.unshift(R() < .28 + s.load / 260 ? 'les2' : 'les1');
}
const costeEquipo = s => (s.coach ? s.coach.sal : 0) + (s.team.fisio + s.team.prep + s.team.psico) * precioEq(s);
const precioEq = s => s.rank > 500 ? 240 : s.rank > 110 ? 900 : s.rank > 30 ? 4000 : 6500;

function torneo(s, o) { s.T = { l: o.l, n: o.n, sf: o.sf, r: 0, log: [], q: o.q, wild: o.wild, k: o.k0 || 1 }; if (o.previo) { s.T.it = []; s.T.previo = 1; s.q.unshift('jugar'); return; } const n = LV[o.l].r, big = LVO.indexOf(o.l) > 4, it = [ri(0, 1)]; if (s.ritmo === 'larga') it.push(ri(2, n - 2)); if (s.ritmo === 'larga' && (big || R() < .4)) it.push(n - 2); it.push(n - 1); s.T.it = [...new Set(it)]; s.q.unshift('jugar'); }
const cansa = (s, T, k = 1) => { const h = T.l === 'gs' ? 1.25 : 1; s.en = clamp(s.en - 2 * h * k, 0, 100); s.load = clamp(s.load + 1.7 * h * k, 0, 100); };
function premio(s, l, i, n) { const v = premioDe(s, l, i, n); s.$ += neto(s, v); s.earn += v; s.e1 = (s.e1 || 0) + v; if (LV[l].p[i]) s.pts.push([LV[l].p[i], s.t]); s.fame = clamp(s.fame + LVO.indexOf(l) * i * (LVO.indexOf(l) > 4 ? .11 : .03), 0, 100); reRank(s); return v; }
function titulo(s, l, sf, n) { s.tit.push([s.season, s.age, l, n, sf]); s.mo = clamp(s.mo + 8, 0, 100); if (LVO.indexOf(l) > 3) diario(s, `Ganas ${n} (${lvn(s, l)}).`); else if (s.tit.length === 1) diario(s, `Primer título: ${n} (${lvn(s, l)}).`); }

/* partidos como cadena de juegos: 'a' gana el jugador, 'b' gana el rival */
function camino(a, b, x, y) { // juegos entrelazados desde a-b hasta x-y dentro de un set
  let o = ''; const w = x > y ? 'a' : 'b', acaba = Math.max(x, y) >= 6 && !(x === 6 && y === 6);
  if (Math.max(x, y) === 7 || (x === 6 && y === 6) || (x === 6 && y === 5) || (x === 5 && y === 6)) { const m = Math.min(5, Math.min(x, y)); if (a <= m && b <= m) { o = camino(a, b, m, m); a = b = m; } if (Math.min(x, y) === 6 && Math.min(a, b) < 6) { const p = a === 6 ? 'b' : b === 6 ? 'a' : pick(['ab', 'ba']); o += p; a = b = 6; } }
  let u = o.slice(-1);
  while (a < x || b < y) { const ra = x - a - (acaba && w === 'a' ? 1 : 0), rb = y - b - (acaba && w === 'b' ? 1 : 0); let c; if (ra <= 0 && rb <= 0) c = w; else if (ra <= 0) c = 'b'; else if (rb <= 0) c = 'a'; else c = R() < .74 && u ? (u === 'a' ? 'b' : 'a') : (R() < ra / (ra + rb) ? 'a' : 'b'); o += c; u = c; if (c === 'a') a++; else b++; }
  return o;
}
const SETS = [[6, 0], [6, 1], [6, 2], [6, 2], [6, 3], [6, 3], [6, 3], [6, 4], [6, 4], [6, 4], [7, 5], [7, 6], [7, 6]];
function setDesde(a, b, w, ya) { const L = SETS.map(q => w ? q : [q[1], q[0]]).filter(q => q[0] >= a && q[1] >= b); L.sort((p, q) => p[0] + p[1] - q[0] - q[1]); const f = ya ? L[0] : pick(L); return camino(a, b, f[0], f[1]); }
function leerJ(j, need) { // marcador a partir de la cadena
  const st = []; let a = 0, b = 0, A = 0, B = 0; for (const c of j) { if (c === 'a') a++; else b++; if ((Math.max(a, b) >= 6 && Math.abs(a - b) > 1) || Math.max(a, b) === 7) { st.push([a, b]); a > b ? A++ : B++; a = b = 0; } } return { st, a, b, A, B, need };
}
function ordenSets(mia, suya, w) { return shuf([...Array(Math.max(0, w ? mia - 1 : mia)).fill(1), ...Array(Math.max(0, w ? suya : suya - 1)).fill(0)]).concat(w ? 1 : 0); }
function partido(w, need, pre) { // completa un partido desde el prefijo
  pre = pre || ''; const m = leerJ(pre, need), mid = m.a + m.b > 0; let o = '', A = m.A, B = m.B, lose = w ? B : A;
  let faltan = w ? need - A : need - B, extra = need - 1 - lose; let ot = 0; for (let i = 0; i < extra; i++) if (R() < .42) ot++;
  let lista = shuf([...Array(faltan - 1).fill(1), ...Array(ot).fill(0)]).concat(1).map(x => w ? x : 1 - x);
  if (mid) { const ap = Math.max(m.a, m.b) >= 5 && lista.length === 1; o += setDesde(m.a, m.b, lista.shift(), ap && R() < .75); }
  lista.forEach(x => o += setDesde(0, 0, x)); return pre + o;
}
const ESTADO = { m: [[1, 1, 4, 4], ['n', 'n', 6, 6], [0, 1, 1, 3], ['n', 0, 5, 4], [0, 0, 3, 3], [1, 0, 3, 1], [0, 0, 4, 4], [1, 1, 4, 4], ['n', 'n', 4, 5], [1, 0, 4, 2], [0, 0, 3, 4], 0, [0, 0, 2, 2], 0, ['n', 'n', 4, 4]], c: [[0, 0, 3, 2], [1, 1, 2, 3], ['n', 'n', 5, 4]], f: [0, [1, 1, 2, 2]], s: [0, [0, 0, 1, 3], [1, 1, 3, 3]], x: [0, ['n', 'n', 3, 3]] };
function previo(key, i, need) { const e = ESTADO[key][i]; if (!e) return ''; const [A, B] = [e[0] === 'n' ? need - 1 : e[0], e[1] === 'n' ? need - 1 : e[1]]; return shuf([...Array(A).fill(1), ...Array(B).fill(0)]).map(x => setDesde(0, 0, x)).join('') + camino(0, 0, e[2], e[3]); }
const ventaja = (key, i) => ({ m: { 2: -3, 3: 5, 5: 3, 8: -5, 9: 3, 10: -1 }, c: { 1: -1, 2: 5 }, s: { 1: -2 } }[key]?.[i] || 0);
const necesita = (s, T) => T.l === 'gs' && s.sex === 'm' ? 3 : 2;
const txtSets = (j, need) => leerJ(j, need).st.map(q => q.join('-')).join(' ');

function jugar(s) {
  const T = s.T; if (!T) return null; const L = LV[T.l], need = necesita(s, T);
  if (T.fuera) return finPrevia(s); if (T.out) return cierreTorneo(s);
  if (T.q && !T.qd) { // previa
    const k = T.l === 'gs' ? 3 : 2; T.qj = T.qj || 0;
    if (T.qj < k) {
      const p = ri(0, PAIS.length - 1), op = { n: nombre(s.sex, p), p, rk: Math.round(Math.min(L.o[1] * rf(.9, 1.7), 900)), e: pick(Object.keys(STY)), sp: 0 };
      const w = R() < 1 / (1 + Math.exp(-(fuerza(s, T.sf) - nivelDe(op.rk)) / 11)), j = partido(w, 2); cansa(s, T, .7);
      T.log.push([`Previa ${T.qj + 1}`, op.n, txtSets(j, 2), w ? 1 : 0, op.rk]); if (w) { s.w++; s.w1++; T.qj++; } else { s.l++; s.l1++; T.fuera = 1; T.qk = k; }
      return s.cur = { k: 'anim', tit: T.n, r: `Fase previa, partido ${T.log.length} de ${k}`, op, j, d: 0, need: 2, w: w ? 1 : 0, sf: T.sf };
    }
    T.qd = 1;
  }
  if (T.r >= L.r) return cierreTorneo(s);
  const op = mkOpp(s, T, T.r), fin = T.r === L.r - 1;
  if (T.it.includes(T.r) || op.sp) {
    const pool = op.sp === 'ch' ? MSC : op.sp === 'am' ? MSF : op.sp === 'st' ? MSS : fin ? MSFI : MS, key = op.sp === 'ch' ? 'c' : op.sp === 'am' ? 'f' : op.sp === 'st' ? 's' : fin ? 'x' : 'm';
    let i = ri(0, pool.length - 1); if (key === 'm') { s.lm = s.lm || []; let g = 0; while (s.lm.includes(i) && g++ < 30) i = ri(0, pool.length - 1); s.lm.push(i); if (s.lm.length > 7) s.lm.shift(); }
    return s.cur = { k: 'match', key, i, op, rd: T.r, need, j: previo(key, i, need) };
  }
  const w = R() < pWin(s, T, op), j = partido(w, need), r = RONDA(T.l, T.r); anota(s, T, op, w, txtSets(j, need));
  return s.cur = { k: 'anim', tit: T.n, r, op, j, d: 0, need, w: w ? 1 : 0, sf: T.sf };
}
function finPrevia(s) {
  const T = s.T, L = LV[T.l], k = T.qk, j = T.qj, v = previaDe(T.l, j, T.n); s.$ += neto(s, v); s.earn += v; s.e1 = (s.e1 || 0) + v;
  const pp = Math.round(L.p[1] * .12 * j); if (pp) s.pts.push([pp, s.t]); reRank(s); s.T = null; s.form = clamp(s.form - .3, -7, 7);
  return s.cur = { k: 'info', tit: T.n, sc: T.sf, x: `Te quedas en la previa, a ${k - j === 1 ? 'una sola victoria' : (k - j) + ' victorias'} del cuadro principal. ${v ? `Cobras ${eur(v)} antes de impuestos. ` : ''}Oyes la megafonía de la pista central mientras haces la maleta.` };
}
function anota(s, T, op, w, sc) {
  T.log.push([RONDA(T.l, T.r), op.n, sc, w ? 1 : 0, op.rk]); cansa(s, T, T.k || 1);
  if (w) { s.w++; s.w1++; s.form = clamp(s.form + .28, -7, 7); T.r++; if (op.rk < s.rank * .5) s.mo = clamp(s.mo + 2, 0, 100); } else { s.l++; s.l1++; T.out = 1; s.form = clamp(s.form - .55, -7, 7); s.mo = clamp(s.mo - 2, 0, 100); }
  if (op.sp || op.rk <= 26) { const h = s.h2h[op.n] = s.h2h[op.n] || [0, 0]; h[w ? 0 : 1]++; }
}
function cierreTorneo(s) {
  const T = s.T, L = LV[T.l], i = T.r, won = i === L.r, r0 = s.rank; const v = premio(s, T.l, i, T.n), nt = neto(s, v); s.T = null;
  if (won) titulo(s, T.l, T.sf, T.n);
  const x = won ? pick(T.l === 'gs' ? ['Te tumbas en el suelo y miras el cielo. Has ganado un Grand Slam. Da igual lo que pase mañana: esto ya no te lo quita nadie.', 'El último punto dura cuatro segundos y lo recordarás cuarenta años. Eres [campeón|campeona] de un Grand Slam.'] : ['Levantas el trofeo. Pesa menos de lo que imaginabas y brilla bastante más.', '[Campeón|Campeona]. Tu móvil se bloquea de tanto mensaje.', 'La última bola se va fuera y tú tardas un segundo en entender que has ganado el torneo.', 'Muerdes el trofeo porque es lo que se hace. Sabe a metal y a gloria.'])
    : i === L.r - 1 ? pick(['Te quedas a un partido. El segundo discurso siempre es el más corto.', 'La bandeja de finalista es bonita. No es lo que querías llevarte.']) : i === 0 ? pick(['Primera ronda y a casa. El hotel ni siquiera ha llegado a cambiarte las toallas.', 'Fuera a la primera. Ves el resto del torneo desde una sala de embarque.']) : pick(['Un torneo de esos que ni duelen ni se celebran.', 'Te vas con alguna cosa buena y la sensación de que había más.', 'Ganas, pierdes, haces la maleta. El circuito no espera.', 'Al darle la mano en la red ya estás pensando en el siguiente.']);
  return s.cur = { k: 'torneo', tit: T.n, lv: lvn(s, T.l), l: T.l, sf: T.sf, log: T.log, won, v, nt, x: fmt(s, x), r0, r1: s.rank, rd: won ? 'Título' : RONDA(T.l, i) };
}
function finAno(s) {
  const inv = []; s.inv = s.inv.filter(x => { const r = x[3] === 'r' ? pick([-.9, -.5, -.2, .1, .4, 1.4, 5]) : x[3] > .2 ? rf(-.25, .4) : rf(-.02, x[3] * 2); const g = Math.round(x[2] * r); if (x[3] === 'r') { x[2] = Math.max(0, x[2] + g); inv.push([x[0], g]); if (x[2] < x[1] * .12) { return false; } if (x[2] > x[1] * 5) { s.$ += x[2]; inv.push(['Vendes ' + x[0].toLowerCase(), x[2]]); return false; } } else { s.$ += g; inv.push([x[0], g]); } return true; });
  const T1 = s.tit.filter(t => t[0] === s.season);
  s.hist.push([s.season, s.age, s.rank, T1.length, s.w1, s.l1, s.e1 || 0]);
  const d = s.prev / s.rank, gs = T1.filter(t => t[2] === 'gs').length;
  const h = s.rank === 1 ? 'Número 1 del mundo' : gs ? `El año de tu Grand Slam` : d > 2.2 ? 'El gran salto' : d > 1.25 ? 'Un paso adelante' : d > .85 ? 'Un año de resistir' : d > .5 ? 'Un paso atrás' : 'El año difícil';
  if (s.rank === 1) diario(s, 'Terminas el año como número 1 del mundo.'); else if (s.rank <= 10 && s.prev > 10) diario(s, 'Terminas el año entre los diez mejores.'); else if (s.rank <= 100 && s.prev > 100) diario(s, 'Entras en el top 100.');
  s.cur = { k: 'ano', tit: h, y: s.season, age: s.age, rank: s.rank, prev: s.prev, w: s.w1, l: s.l1, t: T1.map(t => [t[3], lvn(s, t[2])]), e: s.e1 || 0, inv };
  s.prev = s.rank; s.w1 = s.l1 = s.e1 = 0; s.season++; s.age++; s.m = -1; s.n1 = clamp(s.n1 + ri(-900, 900), 7200, 10800);
  s.elite.forEach((x, i) => { if (R() < .13) { const p = ri(0, PAIS.length - 1); s.elite[i] = [nombre(s.sex, p), p, pick(Object.keys(STY))]; } });
  s.load *= .4; s.en = clamp(s.en + 25, 0, 100);
  const viejo = s.age >= 30 || s.f.ultimo || (s.season > 6 && s.rank > 500);
  s.q = [...(viejo ? ['retiro'] : []), 'pre1', 'pre2', ...(s.coach ? ['equipo'] : ['coach']), ...(s.season % 3 === 0 && s.coach ? ['coach'] : []), 'tramo'];
}

/* ── vista de la decisión actual ── */
const eur = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('es-ES') + '\u00a0€';
function vista(s) {
  const c = s.cur;
  if (c.k === 'ev') { const e = EV[c.id]; return { sc: e.sc, t: fmt(s, e.t), x: fmt(s, e.x), o: e.o.map(o => ({ l: fmt(s, o[0]) })), par: !!(s.pa || s.cand) && ['cita', 'playa'].includes(e.sc) }; }
  if (c.k === 'prep') return { sc: 'gym', t: 'Semanas de preparación', x: s.en < 35 ? 'Las piernas te pesan ya al subir las escaleras del club. ¿Cómo pasas estas semanas?' : s.mo < 40 ? 'La bolsa de las raquetas lleva días cerrada en el pasillo. ¿Cómo pasas estas semanas?' : pick0(s, ['Unas semanas por delante antes de la próxima gira. ¿En qué las empleas?', 'El calendario te da un respiro. Tú decides qué haces con él.', 'Tu equipo espera instrucciones. Tu sofá, también.']), o: c.ids.map(i => ({ l: fmt(s, PREP.find(p => p[0] === i)[1]) })) };
  if (c.k === 'gira') { return { sc: 'viaje', t: 'Elige tu próxima gira', x: `${CAL[s.m][0]}. Tienes ${eur(s.$)} en la cuenta y estas opciones encima de la mesa.`, o: [...c.o.map(g => ({ l: g.n, n: `${lvn(s, g.l)}${g.wild ? ', con invitación' : g.q ? ', fase previa' : ''} · ${SUP[g.sf]}${g.warm ? ' · dos torneos' : ''}`, m: eur(-g.c), k: g.k, sf: g.sf })), { l: 'No viajar esta vez', n: 'Te quedas en casa' }] }; }
  if (c.k === 'coach') return { sc: 'pista', t: s.coach ? '¿Seguir o cambiar?' : '¿Quién se sienta en tu banquillo?', x: (s.coach ? fmt(s, `Sigues con %K, pero hay gente interesada en trabajar contigo.`) : 'Tres personas estarían dispuestas a entrenarte.') + ` Tienes ${eur(s.$)}. El sueldo se paga cada mes y quien te entrena se lleva, además, un 10 % de tus premios.`, o: [...(s.coach ? [{ l: 'Seguir con ' + s.coach.n, n: 'Lo conocido', m: eur(s.coach.sal) + '/mes' }] : []), ...c.o.map(k => ({ l: k.n, n: k.d, m: eur(k.sal) + '/mes' })), ...(s.coach ? [] : [{ l: 'Entrenar por tu cuenta', n: 'Tu padre sujeta el cubo de bolas', m: '0 €' }])] };
  if (c.k === 'equipo') { const p = eur(precioEq(s)) + '/mes', T = s.team, L = [['fisio', 'fisioterapeuta', 'Manos fuertes y mala leche con quien no estira'], ['prep', 'preparador físico', 'Trae sus propias pesas al hotel'], ['psico', 'psicóloga deportiva', 'Hace preguntas incómodas en el momento justo']]; return { sc: 'gym', t: 'Tu equipo', x: `¿Refuerzas el equipo para esta temporada? Tienes ${eur(s.$)}.`, o: [...L.map(q => T[q[0]] ? { l: 'Prescindir de tu ' + q[1], n: 'Ahorras su sueldo', m: p } : { l: 'Contratar ' + (q[0] === 'psico' ? 'una ' : 'un ') + q[1], n: q[2], m: p }), { l: 'Seguir como estamos' }] }; }
  if (c.k === 'match') { const P = { c: MSC, f: MSF, s: MSS, x: MSFI, m: MS }[c.key][c.i], T = s.T, h = s.h2h[c.op.n]; return { sc: T.sf, mt: 1, an: c.j ? c : null, t: RONDA(T.l, c.rd) + ' · ' + T.n, x: fmt(s, P[0], { n: c.op.n, e: STY[c.op.e][0] }), op: c.op, h, log: T.log, o: P[1].map(o => ({ l: fmt(s, o[0]) })) }; }
  if (c.k === 'retiro') return { sc: 'noche', t: '¿Un año más?', x: fmt(s, s.f.ultimo ? 'Dijiste que este sería el último. La raqueta está sobre la mesa. Todos esperan que cumplas tu palabra. Tú también, más o menos.' : s.age > 34 ? 'El cuerpo tarda en contestar por las mañanas. Hay días en que la pregunta no es si puedes, sino para qué.' : 'Se acaba el año y te sientas a pensarlo de verdad. Hay otra vida ahí fuera. ¿La quieres ya?'), o: [{ l: 'Seguir jugando' }, { l: 'Colgar la raqueta' }] };
  if (c.k === 'anim') return { sc: c.sf, t: c.r + ' · ' + c.tit, x2: c.x, go: 1, an: c, op: c.op };
  if (c.k === 'info') return { sc: c.sc, t: c.tit, x: c.x, go: 1 };
  if (c.k === 'res') return { sc: c.sc, t: c.t, x: c.x, go: 1, d: c.d, ch: c.ch, par: c.par };
  if (c.k === 'torneo') return { sc: c.won ? 'trofeo' : c.sf, t: c.tit, x: c.x, go: 1, torneo: c };
  if (c.k === 'ano') return { sc: c.rank === 1 ? 'trofeo' : 'noche', t: c.tit, ano: c, go: 1 };
  return { fin: 1 };
}
const pick0 = (s, a) => a[s.t % a.length];

function elegir(s, i) { // aplica la opción i (o avanza)
  const c = s.cur, v = vista(s);
  if (v.go) { sig(s); return; }
  s.dec++; const m0 = s.$; let x = '', sc = v.sc, par = v.par;
  if (c.k === 'ev') {
    const o = EV[c.id].o[i]; let e, tx;
    if (typeof o[1] === 'object') [, e, tx] = o; else { const p = typeof o[1] === 'function' ? o[1](s) : o[1]; const ok = R() < p + (s.f.titulo ? .02 : 0); e = ok ? o[2] : o[4]; tx = ok ? o[3] : o[5]; }
    const pre = fmt(s, tx), had = s.pa || s.cand; ef(s, e); x = pre; if (!had) x = fmt(s, tx); s.cand = null;
    if (c.id === 'les1' || c.id === 'les2') if (s.out > 2) diario(s, 'Una lesión te aparta del circuito.');
    if (e.ban) diario(s, 'Sanción por un partido amañado.'); if (e.f && [].concat(e.f).includes('chCaido')) diario(s, `Sancionan a ${s.ch}.`); if (e.f === 'oro') diario(s, 'Oro en los Juegos.'); if (e.f === 'titulo') diario(s, 'Terminas la carrera universitaria.'); if (e.f === 'peque') diario(s, 'Nace tu peque.');
  } else if (c.k === 'prep') { const p = PREP.find(p => p[0] === c.ids[i]); x = fmt(s, p[3]); const rc = s.rc || 0; s.lp = p[5]; ef(s, p[2]); if (p[5] === 'e') { ef(s, { mo: -1 - rc * 2.4, load: rc * 3.5 }); s.rc = Math.min(4, rc + 1); if (rc > 2) x += ' Empiezas a hacerlo todo en automático.'; } else s.rc = p[5] === 'd' ? 0 : Math.max(0, rc - 1); s.cnt[p[5]] = (s.cnt[p[5]] || 0) + 1; }
  else if (c.k === 'gira') {
    const g = c.o[i]; delete s.f.wc;
    if (!g) { ef(s, { en: 17, load: -14, mo: 3, fam: 3, pa: 4 }); s.q = s.q.filter(q => q !== 'jugar'); s.T = null; x = 'Los demás hacen la maleta. Tú deshaces la tuya. El silencio de una casa en martes es un lujo raro.'; sc = 'casa'; }
    else {
      s.$ -= g.c; sc = g.sf; const j = s.q.indexOf('jugar'); if (j >= 0) s.q.splice(j, 1);
      x = pick(['Billetes, maleta, cordajes. Allá vas.', 'Aterrizas de noche. Mañana, la acreditación con esa foto horrible.', 'Primer entrenamiento en la sede. El bote es distinto cada año.']);
      if (g.warm) { s.nx = { l: g.l, n: g.n, sf: g.sf, q: g.q, wild: g.wild }; s.q.unshift('tor'); torneo(s, { l: g.warm[0], n: g.warm[1] || pick(CIU[g.warm[2]].filter(c => c !== g.n && zona(c) === zona(g.n)).concat(g.n + ' II').slice(0, 6)), sf: g.warm[2], previo: 1, k0: .6 }); }
      else torneo(s, g);
    }
  } else if (c.k === 'coach') {
    let L = c.o; if (s.coach) { if (i === 0) { x = fmt(s, 'Chocáis las manos. Hay cosas que se construyen despacio.'); ef(s, { co: 8 }); L = null; } else i--; }
    if (L) { const k = L[i]; if (k) { s.coach = k; s.rel.co = 52; diario(s, `${k.n} empieza a entrenarte.`); x = fmt(s, 'Primer día con %K. Te mira pelotear diez minutos sin decir nada. Luego: «Bien. Ahora empecemos».'); } else { s.coach = null; x = 'Tu padre lee un libro de tenis de 1987. Con mucho subrayado.'; ef(s, { fam: 6, men: .5 }); } }
  } else if (c.k === 'equipo') { const k = ['fisio', 'prep', 'psico'][i]; if (k) { s.team[k] = s.team[k] ? 0 : 1; x = s.team[k] ? 'Una silla más en la mesa del desayuno. Ya sois un equipo de verdad.' : 'Una despedida breve y un hueco en la furgoneta.'; } else x = 'Si algo funciona, no se toca. Y si no funciona, ya se verá.'; }
  else if (c.k === 'match') {
    const P = { c: MSC, f: MSF, s: MSS, x: MSFI, m: MS }[c.key][c.i], a = P[1][i][1], T = s.T, w = R() < pWin(s, T, c.op, dEnf(s, T, c.op, a) + ventaja(c.key, c.i)), need = c.need || necesita(s, T), ante = c.j || '', j = partido(w, need, ante), rr = RONDA(T.l, c.rd);
    anota(s, T, c.op, w, txtSets(j, need)); x = fmt(s, pick(APT[a][w ? 0 : 1]));
    if (c.op.sp === 'ch') { x += w ? fmt(s, ' %C sale de la pista sin darte la mano. Mejor.') : fmt(s, ' %C celebra delante de ti. Despacito.'); ef(s, w ? { mo: 7, ch: 5 } : { mo: -7, ch: 5 }); }
    if (c.op.sp === 'am') { x += fmt(s, w ? ' Abrazo en la red. «Me debes una cena.»' : ' Abrazo en la red. «Hoy pago yo.»'); ef(s, { am: 4 }); }
    if (c.op.sp === 'st') { if (w) { x += ' La gente tarda un segundo en reaccionar. Tú también.'; ef(s, { mo: 8, fame: 6, st: 7 }); diario(s, `Ganas a ${s.st}.`); } else { x += ' «Volveremos a vernos», te dice en la red.'; ef(s, { st: 3 }); } }
    s.cur = { k: 'anim', tit: T.n, r: rr, op: c.op, j, d: ante.length, need, w: w ? 1 : 0, sf: T.sf, x, cl: 1 }; s.q.unshift('jugar');
    return;
  } else if (c.k === 'retiro') { if (i === 1) { retirar(s); return; } x = 'Guardas la carta de despedida en un cajón. Ya llegará.'; delete s.f.ultimo; ef(s, { mo: 5 }); if (s.age > 40) { retirar(s); return; } }
  const d = s.$ - m0; s.cur = { k: 'res', sc, t: v.t, x, d: Math.abs(d) > 0 && c.k !== 'equipo' ? d : 0, par };
}
const _sig = sig; sig = function (s) { if (s.q[0] === 'mostrar') { s.q.shift(); s.cur = s.guard; s.guard = null; return s.cur; } if (s.volver) { s.volver = 0; return s.cur = { k: 'info', sc: 'pista', tit: 'De vuelta', x: s.why === 'sancion' ? 'Termina la sanción. En el primer entrenamiento, nadie se acerca a saludarte. Habrá que ganárselo todo otra vez.' : 'Primer día sin dolor. Golpeas despacio, como quien prueba el agua con el pie. Todo sigue ahí. Casi todo.' }; } return _sig(s); };
function retirar(s) { s.fin = 1; s.T = null; s.final = epilogo(s); s.cur = { k: 'fin' }; }

/* ── final ── */
function epilogo(s) {
  const gs = s.tit.filter(t => t[2] === 'gs').length, big = s.tit.filter(t => LVO.indexOf(t[2]) >= 4).length, b = s.best;
  let t, x = [];
  if (b === 1 && gs >= 6) t = 'Leyenda'; else if (b === 1) t = 'Número 1 del mundo'; else if (gs) t = gs > 1 ? 'Dueñ[o|a] de los grandes días' : 'Quince días eternos'; else if (b <= 10) t = 'Entre l[os|as] diez mejores'; else if (b <= 50) t = 'Una carrera de verdad'; else if (b <= 100) t = 'La centena mágica'; else if (b <= 250) t = 'Trabajador[|a] del tenis'; else if (b <= 600) t = 'Autobuses y sueños'; else t = 'El amor al arte';
  if (s.f.sancionado) t = 'La mancha';
  x.push(b === 1 ? `Fuiste número 1 del mundo a los ${s.bestAge} años. Los niños escriben tu nombre en el forro de sus raquetas.` : b <= 10 ? `Llegaste al número ${b}. En la calle todavía te piden que saques imaginariamente.` : b <= 100 ? `Tu mejor puesto fue el ${b}. Hay miles de personas que darían un brazo por ese número, y tú te lo ganaste con el tuyo.` : `Tu mejor puesto fue el ${b}. Nadie hará una película, pero conoces los nombres de todos los que te dejaron su sofá.`);
  if (s.f.sancionado) x.push('En tu biografía hay un párrafo que preferirías no leer. Lo lees igual, de vez en cuando, para no olvidarlo.'); else if (s.f.confeso) x.push('Un día cogiste un sobre y otro día lo contaste. Das charlas a juveniles: siempre empiezas por ahí.'); else if (s.f.fix) x.push('Nadie supo nunca lo del sobre. Tú, sí.');
  if (s.pa && s.pa.st >= 3) x.push(`${s.pa.n} ${s.pa.st === 4 ? 'está en la primera fila el día de tu despedida, como en casi todas las tardes que importaron.' : 'te espera en casa con la cena hecha y ninguna pregunta sobre tenis.'}${s.f.peque ? ' Vuestra hija te pregunta si ahora ya jugaréis de verdad.' : ''}`); else if (s.pa) x.push(`Con ${corto(s.pa.n)} todo está por escribir. Ahora, por primera vez, hay tiempo.`); else if (s.ex) x.push(`A veces, en los aeropuertos, crees ver a ${corto(s.ex.n)}. Nunca es.`); else x.push('Viajaste con poco equipaje. Te gusta tu propia compañía, y no todo el mundo puede decirlo.');
  x.push(s.f.amEquipo ? `${s.am} recoge la última toalla del último partido. «¿Y ahora qué?» «Ahora, dobles.»` : s.rel.am > 55 ? `${s.am} sigue siendo la primera llamada de cada día. El marcador de videojuegos va 1.204 a 1.203.` : s.rel.am < 22 ? `Hace años que no hablas con ${s.am}. Tienes su número. Sigue siendo el mismo.` : `Con ${s.am} te cruzas de vez en cuando. Siempre decís que hay que quedar.`);
  if (s.f.redime) x.push(`${s.ch} te manda una postal cada Navidad. Quién lo iba a decir.`); else if (s.f.chCaido) x.push(`De ${s.ch} solo queda una línea en los reglamentos. Tu firma está cerca.`); else if (s.f.chOn) x.push(`${s.ch} se retiró con honores. Tú sabes lo que hizo en la pista 9.`);
  x.push(s.$ > 5e6 ? 'No volverás a mirar un precio en tu vida.' : s.$ > 4e5 ? 'Tienes la vida resuelta si no haces tonterías.' : s.$ > 3e4 ? 'Te vas con un colchón modesto y un oficio.' : 'Te vas como llegaste: con lo puesto y una raqueta.');
  if (s.f.tele) x.push('Tu voz explica los partidos de los domingos.'); else if (s.f.escuela) x.push('Tu escuela tiene lista de espera. Das clase los sábados, y siempre a los más pequeños.'); else if (s.f.maestro) x.push('Tu pupil[o|a] te dedica su primer título. Lloras más que con los tuyos.'); else if (s.f.titulo) x.push('Desempolvas el título universitario. La estadística, al final, sí servía.'); else if (s.rel.fam > 65) x.push('El domingo hay comida en casa. Esta vez no tienes que mirar el calendario.');
  if (s.rep > 85) x.push('En el vestuario, tu nombre se dice con respeto. No sale en las estadísticas, pero es el dato que más te gusta.');
  return { t: fmt(s, t), x: x.map(z => fmt(s, z)), gs, big };
}
const resumen = s => ({ id: s.id, n: s.name, p: s.pais, b: s.best, t: s.tit.length, gs: s.tit.filter(t => t[2] === 'gs').length, y: s.hist.length, a: s.age, e: s.earn, f: s.final?.t || '' });
if (typeof module !== 'undefined') module.exports = { nuevo, sig, vista, elegir, retirar, rankDe, fuerza, resumen, s: () => sig };
