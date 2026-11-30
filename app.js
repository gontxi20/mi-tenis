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

function torneosDe(seccion) {
  const base = (estado.datos[seccion]?.torneos || []).filter((t) => !t.oculto).map((t) => ({ ...t, partidos: [...(t.partidos || [])] }));
  // Mezcla los partidos manuales, agrupados por torneo
  for (const m of manuales.filter((m) => m.seccion === seccion)) {
    let t = base.find((t) => t.nombre === m.torneo);
    if (!t) {
      t = { id: 'man-' + m.torneo, nombre: m.torneo, competicion: m.competicion, partidos: [], manual: true };
      base.push(t);
    }
    t.partidos.push({ ...m, manual: true });
  }
  for (const t of base) {
    t.partidos.sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
    const fechas = t.partidos.map((p) => p.fecha).filter(Boolean).sort();
    t.fechaInicio ||= fechas[0]?.slice(0, 10);
    t.fechaFin ||= fechas.at(-1)?.slice(0, 10);
    const pendientes = t.partidos.some((p) => !jugado(p));
    const fin = t.fechaFin && t.fechaFin.length === 10 ? new Date(t.fechaFin + 'T23:59') : null;
    t.esProximo = t.estado === 'proximo' || pendientes || (!!fin && fin >= hoy());
  }
  return base;
}

function partidosDe(seccion) {
  return torneosDe(seccion).flatMap((t) => t.partidos.map((p) => ({ ...p, torneo: t.nombre, competicion: t.competicion || t.categoria })));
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
    ${p.manual ? `<button class="borrar" data-borrar="${esc(p.id)}">Borrar</button>` : ''}</div>
    <span class="res">${esc(p.resultado || '')}</span>
  </div>`;
}

function htmlTorneo(t) {
  const fed = !t.competicion && !t.manual || t.competicion === 'Federado';
  const tipo = fed ? tipoTorneo(t) : null;
  const etiqueta = fed ? null : t.competicion || t.categoria;
  const lugar = [t.sede, fFecha(t.fechaInicio) + (t.fechaFin && t.fechaFin !== t.fechaInicio ? ' – ' + fFecha(t.fechaFin) : '')].filter(Boolean).join(' · ');
  const puntos = t.puntosGanados ? `<span class="badge">+${String(t.puntosGanados).replace('.', ',')} pts</span>` : '';
  const campeon = esCampeon(t) ? `<span class="badge oro">🏆 Campeón</span>` : '';
  return `<div class="card${tipo ? ' tc tc-' + tipo : ''}">
    <div>${tipo ? `<span class="tt tt-${tipo}">${TIPOS[tipo]}</span>` : ''}${campeon}${etiqueta ? `<span class="badge">${esc(etiqueta)}</span>` : ''}${puntos}</div>
    <h3>${esc(t.nombre)}</h3>
    <div class="meta">${esc(lugar)}</div>
    ${t.nota ? `<div class="meta">${esc(t.nota)}</div>` : ''}
    ${t.cuadroPublicado && t.esProximo ? `<div class="aviso">📋 Cuadro publicado el ${esc(fFecha(t.cuadroPublicado))}: mira tu día y hora</div>` : ''}
    ${t.enlace ? `<div class="meta"><a href="${esc(t.enlace)}" target="_blank" rel="noopener">Ver cuadro y orden de juego ›</a></div>` : ''}
    ${t.partidos.length ? `<div style="margin-top:8px">${t.partidos.map((p) => htmlPartido(p)).join('')}</div>` : '<div class="meta" style="margin-top:8px">Sin partidos todavía</div>'}
  </div>`;
}

function avisoDatos(seccion) {
  const d = estado.datos[seccion];
  if (!d) return '';
  const partes = [];
  if (d._nota) partes.push(esc(d._nota));
  if (d.actualizado) partes.push('Última revisión: ' + fFecha(d.actualizado, true));
  return partes.length ? `<div class="aviso">${partes.join('<br>')}</div>` : '';
}

// ---------- Vistas ----------
function vistaProximos() {
  const ts = torneosDe(estado.seccion).filter((t) => t.esProximo)
    .sort((a, b) => (a.fechaInicio || '').localeCompare(b.fechaInicio || ''));
  const siguientes = partidosDe(estado.seccion).filter((p) => !jugado(p)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  let h = avisoDatos(estado.seccion);
  if (siguientes.length) {
    h += `<h2 class="sec-t">Siguiente partido</h2><div class="card">${htmlPartido(siguientes[0], true)}</div>`;
  }
  h += `<h2 class="sec-t">Torneos en curso y próximos</h2>`;
  if (estado.seccion === 'federado' && ts.length) h += leyendaTipos();
  h += ts.length ? ts.map(htmlTorneo).join('') : `<div class="vacio">No hay torneos próximos.</div>`;
  return h;
}

function vistaHistorico() {
  const ts = torneosDe(estado.seccion).filter((t) => !t.esProximo)
    .sort((a, b) => (b.fechaInicio || '').localeCompare(a.fechaInicio || ''));
  if (!ts.length) return `<div class="vacio">Aún no hay torneos terminados.</div>`;
  const ley = estado.seccion === 'federado' ? leyendaTipos() : '';
  const porAnio = {};
  for (const t of ts) (porAnio[(t.fechaInicio || '????').slice(0, 4)] ||= []).push(t);
  return ley + Object.keys(porAnio).sort().reverse()
    .map((a) => `<h2 class="sec-t">${a}</h2>` + porAnio[a].map(htmlTorneo).join('')).join('');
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
  return `${avisoDatos(estado.seccion)}
  <h2 class="sec-t" style="margin-top:4px">${otros ? 'Ranking KTK' : 'Ranking nacional RFET'}</h2>
  <div class="kpis">
    <div class="kpi"><div class="v">${act.posicion.toLocaleString('es-ES')}</div><div class="l">Posición ${ant ? flecha(dPos) : ''}</div></div>
    <div class="kpi"><div class="v">${act.puntos}</div><div class="l">Puntos ${ant ? flecha(dPts) : ''}</div></div>
    <div class="kpi"><div class="v">${mejor.toLocaleString('es-ES')}</div><div class="l">Mejor posición</div></div>
    <div class="kpi"><div class="v">${act.categoria ? esc(act.categoria.replace('Categoría ', '')) : serie.length}</div><div class="l">${act.categoria ? 'Categoría' : 'Registros guardados'}</div></div>
  </div>
  <h2 class="sec-t">Evolución</h2>
  <div class="card chart">
    <div class="toggle">
      <button data-metrica="posicion" class="${m === 'posicion' ? 'on' : ''}">Posición</button>
      <button data-metrica="puntos" class="${m === 'puntos' ? 'on' : ''}">Puntos</button>
    </div>
    ${graficoLinea(pts, { invertir: m === 'posicion', etiqueta: (v) => Math.round(v).toLocaleString('es-ES') })}
    <div class="meta">${m === 'posicion' ? 'Arriba es mejor: la posición más baja queda más alta en el gráfico.' : ''}</div>
  </div>
  <h2 class="sec-t">Histórico</h2>
  <div class="card">${serie.slice().reverse().map((r) => `<div class="fila"><span>${fFecha(r.fecha)}</span><span class="score">#${r.posicion.toLocaleString('es-ES')} · ${r.puntos} pts</span></div>`).join('')}</div>`;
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
    <div class="kpi"><div class="v">${finales}</div><div class="l">Finales perdidas</div></div>
    <div class="kpi"><div class="v">${v}-${d}</div><div class="l">Victorias-derrotas</div><div class="barra"><i style="width:${pct(v, d)}%"></i></div></div>
    <div class="kpi"><div class="v">${pct(v, d)}%</div><div class="l">De victorias</div></div>
    <div class="kpi"><div class="v">${sg}-${sp}</div><div class="l">Sets ganados-perdidos</div></div>
    <div class="kpi"><div class="v">${racha}${ultimo ? 'V' : 'D'}</div><div class="l">Racha actual</div></div>
    <div class="kpi"><div class="v">${tres[0]}-${tres[1]}</div><div class="l">En partidos a 3 sets</div></div>
    <div class="kpi"><div class="v">${new Set(ps.map((p) => p.rival)).size}</div><div class="l">Rivales distintos</div></div>
    <div class="kpi"><div class="v">${ts.length}</div><div class="l">Torneos jugados</div></div>
  </div>
  <h2 class="sec-t">Por año</h2>
  <div class="card">${Object.keys(porAnio).sort().reverse().map((k) => fila(k, porAnio[k])).join('')}</div>
  <h2 class="sec-t">Por competición</h2>
  <div class="card">${Object.keys(porComp).sort().map((k) => fila(k, porComp[k])).join('')}</div>
  <h2 class="sec-t">Últimos partidos</h2>
  <div class="card">${ps.slice(-5).reverse().map((p) => htmlPartido(p, true)).join('')}</div>`;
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

const VISTAS = { proximos: vistaProximos, historico: vistaHistorico, ranking: vistaRanking, stats: vistaStats, h2h: vistaH2H };

function pie() {
  return `<div class="pie">
    <button data-accion="exportar">Exportar mis partidos manuales</button>
    <button data-accion="importar">Importar</button>
  </div>`;
}

function render() {
  document.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.seccion === estado.seccion));
  document.querySelectorAll('.bottom button').forEach((b) => b.classList.toggle('on', b.dataset.vista === estado.vista));
  $('.seg').style.visibility = estado.vista === 'h2h' ? 'hidden' : 'visible';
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
    if (confirm('¿Borrar este partido?')) { manuales = manuales.filter((m) => m.id !== b.dataset.borrar); escribirLS(MANUAL_KEY, manuales); render(); }
  }
  else if (b.dataset.accion === 'exportar') exportar();
  else if (b.dataset.accion === 'importar') importar();
});

const dlg = $('#dlg');
const fab = document.createElement('button');
fab.className = 'fab'; fab.textContent = '+'; fab.setAttribute('aria-label', 'Añadir partido');
document.body.appendChild(fab);
fab.addEventListener('click', () => {
  const f = $('#form-partido');
  f.reset();
  f.seccion.value = estado.seccion;
  dlg.showModal();
});
dlg.addEventListener('close', () => {
  if (dlg.returnValue !== 'ok') return;
  const f = $('#form-partido');
  manuales.push({
    id: 'm' + Date.now(),
    seccion: f.seccion.value,
    competicion: f.competicion.value.trim(),
    torneo: f.torneo.value.trim(),
    fecha: f.fecha.value,
    ronda: f.ronda.value.trim(),
    rival: f.rival.value.trim(),
    resultado: f.resultado.value.trim() || undefined,
    ganado: f.resultado.value.trim() ? f.ganado.checked : undefined,
  });
  escribirLS(MANUAL_KEY, manuales);
  estado.seccion = f.seccion.value;
  render();
});

function exportar() {
  const blob = new Blob([JSON.stringify(manuales, null, 2)], { type: 'application/json' });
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
      const nuevos = JSON.parse(await inp.files[0].text());
      const ids = new Set(manuales.map((m) => m.id));
      manuales.push(...nuevos.filter((m) => !ids.has(m.id)));
      escribirLS(MANUAL_KEY, manuales); render();
    } catch { alert('No se pudo leer el archivo.'); }
  };
  inp.click();
}

// ---------- Arranque ----------
async function cargar() {
  const get = (n) => fetch(`data/${n}.json`, { cache: 'no-cache' }).then((r) => r.json()).catch(() => ({ torneos: [], ranking: [] }));
  [estado.datos.federado, estado.datos.otros] = await Promise.all([get('federado'), get('otros')]);
  render();
}
cargar();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
