// Revisión de KTK (ktkapp.net): lee mis partidos, mi ranking y los partidos pendientes,
// y actualiza data/otros.json. Solo lectura: no envía nada a KTK salvo el inicio de sesión.
//
// Uso:
//   KTK_USER=... KTK_PASS=... node scripts/ktk.mjs           (revisión real)
//   node scripts/ktk.mjs --fixture                            (prueba con datos guardados)
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://www.ktkapp.net';
const RUTA = new URL('../data/otros.json', import.meta.url);
const NOMBRES = { AO: 'Australian Open', RG: 'Roland Garros', WB: 'Wimbledon', USO: 'US Open', MC: 'Masters Cup', MC2: 'Masters Cup 2', TO: 'Torneo' };

// ---------- Acceso a KTK ----------
let cookie = '';
async function pedir(ruta, opts = {}) {
  const r = await fetch(BASE + ruta, { ...opts, headers: { ...(opts.headers || {}), cookie, 'user-agent': 'mi-tenis/1.0' }, redirect: 'manual' });
  const nuevas = r.headers.getSetCookie?.() || [];
  if (nuevas.length) {
    const jar = Object.fromEntries(cookie.split('; ').filter(Boolean).map((c) => c.split(/=(.*)/s).slice(0, 2)));
    for (const c of nuevas) { const [kv] = c.split(';'); const [k, v] = kv.split(/=(.*)/s); jar[k] = v; }
    cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  }
  return r;
}

async function login(user, pass) {
  await pedir('/');
  const r = await pedir('/xml.php', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest' },
    body: new URLSearchParams({ login: '1', user, passwrd: pass }),
  });
  const texto = await r.text();
  let j = {};
  try { j = JSON.parse(texto); } catch { /* no es JSON */ }
  if (j.info !== 'OK') {
    const motivo = (String(j.info ?? texto).match(/color: red;[^>]*>([^<]+)</) || [])[1] || `HTTP ${r.status}`;
    throw new Error(`KTK rechaza el inicio de sesión: ${motivo}. Revisa los secretos KTK_USER y KTK_PASS (usuario de ${user.length} caracteres)`);
  }
}

const sinTags = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();

async function leerPartidos() {
  const filas = [];
  for (let ini = 0, i = 0; i < 100; i++) {
    const j = await (await pedir(`/personal.php?partidos=1&ini=${ini}`)).json().catch(() => null);
    if (!j?.data) break;
    const trs = [...j.data.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
    const nuevas = trs.map((tr) => {
      const tds = [...tr.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)];
      if (tds.length < 2) return null;
      const spans = (h) => [...h.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((m) => sinTags(m[1]));
      const [fecha, codigo] = spans(tds[0][2]);
      const [rival, marcador] = spans(tds[1][2]);
      const gano = /#8AB480/i.test(tds[1][1]) ? 1 : 0;
      const dur = sinTags((tds[1][2].match(/<div[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '');
      return [fecha, codigo, rival, marcador, gano, dur];
    }).filter(Boolean);
    if (!nuevas.length) break;
    filas.push(...nuevas);
    ini += nuevas.length;
  }
  return filas;
}

async function leerRanking(nombre) {
  const h = await (await pedir('/atp.php')).text();
  for (const m of h.matchAll(/<tr[^>]*>\s*<td>(\d+)(?:<\/td>)?\s*<td[^>]*>\s*<a[^>]*>([^<]+)<\/a>\s*<\/td>\s*<td>(\d+)<\/td>/g)) {
    if (m[2].trim().toLowerCase() === nombre.toLowerCase()) return { posicion: +m[1], puntos: +m[3] };
  }
  return null;
}

async function leerPendientes() {
  const h = await (await pedir('/schedule.php')).text();
  const div = (h.match(/<div id="pending"[\s\S]*?<\/div>/) || [''])[0];
  return [...div.matchAll(/<span([^>]*)>/g)].map((m) => {
    const rival = (m[1].match(/data-rival="([^"]*)"/) || [])[1];
    const track = (m[1].match(/data-trackname="([^"]*)"/) || [])[1];
    return rival && track ? { rival: sinTags(rival), track } : null;
  }).filter(Boolean);
}

// ---------- Conversión al formato de la app ----------
export function marcador(s) {
  const wo = /\(WO\)/i.test(s);
  const sets = s.replace(/\(WO\)/i, '').trim().split(/\s+/).filter(Boolean).map((t) => {
    if (t.includes('/')) return t.replace('/', '-');
    if (/^\d\d$/.test(t)) return `${t[0]}-${t[1]}`;
    return t;
  });
  return wo ? 'W.O.' : sets.join(' ');
}

function torneoDe(codigo, fechaISO) {
  const [cod, ronda] = codigo.split(/\s+/);
  const anio = fechaISO.slice(0, 4);
  const jornada = cod.match(/^J(\d+)$/);
  if (jornada) return { id: `ktk-j${jornada[1]}`, nombre: `Liga KTK · Jornada ${jornada[1]}`, ronda: `Grupo ${ronda}` };
  return { id: `ktk-${cod.toLowerCase()}-${anio}`, nombre: `KTK ${NOMBRES[cod] || cod} ${anio}`, ronda };
}

export function construir(filas, pendientes, ranking, previo, hoy = new Date()) {
  const torneos = new Map();
  for (const [f, codigo, rival, res, gano, dur] of filas) {
    const [d, m, y] = f.split('-');
    const fecha = `${y}-${m}-${d}`;
    const t = torneoDe(codigo, fecha);
    if (!torneos.has(t.id)) torneos.set(t.id, { id: t.id, nombre: t.nombre, competicion: 'KTK', estado: 'jugado', partidos: [] });
    torneos.get(t.id).partidos.push({ fecha, ronda: t.ronda, rival, resultado: marcador(res), ganado: !!gano, ...(dur && dur !== '0h00m' ? { duracion: dur } : {}) });
  }
  for (const p of pendientes) {
    const partes = p.track.split(/\s+/);
    let id, nombre, ronda;
    if (/^J\d+$/.test(partes[0])) {
      ({ id, nombre, ronda } = torneoDe(p.track, hoy.toISOString()));
    } else if (/^\d{4}$/.test(partes[1] || '')) {
      const [cod, anio, r] = partes;
      id = `ktk-${cod.toLowerCase()}-${anio}`; nombre = `KTK ${NOMBRES[cod] || cod} ${anio}`; ronda = r;
    } else continue; // AMISTOSO, RETO…
    const t = torneos.get(id) || { id, nombre, competicion: 'KTK', partidos: [] };
    // Ya jugado: en un cuadro, misma ronda; en una jornada de liga, mismo rival
    const esLiga = id.startsWith('ktk-j');
    if (t.partidos.some((x) => x.ronda === ronda && (!esLiga || x.rival === p.rival))) continue;
    t.partidos.push({ fecha: '', ronda, rival: p.rival });
    t.estado = 'proximo';
    torneos.set(id, t);
  }
  for (const t of torneos.values()) {
    t.partidos.sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'));
    const fechas = t.partidos.map((p) => p.fecha).filter(Boolean).sort();
    t.fechaInicio = fechas[0]; t.fechaFin = fechas.at(-1);
  }
  const fechaHoy = hoy.toISOString().slice(0, 10);
  const rankingPrevio = (previo.ranking || []).filter((r) => r.fecha !== fechaHoy);
  return {
    actualizado: hoy.toISOString(),
    ranking: ranking ? [...rankingPrevio, { fecha: fechaHoy, ...ranking, competicion: 'KTK' }] : rankingPrevio,
    // Conserva lo que no viene de KTK
    torneos: [...(previo.torneos || []).filter((t) => t.competicion !== 'KTK'), ...torneos.values()],
  };
}

// ---------- Principal ----------
async function main() {
  const previo = JSON.parse(await readFile(RUTA, 'utf8').catch(() => '{}'));
  delete previo._nota;
  if (previo.torneos) previo.torneos = previo.torneos.filter((t) => !t.id?.startsWith('ktk-2026-otono')); // quita el ejemplo
  let filas, pendientes, ranking;
  if (process.argv.includes('--fixture')) {
    filas = JSON.parse(await readFile(new URL('./fixtures/ktk-partidos.json', import.meta.url), 'utf8'));
    pendientes = [{ rival: 'Gio / Udakorn', track: 'USO 2026 SF' }, { rival: 'Flo', track: 'TO 2026 1R' }];
    ranking = { posicion: 6, puntos: 4060 };
  } else {
    const { KTK_USER, KTK_PASS } = process.env;
    if (!KTK_USER || !KTK_PASS) throw new Error('Faltan los secretos KTK_USER y KTK_PASS');
    await login(KTK_USER.trim(), KTK_PASS.trim());
    filas = await leerPartidos();
    if (!filas.length) throw new Error('KTK: no se leyó ningún partido (¿ha cambiado la web?)');
    pendientes = await leerPendientes();
    ranking = await leerRanking(process.env.KTK_NOMBRE || KTK_USER);
  }
  const datos = construir(filas, pendientes, ranking, previo);
  await writeFile(RUTA, JSON.stringify(datos, null, 2) + '\n');
  console.log(`::notice title=KTK::${filas.length} partidos, ${pendientes.length} pendientes, ranking ${ranking ? '#' + ranking.posicion : 'no encontrado'}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { const c = e.cause ? ` (${e.cause.code || ''} ${e.cause.message || ''} en ${e.cause.host || e.cause.hostname || ''})` : ''; console.error(`::error title=KTK::${e.message}${c}`); process.exit(1); });
