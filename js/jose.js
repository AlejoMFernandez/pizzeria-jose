// Gran Pizzería José — demo. Intro (el cartel se prende), WOW (la de todos los gustos),
// carta en pantallas del mostrador, galería arrastrable y el kit (carrito, panel, mapa).
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const H = document.documentElement;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- fotos: estado de carga ---------- */
function marcarFotos(raiz = document) {
  $$('.foto img', raiz).forEach(im => {
    const f = im.closest('.foto');
    const ok = () => f.classList.add('cargada');
    if (im.complete && im.naturalWidth) ok(); else { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }
  });
}
marcarFotos();

/* ---------- estado abierto / cerrado (hora de Buenos Aires) ---------- */
const HOR = { 0: [[1140, 1410]], 1: [[720, 960], [1140, 1410]], 2: [[720, 960], [1140, 1410]], 3: [[720, 960], [1140, 1410]], 4: [[720, 960], [1140, 1410]], 5: [[720, 960], [1140, 1410]], 6: [[720, 960], [1140, 1410]] };
function pintarEstado() {
  const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Argentina/Buenos_Aires' }));
  const m = ahora.getHours() * 60 + ahora.getMinutes(), d = ahora.getDay();
  const hh = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')} hs`;
  let txt = 'Cerrado', abierto = false;
  const t = HOR[d].find(([a, b]) => m >= a && m < b);
  if (t) { abierto = true; txt = `Abierto · hasta las ${hh(t[1])}`; }
  else { const p = HOR[d].find(([a]) => a > m); txt = p ? `Cerrado · abre a las ${hh(p[0])}` : `Cerrado · mañana abre a las ${hh(HOR[(d + 1) % 7][0][0])}`; }
  $$('[data-estado]').forEach(e => { $('span', e).textContent = txt; e.classList.toggle('cerrado', !abierto); });
}
pintarEstado(); setInterval(pintarEstado, 60000);

/* ---------- intro: se prende el cartel ---------- */
function lamparas() {
  const m = $('.marquesina'), L = m && $('.lamparas', m); if (!L) return;
  const w = m.offsetWidth, h = m.offsetHeight, e = innerWidth < 600 ? 7 : 9, paso = innerWidth < 600 ? 20 : 26;
  const W = w - 2 * e, Hh = h - 2 * e, nx = Math.max(2, Math.round(W / paso)), ny = Math.max(2, Math.round(Hh / paso));
  const pts = [];
  for (let k = 0; k < nx; k++) pts.push([e + W * k / nx, e]);
  for (let k = 0; k < ny; k++) pts.push([e + W, e + Hh * k / ny]);
  for (let k = 0; k < nx; k++) pts.push([e + W - W * k / nx, e + Hh]);
  for (let k = 0; k < ny; k++) pts.push([e, e + Hh - Hh * k / ny]);
  L.innerHTML = pts.map(([x, y], k) => `<i style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--k:${k};--p:${k % 2}"></i>`).join('');
}
lamparas();
{ let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; lamparas(); } }); document.fonts?.ready.then(lamparas); }
const fin = () => { H.classList.remove('con-intro', 'bloq', 'prendiendo'); H.classList.add('listo'); };
if (H.classList.contains('con-intro')) {
  H.classList.add('bloq');
  const n = $$('.letras span span').length, movil = innerWidth < 700;
  const arrancar = () => { H.classList.add('prendiendo'); setTimeout(fin, Math.min(n * 55 + 260, movil ? 1100 : 1300)); };
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(() => setTimeout(arrancar, 150));
  setTimeout(fin, 3200);
} else fin();

/* ---------- entradas al hacer scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .18 });
$$('.rv').forEach(el => io.observe(el));

/* ---------- menú ---------- */
const btnMenu = $('.menu-btn'), menu = $('#menu');
let yMenu = 0;
function menuOn(on) {
  menu.hidden = !on; H.classList.toggle('menu-on', on); btnMenu.setAttribute('aria-expanded', on);
  btnMenu.firstChild.textContent = on ? 'Cerrar ' : 'Menú ';
  if (on) { yMenu = scrollY; document.body.style.cssText = `position:fixed;top:-${yMenu}px;left:0;right:0`; $('a', menu).focus({ preventScroll: true }); }
  else { document.body.style.cssText = ''; scrollTo({ top: yMenu, behavior: 'instant' }); }
}
btnMenu.addEventListener('click', () => menuOn(menu.hidden));
menu.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); menuOn(false); setTimeout(() => $(a.getAttribute('href'))?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' }), 30); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) menuOn(false); });
// el botón del menú se esconde al bajar y vuelve al subir
{ let y0 = scrollY, tic = false;
  addEventListener('scroll', () => { if (tic) return; tic = true; requestAnimationFrame(() => { const y = scrollY; if (y > 200 && y > y0 + 4) H.classList.add('menu-oculto'); if (y < y0 - 4 || y < 200) H.classList.remove('menu-oculto'); y0 = y; tic = false; }); }, { passive: true }); }

/* ---------- toast ---------- */
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('ver'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('ver'), 1800); };

/* ---------- kit ---------- */
let kit = null, productos = [], P = new Map();
const plata = n => n == null ? null : (kit?.money ? kit.money(n) : '$ ' + Number(n).toLocaleString('es-AR'));
const varDe = (id, v) => (P.get(id)?.variantes || []).find(x => x.id === v);
const cantidad = (id, v) => { const vv = varDe(id, v); return (kit?.carrito?.lineas || []).filter(x => x.id === id && (v == null || x.variante === v || (vv && x.nota === vv.nombre))).reduce((a, x) => a + (x.cant || 0), 0); };
function sumar(id, variante, btn) {
  if (!kit?.carrito) { toast('El pedido no está disponible en este momento'); return; }
  const v = variante ? varDe(id, variante) : null;
  // con precio, la variante del kit; sin precio confirmado, el tamaño viaja como aclaración (el kit ignora variantes sin precio)
  kit.carrito.agregar(id, 1, v ? (v.precio != null ? { variante, origen: btn } : { nota: v.nombre, origen: btn }) : { origen: btn });
  if (btn) { btn.classList.remove('pum'); void btn.offsetWidth; btn.classList.add('pum'); }
}
function pintarCuentas() {
  $$('[data-add-id]').forEach(b => { const n = cantidad(b.dataset.addId, b.dataset.addVar || null), c = $('.cuenta', b); if (c) { c.hidden = !n; c.textContent = n; } });
}

/* ---------- WOW: la de todos los gustos ---------- */
const GUSTOS = [
  ['muzza', 'muzzarella'], ['napo', 'napolitana'], ['fuga', 'fugazzeta'], ['especial', 'gran-jose'],
  ['roque', 'roquefort'], ['jyq', 'jamon-morrones'], ['rellena', 'fugazzeta-rellena'], ['faina', 'faina'],
];
const giro = $('#giro'), pizza = $('#pizza'), plato = $('#plato'), R = 440, N = GUSTOS.length;
{
  let html = '';
  const pt = (r, a) => `${(500 + r * Math.cos(a)).toFixed(1)},${(500 + r * Math.sin(a)).toFixed(1)}`;
  GUSTOS.forEach(([foto], i) => {
    const a0 = (i / N) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / N) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
    const cx = 500 + R * .56 * Math.cos(am), cy = 500 + R * .56 * Math.sin(am), S = 520;
    html += `<clipPath id="cp${i}"><path d="M500,500 L${pt(R, a0)} A${R},${R} 0 0 1 ${pt(R, a1)} Z"/></clipPath>`;
    html += `<g class="porc" data-i="${i}" style="--dx:${(Math.cos(am) * 64).toFixed(1)}px;--dy:${(Math.sin(am) * 64).toFixed(1)}px"><g clip-path="url(#cp${i})"><rect x="${(cx - S / 2).toFixed(1)}" y="${(cy - S / 2).toFixed(1)}" width="${S}" height="${S}" fill="#E8C98A"/><image href="img/w-${foto}.webp" x="${(cx - S / 2).toFixed(1)}" y="${(cy - S / 2).toFixed(1)}" width="${S}" height="${S}" preserveAspectRatio="xMidYMid slice"/></g><path class="borde" d="M${pt(R - 14, a0)} A${R - 14},${R - 14} 0 0 1 ${pt(R - 14, a1)}"/><path class="borde2" d="M${pt(R - 30, a0)} A${R - 30},${R - 30} 0 0 1 ${pt(R - 30, a1)}"/><path class="corte" d="M500,500 L${pt(R, a0)}"/></g>`;
  });
  giro.innerHTML = html;
}
const porcs = $$('.porc', giro);
porcs.forEach(g => { g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') $(`.gn[data-g="${g.dataset.i}"]`)?.classList.add('hover'); }); g.addEventListener('pointerleave', () => $(`.gn[data-g="${g.dataset.i}"]`)?.classList.remove('hover')); });
const NOMBRES = ['Muzzarella', 'Napolitana', 'Fugazzeta', 'Gran José', 'Roquefort', 'Jamón y morrones', 'Fugazzeta rellena', 'Fainá'];
const gnBox = $('#gustos-n');
{
  const mk = i => `<button type="button" class="gn" data-g="${i}" aria-pressed="false">${NOMBRES[i]}</button>`;
  $('.gn-d', gnBox).innerHTML = [0, 1, 2, 3].map(mk).join('');
  $('.gn-i', gnBox).innerHTML = [7, 6, 5, 4].map(mk).join('');
  gnBox.addEventListener('click', e => { const b = e.target.closest('.gn'); if (!b) return; pizza.classList.remove('gira-sola'); const i = +b.dataset.g; elegir(sel === i ? -1 : i); });
}
let ang = 0, sel = -1;
function pintarPlato() {
  if (sel < 0) return;
  const p = P.get(GUSTOS[sel][1]) || {};
  $('#pl-n').textContent = p.nombre || '';
  $('#pl-d').textContent = p.descripcion || '';
  const vs = p.variantes?.length ? p.variantes : [{ id: null, nombre: 'Sumar', precio: p.precio }];
  $$('.precios button', plato).forEach((b, k) => {
    const v = vs[k];
    b.hidden = !v; if (!v) return;
    b.dataset.addId = p.id; if (v.id) b.dataset.addVar = v.id; else delete b.dataset.addVar;
    $('b', b).textContent = v.nombre;
    $('span', b).textContent = plata(v.precio) || 'A confirmar';
    b.setAttribute('aria-label', `Sumar ${v.nombre.toLowerCase()} de ${p.nombre}`);
  });
  pintarCuentas();
}
function elegir(i) {
  sel = i; porcs.forEach((p, j) => p.classList.toggle('sel', j === i)); pizza.classList.toggle('hay-sel', i >= 0);
  $('#invita').style.opacity = i >= 0 ? 0 : 1;
  $$('.gn', gnBox).forEach(b => { const on = +b.dataset.g === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on && gnBox.scrollWidth > gnBox.clientWidth) gnBox.scrollTo({ left: b.offsetLeft - (gnBox.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); });
  plato.setAttribute('aria-hidden', i < 0);
  if (i < 0) { plato.classList.remove('ver'); return; }
  pintarPlato();
  plato.classList.remove('ver'); void plato.offsetWidth; plato.classList.add('ver');
}
$('.cerrar', plato).addEventListener('click', () => elegir(-1));
$$('.precios button', plato).forEach(b => b.addEventListener('click', () => {
  sumar(b.dataset.addId, b.dataset.addVar || null, b);
  const p = P.get(b.dataset.addId);
  toast(`A tu caja: ${b.dataset.addVar === 'porcion' ? 'porción de ' : ''}${p?.nombre || ''}${b.dataset.addVar === 'grande' ? ' grande' : b.dataset.addVar === 'entera' ? ' entera' : ''}`);
}));
addEventListener('keydown', e => { if (e.key === 'Escape' && sel >= 0) elegir(-1); });
pizza.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pizza.classList.remove('gira-sola'); elegir(((sel < 0 ? -1 : sel) + (e.key === 'ArrowRight' ? 1 : -1) + N) % N); }
  if ((e.key === 'Enter' || e.key === ' ') && sel < 0) { e.preventDefault(); elegir(0); }
});
// arrastrar para girar (mouse y dedo) / tocar para elegir
{
  let drag = null;
  const centro = () => { const r = pizza.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const congelar = () => {
    const cs = getComputedStyle(giro).transform;
    pizza.classList.remove('gira-sola');
    if (cs && cs !== 'none') { const m = new DOMMatrix(cs); ang = Math.atan2(m.b, m.a) * 180 / Math.PI; }
    giro.style.transform = `rotate(${ang}deg)`;
  };
  pizza.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    congelar();
    const [cx, cy] = centro();
    drag = { a: Math.atan2(e.clientY - cy, e.clientX - cx), ang0: ang, mov: 0, x: e.clientX, y: e.clientY, id: e.pointerId, girando: false };
  });
  pizza.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); drag.mov = Math.max(drag.mov, dist);
    if (!drag.girando && drag.mov > 10) {
      // en el celu, un arrastre mayormente vertical sigue scrolleando la página
      if (e.pointerType === 'touch' && Math.abs(e.clientY - drag.y) > Math.abs(e.clientX - drag.x) * 1.2) { drag = null; return; }
      drag.girando = true; pizza.setPointerCapture(e.pointerId);
    }
    if (drag.girando) { const [cx, cy] = centro(); const a = Math.atan2(e.clientY - cy, e.clientX - cx); ang = drag.ang0 + (a - drag.a) * 180 / Math.PI; giro.style.transform = `rotate(${ang}deg)`; }
  });
  pizza.addEventListener('pointerup', e => {
    if (!drag) return; const d = drag; drag = null;
    if (d.mov <= 10) { const p = document.elementFromPoint(e.clientX, e.clientY)?.closest('.porc'); if (p) { const i = +p.dataset.i; elegir(i === sel ? -1 : i); } }
  });
  pizza.addEventListener('pointercancel', () => { drag = null; });
}

/* ---------- carta: las pantallas del mostrador ---------- */
const indice = $('.indice'), pantalla = $('#pantalla'), fotoP = $('.pantalla-foto');
let cats = [], catActual = 0;
const COLS = { porcion: 'Porción', grande: 'Grande', entera: 'Entera', unidad: 'Unidad', docena: 'Docena' };
function precioHTML(p, v, sinRotulo) {
  const pr = v ? v.precio : p.precio, txt = plata(pr);
  const lbl = `Sumar ${v ? v.nombre.toLowerCase() + ' de ' : ''}${p.nombre}`;
  return `<span class="precio">${v && !sinRotulo ? `<small class="vn">${v.nombre}</small>` : ''}<span class="p${txt ? '' : ' consultar'}">${txt ? txt.replace(/\s/g, ' ') : 'a confirmar'}</span><button type="button" class="mas" data-add-id="${p.id}"${v ? ` data-add-var="${v.id}"` : ''} aria-label="${lbl}"><i class="cuenta" hidden></i></button></span>`;
}
let pagina = 0;
const porPagina = () => innerWidth < 900 ? (innerHeight < 780 ? 4 : 5) : (innerHeight < 760 ? 5 : 6);
const nDe = len => len <= porPagina() + 1 ? Math.max(len, 1) : porPagina();
function filasDe(k) {
  const c = cats[k], lista = productos.filter(p => p.categoria === c.id && p.disponible !== false);
  const dos = lista.filter(p => p.variantes?.length), firma = p => p.variantes.map(v => v.nombre).join('|');
  const conV = dos.length && dos[0].variantes.length === 2 && dos.every(p => firma(p) === firma(dos[0])) ? dos[0] : null;
  const filas = [];
  lista.forEach(p => {
    const vs = p.variantes || [];
    if (vs.length === 2 && conV) filas.push({ p, html: precioHTML(p, vs[0]) + precioHTML(p, vs[1]), una: false });
    else if (vs.length) vs.forEach(v => filas.push({ p, sub: v.nombre.toLowerCase() === p.nombre.toLowerCase() ? '' : v.nombre, html: precioHTML(p, v, true), una: true }));
    else filas.push({ p, html: precioHTML(p, null), una: true });
  });
  return { c, lista, conV, filas, paginas: Math.max(1, Math.ceil(filas.length / nDe(filas.length))) };
}
function pintarCarta(i, foco, pag = 0) {
  catActual = (i + cats.length) % cats.length;
  const { c, lista, conV, filas, paginas } = filasDe(catActual);
  pagina = Math.min(Math.max(0, pag), paginas - 1);
  $$('button', indice).forEach((b, k) => b.setAttribute('aria-selected', k === catActual));
  $('.pantalla-tit', pantalla).textContent = c.nombre + (paginas > 1 ? ` · ${pagina + 1}/${paginas}` : '');
  $('.pantalla-baj', pantalla).textContent = c.bajada || '';
  const cols = $('.pantalla-cols', pantalla);
  if (conV) { cols.className = 'pantalla-cols'; cols.innerHTML = `<span></span><span>${conV.variantes[0].nombre}</span><span>${conV.variantes[1].nombre}</span>`; }
  else { cols.className = 'pantalla-cols una'; cols.innerHTML = '<span></span><span>Precio</span>'; }
  const n = nDe(filas.length), vis = filas.slice(pagina * n, pagina * n + n);
  $('.filas', pantalla).innerHTML = vis.map((f, k) => `<li class="fila${f.una || !conV ? ' una' : ''}" style="--i:${k}" data-id="${f.p.id}"><span class="nom"><b class="${f.p.foto ? 'con-foto' : ''}">${f.p.nombre}${f.sub ? ' · ' + f.sub : ''}</b>${f.p.descripcion ? `<small>${f.p.descripcion}</small>` : ''}</span><span class="precios-f">${f.html}</span></li>`).join('');
  const [ant, sig] = $$('.pasar', pantalla);
  $('span', ant).textContent = pagina > 0 ? `${c.nombre} ${pagina}/${paginas}` : cats[(catActual - 1 + cats.length) % cats.length].nombre;
  $('span', sig).textContent = pagina < paginas - 1 ? `Más ${c.nombre.toLowerCase()}` : cats[(catActual + 1) % cats.length].nombre;
  pintarCuentas();
  mostrarFoto(vis.map(f => f.p).find(p => p.foto) || lista.find(p => p.foto));
  if (foco) $$('button', indice)[catActual].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducido ? 'auto' : 'smooth' });
}
function pasar(dir) {
  const { paginas } = filasDe(catActual);
  if (dir > 0) { if (pagina < paginas - 1) pintarCarta(catActual, true, pagina + 1); else pintarCarta(catActual + 1, true, 0); }
  else { if (pagina > 0) pintarCarta(catActual, true, pagina - 1); else { const k = (catActual - 1 + cats.length) % cats.length; pintarCarta(k, true, filasDe(k).paginas - 1); } }
}
function mostrarFoto(p) {
  if (!fotoP || !p?.foto) return;
  const im = $('img', fotoP); if (im.dataset.src === p.foto) return;
  im.dataset.src = p.foto; fotoP.classList.remove('cargada');
  im.onload = () => fotoP.classList.add('cargada'); im.src = p.foto; im.alt = p.nombre;
  $('figcaption', fotoP).textContent = p.nombre;
}
function alturaFija() {
  // la pantalla mide siempre lo mismo: el alto de la sección más larga
  pantalla.style.removeProperty('--alto-pantalla');
  const actual = catActual, pagAct = pagina; let max = 0;
  cats.forEach((c, k) => { for (let pg = 0; pg < filasDe(k).paginas; pg++) { pintarCarta(k, false, pg); max = Math.max(max, pantalla.offsetHeight); } });
  pintarCarta(actual, false, pagAct);
  pantalla.style.setProperty('--alto-pantalla', max + 'px');
}
function armarCarta() {
  cats = (kit?.config?.carta?.categorias || []).filter(c => productos.some(p => p.categoria === c.id && p.disponible !== false));
  indice.innerHTML = cats.map((c, k) => `<button type="button" role="tab" aria-selected="${k === catActual}" aria-controls="pantalla">${c.nombre}</button>`).join('');
  alturaFija();
}
indice.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pintarCarta($$('button', indice).indexOf(b), true, 0); });
$$('.pasar', pantalla).forEach(b => b.addEventListener('click', () => { pasar(Number(b.dataset.dir)); pantalla.scrollIntoView({ block: 'nearest', behavior: reducido ? 'auto' : 'smooth' }); }));
pantalla.addEventListener('click', e => {
  const b = e.target.closest('.mas'); if (!b) return;
  sumar(b.dataset.addId, b.dataset.addVar || null, b);
});
pantalla.addEventListener('pointerover', e => { const f = e.target.closest('.fila'); if (!f || e.pointerType !== 'mouse') return; $$('.fila', pantalla).forEach(x => x.classList.toggle('activa', x === f)); mostrarFoto(P.get(f.dataset.id)); });
$$('.tamb').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const k = cats.findIndex(c => c.id === a.dataset.cat); if (k >= 0) pintarCarta(k, true, 0); $('#carta .tablero').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' }); }));
let anchoAnt = innerWidth;
addEventListener('resize', () => { if (Math.abs(innerWidth - anchoAnt) > 40 && cats.length) { anchoAnt = innerWidth; alturaFija(); } });

/* ---------- galería arrastrable con el mouse ---------- */
{
  const g = $('.galeria'); let x0 = null, s0 = 0, movio = false;
  g.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || g.scrollWidth <= g.clientWidth) return; x0 = e.clientX; s0 = g.scrollLeft; movio = false; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) { movio = true; g.classList.add('arrastrando'); } g.scrollLeft = s0 - dx; });
  const suelta = () => { if (x0 == null) return; x0 = null; g.classList.remove('arrastrando'); };
  g.addEventListener('pointerup', suelta); g.addEventListener('pointercancel', suelta);
  g.addEventListener('dragstart', e => e.preventDefault());
}

/* ---------- abrir la caja ---------- */
$$('[data-abrir-caja]').forEach(b => b.addEventListener('click', () => {
  if (kit?.carrito && (kit.carrito.lineas || []).length) kit.carrito.abrir();
  else $('#carta').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth' });
}));

/* ---------- la píldora del panel y la caja no tapan el hero ni el WOW ---------- */
{
  const vis = new Set();
  const ob = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); H.classList.toggle('sin-pildora', vis.size > 0); }, { threshold: .15 });
  ob.observe($('.hero')); ob.observe($('.pizza-wrap'));
  new IntersectionObserver(([e]) => H.classList.toggle('en-hero', e.intersectionRatio > .5), { threshold: [0, .5, 1] }).observe($('.hero'));
}

/* ---------- arranque del kit ---------- */
async function cargarCarta() {
  try { productos = await kit.store.getProductos(); } catch (_) { productos = kit.config.carta.productos; }
  P = new Map(productos.map(p => [p.id, p]));
  armarCarta(); pintarPlato();
}
const CAJA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18v10H3z"/><path d="M3 9l3-4h12l3 4"/></svg>';
try {
  const { initKit } = await import('../kit/kit.js?v=1');
  kit = await initKit({ config: 'cliente.json', imagenes: { lqip: 'img/lqip.json' }, carrito: { label: 'Tu caja', icono: CAJA } });
  await cargarCarta();
  kit.store.onChange?.(cargarCarta);
  document.addEventListener('kit:carrito', e => { pintarCuentas(); H.classList.toggle('con-caja', (e.detail?.lineas || kit.carrito?.lineas || []).length > 0); });
  H.classList.toggle('con-caja', (kit.carrito?.lineas || []).length > 0);
} catch (err) {
  console.warn('[josé] el kit no arrancó', err);
}
