// ¿Toca revisar KTK ahora? La revisión corre cada hora pero solo entra en KTK:
//  - a las 7:00 (revisión de cada mañana), al lanzarla a mano o al cambiar los scripts;
//  - 3 horas después de que empiece un partido fechado y pendiente (resultado y siguiente ronda),
//    y cada hora después hasta que aparezca el resultado (como mucho un día).
// Escribe "toca=true|false" en $GITHUB_OUTPUT.
import { readFile, appendFile } from 'node:fs/promises';

// Hora local de Madrid ("2026-12-07T10:00") → instante real
function instanteMadrid(local) {
  const aprox = new Date(local + 'Z');
  const off = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'shortOffset' })
    .formatToParts(aprox).find((p) => p.type === 'timeZoneName').value; // "GMT+1"
  const h = +(off.match(/[+-]\d+/) || [0])[0];
  return new Date(aprox.getTime() - h * 3600e3);
}

export async function toca(ahora = new Date(), evento = process.env.GITHUB_EVENT_NAME) {
  if (evento && evento !== 'schedule') return { toca: true, motivo: evento };
  const horaMadrid = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hour12: false }).format(ahora);
  const datos = JSON.parse(await readFile(new URL('../data/otros.json', import.meta.url), 'utf8'));
  // GitHub no lanza el cron horario a su hora (a veces solo 2-3 veces al día): la revisión de la mañana
  // toca en la primera ejecución desde las 7:00 si hoy aún no se ha hecho.
  const hoyMadrid = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(ahora);
  const ultima = datos.actualizado ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(datos.actualizado)) : '';
  if (horaMadrid >= 7 && ultima < hoyMadrid) return { toca: true, motivo: 'revisión de la mañana' };
  for (const t of datos.torneos || []) {
    for (const p of t.partidos || []) {
      if (p.resultado || !/T\d\d:\d\d/.test(p.fecha || '')) continue;
      const pasadas = (ahora - instanteMadrid(p.fecha)) / 3600e3;
      if (pasadas >= 3 && pasadas <= 27) return { toca: true, motivo: `${t.nombre} ${p.ronda} (${p.fecha})` };
    }
  }
  return { toca: false, motivo: 'nada que mirar' };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await toca();
  console.log(`${r.toca ? 'Toca' : 'No toca'} revisar KTK: ${r.motivo}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `toca=${r.toca}\n`);
}
