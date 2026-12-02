// Revisión de la RFET (iSQUAD): ranking nacional mes a mes, torneos jugados y torneos inscritos.
// Actualiza data/federado.json. Solo lectura.
//
//   RFET_ID_JUGADOR=...                      ficha pública: ranking y torneos jugados
//   ISQUAD_USER=... ISQUAD_PASS=...          (opcional) torneos en los que estás inscrito
//   node scripts/rfet.mjs [--fixture ruta.json]
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const RUTA = new URL('../data/federado.json', import.meta.url);
const FICHA = 'https://tenis.isquad.es/tenis_ficha_jugador_ranking.php';
const UA = { 'user-agent': 'Mozilla/5.0 (mi-tenis; revision diaria)' };
const RONDAS = { 1: 'F', 2: 'SF', 4: 'QF', 8: 'R16', 16: 'R32', 32: 'R64', 64: 'R128', 99: 'Liga' };

// ---------- Utilidades ----------
const SIGLAS = new Set(['CTP', 'ITF', 'IBP', 'XL', 'KIO', 'CT', 'RFET', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'LV', 'XXXIX', 'X']);
const MENORES = new Set(['de', 'del', 'y', 'por', 'a']);
export function titulo(s) {
  return String(s).replace(/[`´]+/g, '"').replace(/\s+/g, ' ').trim().split(' ').map((w, i) => {
    const base = w.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').toUpperCase();
    if (SIGLAS.has(base)) return w.toUpperCase();
    if (i && MENORES.has(w.toLowerCase())) return w.toLowerCase();
    return w.toLocaleLowerCase('es').replace(/(^|[-("'])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('es'));
  }).join(' ');
}
const sinAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const isoDe = (dmy) => { const [d, m, y] = dmy.split('/'); return `${y}-${m}-${d}`; };
const slug = (s) => sinAcentos(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

// ---------- Lectura ----------
// Página pública de la RFET con el ranking vigente: "Cierre a 31 de octubre de 2026 (versión 4)".
// Es la señal de que ha salido un ranking nuevo (la lista de iSQUAD está protegida y no se usa).
const CLASIFICACION = 'https://www.rfet.es/es/clasificacion-nacional.html';
const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function leerVigente(html) {
  const m = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
    .match(/Cierre a (\d{1,2}) de (\p{L}+) de (\d{4})\s*\(versi[oó]n (\d+)\)/iu);
  const mes = m && MESES_ES.indexOf(m[2].toLowerCase());
  if (!m || mes < 0) return null;
  const fecha = new Date(Date.UTC(+m[3], mes + 1, 0)).toISOString().slice(0, 10);
  return { fecha, version: +m[4], texto: m[0] };
}
async function rankingVigente() {
  const r = await fetch(CLASIFICACION, { headers: UA });
  if (!r.ok) throw new Error(`rfet.es ${r.status}`);
  const v = leerVigente(new TextDecoder('windows-1252').decode(await r.arrayBuffer()));
  if (!v) throw new Error('rfet.es: no aparece el cierre vigente');
  return v;
}

async function leerFicha(idJugador, idRanking) {
  const h = await (await fetch(`${FICHA}?id_jugador=${idJugador}&id_ranking=${idRanking}`, { headers: UA })).text();
  const valor = (etiqueta) => (h.match(new RegExp(etiqueta + '<\\/span>\\s*<span class="stat-value">([^<]+)<')) || [])[1]?.trim();
  const datos = h.match(/const tournamentsData = (\[[\s\S]*?\]);\s*\n/);
  return {
    posicion: parseInt(valor('Ranking Nacional'), 10) || null,
    puntos: parseFloat((valor('Puntos Totales') || '').replace('.', '').replace(',', '.')) || null,
    categoria: valor('Categor[ií]a') || null,
    torneos: datos ? JSON.parse(datos[1]) : null,
  };
}

// Inicio de sesión en iSQUAD para ver las inscripciones (opcional; si falla, se sigue sin ellas)
async function leerInscripciones(user, pass) {
  const jar = new Map();
  const pedir = async (url, opts = {}) => {
    let u = url;
    for (let i = 0; i < 10; i++) {
      const host = new URL(u).host;
      const cookie = [...(jar.get(host) || new Map())].map(([k, v]) => `${k}=${v}`).join('; ');
      const r = await fetch(u, { ...opts, redirect: 'manual', headers: { ...UA, ...(opts.headers || {}), cookie } });
      for (const c of r.headers.getSetCookie?.() || []) {
        const [kv] = c.split(';'); const [k, v] = kv.split(/=(.*)/s);
        if (!jar.has(host)) jar.set(host, new Map());
        jar.get(host).set(k.trim(), v);
      }
      const loc = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && loc) { u = new URL(loc, u).href; opts = { headers: opts.headers }; continue; }
      return { r, url: u };
    }
    throw new Error('demasiadas redirecciones');
  };
  const login = 'https://tenis.isquad.es/loginunico.php';
  const p1 = await (await pedir(login)).r.text();
  const csrf = (p1.match(/name="csrf_token" value="([^"]+)"/) || [])[1];
  const { r: r2 } = await pedir(login, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ csrf_token: csrf || '', login: user, password: pass }),
  });
  const p2 = await r2.text();
  const entrar = (p2.match(/href="([^"]*ir=deportista[^"]*)"/) || [])[1];
  if (!entrar) throw new Error('iSQUAD: no se pudo iniciar sesión (¿doble factor o contraseña?)');
  await pedir(new URL(entrar.replace(/&amp;/g, '&'), login).href);
  const { r: r3 } = await pedir('https://tenis.misquad.es/json/api/call.php/campeonatos/inscripcion/datatable', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-requested-with': 'XMLHttpRequest' }, body: 'page=1',
  });
  const j = await r3.json();
  return (Array.isArray(j) ? j : j.data || []).filter((c) => c.inscrito == 1 && !c.inscripcion?.es_baja && !c.inscripcion?.cancelada);
}

// ---------- Conversión ----------
export function torneosDeFicha(lista) {
  return lista.filter((t) => t.tipo === 'torneo').map((t) => {
    const previa = /^previa/i.test(t.categoria || '');
    const fechaInicio = isoDe(t.fecha_mostrar), fechaFin = isoDe(t.fecha_fin);
    const partidos = [];
    let wo = false;
    for (const p of t.partidos || []) {
      if (p.rival === 'BYE') continue;
      if (/^WO/i.test(p.estado)) { wo = true; continue; }
      const r = RONDAS[+p.ronda] || `Ronda ${p.ronda}`;
      partidos.push({
        fecha: fechaInicio,
        ronda: previa ? `Previa ${r}` : r,
        rival: titulo(p.rival),
        ...(p.estado === 'G' || p.estado === 'P' ? { ganado: p.estado === 'G', resultado: p.estado === 'G' ? 'Victoria' : 'Derrota' } : {}),
        ...(+p.rival_posicion ? { rankingRival: String(p.rival_posicion) } : {}),
      });
    }
    return {
      id: `rfet-${fechaInicio}-${slug(t.nombre)}`, origen: 'rfet', nombre: titulo(t.nombre),
      fechaInicio, fechaFin, estado: 'jugado', puntosGanados: t.puntos || 0,
      ...(t.es_computable ? {} : { noComputa: true }), ...(wo ? { nota: 'W.O. justificado' } : {}), partidos,
    };
  });
}

// Mezcla los resultados del Excel (marcadores) con los partidos de la RFET
export function mezclarExcel(torneos, excel) {
  const quedan = [];
  for (const x of excel) {
    const t = torneos.find((t) => x.fechaInicio >= t.fechaInicio.slice(0, 7) && x.fechaInicio <= t.fechaFin.slice(0, 7) &&
      x.partidos.some((px) => t.partidos.some((pt) => coincide(px.rival, pt.rival))));
    if (!t) { quedan.push(x); continue; }
    for (const px of x.partidos) {
      const pt = t.partidos.find((pt) => coincide(px.rival, pt.rival));
      if (pt && px.resultado) pt.resultado = px.resultado;
    }
  }
  return quedan;
}
function coincide(corto, largo) {
  const a = sinAcentos(corto).split(/[\s-]+/).filter(Boolean), b = new Set(sinAcentos(largo).split(/[\s-]+/));
  return a.length > 0 && a.every((w) => b.has(w));
}

// ---------- Principal ----------
async function main() {
  const previo = JSON.parse(await readFile(RUTA, 'utf8'));
  const excel = (previo.torneos || []).filter((t) => t.origen === 'excel');
  const manualesOtros = (previo.torneos || []).filter((t) => !['excel', 'rfet', 'rfet-insc'].includes(t.origen));
  const estado = { fecha: new Date().toISOString() };
  let ranking = previo.ranking || [];
  let vigente = previo.rankingVigente || null;
  let jugados = (previo.torneos || []).filter((t) => t.origen === 'rfet');
  let inscritos = (previo.torneos || []).filter((t) => t.origen === 'rfet-insc');

  const fixture = process.argv.indexOf('--fixture');
  if (fixture > 0) {
    jugados = torneosDeFicha(JSON.parse(await readFile(process.argv[fixture + 1], 'utf8')));
  } else {
    const id = process.env.RFET_ID_JUGADOR;
    if (!id) throw new Error('Falta RFET_ID_JUGADOR');
    // La lista de rankings de iSQUAD está protegida contra accesos automáticos (403) y no se fuerza:
    // se refresca la ficha del último ranking conocido. Los meses nuevos los mete Gonzalo en la app,
    // que le avisa cuando cierra cada mes.
    const ult = ranking.at(-1);
    if (!ult?.idRanking) throw new Error('No hay ranking previo con idRanking');
    const meses = new Map([[ult.fecha, { id: ult.idRanking }]]);
    const fechas = [...meses.keys()].sort();
    const ultima = fechas.at(-1);
    for (const fecha of fechas) {
      const ya = ranking.find((r) => r.fecha === fecha);
      if (ya && fecha !== ultima && ya.idRanking === meses.get(fecha).id) continue;
      const f = await leerFicha(id, meses.get(fecha).id);
      if (!f.posicion) continue;
      ranking = ranking.filter((r) => r.fecha !== fecha);
      ranking.push({ fecha, posicion: f.posicion, puntos: f.puntos, categoria: f.categoria, idRanking: meses.get(fecha).id });
      if (fecha === ultima && f.torneos) jugados = torneosDeFicha(f.torneos);
    }
    estado.ranking = ultima;
    try {
      const v = await rankingVigente();
      const previa = previo.rankingVigente;
      vigente = { ...v, desde: previa?.fecha === v.fecha && previa?.version === v.version ? previa.desde : new Date().toISOString() };
    } catch (e) {
      console.log(`::warning title=RFET ranking vigente::${e.cause?.code || e.message}`);
    }
    if (!process.env.ISQUAD_USER || !process.env.ISQUAD_PASS) {
      console.log('::warning title=RFET inscripciones::Faltan ISQUAD_USER/ISQUAD_PASS en este ordenador: no se revisan inscripciones ni cuadros');
      estado.inscripciones = 'sin-credenciales';
    }
    if (process.env.ISQUAD_USER && process.env.ISQUAD_PASS) {
      try {
        const hoy = new Date().toISOString().slice(0, 10);
        inscritos = (await leerInscripciones(process.env.ISQUAD_USER, process.env.ISQUAD_PASS))
          .filter((c) => c.fecha_fin >= hoy)
          .map((c) => ({
            id: `rfet-insc-${c.id_competicion}`, origen: 'rfet-insc', nombre: titulo(c.nombre_competicion),
            fechaInicio: c.fecha_inicio, fechaFin: c.fecha_fin, estado: 'proximo', categoria: c.edad,
            enlace: `https://resultadostenis.isquad.es/1/campeonato/${c.id_campeonato}`, partidos: [],
            ...(c.inscripcion?.fecha_cuadro ? { cuadroPublicado: c.inscripcion.fecha_cuadro.replace(' ', 'T') } : {}),
          }));
        estado.inscripciones = 'ok';
      } catch (e) {
        estado.inscripciones = e.message;
        console.log(`::warning title=RFET inscripciones::${e.message}`);
      }
    }
  }
  // Las inscripciones ya pasadas se quitan
  const hoy = new Date().toISOString().slice(0, 10);
  inscritos = inscritos.filter((t) => t.fechaFin >= hoy);

  const excelSinPareja = mezclarExcel(jugados, excel.map((t) => structuredClone(t)));
  const datos = {
    actualizado: new Date().toISOString(),
    estadoRevision: estado,
    ranking: ranking.sort((a, b) => a.fecha.localeCompare(b.fecha)),
    ...(vigente ? { rankingVigente: vigente } : {}),
    // El Excel se guarda entero para no perder marcadores; la app oculta los que ya vienen de la RFET
    torneos: [...excel.map((t) => ({ ...t, oculto: !excelSinPareja.some((x) => x.id === t.id) })), ...jugados, ...inscritos, ...manualesOtros],
  };
  await writeFile(RUTA, JSON.stringify(datos, null, 2) + '\n');
  console.log(`::notice title=RFET::ranking ${ranking.length} meses, ${jugados.length} torneos jugados, ${inscritos.length} inscritos, ${excelSinPareja.length} del Excel sin pareja`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { const c = e.cause ? ` (${e.cause.code || ''} ${e.cause.message || ''} en ${e.cause.host || e.cause.hostname || ''})` : ''; console.error(`::error title=RFET::${e.message}${c}`); process.exit(1); });
