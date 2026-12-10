// Revisión de KTK (ktkapp.net): lee mis partidos, mi ranking y los partidos pendientes,
// y actualiza data/otros.json. Solo lectura: no envía nada a KTK salvo el inicio de sesión.
//
// Uso:
//   KTK_USER=... KTK_PASS=... node scripts/ktk.mjs           (revisión real)
//   node scripts/ktk.mjs --fixture                            (prueba con datos guardados)
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://www.ktkapp.net';
const RUTA = new URL('../data/otros.json', import.meta.url);
const NOMBRES = { AO: 'Australian Open', RG: 'Roland Garros', WB: 'Wimbledon', USO: 'US Open', MC: 'Masters Cup', MC2: 'Masters Cup 2', TO: 'Turron Open' };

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

// Formato nuevo de personal.php (dic-2026): fecha DD/MM/YY, "USO SF GS", rival y tabla de sets
export function filasPsn(html) {
  return html.split('<div class="psn-row').slice(1).map((r) => {
    const f = (r.match(/<div class="psn-fecha">(\d\d)\/(\d\d)\/(\d\d)<\/div>/) || []);
    const info = sinTags((r.match(/<div class="psn-info">([\s\S]*?)<\/div>/) || [])[1] || '').replace(/\s+GS$/, '');
    const rival = sinTags((r.match(/<div class="psn-rival">([\s\S]*?)<\/div>/) || [])[1] || '');
    if (!f[1] || !info || !rival) return null;
    const filasSets = [...r.matchAll(/<tr><td class="lm-jug">([\s\S]*?)<\/tr>/g)].map((m) => ({
      nombre: sinTags(m[1].split('</td>')[0]),
      sets: [...m[1].matchAll(/<td class="resultcell">([\s\S]*?)<\/td>/g)].map((c) => sinTags(c[1])),
    }));
    const otro = filasSets.find((x) => x.nombre === rival), yo = filasSets.find((x) => x !== otro);
    const marcador = yo && otro ? yo.sets.map((v, i) => v !== '' && otro.sets[i] !== '' ? `${v}/${otro.sets[i]}` : '').filter(Boolean).join(' ') : '';
    const dur = (r.match(/<span class="psn-fecha">\s*(\d+h\d+m)/) || [])[1] || '';
    return [`${f[1]}-${f[2]}-20${f[3]}`, info, rival, marcador || (/\bWO\b/i.test(r) ? '(WO)' : ''), /psn-win/.test(r.slice(0, 30)) ? 1 : 0, dur];
  }).filter(Boolean);
}

async function leerPartidos() {
  const filas = [];
  for (let ini = 0, i = 0; i < 100; i++) {
    const j = await (await pedir(`/personal.php?partidos=1&ini=${ini}`)).json().catch(() => null);
    if (!j?.data) break;
    const trs = [...j.data.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
    // Desde dic-2026 KTK pinta cada partido como <div class="psn-row psn-win|psn-loss">
    const nuevas = j.data.includes('psn-row') ? filasPsn(j.data) : trs.map((tr) => {
      const tds = [...tr.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)];
      if (tds.length < 2) return null;
      const spans = (h) => [...h.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((m) => sinTags(m[1]));
      const [fecha, codigo] = spans(tds[0][2]);
      const [rival, marcador] = spans(tds[1][2]);
      const gano = /#8AB480/i.test(tds[1][1]) ? 1 : 0;
      const dur = sinTags((tds[1][2].match(/<div[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '');
      // Filas raras (sin fecha o sin código de torneo) se saltan en vez de romper la revisión
      if (!fecha || !codigo || !rival) return null;
      return [fecha, codigo, rival, marcador || '', gano, dur];
    }).filter(Boolean);
    if (!nuevas.length) break;
    filas.push(...nuevas);
    ini += nuevas.length;
  }
  return filas;
}

async function leerRanking(nombre) {
  const h = await (await pedir('/atp.php')).text();
  for (const m of h.matchAll(/<tr[^>]*>\s*<td>(\d+)(?:<\/td>)?\s*<td[^>]*>\s*<a[^>]*>([^<]+)<\/a>\s*<\/td>\s*<td[^>]*>(\d+)<\/td>/g)) {
    if (m[2].trim().toLowerCase() === nombre.toLowerCase()) return { posicion: +m[1], puntos: +m[3] };
  }
  return null;
}

async function leerPendientes(yo) {
  const h = await (await pedir('/schedule.php')).text();
  const div = (h.match(/<div id="pending"[\s\S]*?<\/div>/) || [''])[0];
  const pendientes = [...div.matchAll(/<span([^>]*)>/g)].map((m) => {
    const rival = (m[1].match(/data-rival="([^"]*)"/) || [])[1];
    const track = (m[1].match(/data-trackname="([^"]*)"/) || [])[1];
    return rival && track ? { rival: sinTags(rival), track } : null;
  }).filter(Boolean);
  // Partidos ya fechados ("Próximos Partidos"): se les pone día, hora y sitio
  for (const pr of leerProgramados(h, yo)) {
    const p = pendientes.find((x) => x.track === pr.track);
    if (p) Object.assign(p, { rival: pr.rival, fecha: pr.fecha, pista: pr.pista });
    else pendientes.push(pr);
  }
  return pendientes;
}

// Tabla "Próximos Partidos" de schedule.php: una fila por partido fechado
//   <td>Udakorn</td> … <td class="uso">USO 2026 SF <br>Basauri<br>L07DIC<br>10:00<br>… <td>…<br>Gonabadiaurresti</td>
const MESES_KTK = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
export function leerProgramados(html, yo, hoy = new Date()) {
  const r = [];
  for (const fila of html.split(/<tr style="text-align: center/).slice(1)) {
    // Desde dic-2026 el código va dentro de un enlace al cuadro y los nombres en <div class="sch-nom">
    const f = fila.replace(/<br\s*\/?>/gi, '<br>').replace(/<a href="gs\.php[^"]*">([^<]*)<\/a>/g, '$1');
    const m = f.match(/<td class="[^"]*">([^<]+?)\s*<br>([^<]*)<br>[A-Z]?(\d{1,2})([A-Z]{3})<br>(\d{1,2}:\d{2})?/);
    if (!m) continue;
    const sch = [...f.matchAll(/<div class="sch-nom">([^<]+)<\/div>/g)].map((x) => sinTags(x[1]).trim());
    const nombres = sch.length ? sch : [...f.matchAll(/<br>([^<]+)<\/td>/g)].map((x) => sinTags(x[1]).trim());
    const i = nombres.findIndex((n) => n.toLowerCase() === yo.toLowerCase());
    if (i < 0 || nombres.length < 2) continue;
    const mes = MESES_KTK.indexOf(m[4]);
    if (mes < 0) continue;
    // El año no viene: el más cercano a hoy (un partido de enero visto en diciembre es del año siguiente)
    let anio = hoy.getFullYear();
    const dif = mes - hoy.getMonth();
    if (dif < -6) anio++; else if (dif > 6) anio--;
    const dia = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(+m[3]).padStart(2, '0')}`;
    r.push({ track: sinTags(m[1]).trim(), rival: nombres[i === 0 ? nombres.length - 1 : 0], pista: sinTags(m[2]).trim() || undefined,
      fecha: m[5] ? `${dia}T${m[5].padStart(5, '0')}` : dia });
  }
  return r;
}

// ---------- Cuadros (gs.php): el rival real de un partido pendiente ----------
// La lista de pendientes de KTK (schedule.php) no se actualiza cuando se resuelve el cruce
// previo ("Gio / Udakorn"); el cuadro sí. Cada ronda empieza por "Fecha Límite: DD-MM-YYYY".
export function leerCuadro(html) {
  return html.split(/Fecha L(?:í|&iacute;|i)mite:/).slice(1).map((sec) => {
    const limite = (sec.match(/^\s*(?:<[^>]+>\s*)*(\d\d)-(\d\d)-(\d{4})/) || []);
    // Formato nuevo (dic-2026): <div class="gs-linea gs-gan|gs-per|"> con enlace, "Bye" o vacío (por decidir)
    const jugadores = sec.includes('gs-linea')
      ? [...sec.matchAll(/<div class="gs-linea([^"]*)"[^>]*>([\s\S]*?)<span class="gs-pos"/g)].map((m) => ({
        nombre: sinTags(m[2]).trim(), gano: /gs-gan/.test(m[1]) }))
      : [...sec.matchAll(/<div style="([^"]*)">\s*(?:<span[^>]*><\/span>\s*)?<a href="user_details\.php\?id=\d+">(?:<span[^>]*>)?([^<]+)/g)]
        .map((m) => ({ nombre: sinTags(m[2]), gano: /#5E1919/i.test(m[1]) && !/opacity:\s*0?\.4/.test(m[1]) }));
    return { limite: limite[3] ? `${limite[3]}-${limite[2]}-${limite[1]}` : '', jugadores };
  });
}

function indiceRonda(ronda, total) {
  const desdeFinal = { F: 1, SF: 2, QF: 3 }[ronda];
  if (desdeFinal) return total - desdeFinal;
  const n = ronda.match(/^(\d+)R$/);
  return n ? +n[1] - 1 : -1;
}

// Devuelve { rival, fechaLimite } del partido de `yo` en esa ronda, o null si no se puede saber
export function rivalEnCuadro(rondas, ronda, yo) {
  const k = indiceRonda(ronda, rondas.length);
  if (k < 0 || k >= rondas.length) return null;
  const fechaLimite = rondas[k].limite;
  const pos = (lista) => lista.findIndex((j) => j.nombre.toLowerCase() === yo.toLowerCase());
  if (k === 0) {
    const i = pos(rondas[0].jugadores);
    const r = i >= 0 && rondas[0].jugadores[i ^ 1];
    return r ? { rival: r.nombre, fechaLimite } : null;
  }
  // El rival sale del otro partido de mi lado del cuadro en la ronda anterior
  const prev = rondas[k - 1].jugadores;
  const i = pos(prev);
  if (i < 0) return null;
  const otro = ((i >> 1) ^ 1) * 2;
  const [a, b] = [prev[otro], prev[otro + 1]];
  if (!a || !b) return null;
  const ganador = [a, b].find((j) => j.gano);
  if (!ganador && (!a.nombre || !b.nombre)) return null;
  return { rival: ganador ? ganador.nombre : `${a.nombre} / ${b.nombre}`, fechaLimite };
}

async function cuadrosPorTorneo() {
  const h = await (await pedir('/gs.php')).text();
  const ids = [...new Set([...h.matchAll(/gs\.php\?gs=(\d+)/g)].map((m) => +m[1]))].sort((a, b) => b - a).slice(0, 12);
  const mapa = {};
  for (const id of ids) {
    const html = await (await pedir(`/gs.php?gs=${id}`)).text();
    const texto = sinTags(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')).replace(/\s+/g, ' ');
    // El nombre del torneo es el que aparece antes en la página (el menú puede nombrar otros)
    let mejor = null;
    for (const [cod, nombre] of Object.entries(NOMBRES)) {
      const m = texto.match(new RegExp(`(?:^|[^\\w])${nombre} (\\d{4})(?!\\d)`));
      if (m && (!mejor || m.index < mejor.i)) mejor = { i: m.index, clave: `${cod} ${m[1]}` };
    }
    if (mejor && !mapa[mejor.clave]) mapa[mejor.clave] = html;
  }
  return mapa;
}

// Corrige el rival (y añade la fecha límite) de los pendientes de cuadro con lo que dice el cuadro
async function corregirPendientes(pendientes, yo) {
  if (!pendientes.some((p) => /^\S+ \d{4} \S+$/.test(p.track))) return pendientes;
  let cuadros;
  try { cuadros = await cuadrosPorTorneo(); } catch (e) { console.log(`::warning title=KTK::No se pudieron leer los cuadros: ${e.message}`); return pendientes; }
  return pendientes.map((p) => {
    const [cod, anio, ronda] = p.track.split(/\s+/);
    const html = cuadros[`${cod} ${anio}`];
    const r = html && ronda && rivalEnCuadro(leerCuadro(html), ronda, yo);
    return r ? { ...p, rival: r.rival, ...(r.fechaLimite ? { fechaLimite: r.fechaLimite } : {}) } : p;
  });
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
    t.partidos.push({ fecha: p.fecha || '', ronda, rival: p.rival, ...(p.pista ? { pista: p.pista } : {}), ...(p.fechaLimite ? { fechaLimite: p.fechaLimite } : {}) });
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
    const cuadro = leerCuadro(await readFile(new URL('./fixtures/ktk-cuadro.html', import.meta.url), 'utf8'));
    pendientes = [{ rival: 'Gio / Udakorn', track: 'USO 2026 SF' }, { rival: 'Flo', track: 'TO 2026 1R' }]
      .map((p) => { const r = p.track.startsWith('USO') && rivalEnCuadro(cuadro, 'SF', 'Gonabadiaurresti'); return r ? { ...p, ...r } : p; });
    ranking = { posicion: 6, puntos: 4060 };
  } else {
    const { KTK_USER, KTK_PASS } = process.env;
    if (!KTK_USER || !KTK_PASS) throw new Error('Faltan los secretos KTK_USER y KTK_PASS');
    await login(KTK_USER.trim(), KTK_PASS.trim());
    filas = await leerPartidos();
    if (!filas.length) throw new Error('KTK: no se leyó ningún partido (¿ha cambiado la web?)');
    const yo = process.env.KTK_NOMBRE || KTK_USER;
    pendientes = await corregirPendientes(await leerPendientes(yo), yo);
    ranking = await leerRanking(yo);
  }
  const datos = construir(filas, pendientes, ranking, previo);
  await writeFile(RUTA, JSON.stringify(datos, null, 2) + '\n');
  console.log(`::notice title=KTK::${filas.length} partidos, ${pendientes.length} pendientes, ranking ${ranking ? '#' + ranking.posicion : 'no encontrado'}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { const c = e.cause ? ` (${e.cause.code || ''} ${e.cause.message || ''} en ${e.cause.host || e.cause.hostname || ''})` : ''; console.error(`::error title=KTK::${e.message}${c}`); console.error(e.stack); process.exit(1); });
