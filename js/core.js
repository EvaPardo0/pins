// Lógica sin navegador: la usan la app, la línea de comandos y las pruebas.
export const MAX_LOTE = 50; // Pinterest admite 200 por archivo; la cola de programados ronda los 50
export const CUENTAS = {
  ambition: { nombre: 'Miss Quiet Ambition', tableros: ['Reminders for Her', 'Main Character Era', 'Quiet Power', 'Reinvention Journal', 'Daily Habits', 'CEO in the Making', 'Women Who Did It', 'Monday Letters', '2027 Goal Planning', 'Women in Male Dominated Fields', 'MBA Application Tips', 'Side Hustle Ideas for Women', 'Work Outfits for Women', 'College Tips'] },
  witch: { nombre: 'The Quiet Witch', tableros: [] },
  luxe: { nombre: '@quietluxe', tableros: ['Clean Girl Morning Routine ☀️', 'Cozy Apartment Inspo 🍂', 'Healthy Girl Era 🍒', 'Spiritual & Slow Living 🕯', 'Cleaning & Organizing ✨️'] },
};
export const ESTADOS = { texto: 'Falta texto', revisar: 'Por revisar', ok: 'Aprobados', enviado: 'En Pinterest' };
export const esImagen = n => /\.(png|jpe?g)$/i.test(n) && !n.startsWith('.');
export const esSemana = n => /^\d{4}-S\d{2}$/.test(n);
export const esAnio = n => /^\d{4}$/.test(n);
const dos = n => String(n).padStart(2, '0');

export function pinVacio(archivo) {
  return { archivo, titulo: '', descripcion: '', tablero: '', enlace: '', claves: '', estado: 'revisar', fecha: '', url: '' };
}
export function estado(p) {
  if (p.estado === 'enviado') return 'enviado';
  if (!p.titulo || !p.tablero) return 'texto';
  return p.estado === 'ok' ? 'ok' : 'revisar';
}
// Une las imágenes de la carpeta con lo guardado en pines.json, sin perder textos de imágenes que falten.
export function unir(archivos, guardados = []) {
  const m = new Map(guardados.map(p => [p.archivo, { ...pinVacio(p.archivo), ...p }]));
  const imgs = archivos.filter(esImagen).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const vistos = new Set(imgs);
  return [...imgs.map(a => m.get(a) || pinVacio(a)), ...[...m.values()].filter(p => !vistos.has(p.archivo)).map(p => ({ ...p, falta: true }))];
}
export function errores(p) {
  const e = [];
  if (!p.titulo) e.push('falta el título');
  if (p.titulo.length > 100) e.push('el título pasa de 100 caracteres');
  if (p.descripcion.length > 500) e.push('la descripción pasa de 500 caracteres');
  if (!p.tablero) e.push('falta el tablero');
  if (p.enlace && !/^https:\/\/\S+$/.test(p.enlace)) e.push('el enlace tiene que empezar por https://');
  return e;
}
// Semanas de lunes a domingo (ISO): la 1 es la que contiene el 4 de enero.
export function lunes(semana) {
  const [a, s] = semana.split('-S').map(Number), d = new Date(a, 0, 4);
  d.setDate(4 - ((d.getDay() + 6) % 7) + (s - 1) * 7);
  return d;
}
export function semanaDe(f) {
  const d = new Date(f.getFullYear(), f.getMonth(), f.getDate());
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); // jueves de esa semana
  const l = lunes(d.getFullYear() + '-S01');
  return d.getFullYear() + '-S' + dos(1 + Math.round((d - l - 3 * 864e5) / (7 * 864e5)));
}
// En disco: <cuenta>/<año>/S03 18ene-24ene. Solo cuenta el principio (S03), así que el resto se puede renombrar.
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function carpetaSemana(s) {
  const a = lunes(s), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6), f = d => dos(d.getDate()) + MES[d.getMonth()];
  return `${s.slice(5)} ${f(a)}-${f(b)}`;
}
export function semanaDeCarpeta(anio, nombre) { const m = /^S(\d{2})(?!\d)/.exec(nombre), s = m && `${anio}-S${m[1]}`; return s && esAnio(anio) && semanaValida(s) ? s : '' }
export const semanasDelAnio = a => Array.from({ length: 53 }, (_, i) => `${a}-S${dos(i + 1)}`).filter(semanaValida);
export function semanaValida(s) { return esSemana(s) && semanaDe(lunes(s)) === s; }
export function repartir(pines, semana, { alDia, primera, ultima }, ahora = Date.now()) {
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const a = min(primera), b = Math.max(a, min(ultima)), l = lunes(semana), out = [];
  const ocupadas = new Set(pines.filter(p => estado(p) === 'enviado' && p.fecha).map(p => +new Date(p.fecha)));
  const cola = pines.filter(p => estado(p) === 'ok' && !p.falta);
  for (let d = 0; d < 7; d++) for (let i = 0; i < alDia; i++) {
    const m = Math.round(alDia === 1 ? a : a + (b - a) * i / (alDia - 1));
    const t = new Date(l.getFullYear(), l.getMonth(), l.getDate() + d, 0, m);
    if (+t > ahora + 36e5 && !ocupadas.has(+t)) out.push(t.toISOString());
  }
  const fechas = new Map(cola.map((p, i) => [p.archivo, out[i] || '']));
  return { pines: pines.map(p => fechas.has(p.archivo) ? { ...p, fecha: fechas.get(p.archivo) } : p), puestos: Math.min(cola.length, out.length), sinHueco: Math.max(0, cola.length - out.length) };
}
export function listos(pines, ahora = Date.now()) {
  return pines.filter(p => estado(p) === 'ok' && !p.falta && !errores(p).length && /^https:\/\//.test(p.url) && p.fecha && +new Date(p.fecha) > ahora)
    .sort((x, y) => new Date(x.fecha) - new Date(y.fecha));
}
const celda = v => '"' + String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""') + '"';
export function csv(pines) {
  const cab = 'Title,Media URL,Pinterest board,Thumbnail,Description,Link,Publish date,Keywords';
  return [cab, ...pines.map(p => [p.titulo, p.url, p.tablero, '', p.descripcion, p.enlace, new Date(p.fecha).toISOString().slice(0, 19), p.claves].map(celda).join(','))].join('\r\n') + '\r\n';
}
