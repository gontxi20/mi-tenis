'use strict';

// ---------- Estado ----------
const MANUAL_KEY = 'mitenis.manual.v1';
const UI_KEY = 'mitenis.ui.v1';
const estado = {
  seccion: 'federado',
  vista: 'proximos',
  metricaRanking: 'posicion',
  rivalAbierto: null,
  verGanados: false,
  datos: { federado: null, otros: null },
};

const leerLS = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const escribirLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

Object.assign(estado, leerLS(UI_KEY, {}));

// Partidos añadidos a mano: [{id, seccion, competicion, torneo, fecha, ronda, rival, resultado, ganado}]
let manuales = leerLS(MANUAL_KEY, []);

// Entrenos semanales: [{id, dia (0=domingo…6=sábado), inicio 'HH:MM', fin 'HH:MM', nombre}]
const ENTRENOS_KEY = 'mitenis.entrenos.v1';
let entrenos = leerLS(ENTRENOS_KEY, [{ id: 'e1', dia: 4, inicio: '19:00', fin: '21:00', nombre: 'Entreno oficial' }]);
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SEMANAS_ENTRENOS = 3; // cuántas semanas de entrenos se ven en Próximos

// Fotos: [{id, clave (partido o recuerdo), ruta}] · Recuerdos: [{id, titulo, fecha, texto}]
const FOTOS_KEY = 'mitenis.fotos.v1', RECUERDOS_KEY = 'mitenis.recuerdos.v1';
let fotos = leerLS(FOTOS_KEY, []);
let recuerdos = leerLS(RECUERDOS_KEY, []);
// Correcciones a torneos y partidos que vienen de RFET, KTK o el Excel: [{id: 'T:<torneo>' | 'P:<clave>', ...campos}]
// Se guardan aparte, así la revisión diaria nunca las pisa.
// Torneos apuntados a mano (sin partidos aún): [{id, seccion, nombre, tipo, fechaInicio, fechaFin, sede}]
const TORNEOS_KEY = 'mitenis.torneos.v1';
let torneosMan = leerLS(TORNEOS_KEY, []);
const CORR_KEY = 'mitenis.correcciones.v1';
let correcciones = leerLS(CORR_KEY, []);
// Ranking RFET metido a mano cuando sale el del mes: [{id: 'R:<fecha fin de mes>', fecha, posicion, puntos}]
const RANKS_KEY = 'mitenis.rankings.v1', POSPUESTO_KEY = 'mitenis.ranking.pospuesto';
let rankingsMan = leerLS(RANKS_KEY, []);
const RFET_RANKING = 'https://resultadostenis.isquad.es/1/ranking/1m';
// Dónde se guardan las imágenes: carpeta fotos/ del propio repo (público, elegido por Gonzalo)
const FOTOS_REPO = 'gontxi20/mi-tenis', FOTOS_CARPETA = 'fotos';

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hoy = () => new Date();
const fFecha = (iso, conHora = false) => {
  if (!iso) return '';
  if (/^\d{4}-\d{2}$/.test(iso)) return new Date(iso + '-15').toLocaleString('es-ES', { month: 'short', year: 'numeric' });
  const d = new Date(iso);
  const opts = { day: 'numeric', month: 'short', year: 'numeric' };
  if (conHora && iso.includes('T')) Object.assign(opts, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('es-ES', opts);
};
const jugado = (p) => !!p.resultado;
const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fDia = (iso) => {
  const h = isoLocal(hoy()), m = isoLocal(new Date(Date.now() + 864e5));
  if (iso === h) return 'Hoy';
  if (iso === m) return 'Mañana';
  const t = new Date(iso + 'T12:00').toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const fCorta = (iso) => iso ? new Date(iso.length === 10 ? iso + 'T12:00' : iso).toLocaleString('es-ES', { day: 'numeric', month: 'short' }) : '';

function torneosDe(seccion) {
  const base = (estado.datos[seccion]?.torneos || []).filter((t) => !t.oculto).map((t) => ({ ...t, partidos: [...(t.partidos || [])] }));
  for (const t of torneosMan.filter((t) => t.seccion === seccion)) {
    base.push({ ...t, competicion: seccion === 'federado' ? 'Federado' : 'Social', partidos: [], manual: true, torneoMan: true });
  }
  // Mezcla los partidos manuales, agrupados por torneo
  for (const m of manuales.filter((m) => m.seccion === seccion)) {
    let t = (m.torneoId && base.find((t) => t.id === m.torneoId)) || base.find((t) => t.nombre === m.torneo);
    if (!t) {
      t = { id: 'man-' + m.torneo, nombre: m.torneo, competicion: m.competicion, partidos: [], manual: true };
      base.push(t);
    }
    t.partidos.push({ ...m, manual: true });
  }
  const corr = new Map(correcciones.map((c) => [c.id, c]));
  for (const t of base) {
    // La clave se calcula con los datos originales: así las fotos y correcciones no se pierden al editar
    for (const p of t.partidos) p.clave ||= p.manual ? p.id : [t.id, p.fecha || '', p.ronda || '', p.rival || ''].join('|');
    t.partidos = t.partidos.map((p) => {
      const c = corr.get('P:' + p.clave);
      return c ? { ...p, ...campos(c), corregido: true } : p;
    });
    const ct = corr.get('T:' + t.id);
    if (ct) Object.assign(t, campos(ct), { corregido: true });
    t.partidos.sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
    const fechas = t.partidos.map((p) => p.fecha).filter(Boolean).sort();
    t.fechaInicio ||= fechas[0]?.slice(0, 10);
    t.fechaFin ||= fechas.at(-1)?.slice(0, 10);
    const pendientes = t.partidos.some((p) => !jugado(p));
    const fin = t.fechaFin && t.fechaFin.length === 10 ? new Date(t.fechaFin + 'T23:59') : null;
    // Se acaba el torneo: perdiste una eliminatoria o ya jugaste la final
    const cerrado = t.partidos.some((p) => jugado(p) && ((!p.ganado && esEliminatoria(p.ronda)) || esFinal(p.ronda)));
    // Partidos sueltos apuntados a mano (sin torneo creado) con todo jugado: ya es histórico
    const terminadoAMano = t.manual && !t.torneoMan && !t.estado && t.partidos.length && !pendientes;
    t.esProximo = !cerrado && (t.estado === 'proximo' || pendientes || (!terminadoAMano && !!fin && fin >= hoy()));
  }
  return base;
}

// Las correcciones antiguas de partidos apuntados a mano se pasan al propio partido
function integrarCorreccionesManuales() {
  if (esLectura()) return;
  let hay = false;
  for (const c of correcciones.filter((c) => c.id.startsWith('P:'))) {
    const id = c.id.slice(2);
    if (!manuales.some((m) => m.id === id)) continue;
    manuales = manuales.map((m) => m.id === id ? { ...m, ...campos(c), subido: false } : m);
    borrados.add(c.id); correcciones = correcciones.filter((x) => x.id !== c.id); hay = true;
  }
  if (hay) guardar();
}
// Campos de una corrección (sin los de control)
const campos = ({ id, subido, ...c }) => c;

function partidosDe(seccion) {
  return torneosDe(seccion).flatMap((t) => t.partidos.map((p) => ({ ...p, torneo: t.nombre, competicion: t.competicion || t.categoria, federado: esFederado(t), torneoId: t.id })));
}

// Tipo de torneo federado (colores como en el Excel)
const TIPOS = {
  REG: 'Federado', CAMP: 'Cto. Bizkaia/Euskadi', IBP: 'IBP', ITF: 'ITF', CHG: 'Challenger', ATP: 'ATP',
};
function tipoTorneo(t) {
  if (t.tipo && TIPOS[t.tipo]) return t.tipo;
  const n = t.nombre || '';
  if (/challenger/i.test(n)) return 'CHG';
  if (/\bATP\b/.test(n)) return 'ATP';
  if (/\bITF\b|\bM(15|25)\b|futures/i.test(n)) return 'ITF';
  if (/\bIBP\b/i.test(n)) return 'IBP';
  if (/(campeonato|cto\.?)\s+(de\s+)?(bizkaia|vizcaya|euskadi)|masters bizkaia/i.test(n)) return 'CAMP';
  return 'REG';
}
const leyendaTipos = () => `<div class="leyenda">${Object.entries(TIPOS).map(([k, v]) => `<span class="tt tt-${k}">${v}</span>`).join('')}</div>`;

// Campeón: ganó el partido de la final
const esCampeon = (t) => t.partidos.some((p) => /^(f|final)$/i.test((p.ronda || '').trim()) && p.ganado);
const esFinalista = (t) => t.partidos.some((p) => /^(f|final)$/i.test((p.ronda || '').trim()) && jugado(p) && !p.ganado);

// ---------- Componentes ----------
function htmlPartido(p, mostrarTorneo = false) {
  const cls = !jugado(p) ? 'p' : p.ganado ? 'w' : 'l';
  const letra = !jugado(p) ? '·' : p.ganado ? 'V' : 'D';
  const sub = [mostrarTorneo ? p.torneo : null, p.ronda, fFecha(p.fecha, !jugado(p)), !p.fecha && p.fechaLimite ? `jugar antes del ${fFecha(p.fechaLimite)}` : null, p.pista, p.rankingRival ? `rk ${p.rankingRival}` : null].filter(Boolean).join(' · ');
  return `<div class="partido">
    <span class="wl ${cls}" aria-label="${!jugado(p) ? 'Pendiente' : p.ganado ? 'Victoria' : 'Derrota'}">${letra}</span>
    <div class="info"><div class="rival">${esc(p.rival)}</div><div class="meta">${esc(sub)}</div>
    ${htmlFotos(fotosDe(p.clave))}
    <div class="acc-partido">${jugado(p) ? `<button class="mini-link" data-foto="${esc(p.clave)}">📷 Foto</button>
      <button class="mini-link" data-a-recuerdo="${esc(p.clave)}">⭐ A recuerdos</button>` : ''}
    ${!jugado(p) && p.manual && empezado(p) ? `<button class="mini pri" data-resultado="${esc(p.id)}">🎾 Poner resultado</button>` : ''}
    ${p.clave ? `<button class="mini-link" data-editar-partido="${esc(p.clave)}">✏️ Editar</button>` : ''}
    ${p.manual ? `<button class="borrar" data-borrar="${esc(p.id)}">Borrar</button>` : ''}</div></div>
    <span class="res">${esc(p.resultado || '')}</span>
  </div>`;
}

// Rondas de cuadro (no liga ni grupos): perder ahí te elimina
const esFinal = (r) => /^(f|final)$/i.test((r || '').trim());
const esEliminatoria = (r) => !!r && !/grupo|jornada|liga|amistoso|reto|consolaci/i.test(r);
// Un partido programado ya ha empezado (se puede poner el resultado)
const empezado = (p) => !!p.fecha && new Date(p.fecha.length === 10 ? p.fecha + 'T00:00' : p.fecha) <= hoy();
const RONDAS_ORDEN = ['1ª ronda', '2ª ronda', '3ª ronda', 'Octavos', 'Cuartos', 'Semifinal', 'Final'];
const siguienteRonda = (r) => { const i = RONDAS_ORDEN.indexOf(r); return i >= 0 && i < RONDAS_ORDEN.length - 1 ? RONDAS_ORDEN[i + 1] : null; };

const esFederado = (t) => !t.competicion && !t.manual || t.competicion === 'Federado';

function chipTorneo(t) {
  if (esFederado(t)) { const k = tipoTorneo(t); return `<span class="tt tt-${k}">${TIPOS[k]}</span>`; }
  const e = t.competicion || t.categoria;
  return e ? `<span class="badge">${esc(e)}</span>` : '';
}

function fechasTorneo(t) {
  return fFecha(t.fechaInicio) + (t.fechaFin && t.fechaFin !== t.fechaInicio ? ' – ' + fFecha(t.fechaFin) : '');
}

// Resumen de una línea: cómo le fue en el torneo
function resumenTorneo(t) {
  if (esCampeon(t)) return '🏆 Campeón';
  if (esFinalista(t)) return 'Finalista';
  const ps = t.partidos.filter(jugado);
  if (!ps.length) return '';
  const v = ps.filter((p) => p.ganado).length;
  return `${v}V · ${ps.length - v}D`;
}

// Contenido que se ve al abrir un torneo
function detalleTorneo(t) {
  const puntos = t.puntosGanados ? `<span class="badge">+${String(t.puntosGanados).replace('.', ',')} pts</span>` : '';
  return `<div class="det">
    <div class="meta">${esc([t.sede, fechasTorneo(t)].filter(Boolean).join(' · '))} ${puntos}</div>
    ${t.nota ? `<div class="meta">${esc(t.nota)}</div>` : ''}
    ${t.cuadroPublicado && t.esProximo ? `<div class="aviso-cuadro">📋 Cuadro publicado el ${esc(fFecha(t.cuadroPublicado))}: mira tu día y hora</div>` : ''}
    ${t.enlace ? `<div class="meta"><a href="${esc(t.enlace)}" target="_blank" rel="noopener">Ver cuadro y orden de juego ›</a></div>` : ''}
    <div class="acc-torneo"><button class="mini pri" data-anadir-partido="${esc(t.id)}">+ Programar partido</button>
    <button class="mini" data-editar-torneo="${esc(t.id)}">✏️ Editar torneo</button>
    ${t.torneoMan ? `<button class="mini" data-borrar-torneo="${esc(t.id)}">🗑️ Borrar</button>` : ''}
    ${t.partidos.some(jugado) ? `<button class="mini" data-torneo-recuerdo="${esc(t.id)}">⭐ A recuerdos</button>` : ''}</div>
    ${t.corregido ? '<div class="meta">✏️ Corregido por ti</div>' : ''}
    ${t.partidos.length ? t.partidos.map((p) => htmlPartido(p)).join('') : '<div class="meta">Sin partidos todavía</div>'}
  </div>`;
}

// Torneo plegado (Histórico, Stats): una línea, y al pulsar se despliega
function htmlTorneo(t) {
  const tipo = esFederado(t) ? tipoTorneo(t) : null;
  const res = resumenTorneo(t);
  return `<details class="card plegable${tipo ? ' tc tc-' + tipo : ''}"${estado.torneoAbierto === t.id ? ' open' : ''}>
    <summary><div class="sum-main"><div class="sum-t">${esc(t.nombre)}</div>
      <div class="meta">${chipTorneo(t)}${esc(fechasTorneo(t))}</div></div>
      ${res ? `<span class="sum-r${esCampeon(t) ? ' oro' : ''}">${esc(res)}</span>` : ''}</summary>
    ${detalleTorneo(t)}
  </details>`;
}

function avisoDatos(...secciones) {
  const partes = secciones.map((s) => {
    const d = estado.datos[s];
    return d?.actualizado ? `${s === 'federado' ? 'RFET' : 'KTK'}: ${fFecha(d.actualizado, true)}` : null;
  }).filter(Boolean);
  return partes.length ? `<div class="revision">Última revisión · ${partes.join(' · ')}</div>` : '';
}

// ---------- Agenda (Próximos) ----------
function sesionesEntreno() {
  const r = [], h = hoy(), ahora = h.toTimeString().slice(0, 5);
  for (let i = 0; i < SEMANAS_ENTRENOS * 7; i++) {
    const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + i);
    for (const e of entrenos) {
      if (+e.dia !== d.getDay()) continue;
      if (i === 0 && e.fin && ahora > e.fin) continue; // el de hoy ya terminó
      r.push({ dia: isoLocal(d), hora: e.inicio || '', tipo: 'entreno', e });
    }
  }
  return r;
}

function itemTorneo(t) {
  const hoyIso = isoLocal(hoy());
  const pend = t.partidos.filter((p) => !jugado(p));
  const sig = pend.filter((p) => p.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha))[0]
    || pend.find((p) => p.fechaLimite) || pend[0];
  let dia = '', hora = '';
  if (sig?.fecha) { dia = sig.fecha.slice(0, 10); hora = sig.fecha.length > 10 ? sig.fecha.slice(11, 16) : ''; }
  else if (sig?.fechaLimite) dia = sig.fechaLimite;
  else dia = t.fechaInicio && t.fechaInicio.length === 10 ? t.fechaInicio : hoyIso;
  if (dia < hoyIso) { dia = hoyIso; hora = ''; }
  return { dia, hora, tipo: 'torneo', t, sig };
}

function htmlItem(it) {
  if (it.tipo === 'entreno') {
    return `<div class="ag-item entreno"><span class="hora">${esc(it.hora)}</span>
      <div class="sum-main"><div class="sum-t">🎾 ${esc(it.e.nombre || 'Entreno')}</div>
      <div class="meta">${esc([it.e.inicio, it.e.fin].filter(Boolean).join('–'))}</div></div></div>`;
  }
  const t = it.t, p = it.sig;
  const tipo = esFederado(t) ? tipoTorneo(t) : null;
  const linea = p
    ? [p.ronda, p.rival ? 'vs ' + p.rival : null, !p.fecha && p.fechaLimite ? 'antes del ' + fCorta(p.fechaLimite) : null].filter(Boolean).join(' · ')
    : fechasTorneo(t);
  return `<details class="ag-item plegable${tipo ? ' tc tc-' + tipo : ''}"${estado.torneoAbierto === t.id ? ' open' : ''}>
    <summary><span class="hora">${it.hora ? esc(it.hora) : '<span class="ico-t">🏆</span>'}</span>
      <div class="sum-main"><div class="sum-t">${esc(t.nombre)}</div>
      <div class="meta">${chipTorneo(t)}${esc(linea)}</div>
      ${t.cuadroPublicado ? '<div class="meta cuadro-ok">📋 Cuadro publicado</div>' : ''}</div></summary>
    ${detalleTorneo(t)}
  </details>`;
}

// ---------- Vistas ----------
// ---------- Puntos a defender (RFET) ----------
// El ranking RFET suma los puntos de los últimos 12 meses: lo que sumaste en un torneo
// deja de contar un año después de que terminara, salvo que lo vuelvas a sumar.
function puntosADefender() {
  const hoyIso = isoLocal(hoy());
  const unAno = (iso) => { const d = new Date(iso.length === 7 ? iso + '-28T12:00' : iso.slice(0, 10) + 'T12:00'); d.setFullYear(d.getFullYear() + 1); return isoLocal(d); };
  return torneosDe('federado')
    .filter((t) => t.puntosGanados > 0 && t.fechaFin)
    .map((t) => ({ t, puntos: +t.puntosGanados, caen: unAno(t.fechaFin) }))
    .filter((x) => x.caen >= hoyIso)
    .sort((a, b) => a.caen.localeCompare(b.caen));
}
// Calendario mensual: en rojo los días en que caen puntos; en verde los torneos que juegas
function htmlDefender() {
  const lista = puntosADefender();
  if (!lista.length) return '';
  const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const total = lista.reduce((s, x) => s + x.puntos, 0);
  const hoyIso = isoLocal(hoy());
  const mes = estado.mesDef || hoyIso.slice(0, 7);
  const [y, m] = mes.split('-').map(Number);
  const caen = new Map(), juega = new Map();
  for (const x of lista) { if (!caen.has(x.caen)) caen.set(x.caen, []); caen.get(x.caen).push(x); }
  for (const t of torneosDe('federado').filter((t) => t.esProximo && t.fechaInicio?.length === 10)) {
    for (let d = new Date(t.fechaInicio + 'T12:00'); isoLocal(d) <= (t.fechaFin || t.fechaInicio); d.setDate(d.getDate() + 1)) {
      const k = isoLocal(d); if (!juega.has(k)) juega.set(k, []); juega.get(k).push(t);
    }
  }
  const primero = new Date(y, m - 1, 1), dias = new Date(y, m, 0).getDate();
  const hueco = (primero.getDay() + 6) % 7; // semana empieza en lunes
  let celdas = '<div class="cal-dow">L</div><div class="cal-dow">M</div><div class="cal-dow">X</div><div class="cal-dow">J</div><div class="cal-dow">V</div><div class="cal-dow">S</div><div class="cal-dow">D</div>';
  celdas += '<div></div>'.repeat(hueco);
  for (let d = 1; d <= dias; d++) {
    const k = `${mes}-${String(d).padStart(2, '0')}`;
    const c = caen.get(k), jg = juega.get(k);
    const pts = c ? c.reduce((s, x) => s + x.puntos, 0) : 0;
    celdas += `<button class="cal-dia${k === hoyIso ? ' hoy' : ''}${c ? ' cae' : ''}${jg ? ' juega' : ''}${estado.diaDef === k ? ' sel' : ''}" data-dia-def="${k}">
      <span>${d}</span>${c ? `<b>−${num(pts)}</b>` : ''}</button>`;
  }
  const delMes = lista.filter((x) => x.caen.startsWith(mes));
  const sumMes = delMes.reduce((s, x) => s + x.puntos, 0);
  const sel = estado.diaDef && estado.diaDef.startsWith(mes) ? estado.diaDef : null;
  const detalle = sel
    ? [...(caen.get(sel) || []).map((x) => `<div class="def-fila"><span class="pt cae"></span><span class="def-t">Caen ${num(x.puntos)} pts de ${esc(x.t.nombre)} (${esc(fCorta(x.t.fechaFin))})</span></div>`),
       ...(juega.get(sel) || []).map((t) => `<div class="def-fila"><span class="pt juega"></span><span class="def-t">Juegas ${esc(t.nombre)}</span></div>`)].join('')
      || '<div class="meta">Nada este día.</div>'
    : delMes.map((x) => `<div class="def-fila"><span class="pt cae"></span><span class="def-dia">${esc(fCorta(x.caen))}</span><span class="def-t">${esc(x.t.nombre)}</span><span class="def-p">${num(x.puntos)}</span></div>`).join('')
      || '<div class="meta">Este mes no caen puntos.</div>';
  const nombreMes = primero.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
  const minMes = hoyIso.slice(0, 7), maxMes = lista.at(-1).caen.slice(0, 7);
  return `<details class="card plegable defender"${estado.defAbierto ? ' open' : ''}><summary data-def-toggle><div class="sum-main"><div class="sum-t">🛡️ Puntos a defender</div>
    <div class="meta">${num(total)} pts en 12 meses · próximos: ${num(lista[0].puntos)} el ${esc(fCorta(lista[0].caen))}</div></div></summary>
    <div class="det">
      <div class="cal-nav"><button class="mini" data-mes-def="-1"${mes <= minMes ? ' disabled' : ''}>‹</button>
        <div><b>${esc(nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1))}</b>${sumMes ? `<span class="def-pts"> −${num(sumMes)} pts</span>` : ''}</div>
        <button class="mini" data-mes-def="1"${mes >= maxMes ? ' disabled' : ''}>›</button></div>
      <div class="cal">${celdas}</div>
      <div class="cal-ley"><span><i class="pt cae"></i>Caen puntos</span><span><i class="pt juega"></i>Juegas torneo</span></div>
      <div class="cal-det">${detalle}</div>
    </div></details>`;
}

// ---------- Ranking mensual metido a mano ----------
// La lista de rankings de la RFET está bloqueada para la revisión automática, así que
// a partir del día 1 de cada mes la app avisa de que puede haber salido el del mes cerrado.
const finMes = (y, m) => isoLocal(new Date(y, m + 1, 0)); // m: 0-11
const nombreMesDe = (fecha) => new Date(fecha.slice(0, 7) + '-15').toLocaleString('es-ES', { month: 'long', year: 'numeric' });
function aplicarRankingsMan() {
  const f = estado.datos.federado;
  if (!f) return;
  const man = new Map(rankingsMan.filter((r) => r.posicion).map((r) => [r.fecha, r]));
  f.ranking = [...(f.rankingRfet || []).filter((r) => !man.has(r.fecha)), ...[...man.values()].map((r) => ({ categoria: (f.rankingRfet || []).at(-1)?.categoria, ...r, manual: true }))]
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
// Ranking que toca meter: {fecha, version, revision} o null. La revisión diaria lee en rfet.es
// el cierre vigente ("Cierre a 31 de octubre de 2026 (versión 4)"); si no lo tiene, se avisa por fechas.
function rankingPendiente() {
  const ult = (estado.datos.federado?.ranking || []).at(-1);
  if (!ult) return null;
  const v = estado.datos.federado?.rankingVigente;
  if (v?.fecha) {
    if (v.fecha > ult.fecha) return { fecha: v.fecha, version: v.version };
    if (v.fecha === ult.fecha && ult.manual && (ult.version || 0) < v.version) return { fecha: v.fecha, version: v.version, revision: true };
    return null;
  }
  const d = new Date(ult.fecha + 'T12:00');
  const sig = finMes(d.getFullYear(), d.getMonth() + 1);
  return isoLocal(hoy()) > sig ? { fecha: sig } : null;
}
function htmlAvisoRanking() {
  const p = rankingPendiente();
  if (!p || esLectura() || leerLS(POSPUESTO_KEY, '') === isoLocal(hoy())) return '';
  const mes = esc(nombreMesDe(p.fecha)), ver = p.version ? ` (versión ${p.version})` : '';
  const titulo = p.revision ? `Hay una versión nueva del ranking de ${mes}${ver}`
    : p.version ? `¡Ha salido el ranking de ${mes}${ver}!` : `¿Ha salido el ranking de ${mes}?`;
  return `<div class="aviso-rk"><div>📈 <b>${titulo}</b></div>
    <div class="meta">${p.revision ? 'Revisa si han cambiado tu posición o tus puntos.' : 'Míralo en la RFET y mete tu posición y puntos.'}</div>
    <div class="aviso-rk-b"><a class="mini" href="${RFET_RANKING}" target="_blank" rel="noopener">Ver en la RFET</a>
    <button class="mini pri" data-accion="ranking-meter">${p.revision ? 'Revisar mi ranking' : 'Meter mi ranking'}</button>
    <button class="mini" data-accion="ranking-luego">${p.version ? 'Luego' : 'Aún no ha salido'}</button></div></div>`;
}

function vistaProximos() {
  const ts = [...torneosDe('federado'), ...torneosDe('otros')].filter((t) => t.esProximo);
  const items = [...ts.map(itemTorneo), ...sesionesEntreno()]
    .sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora || '99').localeCompare(b.hora || '99'));
  let h = htmlAvisoRanking() + htmlDefender();
  h += `<div class="cabecera"><h2 class="sec-t">Agenda</h2><button class="mini" data-accion="entrenos">Editar entrenos</button></div>`;
  if (!items.length) return h + `<div class="vacio">No tienes nada próximo.</div>`;
  const porDia = new Map();
  for (const it of items) { if (!porDia.has(it.dia)) porDia.set(it.dia, []); porDia.get(it.dia).push(it); }
  for (const [dia, lista] of porDia) h += `<div class="ag-dia">${esc(fDia(dia))}</div>` + lista.map(htmlItem).join('');
  if (ts.some(esFederado)) h += `<details class="leyenda-d"><summary>Colores de los torneos</summary>${leyendaTipos()}</details>`;
  return h + avisoDatos('federado', 'otros');
}

function vistaHistorico() {
  const ts = torneosDe(estado.seccion).filter((t) => !t.esProximo)
    .sort((a, b) => (b.fechaInicio || '').localeCompare(a.fechaInicio || ''));
  if (!ts.length) return `<div class="vacio">Aún no hay torneos terminados.</div>`;
  const ley = estado.seccion === 'federado' ? `<details class="leyenda-d"><summary>Colores de los torneos</summary>${leyendaTipos()}</details>` : '';
  const porAnio = {};
  for (const t of ts) (porAnio[(t.fechaInicio || '????').slice(0, 4)] ||= []).push(t);
  return Object.keys(porAnio).sort().reverse()
    .map((a, i) => `<details class="anio"${i === 0 ? ' open' : ''}><summary>${a} <span class="meta">${porAnio[a].length} torneos</span></summary>`
      + porAnio[a].map(htmlTorneo).join('') + '</details>').join('') + ley;
}

function graficoLinea(puntos, { invertir = false, etiqueta = (v) => v } = {}) {
  const W = 340, H = 200, pl = 44, pr = 14, pt = 18, pb = 26;
  const vals = puntos.map((p) => p.v);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.1; min -= pad; max += pad;
  const x = (i) => pl + (puntos.length === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (puntos.length - 1));
  const y = (v) => {
    const r = (v - min) / (max - min);
    return pt + (invertir ? r : 1 - r) * (H - pt - pb);
  };
  const ticks = [0, 0.5, 1].map((r) => min + r * (max - min));
  const path = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const ult = puntos.length - 1;
  const cadaN = Math.ceil(puntos.length / 6);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución">
    ${ticks.map((t) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}"/>
      <text class="axis" x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${Math.round(t)}</text>`).join('')}
    <path class="line" d="${path}"/>
    ${puntos.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="3.5"><title>${esc(p.l)}: ${etiqueta(p.v)}</title></circle>`).join('')}
    <text class="lbl" x="${x(ult)}" y="${y(puntos[ult].v) - 9}" text-anchor="end">${etiqueta(puntos[ult].v)}</text>
    ${puntos.map((p, i) => (i % cadaN === 0 || i === ult) ? `<text class="axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.c)}</text>` : '').join('')}
  </svg>`;
}

function vistaRanking() {
  const otros = estado.seccion === 'otros';
  const serie = (estado.datos[estado.seccion]?.ranking || [])
    .filter((r) => !otros || r.competicion === 'KTK')
    .slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!serie.length) return `<div class="vacio">Todavía no hay ranking guardado${otros ? ' de KTK' : ''}.</div>`;
  const act = serie.at(-1), ant = serie.at(-2);
  const dPos = ant ? ant.posicion - act.posicion : 0;
  const dPts = ant ? act.puntos - ant.puntos : 0;
  const flecha = (d) => d > 0 ? `<span style="color:var(--win)">▲ ${d}</span>` : d < 0 ? `<span style="color:var(--loss)">▼ ${-d}</span>` : '=';
  const mejor = Math.min(...serie.map((r) => r.posicion));
  const m = estado.metricaRanking;
  const pts = serie.map((r) => ({ v: r[m], l: fFecha(r.fecha), c: new Date(r.fecha).toLocaleString('es-ES', { month: 'short', year: '2-digit' }) }));
  return `<h2 class="sec-t" style="margin-top:4px">${otros ? 'Ranking KTK' : 'Ranking nacional RFET'}</h2>
  <div class="kpis">
    <div class="kpi"><div class="v">${act.posicion.toLocaleString('es-ES')}</div><div class="l">Posición ${ant ? flecha(dPos) : ''}</div></div>
    <div class="kpi"><div class="v">${act.puntos}</div><div class="l">Puntos ${ant ? flecha(dPts) : ''}</div></div>
    <div class="kpi"><div class="v">${mejor.toLocaleString('es-ES')}</div><div class="l">Mejor posición</div></div>
    <div class="kpi"><div class="v">${act.categoria ? esc(act.categoria.replace('Categoría ', '')) : serie.length}</div><div class="l">${act.categoria ? 'Categoría' : 'Registros guardados'}</div></div>
  </div>
  ${otros ? '' : `<div class="rk-nota">${act.manual ? 'Ranking de ' + esc(nombreMesDe(act.fecha)) + ' metido a mano · ' : ''}<button class="mini" data-ranking-editar="${esc(act.fecha)}">${act.manual ? 'Corregir' : 'Corregir ranking de ' + esc(nombreMesDe(act.fecha))}</button></div>`}
  <h2 class="sec-t">Evolución</h2>
  <div class="card chart">
    <div class="toggle">
      <button data-metrica="posicion" class="${m === 'posicion' ? 'on' : ''}">Posición</button>
      <button data-metrica="puntos" class="${m === 'puntos' ? 'on' : ''}">Puntos</button>
    </div>
    ${graficoLinea(pts, { invertir: m === 'posicion', etiqueta: (v) => Math.round(v).toLocaleString('es-ES') })}
    <div class="meta">${m === 'posicion' ? 'Arriba es mejor: la posición más baja queda más alta en el gráfico.' : ''}</div>
  </div>
  <details class="card plegable"><summary><div class="sum-main"><div class="sum-t">Histórico de ranking</div></div></summary>
  <div class="det">${serie.slice().reverse().map((r) => `<div class="fila"><span>${fFecha(r.fecha)}</span><span class="score">#${r.posicion.toLocaleString('es-ES')} · ${r.puntos} pts</span></div>`).join('')}</div></details>
  ${avisoDatos(estado.seccion)}`;
}

function contarSets(res) {
  let a = 0, b = 0;
  for (const s of (res || '').split(/\s+/)) {
    const m = s.match(/^(\d+)-(\d+)/);
    if (!m) continue;
    const x = +m[1], y = +m[2];
    if (x > y) a++; else if (y > x) b++;
  }
  return [a, b];
}

function vistaGanados() {
  const ts = torneosDe(estado.seccion).filter(esCampeon).sort((a, b) => (b.fechaInicio || '').localeCompare(a.fechaInicio || ''));
  return `<button class="atras" data-ganados="">‹ Estadísticas</button>
    <h2 class="sec-t">Torneos ganados (${ts.length})</h2>
    ${ts.length ? ts.map(htmlTorneo).join('') : '<div class="vacio">Todavía ninguno. ¡A por el primero!</div>'}`;
}

const plegable = (titulo, html) => `<details class="card plegable"><summary><div class="sum-main"><div class="sum-t">${esc(titulo)}</div></div></summary><div class="det">${html}</div></details>`;

// Ranking nacional del rival a partir de lo que trae la RFET o el Excel:
// "943" → 943 · "172 (2155)" (ITF y entre paréntesis el nacional) → 2155 · "11.000+" → 11000
function rankNacional(r) {
  if (r == null || r === '') return null;
  const t = String(r);
  const par = t.match(/\(([\d.]+)\)/);
  const n = (par ? par[1] : t).replace(/\./g, '').match(/\d+/);
  return n ? +n[0] : null;
}

// Las estadísticas importantes del Excel, solo para Federado
function htmlStatsFederado(ps, ts) {
  const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const conRk = ps.map((p) => ({ ...p, rk: rankNacional(p.rankingRival) })).filter((p) => p.rk);
  const vict = conRk.filter((p) => p.ganado).sort((a, b) => a.rk - b.rk);
  const derr = conRk.filter((p) => !p.ganado);
  const mejor = vict[0];
  const masFuerte = [...conRk].sort((a, b) => a.rk - b.rk)[0];
  const media = (l) => (l.length ? Math.round(l.reduce((s, p) => s + p.rk, 0) / l.length) : null);
  // Mi ranking en el mes del partido (o el más cercano anterior)
  const rkMio = (estado.datos.federado?.ranking || []).slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
  const miRk = (f) => { let r = null; for (const x of rkMio) if (x.fecha.slice(0, 7) <= f.slice(0, 7)) r = x.posicion; return r ?? rkMio[0]?.posicion; };
  const sorpresas = vict.filter((p) => { const m = miRk(p.fecha); return m && p.rk < m; });
  const [sg, sp] = ps.reduce(([a, b], p) => { const [x, y] = contarSets(p.resultado); return [a + x, b + y]; }, [0, 0]);
  // Puntos RFET sumados por año y mejor torneo
  const conPts = ts.filter((t) => t.puntosGanados > 0 && t.fechaFin);
  const ptsAnio = {};
  for (const t of conPts) { const y = t.fechaFin.slice(0, 4); ptsAnio[y] = (ptsAnio[y] || 0) + +t.puntosGanados; }
  const mejorT = [...conPts].sort((a, b) => b.puntosGanados - a.puntosGanados)[0];
  const rk = (estado.datos.federado?.ranking || []).at(-1);
  const mejorRk = rkMio.length ? Math.min(...rkMio.map((r) => r.posicion)) : null;
  const linea = (p) => `${esc(p.rival)} · ${esc(p.torneo)}${p.ronda ? ' (' + esc(p.ronda) + ')' : ''} · ${esc(p.resultado || '')}`;
  return `${mejor ? `<div class="card destacado"><div class="meta">🥇 Mejor victoria por ranking</div>
    <div class="dest-v">nº ${mejor.rk.toLocaleString('es-ES')}</div><div class="meta">${linea(mejor)}</div></div>` : ''}
  ${plegable('📈 Ranking y puntos', `<div class="kpis">
    ${rk ? `<div class="kpi"><div class="v">${num(rk.puntos)}</div><div class="l">Puntos actuales</div></div>` : ''}
    ${mejorRk ? `<div class="kpi"><div class="v">${mejorRk.toLocaleString('es-ES')}</div><div class="l">Mejor ranking propio</div></div>` : ''}
    ${mejorT ? `<div class="kpi"><div class="v">${num(mejorT.puntosGanados)}</div><div class="l">Más puntos en un torneo · ${esc(mejorT.nombre)}</div></div>` : ''}
    </div>${Object.keys(ptsAnio).length ? '<div class="sub-t">Puntos sumados por año</div>' + Object.keys(ptsAnio).sort().reverse().map((y) => `<div class="fila"><span>${y}</span><span class="score">${num(ptsAnio[y])} pts</span></div>`).join('') : ''}`)}
  ${plegable('🎯 Rivales', `<div class="kpis">
    <div class="kpi"><div class="v">${sorpresas.length}</div><div class="l">Victorias ante mejor clasificados</div></div>
    ${media(vict) ? `<div class="kpi"><div class="v">${media(vict).toLocaleString('es-ES')}</div><div class="l">Ranking medio de a quien ganas</div></div>` : ''}
    ${media(derr) ? `<div class="kpi"><div class="v">${media(derr).toLocaleString('es-ES')}</div><div class="l">Ranking medio de quien te gana</div></div>` : ''}
    ${masFuerte ? `<div class="kpi"><div class="v">nº ${masFuerte.rk.toLocaleString('es-ES')}</div><div class="l">Rival mejor clasificado · ${esc(masFuerte.rival)}</div></div>` : ''}
  </div>`)}
  ${plegable('🥇 Mejores victorias por ranking', vict.slice(0, 10).map((p) => `<div class="fila"><span>${linea(p)}</span><span class="score">nº ${p.rk.toLocaleString('es-ES')}</span></div>`).join('') || '<div class="meta">Sin datos de ranking.</div>')}
  `;
}

function vistaStats() {
  if (estado.verGanados) return vistaGanados();
  const ts = torneosDe(estado.seccion).filter((t) => !t.esProximo || t.partidos.some(jugado));
  const ganados = ts.filter(esCampeon).length, finales = ts.filter(esFinalista).length;
  const ps = partidosDe(estado.seccion).filter(jugado).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!ps.length) return `<div class="vacio">Aún no hay partidos jugados.</div>`;
  const v = ps.filter((p) => p.ganado).length, d = ps.length - v;
  let sg = 0, sp = 0, tres = [0, 0];
  for (const p of ps) {
    const [a, b] = contarSets(p.resultado); sg += a; sp += b;
    if (a + b >= 3) p.ganado ? tres[0]++ : tres[1]++;
  }
  // racha actual
  let racha = 0; const ultimo = ps.at(-1).ganado;
  for (let i = ps.length - 1; i >= 0 && ps[i].ganado === ultimo; i--) racha++;
  const pct = (a, b) => (a + b ? Math.round((100 * a) / (a + b)) : 0);
  const porAnio = {};
  for (const p of ps) { const y = p.fecha.slice(0, 4); porAnio[y] ||= [0, 0]; p.ganado ? porAnio[y][0]++ : porAnio[y][1]++; }
  const porComp = {};
  for (const p of ps) { const c = p.competicion || 'Otros'; porComp[c] ||= [0, 0]; p.ganado ? porComp[c][0]++ : porComp[c][1]++; }
  const fila = (k, [a, b]) => `<div class="fila"><span>${esc(k)}</span><span class="score">${a}-${b} · ${pct(a, b)}%</span></div>`;
  return `<div class="kpis">
    <button class="kpi pulsable" data-ganados="1"><div class="v">🏆 ${ganados}</div><div class="l">Torneos ganados ›</div></button>
    <div class="kpi"><div class="v">${v}-${d}</div><div class="l">Victorias-derrotas · ${pct(v, d)}%</div><div class="barra"><i style="width:${pct(v, d)}%"></i></div></div>
  </div>
  <div style="height:10px"></div>
  ${estado.seccion === 'federado' ? htmlStatsFederado(ps, ts) : ''}
  ${plegable('🎾 Partidos y sets', `<div class="kpis">
    <div class="kpi"><div class="v">${sg}-${sp}</div><div class="l">Sets ganados-perdidos · ${pct(sg, sp)}%</div></div>
    <div class="kpi"><div class="v">${racha}${ultimo ? 'V' : 'D'}</div><div class="l">Racha actual</div></div>
    <div class="kpi"><div class="v">${tres[0]}-${tres[1]}</div><div class="l">En partidos a 3 sets</div></div>
    <div class="kpi"><div class="v">${finales}</div><div class="l">Finales perdidas</div></div>
    <div class="kpi"><div class="v">${new Set(ps.map((p) => p.rival)).size}</div><div class="l">Rivales distintos</div></div>
    <div class="kpi"><div class="v">${ts.length}</div><div class="l">Torneos jugados</div></div>
  </div>`)}
  ${plegable('Por año', Object.keys(porAnio).sort().reverse().map((k) => fila(k, porAnio[k])).join(''))}
  ${plegable('Por competición', Object.keys(porComp).sort().map((k) => fila(k, porComp[k])).join(''))}
  ${plegable('Últimos partidos', ps.slice(-5).reverse().map((p) => htmlPartido(p, true)).join(''))}`;
}

function vistaH2H() {
  // El head to head junta ambas secciones: un rival es el mismo en federado y en KTK
  const ps = [...partidosDe('federado'), ...partidosDe('otros')].filter(jugado);
  const rivales = {};
  for (const p of ps) { const r = rivales[p.rival] ||= { v: 0, d: 0, ps: [] }; p.ganado ? r.v++ : r.d++; r.ps.push(p); }
  const lista = Object.entries(rivales).sort((a, b) => (b[1].v + b[1].d) - (a[1].v + a[1].d) || a[0].localeCompare(b[0]));
  if (!lista.length) return `<div class="vacio">Aún no hay partidos jugados.</div>`;
  if (estado.rivalAbierto && rivales[estado.rivalAbierto]) {
    const r = rivales[estado.rivalAbierto];
    return `<button class="link" data-rival="" style="border:0;background:none;color:var(--brand);padding:0 0 8px;font-weight:600">‹ Todos los rivales</button>
    <div class="card"><h3>${esc(estado.rivalAbierto)}</h3>
      <div class="kpis" style="margin-top:8px">
        <div class="kpi"><div class="v">${r.v}-${r.d}</div><div class="l">Head to head</div><div class="barra"><i style="width:${Math.round(100 * r.v / (r.v + r.d))}%"></i></div></div>
        <div class="kpi"><div class="v">${r.ps.length}</div><div class="l">Partidos</div></div>
      </div></div>
    <div class="card">${r.ps.sort((a, b) => b.fecha.localeCompare(a.fecha)).map((p) => htmlPartido(p, true)).join('')}</div>`;
  }
  return `<div class="aviso">Incluye partidos de Federado y Otros.</div>
  <div class="card">${lista.map(([n, r]) => `<div class="fila"><button class="link" data-rival="${esc(n)}">${esc(n)}</button>
    <span class="score" style="color:${r.v > r.d ? 'var(--win)' : r.v < r.d ? 'var(--loss)' : 'inherit'}">${r.v}-${r.d}</span></div>`).join('')}</div>`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mes-def], [data-dia-def], [data-def-toggle]');
  if (!b) return;
  if ('defToggle' in b.dataset) { estado.defAbierto = !b.closest('details').open; return; }
  e.preventDefault();
  if (b.dataset.mesDef) {
    const [y, m] = (estado.mesDef || isoLocal(hoy()).slice(0, 7)).split('-').map(Number);
    const d = new Date(y, m - 1 + +b.dataset.mesDef, 1);
    estado.mesDef = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; estado.diaDef = null;
  } else estado.diaDef = estado.diaDef === b.dataset.diaDef ? null : b.dataset.diaDef;
  estado.defAbierto = true; render();
});

const VISTAS = { proximos: vistaProximos, historico: vistaHistorico, ranking: vistaRanking, stats: vistaStats, h2h: vistaH2H, recuerdos: vistaRecuerdos };

function pie() {
  setTimeout(pintarNube);
  return `<div class="pie"><button id="nube" class="nube"></button>
    <button data-accion="exportar">Exportar mis datos (partidos a mano y entrenos)</button>
    <button data-accion="importar">Importar</button>
  </div>`;
}

function render() {
  document.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.seccion === estado.seccion));
  document.querySelectorAll('.bottom button').forEach((b) => b.classList.toggle('on', b.dataset.vista === estado.vista));
  // Próximos junta Federado y Otros; H2H también
  $('.seg').style.display = ['h2h', 'proximos', 'recuerdos'].includes(estado.vista) ? 'none' : 'flex';
  $('#vista').innerHTML = VISTAS[estado.vista]() + (['proximos', 'historico'].includes(estado.vista) ? pie() : '');
  escribirLS(UI_KEY, { seccion: estado.seccion, vista: estado.vista, metricaRanking: estado.metricaRanking });
}

// ---------- Eventos ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.seccion) { estado.seccion = b.dataset.seccion; estado.verGanados = false; render(); }
  else if (b.dataset.vista) { estado.vista = b.dataset.vista; estado.rivalAbierto = null; estado.verGanados = false; render(); window.scrollTo(0, 0); }
  else if ('ganados' in b.dataset) { estado.verGanados = !!b.dataset.ganados; render(); window.scrollTo(0, 0); }
  else if (b.dataset.metrica) { estado.metricaRanking = b.dataset.metrica; render(); }
  else if ('rival' in b.dataset) { estado.rivalAbierto = b.dataset.rival || null; render(); window.scrollTo(0, 0); }
  else if (b.dataset.borrar) {
    if (confirm('¿Borrar este partido?')) { borrados.add(b.dataset.borrar); manuales = manuales.filter((m) => m.id !== b.dataset.borrar); guardar(); render(); }
  }
  else if (b.dataset.accion === 'exportar') exportar();
  else if (b.dataset.accion === 'entrenos') abrirEntrenos();
  else if (b.dataset.accion === 'ranking-luego') { escribirLS(POSPUESTO_KEY, isoLocal(hoy())); render(); }
  else if (b.dataset.accion === 'ranking-meter') abrirRankingMan(rankingPendiente()?.fecha);
  else if (b.dataset.rankingEditar) abrirRankingMan(b.dataset.rankingEditar);
  else if (b.dataset.resultado) abrirResultado(b.dataset.resultado);
  else if (b.dataset.anadirPartido) { const t = todosTorneos().find((x) => x.id === b.dataset.anadirPartido); if (t) abrirPartido(t); }
  else if (b.dataset.borrarTorneo) {
    const id = b.dataset.borrarTorneo, t = todosTorneos().find((x) => x.id === id);
    const ps = manuales.filter((m) => m.torneoId === id);
    if (t && confirm(`¿Borrar «${t.nombre}»${ps.length ? ` y sus ${ps.length} partido${ps.length > 1 ? 's' : ''}` : ''}?`)) {
      borrados.add(id); ps.forEach((m) => borrados.add(m.id));
      torneosMan = torneosMan.filter((x) => x.id !== id); manuales = manuales.filter((m) => m.torneoId !== id);
      guardar(); render();
    }
  }
  else if (b.dataset.accion === 'importar') importar();
});

const dlg = $('#dlg'), dlgT = $('#dlg-torneo');
const fab = document.createElement('button');
fab.className = 'fab'; fab.textContent = '+'; fab.setAttribute('aria-label', 'Añadir torneo');
document.body.appendChild(fab);
fab.addEventListener('click', () => {
  const f = dlgT.querySelector('form');
  f.reset();
  f.seccion.value = estado.vista === 'proximos' ? 'federado' : estado.seccion;
  f.tipo.closest('label').hidden = f.seccion.value !== 'federado';
  dlgT.showModal();
});
dlgT.querySelector('[name=seccion]').addEventListener('change', (e) => { dlgT.querySelector('[name=tipo]').closest('label').hidden = e.target.value !== 'federado'; });
dlgT.querySelector('[data-partido-suelto]').addEventListener('click', () => { dlgT.close(); abrirPartido(null); });
dlgT.addEventListener('close', () => {
  if (dlgT.returnValue !== 'ok') return;
  const f = dlgT.querySelector('form');
  const fin = f.fin.value && f.fin.value >= f.inicio.value ? f.fin.value : f.inicio.value;
  const t = { id: 'tm' + Date.now(), seccion: f.seccion.value, nombre: f.nombre.value.trim(), fechaInicio: f.inicio.value, fechaFin: fin,
    ...(f.seccion.value === 'federado' ? { tipo: f.tipo.value } : {}), ...(f.sede.value.trim() ? { sede: f.sede.value.trim() } : {}) };
  torneosMan.push(t);
  guardar();
  if (estado.vista !== 'proximos') estado.seccion = t.seccion;
  render();
});

// Añadir partido: desde un torneo (ya sabe cuál) o suelto
let torneoDelPartido = null;
function abrirPartido(t, ronda) {
  torneoDelPartido = t;
  const f = $('#form-partido');
  f.reset();
  f.seccion.value = t ? (esFederado(t) ? 'federado' : 'otros') : estado.seccion;
  f.torneo.value = t ? t.nombre : '';
  f.torneo.required = !t;
  dlg.querySelectorAll('[data-sin-torneo]').forEach((el) => { el.hidden = !!t; });
  dlg.querySelector('h2').textContent = ronda ? `${ronda} en ${t.nombre}` : t ? `Programar partido en ${t.nombre}` : 'Programar partido';
  if (ronda) f.ronda.value = ronda;
  // Sugiere los torneos ya apuntados a mano, para que los partidos se agrupen en el mismo
  $('#torneos-previos').innerHTML = [...new Set([...manuales.map((m) => m.torneo), ...torneosMan.map((x) => x.nombre)])].map((n) => `<option value="${esc(n)}">`).join('');
  $('#ronda-otro').hidden = f.ronda.value !== 'otro';
  // Fecha por defecto: el primer día del torneo a las 10:00 si aún no ha pasado; si no, ahora
  const ahora = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  f.fecha.value = t?.fechaInicio?.length === 10 && t.fechaInicio > ahora.slice(0, 10) ? t.fechaInicio + 'T10:00' : ahora;
  dlg.showModal();
}
$('#form-partido').ronda.addEventListener('change', (e) => {
  const otro = e.target.value === 'otro';
  $('#ronda-otro').hidden = !otro;
  if (otro) $('#form-partido').rondaOtro.focus();
});
dlg.addEventListener('close', () => {
  if (dlg.returnValue !== 'ok') return;
  const f = $('#form-partido'), t = torneoDelPartido;
  const seccion = f.seccion.value;
  manuales.push({
    id: 'm' + Date.now(),
    seccion,
    competicion: seccion === 'federado' ? 'Federado' : 'Social',
    torneo: t ? t.nombre : f.torneo.value.trim(),
    ...(t ? { torneoId: t.id } : {}),
    fecha: f.fecha.value,
    ronda: f.ronda.value === 'otro' ? f.rondaOtro.value.trim() : f.ronda.value,
    rival: f.rival.value.trim(),
    ...(f.pista.value.trim() ? { pista: f.pista.value.trim() } : {}),
  });
  guardar();
  if (estado.vista !== 'proximos') estado.seccion = seccion;
  estado.torneoAbierto = t?.id || null;
  render();
});

// ---------- Resultado de un partido programado ----------
// Marcador por sets con desplegables: solo deja resultados posibles.
// Set: 6-0…6-4, 7-5, 7-6 (y al revés). Super tiebreak: a 10 con 2 de diferencia.
const dlgRes = $('#dlg-resultado');
let partidoRes = null;
const filaSet = (k) => dlgRes.querySelector(`.mc-fila[data-set="${k}"]`);
const tipoSet = (k) => k === 2 && dlgRes.querySelector('[name=tipo3]:checked').value === 'stb' ? 'stb' : 'set';
function setValido(a, b, tipo) {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  if (tipo === 'stb') return hi >= 10 && hi - lo >= 2 && (hi === 10 || hi - lo === 2);
  return (hi === 6 && lo <= 4) || (hi === 7 && (lo === 5 || lo === 6));
}
function opcionesSet(k) {
  const tipo = tipoSet(k), max = tipo === 'stb' ? 20 : 7;
  const [sa, sb] = filaSet(k).querySelectorAll('select');
  for (const [sel, otro] of [[sa, sb], [sb, sa]]) {
    const v = sel.value, o = otro.value === '' ? null : +otro.value;
    sel.innerHTML = '<option value="">–</option>' + Array.from({ length: max + 1 }, (_, n) => n)
      .filter((n) => o === null ? Array.from({ length: max + 1 }, (_, x) => x).some((x) => setValido(n, x, tipo)) : setValido(n, o, tipo))
      .map((n) => `<option${String(n) === v ? ' selected' : ''}>${n}</option>`).join('');
  }
}
function leerMarcador() {
  const sets = [];
  for (const k of [0, 1, 2]) {
    if (k === 2 && $('#mc-tercero').hidden) break;
    const [a, b] = [...filaSet(k).querySelectorAll('select')].map((x) => x.value);
    if (a === '' || b === '') return { sets, completo: false };
    sets.push([+a, +b]);
  }
  const yo = sets.filter(([a, b]) => a > b).length, el = sets.length - yo;
  return { sets, completo: yo === 2 || el === 2, ganado: yo === 2 };
}
function pintarMarcador() {
  const otro = dlgRes.querySelector('[name=otro]').checked;
  $('#mc-otro').hidden = !otro;
  dlgRes.querySelector('.marcador').hidden = otro;
  const m = leerMarcador();
  // Tercer set solo si va 1-1
  const s1 = m.sets[0], s2 = m.sets[1];
  const empate = s1 && s2 && (s1[0] > s1[1]) !== (s2[0] > s2[1]);
  $('#mc-tercero').hidden = !empate;
  $('#mc-t3').textContent = tipoSet(2) === 'stb' ? 'Super TB' : 'Set 3';
  const r = leerMarcador();
  $('#mc-estado').textContent = otro ? '' : r.completo ? (r.ganado ? '✅ Ganaste' : '❌ Perdiste') : '';
  $('#mc-ok').disabled = otro ? !dlgRes.querySelector('[name=resultado]').value.trim() : !r.completo;
}
function abrirResultado(id) {
  // Con los cambios que hayas hecho (p. ej. cambio de rival), igual que se ve en la lista
  const m = partidosDe('federado').concat(partidosDe('otros')).find((x) => x.manual && x.id === id); if (!m) return;
  partidoRes = m;
  const f = dlgRes.querySelector('form'); f.reset();
  $('#res-partido').textContent = [m.torneo, m.ronda].filter(Boolean).join(' · ');
  $('#mc-yo').textContent = sesion === 'gonzalo' ? 'Gonzalo' : 'Yo';
  $('#mc-rival').textContent = m.rival || 'Rival';
  for (const k of [0, 1, 2]) { filaSet(k).querySelectorAll('select').forEach((x) => { x.innerHTML = ''; }); opcionesSet(k); }
  pintarMarcador();
  dlgRes.showModal();
}
dlgRes.addEventListener('change', (e) => {
  const fila = e.target.closest('.mc-fila');
  if (fila) opcionesSet(+fila.dataset.set);
  if (e.target.name === 'tipo3') { filaSet(2).querySelectorAll('select').forEach((x) => { x.value = ''; }); opcionesSet(2); }
  pintarMarcador();
});
dlgRes.querySelector('[name=resultado]').addEventListener('input', pintarMarcador);
dlgRes.addEventListener('close', () => {
  if (dlgRes.returnValue !== 'ok' || !partidoRes) return;
  const f = dlgRes.querySelector('form'), m = partidoRes;
  let resultado, ganado;
  if (f.otro.checked) { resultado = f.resultado.value.trim(); ganado = f.ganado.checked; }
  else { const r = leerMarcador(); if (!r.completo) return; resultado = r.sets.map(([a, b]) => `${a}-${b}`).join(' '); ganado = r.ganado; }
  manuales = manuales.map((x) => x.id === m.id ? { ...x, resultado, ganado, subido: false } : x);
  guardar(); estado.torneoAbierto = m.torneoId || null; render();
  // Si gana en un torneo federado, a programar la siguiente ronda (si pierde o era la final, el torneo se cierra solo)
  const t = todosTorneos().find((x) => x.partidos.some((p) => p.id === m.id));
  const sig = siguienteRonda(m.ronda);
  if (ganado && t && esFederado(t) && sig && !t.partidos.some((p) => p.ronda === sig)) abrirPartido(t, sig);
});

// ---------- Ranking a mano ----------
const dlgRk = $('#dlg-ranking');
function abrirRankingMan(fecha) {
  if (!fecha) return;
  const r = (estado.datos.federado?.ranking || []).find((x) => x.fecha === fecha) || {};
  dlgRk.dataset.fecha = fecha;
  $('#rk-mes').textContent = nombreMesDe(fecha);
  const f = dlgRk.querySelector('form');
  f.posicion.value = r.posicion || ''; f.puntos.value = r.puntos ?? '';
  dlgRk.querySelector('#rk-quitar').hidden = !rankingsMan.some((x) => x.fecha === fecha);
  dlgRk.showModal();
}
dlgRk.addEventListener('close', () => {
  const fecha = dlgRk.dataset.fecha, id = 'R:' + fecha, f = dlgRk.querySelector('form');
  if (dlgRk.returnValue === 'quitar') { borrados.add(id); rankingsMan = rankingsMan.filter((x) => x.id !== id); }
  else if (dlgRk.returnValue === 'ok') {
    const posicion = parseInt(f.posicion.value.replace(/\D/g, ''), 10), puntos = parseFloat(f.puntos.value.replace(',', '.')) || 0;
    if (!posicion) return;
    const v = estado.datos.federado?.rankingVigente;
    rankingsMan = [...rankingsMan.filter((x) => x.id !== id), { id, fecha, posicion, puntos, ...(v?.fecha === fecha ? { version: v.version } : {}) }];
  } else return;
  aplicarRankingsMan(); guardar(); render();
});

// ---------- Editor de entrenos ----------
const dlgE = $('#dlg-entrenos');
function filaEntreno(e) {
  return `<div class="ent-fila" data-id="${esc(e.id)}">
    <select name="dia">${DIAS.map((d, i) => `<option value="${i}"${+e.dia === i ? ' selected' : ''}>${d}</option>`).join('')}</select>
    <input name="inicio" type="time" value="${esc(e.inicio)}" required aria-label="Empieza">
    <input name="fin" type="time" value="${esc(e.fin)}" aria-label="Termina">
    <input name="nombre" value="${esc(e.nombre)}" placeholder="Entreno oficial" aria-label="Nombre">
    <button type="button" class="borrar" data-quitar aria-label="Quitar">Quitar</button>
  </div>`;
}
function abrirEntrenos() {
  $('#lista-entrenos').innerHTML = entrenos.map(filaEntreno).join('');
  dlgE.showModal();
}
dlgE.addEventListener('click', (e) => {
  if (e.target.closest('[data-quitar]')) e.target.closest('.ent-fila').remove();
  if (e.target.closest('[data-anadir]')) {
    $('#lista-entrenos').insertAdjacentHTML('beforeend', filaEntreno({ id: 'e' + Date.now(), dia: 1, inicio: '19:00', fin: '21:00', nombre: 'Entreno' }));
  }
});
dlgE.addEventListener('close', () => {
  if (dlgE.returnValue !== 'ok') return;
  entrenos = [...dlgE.querySelectorAll('.ent-fila')].map((f) => ({
    id: f.dataset.id, dia: +f.querySelector('[name=dia]').value, inicio: f.querySelector('[name=inicio]').value,
    fin: f.querySelector('[name=fin]').value, nombre: f.querySelector('[name=nombre]').value.trim() || 'Entreno',
  })).filter((e) => e.inicio);
  entrenosFecha = new Date().toISOString();
  guardar();
  render();
});

function exportar() {
  const blob = new Blob([JSON.stringify({ partidos: manuales, entrenos }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mis-partidos-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}
function importar() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json';
  inp.onchange = async () => {
    try {
      const j = JSON.parse(await inp.files[0].text());
      const nuevos = Array.isArray(j) ? j : j.partidos || [];
      if (Array.isArray(j.entrenos)) { entrenos = j.entrenos; entrenosFecha = new Date().toISOString(); }
      const ids = new Set(manuales.map((m) => m.id));
      manuales.push(...nuevos.filter((m) => !ids.has(m.id)));
      guardar(); render();
    } catch { alert('No se pudo leer el archivo.'); }
  };
  inp.click();
}

// ---------- Guardado en la nube (data/manual.json del repo) ----------
// La llave de GitHub vive solo en este móvil (localStorage); nunca en el repo.
const REPO = 'gontxi20/mi-tenis', RUTA_NUBE = 'data/manual.json';
const TOKEN_KEY = 'mitenis.token', SYNC_KEY = 'mitenis.sync.v1';
const sync = leerLS(SYNC_KEY, { borrados: [], entrenosFecha: '' });
const borrados = new Set(sync.borrados);
let entrenosFecha = sync.entrenosFecha;
let estadoNube = ''; // '', 'ok', 'subiendo', 'error'
const token = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } };
const b64 = (txt) => btoa(String.fromCharCode(...new TextEncoder().encode(txt)));
const deB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
const api = (ruta, opts = {}) => fetch(`https://api.github.com/repos/${REPO}/contents/${ruta}`, {
  ...opts, cache: 'no-store',
  headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token()}`, ...(opts.headers || {}) },
});

function guardarLocal() {
  escribirLS(MANUAL_KEY, manuales);
  escribirLS(FOTOS_KEY, fotos);
  escribirLS(RECUERDOS_KEY, recuerdos);
  escribirLS(CORR_KEY, correcciones);
  escribirLS(TORNEOS_KEY, torneosMan);
  escribirLS(RANKS_KEY, rankingsMan);
  escribirLS(ENTRENOS_KEY, entrenos);
  escribirLS(SYNC_KEY, { borrados: [...borrados], entrenosFecha });
}

// Junta lo de la nube con lo de este móvil: no se pierde nada de ninguno de los dos
// Une una lista de la nube con la del móvil. Lo que ya se subió y ya no está en la nube
// se borró desde otro móvil; lo borrado aquí y aún no subido está en `borrados`.
function mezclarLista(nubeLista, local) {
  const porId = new Map();
  const enNube = new Set((nubeLista || []).map((m) => m.id));
  const locales = nubeLista ? local.filter((m) => !m.subido || enNube.has(m.id)) : local;
  for (const m of [...(nubeLista || []), ...locales]) if (!borrados.has(m.id)) porId.set(m.id, { ...porId.get(m.id), ...m });
  return [...porId.values()];
}
function mezclar(nube) {
  manuales = mezclarLista(nube.partidos, manuales);
  fotos = mezclarLista(nube.fotos, fotos);
  recuerdos = mezclarLista(nube.recuerdos, recuerdos);
  correcciones = mezclarLista(nube.correcciones, correcciones);
  rankingsMan = mezclarLista(nube.rankings, rankingsMan);
  torneosMan = mezclarLista(nube.torneos, torneosMan);
  if (nube.acceso?.hash && !acceso.hash) { acceso = nube.acceso; escribirLS(ACCESO_KEY, acceso); }
  if (Array.isArray(nube.entrenos) && (nube.entrenosFecha || '') > (entrenosFecha || '')) {
    entrenos = nube.entrenos; entrenosFecha = nube.entrenosFecha;
  }
}

async function leerNube() {
  if (token()) {
    const r = await api(RUTA_NUBE);
    if (r.status === 404) return { sha: null, datos: {} };
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const j = await r.json();
    return { sha: j.sha, datos: JSON.parse(deB64(j.content)) };
  }
  const r = await fetch(RUTA_NUBE, { cache: 'no-cache' });
  return { sha: null, datos: r.ok ? await r.json() : {} };
}

let subida = Promise.resolve();
function guardar() {
  if (esLectura()) return; // Lucía solo mira
  guardarLocal();
  if (!token()) return;
  estadoNube = 'subiendo'; pintarNube();
  subida = subida.then(async () => {
    for (let intento = 0; intento < 3; intento++) {
      const { sha, datos } = await leerNube();
      mezclar(datos);
      const limpia = (l) => l.map(({ subido, ...m }) => m);
      const contenido = { partidos: limpia(manuales), entrenos, entrenosFecha, fotos: limpia(fotos), recuerdos: limpia(recuerdos), correcciones: limpia(correcciones), rankings: limpia(rankingsMan), torneos: limpia(torneosMan), ...(acceso.hash ? { acceso } : {}) };
      const r = await api(RUTA_NUBE, {
        method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: 'Datos a mano desde la app', content: b64(JSON.stringify(contenido, null, 2) + '\n'), ...(sha ? { sha } : {}) }),
      });
      if (r.ok) { borrados.clear(); const marca = (l) => l.map((m) => ({ ...m, subido: true }));
        manuales = marca(manuales); fotos = marca(fotos); recuerdos = marca(recuerdos); correcciones = marca(correcciones); rankingsMan = marca(rankingsMan); torneosMan = marca(torneosMan); guardarLocal(); estadoNube = 'ok'; pintarNube(); return; }
      if (r.status !== 409 && r.status !== 422) throw new Error('GitHub ' + r.status);
    }
    throw new Error('conflicto');
  }).catch(() => { estadoNube = 'error'; pintarNube(); });
}

function pintarNube() {
  const el = $('#nube');
  if (!el) return;
  el.textContent = !token() ? 'Solo en este móvil · Guardar en la nube'
    : { subiendo: 'Guardando en la nube…', error: '⚠️ No se pudo guardar en la nube · Reintentar', ok: '☁️ Guardado en la nube' }[estadoNube] || '☁️ Guardado en la nube';
}

const dlgN = $('#dlg-nube');
document.addEventListener('click', (e) => {
  const b = e.target.closest('#nube');
  if (!b) return;
  if (token() && estadoNube === 'error') { guardar(); return; }
  abrirNube();
});
function abrirNube(motivo = '') {
  dlgN.querySelector('[name=token]').value = '';
  dlgN.querySelector('#quitar-llave').hidden = !token();
  const m = dlgN.querySelector('#nube-motivo'); m.textContent = motivo; m.hidden = !motivo;
  dlgN.showModal();
}
dlgN.addEventListener('close', async () => {
  if (dlgN.returnValue === 'quitar') { try { localStorage.removeItem(TOKEN_KEY); } catch {} estadoNube = ''; render(); return; }
  if (dlgN.returnValue !== 'ok') return;
  const t = dlgN.querySelector('[name=token]').value.trim();
  if (!t) return;
  try { localStorage.setItem(TOKEN_KEY, t); } catch {}
  const r = await api(RUTA_NUBE).catch(() => null);
  if (!r || (r.status !== 200 && r.status !== 404)) {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    alert('GitHub no acepta esa llave. Revisa que tenga acceso a mi-tenis con permiso de escritura en Contents.');
    return;
  }
  guardar(); render();
});

// ---------- Fotos ----------
const fotosDe = (clave) => fotos.filter((f) => f.clave === clave);
const htmlFotos = (lista) => lista.length ? `<div class="fotos">${lista.map((f) =>
  `<button class="foto" data-ver="${esc(f.id)}">${htmlMarco(f, 'cuadrado')}</button>`).join('')}</div>` : '';

const urlsFoto = new Map();
async function urlFoto(ruta) {
  if (urlsFoto.has(ruta)) return urlsFoto.get(ruta);
  const pedir = (async () => {
    const cache = await caches.open('mitenis-fotos').catch(() => null);
    let r = cache && await cache.match(ruta);
    if (!r) {
      // Publicada en la web: se ve sin llave
      const w = await fetch(ruta).catch(() => null);
      if (w?.ok) r = w;
    }
    if (!r) {
      if (!token()) throw new Error('sin llave');
      const g = await fetch(`https://api.github.com/repos/${FOTOS_REPO}/contents/${ruta}`, {
        cache: 'no-store', headers: { accept: 'application/vnd.github.raw', authorization: `Bearer ${token()}` },
      });
      if (!g.ok) throw new Error('GitHub ' + g.status);
      r = new Response(await g.blob(), { headers: { 'content-type': 'image/jpeg' } });
    }
    if (cache && r) await cache.put(ruta, r.clone());
    return URL.createObjectURL(await r.blob());
  })();
  urlsFoto.set(ruta, pedir);
  pedir.catch(() => urlsFoto.delete(ruta));
  return pedir;
}
function pintarFotos() {
  document.querySelectorAll('img[data-ruta]:not([src])').forEach((img) => {
    if (img.closest('.marco')) img.onload = () => encuadrar(img);
    urlFoto(img.dataset.ruta).then((u) => { img.src = u; }).catch(() => { img.closest('.foto, .marco')?.classList.add('sin'); });
  });
}

// Encuadre de una foto dentro de un marco: z (zoom ≥1) y cx, cy (centro, 0-1 sobre la foto)
const encuadreDe = (f) => ({ z: 1, cx: 0.5, cy: 0.5, ...(f?.encuadre || {}) });
function encuadrar(img, enc = null) {
  const marco = img.closest('.marco');
  if (!marco || !img.naturalWidth) return;
  const e = enc || { z: +marco.dataset.z || 1, cx: +(marco.dataset.cx ?? 0.5), cy: +(marco.dataset.cy ?? 0.5) };
  const a = img.naturalHeight / img.naturalWidth;          // alto/ancho de la foto
  const k = marco.clientHeight / marco.clientWidth || 0.75; // alto/ancho del marco
  const ancho = e.z * Math.max(1, k / a) * 100;              // % del ancho del marco
  const alto = (ancho * a) / k;                               // % del alto del marco
  const lim = (v, tam) => Math.min(0, Math.max(100 - tam, v));
  Object.assign(img.style, {
    width: ancho + '%', height: alto + '%',
    left: lim(50 - e.cx * ancho, ancho) + '%', top: lim(50 - e.cy * alto, alto) + '%',
  });
}
window.addEventListener('resize', () => document.querySelectorAll('.marco img[src]').forEach((i) => encuadrar(i)));
const htmlMarco = (f, clase = '') => { const e = encuadreDe(f);
  return `<div class="marco ${clase}" data-z="${e.z}" data-cx="${e.cx}" data-cy="${e.cy}"><img data-ruta="${esc(f.ruta)}" alt=""></div>`; };
new MutationObserver(pintarFotos).observe(document.body, { childList: true, subtree: true });

// Reduce la foto (lado mayor 1600 px, JPEG) para que suba rápido y ocupe poco
async function reducir(archivo) {
  const bmp = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => null);
  const img = bmp || await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(archivo); });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
}
const blobB64 = (blob) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result.split(',')[1]); fr.readAsDataURL(blob); });

function elegirFoto() {
  return new Promise((ok) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => ok(inp.files[0] || null);
    inp.click();
  });
}

async function subirFoto(clave, archivo) {
  if (!token()) { abrirNube('Para subir fotos, conecta primero tu llave de GitHub. Solo hay que hacerlo una vez.'); return null; }
  toast('Subiendo foto…');
  try {
    const blob = await reducir(archivo);
    const id = 'f' + Date.now();
    const ruta = `${FOTOS_CARPETA}/${new Date().getFullYear()}/${id}.jpg`;
    const r = await fetch(`https://api.github.com/repos/${FOTOS_REPO}/contents/${ruta}`, {
      method: 'PUT', cache: 'no-store',
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token()}`, 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'Foto desde la app', content: await blobB64(blob) }),
    });
    if (!r.ok) throw new Error(r.status === 404 ? 'tu llave no tiene acceso al repo' : 'GitHub ' + r.status);
    const cache = await caches.open('mitenis-fotos').catch(() => null);
    if (cache) await cache.put(ruta, new Response(blob, { headers: { 'content-type': 'image/jpeg' } }));
    fotos.push({ id, clave, ruta });
    guardar(); render(); toast('Foto guardada ✓');
    if (estado.vista === 'recuerdos') abrirRecorte(id);
    return id;
  } catch (e) { toast(''); alert('No se pudo subir la foto: ' + e.message); return null; }
}

let toastT;
function toast(txt) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = txt; el.hidden = !txt;
  clearTimeout(toastT); if (txt) toastT = setTimeout(() => { el.hidden = true; }, 2500);
}

// Visor a pantalla completa
// ---------- Recortar (encuadrar) una foto ----------
const dlgC = $('#dlg-recortar');
let recortando = null, encC = null;
function abrirRecorte(id) {
  const f = fotos.find((x) => x.id === id);
  if (!f) return;
  recortando = f; encC = encuadreDe(f);
  const img = dlgC.querySelector('img');
  img.removeAttribute('src'); img.style.cssText = '';
  img.onload = () => encuadrar(img, encC);
  urlFoto(f.ruta).then((u) => { img.src = u; }).catch(() => {});
  dlgC.querySelector('[name=zoom]').value = encC.z;
  dlgC.showModal();
}
(() => {
  const marco = dlgC.querySelector('.marco'), img = marco.querySelector('img');
  let ini = null;
  marco.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY, cx: encC.cx, cy: encC.cy }; marco.setPointerCapture(e.pointerId); });
  marco.addEventListener('pointermove', (e) => {
    if (!ini || !img.naturalWidth) return;
    // Arrastrar mueve la foto: el centro va en sentido contrario al dedo
    const w = img.getBoundingClientRect().width, h = img.getBoundingClientRect().height;
    encC.cx = Math.min(1, Math.max(0, ini.cx - (e.clientX - ini.x) / w));
    encC.cy = Math.min(1, Math.max(0, ini.cy - (e.clientY - ini.y) / h));
    encuadrar(img, encC);
  });
  const fin = () => { ini = null; };
  marco.addEventListener('pointerup', fin); marco.addEventListener('pointercancel', fin);
  dlgC.querySelector('[name=zoom]').addEventListener('input', (e) => { encC.z = +e.target.value; encuadrar(img, encC); });
})();
dlgC.addEventListener('close', () => {
  if (dlgC.returnValue === 'ok' && recortando) {
    // El centro guardado se ajusta a lo que de verdad se ve (por si se arrastró fuera del borde)
    fotos = fotos.map((f) => (f.id === recortando.id ? { ...f, encuadre: { ...encC } } : f));
    guardar(); render();
  }
  recortando = null;
});

const dlgV = $('#dlg-foto');
let fotoAbierta = null;
function verFoto(id) {
  const f = fotos.find((x) => x.id === id);
  if (!f) return;
  fotoAbierta = f;
  const img = dlgV.querySelector('img'); img.removeAttribute('src');
  urlFoto(f.ruta).then((u) => { img.src = u; }).catch(() => {});
  dlgV.showModal();
}
dlgV.addEventListener('close', () => {
  if (dlgV.returnValue === 'recortar' && fotoAbierta) { const id = fotoAbierta.id; fotoAbierta = null; abrirRecorte(id); return; }
  if (dlgV.returnValue === 'quitar' && fotoAbierta && confirm('¿Quitar esta foto?')) {
    borrados.add(fotoAbierta.id); fotos = fotos.filter((f) => f.id !== fotoAbierta.id); guardar(); render();
  }
  fotoAbierta = null;
});

// ---------- Recuerdos (línea temporal) ----------
function hitos() {
  const todos = [...partidosDe('federado'), ...partidosDe('otros')].filter((p) => jugado(p) && p.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const ts = [...torneosDe('federado'), ...torneosDe('otros')];
  const h = [];
  const primero = (cond, titulo, emoji, texto) => { const p = todos.find(cond); if (p) h.push({ id: 'h-' + titulo, fecha: p.fecha.slice(0, 10), titulo, emoji, texto: texto(p), clave: p.clave, auto: true }); };
  primero(() => true, 'Primer partido registrado', '🎾', (p) => `${p.torneo} · vs ${p.rival}`);
  primero((p) => p.ganado && p.federado, 'Primera victoria federada', '✅', (p) => `${p.torneo} · ${p.rival} ${p.resultado}`);
  primero((p) => p.ganado && p.competicion === 'KTK', 'Primera victoria en KTK', '✅', (p) => `${p.rival} ${p.resultado}`);
  primero((p) => /^(f|final)$/i.test((p.ronda || '').trim()), 'Primera final', '🎯', (p) => p.torneo);
  const ganados = ts.filter(esCampeon).map((t) => ({ t, f: t.partidos.find((p) => /^(f|final)$/i.test((p.ronda || '').trim()) && p.ganado) }))
    .filter((x) => x.f?.fecha).sort((a, b) => a.f.fecha.localeCompare(b.f.fecha));
  ganados.forEach(({ t, f }, i) => h.push({ id: 'h-gan-' + t.id, fecha: f.fecha.slice(0, 10), titulo: i === 0 ? 'Primer torneo ganado' : `Torneo ganado nº ${i + 1}`, emoji: '🏆', texto: `${t.nombre} · final vs ${f.rival} ${f.resultado}`, clave: f.clave, auto: true }));
  const rk = (estado.datos.federado?.ranking || []).filter((r) => r.posicion);
  if (rk.length) {
    const mejor = rk.reduce((a, b) => (b.posicion < a.posicion ? b : a));
    h.push({ id: 'h-rk', fecha: mejor.fecha, titulo: 'Mejor ranking RFET', emoji: '📈', texto: `Nº ${mejor.posicion.toLocaleString('es-ES')} con ${mejor.puntos} puntos`, clave: 'h-rk', auto: true });
  }
  let racha = 0, mejorRacha = 0, finRacha = null;
  for (const p of todos) { racha = p.ganado ? racha + 1 : 0; if (racha > mejorRacha) { mejorRacha = racha; finRacha = p; } }
  if (mejorRacha >= 3) h.push({ id: 'h-racha', fecha: finRacha.fecha.slice(0, 10), titulo: `Mejor racha: ${mejorRacha} victorias seguidas`, emoji: '🔥', texto: `Hasta ${finRacha.torneo}`, clave: finRacha.clave, auto: true });
  return h;
}

// Los recuerdos guardados pueden ser propios o sustituir/ocultar un hito automático (mismo id)
function vistaRecuerdos() {
  const porId = new Map(recuerdos.map((r) => [r.id, r]));
  const auto = hitos();
  const ocultos = auto.filter((h) => porId.get(h.id)?.oculto);
  const items = [
    ...auto.filter((h) => !porId.has(h.id)),
    ...recuerdos.filter((r) => !r.oculto).map((r) => ({ ...r, emoji: r.emoji || '⭐', clave: r.clave || r.id })),
  ].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  let h = `<div class="cabecera"><h2 class="sec-t">Mis recuerdos</h2><button class="mini" data-accion="recuerdo">+ Añadir recuerdo</button></div>`;
  if (!items.length) h += '<div class="vacio">Aún no hay recuerdos.</div>';
  h += '<div class="tl">' + items.map((it) => {
    const fs = fotosDe(it.clave), f0 = fs[0];
    const titulo = `<div class="tl-titulo"><span class="tl-emoji">${it.emoji}</span><span>${esc(it.titulo)}</span><span class="tl-mas">⌄</span></div>`;
    return `<div class="tl-item">
    <div class="tl-fecha">${esc(fFecha(it.fecha))}</div>
    <details class="tl-card${f0 ? ' con-foto' : ''}">
      <summary>${f0 ? `<div class="tl-foto">${htmlMarco(f0, 'apaisado')}${titulo}</div>` : titulo}</summary>
      <div class="tl-info">
        ${it.texto ? `<p>${esc(it.texto)}</p>` : ''}
        ${fs.length > 1 ? htmlFotos(fs.slice(1)) : ''}
        <div class="acc-partido">
          <button class="mini-link" data-foto="${esc(it.clave)}">📷 Añadir foto</button>
          ${f0 ? `<button class="mini-link" data-recortar="${esc(f0.id)}">✂️ Recortar foto</button>` : ''}
          <button class="mini-link" data-editar-recuerdo="${esc(it.id)}">Editar</button>
          <button class="borrar" data-borrar-recuerdo="${esc(it.id)}">Borrar</button>
        </div>
      </div>
    </details>
  </div>`;
  }).join('') + '</div>';
  if (ocultos.length) h += `<div class="pie"><button data-accion="restaurar-hitos">Volver a mostrar ${ocultos.length} recuerdo${ocultos.length > 1 ? 's' : ''} automático${ocultos.length > 1 ? 's' : ''} borrado${ocultos.length > 1 ? 's' : ''}</button></div>`;
  return h;
}

const dlgR = $('#dlg-recuerdo');
let fotoRecuerdo = null, editando = null;
let base = null; // datos de partida al crear un recuerdo desde un partido o torneo
function abrirRecuerdo(id, desde = null) {
  const f = dlgR.querySelector('form'); f.reset(); fotoRecuerdo = null; base = desde;
  editando = id ? (recuerdos.find((r) => r.id === id) || hitos().find((h) => h.id === id)) : desde;
  dlgR.querySelector('h2').textContent = id ? 'Editar recuerdo' : 'Nuevo recuerdo';
  f.titulo.value = editando?.titulo || ''; f.texto.value = editando?.texto || '';
  // Algunas fechas solo tienen mes (AAAA-MM): se usa el día 1
  const fe = editando?.fecha?.slice(0, 10) || '';
  f.fecha.value = /^\d{4}-\d{2}$/.test(fe) ? fe + '-01' : fe || isoLocal(hoy());
  dlgR.querySelector('#rec-foto-nombre').textContent = '';
  dlgR.showModal();
}
dlgR.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-rec-foto]')) return;
  fotoRecuerdo = await elegirFoto();
  dlgR.querySelector('#rec-foto-nombre').textContent = fotoRecuerdo ? '✓ Foto elegida' : '';
});
dlgR.addEventListener('close', async () => {
  if (dlgR.returnValue !== 'ok') return;
  const f = dlgR.querySelector('form');
  const campos = { titulo: f.titulo.value.trim(), fecha: f.fecha.value, texto: f.texto.value.trim() };
  let r;
  if (base) {
    r = { id: 'r' + Date.now(), clave: base.clave, emoji: base.emoji, ...campos };
    recuerdos.push(r);
  } else if (editando) {
    // Al editar un hito automático se guarda una copia con su mismo id, que lo sustituye
    r = { id: editando.id, ...(editando.clave ? { clave: editando.clave } : {}), ...(editando.emoji ? { emoji: editando.emoji } : {}), ...campos };
    recuerdos = [...recuerdos.filter((x) => x.id !== r.id), r];
  } else {
    r = { id: 'r' + Date.now(), ...campos };
    recuerdos.push(r);
  }
  guardar(); render();
  if (fotoRecuerdo) await subirFoto(r.clave || r.id, fotoRecuerdo);
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.foto) {
    if (!token()) { abrirNube('Para subir fotos, conecta primero tu llave de GitHub. Solo hay que hacerlo una vez.'); return; }
    const a = await elegirFoto(); if (a) subirFoto(b.dataset.foto, a);
  }
  else if (b.dataset.ver) verFoto(b.dataset.ver);
  else if (b.dataset.accion === 'recuerdo') abrirRecuerdo();
  else if (b.dataset.editarRecuerdo) abrirRecuerdo(b.dataset.editarRecuerdo);
  else if (b.dataset.recortar) abrirRecorte(b.dataset.recortar);
  else if (b.dataset.aRecuerdo) {
    const p = [...partidosDe('federado'), ...partidosDe('otros')].find((x) => x.clave === b.dataset.aRecuerdo);
    if (p) abrirRecuerdo(null, { clave: p.clave, emoji: p.ganado ? '✅' : '🎾', fecha: p.fecha, titulo: `${p.ganado ? 'Victoria' : 'Partido'} contra ${p.rival}`,
      texto: [p.torneo, p.ronda, p.resultado].filter(Boolean).join(' · ') });
  }
  else if (b.dataset.torneoRecuerdo) {
    const t = [...torneosDe('federado'), ...torneosDe('otros')].find((x) => x.id === b.dataset.torneoRecuerdo);
    if (t) abrirRecuerdo(null, { clave: 'T:' + t.id, emoji: esCampeon(t) ? '🏆' : '🎾', fecha: t.fechaFin || t.fechaInicio,
      titulo: esCampeon(t) ? `Campeón: ${t.nombre}` : t.nombre, texto: resumenTorneo(t) });
  }
  else if (b.dataset.accion === 'restaurar-hitos') {
    const auto = new Set(hitos().map((h) => h.id));
    recuerdos = recuerdos.map((r) => (auto.has(r.id) && r.oculto ? { ...r, oculto: false, _quitar: true } : r));
    for (const r of recuerdos.filter((x) => x._quitar)) borrados.add(r.id);
    recuerdos = recuerdos.filter((r) => !r._quitar); guardar(); render();
  }
  else if (b.dataset.borrarRecuerdo && confirm('¿Borrar este recuerdo?')) {
    const id = b.dataset.borrarRecuerdo;
    const esAuto = hitos().some((h) => h.id === id);
    if (esAuto) {
      // Un hito automático no se puede borrar de los datos: se oculta
      recuerdos = [...recuerdos.filter((r) => r.id !== id), { id, oculto: true }];
    } else {
      borrados.add(id); recuerdos = recuerdos.filter((r) => r.id !== id);
      for (const f of fotosDe(id)) borrados.add(f.id);
      fotos = fotos.filter((f) => f.clave !== id);
    }
    guardar(); render();
  }
});

// ---------- Editar torneos y partidos ----------
const dlgEd = $('#dlg-editar');
let editandoId = null, valoresIniciales = {};
const todosTorneos = () => [...torneosDe('federado'), ...torneosDe('otros')];
let editandoProgramado = false;
function abrirEditor(tipo, ref) {
  const f = dlgEd.querySelector('form');
  f.reset();
  f.querySelectorAll('[data-para]').forEach((el) => { el.hidden = el.dataset.para !== tipo; });
  let original;
  if (tipo === 'torneo') {
    const t = todosTorneos().find((x) => x.id === ref); if (!t) return;
    editandoId = 'T:' + t.id; original = t;
    f.nombre.value = t.nombre || '';
    f.tipo.value = esFederado(t) ? tipoTorneo(t) : '';
    f.tipo.closest('label').hidden = !esFederado(t);
    f.inicio.value = (t.fechaInicio || '').length === 7 ? t.fechaInicio + '-01' : (t.fechaInicio || '').slice(0, 10);
    f.fin.value = (t.fechaFin || '').length === 7 ? t.fechaFin + '-01' : (t.fechaFin || '').slice(0, 10);
    f.sede.value = t.sede || '';
    dlgEd.querySelector('h2').textContent = 'Editar torneo';
  } else {
    const p = [...partidosDe('federado'), ...partidosDe('otros')].find((x) => x.clave === ref); if (!p) return;
    editandoId = 'P:' + p.clave; original = p;
    // Antes de jugarse solo se edita la programación (con hora y sede); el resultado, cuando ya ha empezado
    const programado = !jugado(p);
    editandoProgramado = programado && !empezado(p);
    f.fecha.type = programado ? 'datetime-local' : 'date';
    f.fecha.value = programado ? (p.fecha ? (p.fecha.length === 10 ? p.fecha + 'T10:00' : p.fecha.slice(0, 16)) : '')
      : (p.fecha || '').length === 7 ? p.fecha + '-01' : (p.fecha || '').slice(0, 10);
    f.pista.value = p.pista || '';
    f.pista.closest('label').hidden = !programado;
    f.resultado.closest('label').hidden = editandoProgramado;
    f.ganado.closest('label').hidden = editandoProgramado;
    f.ronda.value = p.ronda || ''; f.rival.value = p.rival || ''; f.resultado.value = p.resultado || '';
    f.rankingRival.value = p.rankingRival || '';
    f.ganado.checked = !!p.ganado;
    dlgEd.querySelector('h2').textContent = editandoProgramado ? 'Editar programación' : 'Editar partido';
  }
  // Lo que muestra el formulario al abrir, para guardar solo lo cambiado
  valoresIniciales = editandoId.startsWith('T:')
    ? { nombre: f.nombre.value, tipo: f.tipo.value, fechaInicio: f.inicio.value, fechaFin: f.fin.value, sede: f.sede.value }
    : { fecha: f.fecha.value, ronda: f.ronda.value, rival: f.rival.value, resultado: f.resultado.value, ganado: f.ganado.checked, rankingRival: f.rankingRival.value, pista: f.pista.value };
  dlgEd.querySelector('#restaurar').hidden = !correcciones.some((c) => c.id === editandoId);
  dlgEd.showModal();
}
dlgEd.addEventListener('close', () => {
  const v = dlgEd.returnValue;
  if (v === 'restaurar') {
    borrados.add(editandoId); correcciones = correcciones.filter((c) => c.id !== editandoId); guardar(); render(); return;
  }
  if (v !== 'ok') return;
  const f = dlgEd.querySelector('form');
  const c = editandoId.startsWith('T:')
    ? { nombre: f.nombre.value.trim(), ...(f.tipo.closest('label').hidden ? {} : { tipo: f.tipo.value }), fechaInicio: f.inicio.value, fechaFin: f.fin.value || f.inicio.value, sede: f.sede.value.trim() || undefined }
    : { fecha: f.fecha.value, ronda: f.ronda.value.trim(), rival: f.rival.value.trim(), rankingRival: f.rankingRival.value.trim(), pista: f.pista.value.trim(),
      // Un partido que aún no ha empezado no puede tener resultado
      ...(editandoProgramado ? {} : { resultado: f.resultado.value.trim() || undefined, ganado: f.resultado.value.trim() ? f.ganado.checked : undefined }) };
  // Solo se guarda lo que de verdad ha cambiado (p. ej. no inventa un día si solo se conocía el mes)
  for (const k of Object.keys(c)) if (c[k] === undefined || c[k] === '' || c[k] === valoresIniciales[k]) delete c[k];
  const previa = correcciones.find((x) => x.id === editandoId);
  if (!Object.keys(c).length && !previa) return;
  // Partido apuntado a mano: se cambia el propio partido (una sola versión, sin correcciones aparte)
  const man = manuales.find((x) => 'P:' + x.id === editandoId);
  if (man) {
    manuales = manuales.map((x) => x === man ? { ...x, ...campos(previa || { id: '' }), ...c, subido: false } : x);
    if (previa) { borrados.add(editandoId); correcciones = correcciones.filter((x) => x.id !== editandoId); }
    guardar(); render(); return;
  }
  correcciones = [...correcciones.filter((x) => x.id !== editandoId), { ...(previa || {}), id: editandoId, ...c }];
  guardar(); render();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.editarTorneo) abrirEditor('torneo', b.dataset.editarTorneo);
  else if (b?.dataset.editarPartido) abrirEditor('partido', b.dataset.editarPartido);
});

// ---------- Inicio de sesión ----------
// Gonzalo (con contraseña) edita; Lucía entra sin contraseña y solo mira.
// Ojo: la web y los datos son públicos; esto separa quién edita, no protege los datos.
const SESION_KEY = 'mitenis.sesion', ACCESO_KEY = 'mitenis.acceso.v1';
let sesion = (() => { try { return localStorage.getItem(SESION_KEY) || ''; } catch { return ''; } })();
let acceso = leerLS(ACCESO_KEY, {});
function esLectura() { return sesion === 'lucia'; }

async function hashClave(clave, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, k, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function aplicarSesion() {
  document.body.classList.toggle('lectura', esLectura());
  const u = $('#usuario');
  if (u) u.innerHTML = sesion ? `<button class="mini" data-accion="salir">${sesion === 'lucia' ? '👀 Lucía' : '🎾 Gonzalo'} · Salir</button>` : '';
  $('#login').hidden = !!sesion;
}

function pintarLogin(paso = 'elegir', error = '') {
  const L = $('#login .caja');
  if (paso === 'elegir') {
    L.innerHTML = `<img src="icons/icon-192.png" alt="" class="login-ico"><h2>¿Quién eres?</h2>
      <button class="login-u" data-login="gonzalo"><span>🎾</span>Gonzalo</button>
      <button class="login-u" data-login="lucia"><span>👀</span>Lucía</button>`;
    return;
  }
  const nueva = !acceso.hash;
  L.innerHTML = `<button class="atras" data-login-atras>‹ Volver</button><h2>Hola, Gonzalo</h2>
    <form id="form-login">
      <div class="meta">${nueva ? 'Es la primera vez: elige tu contraseña.' : 'Escribe tu contraseña.'}</div>
      <input name="clave" type="password" autocomplete="${nueva ? 'new-password' : 'current-password'}" placeholder="Contraseña" required minlength="4">
      ${nueva ? '<input name="clave2" type="password" autocomplete="new-password" placeholder="Repite la contraseña" required>' : ''}
      ${error ? `<div class="login-error">${esc(error)}</div>` : ''}
      <button class="pri">Entrar</button>
    </form>`;
  L.querySelector('[name=clave]').focus();
}

function entrar(quien) {
  sesion = quien;
  try { localStorage.setItem(SESION_KEY, quien); } catch {}
  aplicarSesion(); render();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.login === 'lucia') entrar('lucia');
  else if (b.dataset.login === 'gonzalo') pintarLogin('clave');
  else if ('loginAtras' in b.dataset) pintarLogin();
  else if (b.dataset.accion === 'salir') {
    sesion = ''; try { localStorage.removeItem(SESION_KEY); } catch {}
    pintarLogin(); aplicarSesion();
  }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-login') return;
  e.preventDefault();
  const f = e.target, clave = f.clave.value;
  if (!acceso.hash) {
    if (clave !== f.clave2.value) return pintarLogin('clave', 'Las contraseñas no coinciden.');
    const salt = crypto.getRandomValues(new Uint32Array(4)).join('-');
    acceso = { salt, hash: await hashClave(clave, salt) };
    escribirLS(ACCESO_KEY, acceso);
    entrar('gonzalo'); guardar();
    return;
  }
  if (await hashClave(clave, acceso.salt) !== acceso.hash) return pintarLogin('clave', 'Contraseña incorrecta.');
  entrar('gonzalo');
});

// ---------- Arranque ----------
async function cargar() {
  const get = (n) => fetch(`data/${n}.json`, { cache: 'no-cache' }).then((r) => r.json()).catch(() => ({ torneos: [], ranking: [] }));
  [estado.datos.federado, estado.datos.otros] = await Promise.all([get('federado'), get('otros')]);
  try { mezclar((await leerNube()).datos); guardarLocal(); } catch { /* sin conexión: se usa lo del móvil */ }
  integrarCorreccionesManuales();
  estado.datos.federado.rankingRfet = estado.datos.federado.ranking || [];
  aplicarRankingsMan();
  if (!sesion) pintarLogin();
  aplicarSesion();
  render();
}
cargar();

// Actualizaciones: al abrir o volver a la app busca versión nueva y, si la hay, recarga sola
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const buscar = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { buscar(); cargar(); } });
  }).catch(() => {});
  let recargando = false;
  const habiaControlador = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habiaControlador || recargando) return;
    recargando = true; location.reload();
  });
}
