// Lo mismo que la app, sin navegador. Uso:
//   node cli.mjs repartir <carpeta-semana> <pines-al-día> <primera> <última>
//   node cli.mjs csv <carpeta-semana>
//   node cli.mjs carpetas <carpeta-RRSS> <año>
import fs from 'node:fs'; import path from 'node:path'; import * as C from './js/core.js';
const [, , orden, carpeta, alDia, primera = '14:00', ultima = '23:30'] = process.argv;
if (orden === 'carpetas') {
  if (!carpeta || !fs.existsSync(carpeta) || !C.esAnio(alDia || '')) { console.error('Uso: node cli.mjs carpetas <carpeta-RRSS> <año>'); process.exit(1) }
  let n = 0; for (const c of Object.keys(C.CUENTAS)) { const a = path.join(carpeta, c, alDia); fs.mkdirSync(a, { recursive: true }); const hay = new Set(fs.readdirSync(a).map(k => C.semanaDeCarpeta(alDia, k)));
    for (const s of C.semanasDelAnio(alDia)) if (!hay.has(s)) { fs.mkdirSync(path.join(a, C.carpetaSemana(s))); n++ } }
  console.log(`${n} carpetas creadas`); process.exit(0);
}
if (!['repartir', 'csv'].includes(orden) || !carpeta) { console.error('Uso: node cli.mjs repartir|csv <carpeta-semana> [pines-al-día primera última]'); process.exit(1) }
const dir = path.resolve(carpeta), anio = path.dirname(dir), semana = C.semanaDeCarpeta(path.basename(anio), path.basename(dir)), cuenta = path.basename(path.dirname(anio)), j = path.join(dir, 'pines.json');
if (!semana || !C.CUENTAS[cuenta]) { console.error('La carpeta tiene que ser <cuenta>/<año>/<Snn …>'); process.exit(1) }
const pines = C.unir(fs.readdirSync(dir), fs.existsSync(j) ? JSON.parse(fs.readFileSync(j, 'utf8')).pines : []);
if (orden === 'repartir') {
  if (!(+alDia > 0)) { console.error('Faltan los pines al día'); process.exit(1) }
  const r = C.repartir(pines, semana, { alDia: +alDia, primera, ultima });
  fs.writeFileSync(j, JSON.stringify({ version: 1, pines: r.pines.map(({ falta, ...p }) => p) }, null, 2) + '\n'); console.log(`${r.puestos} repartidos, ${r.sinHueco} sin hueco`);
} else { const l = C.listos(pines).slice(0, C.MAX_LOTE), n = `pinterest-${cuenta}-${semana}.csv`; if (!l.length) { console.error('Ningún pin listo: hace falta aprobado, fecha futura y url'); process.exit(1) } fs.writeFileSync(path.join(dir, n), C.csv(l)); console.log(`${n}: ${l.length} pines`) }
