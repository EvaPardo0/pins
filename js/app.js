import * as C from './core.js';
const $ = i => document.getElementById(i), REPO = 'EvaPardo0/pins';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const mem = { get(k, d) { try { return localStorage.getItem('pines.' + k) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('pines.' + k, v) } catch {} }, del(k) { try { localStorage.removeItem('pines.' + k) } catch {} } };
let raiz, dir, pines = [], cuenta = mem.get('cuenta', 'ambition'), semana = '', filtro = 'todos', editando = '', lote = [], urls = new Map(), carpetas = new Map(), ocupado = false;
if (!C.CUENTAS[cuenta]) cuenta = 'ambition';
const di = (t, mal) => { $('msg').textContent = t; $('msg').className = mal ? 'w mal' : 'w' };

// La carpeta elegida se recuerda en el navegador; los datos viven siempre en la carpeta.
const idb = (modo, f) => new Promise((ok, no) => { const r = indexedDB.open('app-pines', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = f(r.result.transaction('k', modo).objectStore('k')); q.onsuccess = () => { ok(q.result); r.result.close() }; q.onerror = () => no(q.error) } });
async function leerJson(d) {
  let h; try { h = await d.getFileHandle('pines.json') } catch (e) { if (e.name === 'NotFoundError') return []; throw e }
  const t = await (await h.getFile()).text();
  try { return JSON.parse(t).pines || [] } catch { throw Error('pines.json está dañado; no lo toco. Pídele a Claude que lo revise.') }
}
async function escribir(d, nombre, texto) { const w = await (await d.getFileHandle(nombre, { create: true })).createWritable(); await w.write(texto); await w.close() }
async function guardar(cambios) { // relee antes de escribir, por si Claude ha tocado el archivo
  const g = C.unir(pines.map(p => p.archivo), await leerJson(dir)).map(p => cambios[p.archivo] ? { ...p, ...cambios[p.archivo] } : p);
  await escribir(dir, 'pines.json', JSON.stringify({ version: 1, pines: g.map(({ falta, ...p }) => p) }, null, 2) + '\n');
  await cargar();
}
async function semanas() {
  const c = await raiz.getDirectoryHandle(cuenta, { create: true }), n = [];
  carpetas = new Map();
  for await (const [a, ha] of c) if (ha.kind === 'directory' && C.esAnio(a)) for await (const [k, h] of ha) {
    const s = h.kind === 'directory' && C.semanaDeCarpeta(a, k); if (!s) continue;
    if (carpetas.has(s)) throw Error(`Hay dos carpetas para ${s}: «${carpetas.get(s).name}» y «${k}». Deja solo una.`);
    carpetas.set(s, h); n.push(s);
  }
  return n.sort();
}
async function elegirCuenta() {
  const n = await semanas(), hoy = C.semanaDe(new Date());
  if (!n.includes(semana)) semana = n.find(s => s >= hoy) || n.at(-1) || '';
  $('semana').innerHTML = n.map(s => `<option value="${s}"${s === semana ? ' selected' : ''}>${s.slice(0, 4)} · ${esc(carpetas.get(s).name)}</option>`).join('') || '<option value="">Ninguna todavía</option>';
  await cargar();
}
async function cargar() {
  const archivos = [];
  dir = carpetas.get(semana) || null;
  const usadas = new Set();
  if (dir) for await (const [k, h] of dir) if (h.kind === 'file' && C.esImagen(k)) {
    archivos.push(k); const f = await h.getFile(), id = `${cuenta}/${semana}/${k}/${f.lastModified}/${f.size}`; usadas.add(id);
    if (!urls.has(id)) urls.set(id, { k, u: URL.createObjectURL(f) });
  }
  for (const [id, v] of urls) if (!usadas.has(id)) { URL.revokeObjectURL(v.u); urls.delete(id) }
  pines = dir ? C.unir(archivos, await leerJson(dir)) : [];
  pintar();
}
const foto = k => [...urls.values()].find(v => v.k === k)?.u || '';
const cuando = f => new Date(f).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function pintar() {
  document.documentElement.dataset.cuenta = cuenta;
  $('cuentas').innerHTML = Object.entries(C.CUENTAS).map(([k, c]) => `<button data-k="${k}" aria-pressed="${k === cuenta}">${esc(c.nombre)}</button>`).join('');
  $('trabajo').hidden = !raiz; $('inicio').hidden = !!raiz;
  if (!raiz) return;
  const n = k => pines.filter(p => C.estado(p) === k).length;
  $('cifras').innerHTML = Object.entries(C.ESTADOS).map(([k, t]) => `<span><b>${n(k)}</b>${t}</span>`).join('');
  $('filtros').innerHTML = [['todos', 'Todos'], ...Object.entries(C.ESTADOS)].map(([k, t]) => `<button data-f="${k}" aria-pressed="${k === filtro}">${t}</button>`).join('');
  $('tableros').innerHTML = [...new Set([...C.CUENTAS[cuenta].tableros, ...pines.map(p => p.tablero).filter(Boolean)])].map(t => `<option value="${esc(t)}">`).join('');
  $('ruta').textContent = semana ? `${raiz.name} / ${cuenta} / ${semana.slice(0, 4)} / ${dir.name}` : 'Crea la primera semana y mete ahí las imágenes.';
  const v = pines.filter(p => filtro === 'todos' || C.estado(p) === filtro);
  $('vacio').hidden = !!v.length || !semana;
  $('rejilla').innerHTML = v.map(p => { const s = C.estado(p), a = esc(p.archivo); return `<article><button class="im" data-e="${a}" aria-label="Editar ${a}"><img loading="lazy" alt="" src="${foto(p.archivo)}"></button><b>${esc(p.titulo || p.archivo)}</b><small>${esc(p.tablero || 'Sin tablero')}</small><small>${p.fecha ? cuando(p.fecha) : 'Sin fecha'}</small>${p.falta ? '<small class="mal">La imagen ya no está en la carpeta</small>' : ''}${s === 'revisar' ? `<button class="pri" data-ok="${a}">Aprobar</button>` : s === 'ok' ? `<button data-no="${a}">Quitar aprobación</button>` : ''}</article>` }).join('');
}
const hacer = f => async e => { e?.preventDefault?.(); if (ocupado) return; ocupado = true; try { await f(e) } catch (x) { if (x.name !== 'AbortError') di(x.message || String(x), 1) } finally { ocupado = false } };

async function abrir(h) { raiz = h; await idb('readwrite', s => s.put(h, 'raiz')); di(''); await elegirCuenta() }
$('elegir').onclick = hacer(async () => abrir(await showDirectoryPicker({ id: 'pines', mode: 'readwrite' })));
$('cuentas').onclick = hacer(async e => { const k = e.target.dataset.k; if (!k) return; cuenta = k; mem.set('cuenta', k); filtro = 'todos'; lote = []; $('subido').hidden = true; di(''); if (raiz) await elegirCuenta(); else pintar() });
$('semana').onchange = hacer(async e => { semana = e.target.value; lote = []; $('subido').hidden = true; di(''); await cargar() });
$('nueva').onclick = hacer(async () => { const s = $('nuevaS').value.trim().toUpperCase(); if (!C.semanaValida(s)) return di('Escribe una semana que exista, por ejemplo 2027-S03.', 1); if (!(await semanas()).includes(s)) await (await (await raiz.getDirectoryHandle(cuenta, { create: true })).getDirectoryHandle(s.slice(0, 4), { create: true })).getDirectoryHandle(C.carpetaSemana(s), { create: true }); semana = s; await elegirCuenta(); di(`Carpeta ${s} lista: empieza el ${C.lunes(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}.`) });
$('recargar').onclick = hacer(async () => { await elegirCuenta(); di('Carpeta releída.') });
$('filtros').onclick = e => { if (e.target.dataset.f) { filtro = e.target.dataset.f; pintar() } };
$('rejilla').onclick = hacer(async e => { const b = e.target.closest('button'); if (!b) return; const { ok, no, e: ed } = b.dataset;
  if (ok) { const er = C.errores(pines.find(p => p.archivo === ok)); if (er.length) return di(`${ok}: ${er.join(', ')}.`, 1); await guardar({ [ok]: { estado: 'ok' } }) } else if (no) await guardar({ [no]: { estado: 'revisar' } }); else if (ed) editar(ed) });
$('todos').onclick = hacer(async () => { const v = pines.filter(p => C.estado(p) === 'revisar' && !p.falta && !C.errores(p).length); if (!v.length) return di('No hay pines por revisar con los textos completos.', 1); await guardar(Object.fromEntries(v.map(p => [p.archivo, { estado: 'ok' }]))); di(`${v.length} pines aprobados.`) });
const CAMPOS = ['titulo', 'descripcion', 'tablero', 'enlace', 'claves'];
const cuenta_ = () => { $('nt').textContent = $('e_titulo').value.length + '/100'; $('nd').textContent = $('e_descripcion').value.length + '/500' };
function editar(a) { const p = pines.find(x => x.archivo === a); editando = a; for (const k of CAMPOS) $('e_' + k).value = p[k]; const d = p.fecha && new Date(p.fecha); $('e_fecha').value = d ? new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''; $('e_foto').src = foto(a); $('e_err').textContent = ''; cuenta_(); $('dlg').showModal() }
const cerrarEd = ok => hacer(async () => { const c = Object.fromEntries(CAMPOS.map(k => [k, $('e_' + k).value.trim()])); c.fecha = $('e_fecha').value ? new Date($('e_fecha').value).toISOString() : '';
  const er = C.errores({ ...C.pinVacio(editando), ...c }).filter(x => ok || !x.startsWith('falta')); if (er.length) return void ($('e_err').textContent = 'No se ha guardado: ' + er.join(', ') + '.');
  if (ok) c.estado = 'ok'; await guardar({ [editando]: c }); $('dlg').close(); di('Guardado.') });
$('e_guardar').onclick = cerrarEd(false); $('e_aprobar').onclick = cerrarEd(true); $('e_cerrar').onclick = () => $('dlg').close(); $('ef').oninput = cuenta_; $('ef').onsubmit = e => e.preventDefault();

$('plan').onsubmit = hacer(async () => { const o = { alDia: +$('alDia').value, primera: $('primera').value, ultima: $('ultima').value }; if (!(o.alDia > 0) || !o.primera || !o.ultima || !semana) return di('Completa los pines al día y las horas.', 1);
  for (const k in o) mem.set(k, o[k]); const r = C.repartir(pines, semana, o); if (!r.puestos && !r.sinHueco) return di('Aprueba algún pin antes de repartir.', 1);
  await guardar(Object.fromEntries(r.pines.filter(p => C.estado(p) === 'ok').map(p => [p.archivo, { fecha: p.fecha }]))); di(`${r.puestos} pines repartidos en ${semana}.${r.sinHueco ? ` ${r.sinHueco} no caben: sube los pines al día o usa otra semana.` : ''}`, r.sinHueco) });

// Pinterest recoge cada imagen de una dirección pública: se copian al repositorio solo las aprobadas.
async function gh(ruta, token, init = {}) { const r = await fetch(`https://api.github.com/repos/${REPO}/${ruta}`, { ...init, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' } }); return r }
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(f) });
async function publicar(p, token) {
  const f = await (await dir.getFileHandle(p.archivo)).getFile(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join('');
  const ruta = `img/${h}.${/png$/i.test(p.archivo) ? 'png' : 'jpg'}`, r = await gh('contents/' + ruta, token, { method: 'PUT', body: JSON.stringify({ message: 'Imagen de pin', branch: 'imagenes', content: await b64(f) }) });
  if (!r.ok && r.status !== 422) throw Error(r.status === 401 || r.status === 403 || r.status === 404 ? 'GitHub no acepta la clave. Revísala en «Clave de GitHub».' : `GitHub ha respondido ${r.status}. Prueba otra vez.`);
  return `https://raw.githubusercontent.com/${REPO}/imagenes/${ruta}`; // 422: esa misma imagen ya estaba
}
$('generar').onclick = hacer(async () => {
  const con = pines.filter(p => C.estado(p) === 'ok' && !p.falta && p.fecha && +new Date(p.fecha) > Date.now()); if (!con.length) return di('No hay pines aprobados con fecha futura. Aprueba y reparte primero.', 1);
  const sin = con.filter(p => !p.url), token = mem.get('token', ''); if (sin.length && !token) { $('clave').open = true; $('token').focus(); return di(`${sin.length} imágenes necesitan dirección pública. Guarda la clave de GitHub o pídeselo a Claude.`, 1) }
  const nuevas = {}; try { for (const p of sin) { di(`Preparando imágenes: ${Object.keys(nuevas).length + 1} de ${sin.length}…`); nuevas[p.archivo] = { url: await publicar(p, token) } } } finally { if (Object.keys(nuevas).length) await guardar(nuevas) }
  const l = C.listos(pines), parte = l.slice(0, C.MAX_LOTE), nombre = `pinterest-${cuenta}-${semana}.csv`; lote = parte.map(p => p.archivo); await escribir(dir, nombre, C.csv(parte)); $('subido').hidden = false;
  di(`Guardado ${nombre} con ${parte.length} pines en la carpeta de la semana.${l.length > parte.length ? ` Quedan ${l.length - parte.length} para el siguiente archivo.` : ''}`) });
$('subido').onclick = hacer(async () => { const n = lote.length; await guardar(Object.fromEntries(lote.map(a => [a, { estado: 'enviado' }]))); lote = []; $('subido').hidden = true; di(`${n} pines marcados como programados en Pinterest.`) });
const verClave = () => { $('hay').textContent = mem.get('token', '') ? 'Hay una clave guardada en este navegador.' : 'No hay ninguna clave guardada.' };
$('fc').onsubmit = e => { e.preventDefault(); const t = $('token').value.trim(); if (t) mem.set('token', t); $('token').value = ''; verClave() }; $('quitar').onclick = () => { mem.del('token'); verClave() };

for (const k of ['alDia', 'primera', 'ultima']) $(k).value = mem.get(k, $(k).value);
$('nuevaS').value = C.semanaDe(new Date(Date.now() + 7 * 864e5)); verClave(); pintar();
addEventListener('focus', () => { if (raiz && !$('dlg').open && !ocupado) hacer(cargar)() });
if (!window.showDirectoryPicker) { $('elegir').disabled = true; di('Abre la app en el ordenador, con Chrome o Edge: este navegador no puede usar carpetas.', 1) }
else idb('readonly', s => s.get('raiz')).then(async h => { if (!h) return; if (await h.queryPermission({ mode: 'readwrite' }) === 'granted') return hacer(() => abrir(h))(); $('seguir').hidden = false; $('seguir').textContent = `Seguir con «${h.name}»`; $('seguir').onclick = hacer(async () => { if (await h.requestPermission({ mode: 'readwrite' }) === 'granted') await abrir(h) }) }).catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
