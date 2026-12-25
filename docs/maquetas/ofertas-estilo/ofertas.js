{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const num = n => Math.round(n).toLocaleString('es-AR'), pesos = n => '$\u00a0' + num(n);
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const limpio = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Iconos de Lucide (ISC).
const TRAZOS = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  fitness: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  lupa: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  mapa: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  lugar: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  baja: '<path d="m6 9 6 6 6-6"/>', atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', mas: '<path d="M5 12h14"/><path d="M12 5v14"/>', si: '<path d="M20 6 9 17l-5-5"/>',
  tarjeta: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>', campana: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="#fff" fill-opacity=".3"/><circle cx="9" cy="19.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="19.5" r="1.8" fill="#fff"/></svg>';

const SUPERS = ['Todos', 'Día', 'Market', 'Express', 'Coope'];
const COLOR = { 'Día': '#e4322b', Market: '#1f8a4c', Express: '#0f6fd6', Coope: '#d9730d' };
const GONDOLAS_ORDEN = ['Almacén', 'Lácteos', 'Carnes', 'Verdulería', 'Bebidas', 'Panadería', 'Desayuno', 'Limpieza', 'Perfumería', 'Bebés', 'Mascotas', 'Hogar'];
const BANCO = { 'Día': '<b>Hoy 20% con MODO</b>, hasta $ 20.000', Market: '<b>Hoy 15% con débito</b> de Carrefour Banco', Express: '<b>Hoy 15% con débito</b> de Carrefour Banco' };
// Lo que esta persona compra seguido (ejemplo).
const HABITUAL = new Set(['7790742363008', '7790742363206', '7790070336590', '7790670050650', '7791620187662', '7793253006709', '7791905023203', '7793890262629', '7793750009777', '7791720033777']);
const O = OFERTAS.map(([id, nombre, s, g, precio, antes, hasta], n) => ({ n, id, nombre, s, g, precio, antes, hasta, baja: Math.round((1 - precio / antes) * 100) }));
const enMemoria = d => { const [t, b] = d.split(','), n = atob(b), a = new Uint8Array(n.length); for (let i = 0; i < n.length; i++) a[i] = n.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: t.slice(5, -7) })); };
for (const k in FOTOS) FOTOS[k] = enMemoria(FOTOS[k]);
const cerca = Object.fromEntries(SUPERS.slice(1).map(s => [s, SUCURSALES.find(x => x[0] === s && x[6])]));
const metros = km => km < .95 ? `${Math.round(km * 10) * 100 || 100} m` : `${km.toFixed(1).replace('.', ',')} km`;

let elegido = 'Todos', quien = 'tickets', busca = '', compra = new Set(), avisos = new Set(), abiertas = new Set();
const cuantasEn = g => elegido === 'Todos' ? Object.values(cerca).reduce((a, x) => a + x[7][GONDOLAS_ORDEN.indexOf(g)], 0) : cerca[elegido][7][GONDOLAS_ORDEN.indexOf(g)];
const total = () => elegido === 'Todos' ? Object.values(cerca).reduce((a, x) => a + x[5], 0) : cerca[elegido][5];
/* Con todos los super, el mismo producto va una vez: el mas barato. */
function lista() {
  const v = O.filter(o => elegido === 'Todos' || o.s === elegido).sort((a, b) => a.precio - b.precio), ya = new Set();
  return v.filter(o => !ya.has(o.id) && ya.add(o.id)).sort((a, b) => b.baja - a.baja);
}

/* ---- una oferta en el estante ---- */
const suelto = o => o.nombre.replace(/, el kilo| de pie Carrefour Home| blanco/g, '');
const foto = o => FOTOS[o.id] ? `<img src="${FOTOS[o.id]}" alt="" loading="lazy" decoding="async">` : `<span class="suelto cifra">${suelto(o)}</span>`;
const producto = o => `<li class="pro"><button class="abre" data-n="${o.n}"><span class="lugar-pro">${foto(o)}</span><span class="estante"><span class="etiqueta"><b>${o.nombre}</b><span class="precio"><span class="cifra">${pesos(o.precio)}</span><span class="baja cifra">−${o.baja}%</span></span><small>${elegido === 'Todos' ? `${o.s}, a ${metros(cerca[o.s][4])}` : `Antes ${pesos(o.antes)}`}</small></span></span></button><button class="suma" data-suma="${o.n}" aria-pressed="${compra.has(o.id)}" aria-label="${compra.has(o.id) ? 'Sacar de' : 'Sumar a'} Mi compra: ${o.nombre}"><i>${ic(compra.has(o.id) ? 'si' : 'mas')}</i></button></li>`;
const DE_ENTRADA = 4;
function gondola(g, titulo, L, cantidad, clave) {
  L = L.slice(0, cantidad);
  const toda = abiertas.has(clave), par = toda ? L.length : Math.min(L.length, DE_ENTRADA), quedan = cantidad - par;
  return `<section class="gondola" id="g-${clave}" data-g="${clave}"><div class="cartel"><h2 class="cifra" tabindex="-1">${titulo}</h2><span>${num(cantidad)} ${cantidad === 1 ? 'oferta' : 'ofertas'}</span></div><ul class="estantes">${L.slice(0, par).map(producto).join('')}${par % 2 ? '<li class="pro" aria-hidden="true"><span class="lugar-pro"></span><span class="estante"></span></li>' : ''}</ul>${!toda && L.length > par ? `<button class="mas" data-mas="${clave}">Ver las ${num(cantidad)}</button>` : toda && quedan > 0 ? `<p class="nota">En la app siguen las otras ${num(quedan)}. Acá hay una muestra.</p>` : ''}</section>`;
}
const claveDe = g => limpio(g);
function hay() { const L = lista(), propias = quien === 'tickets' ? L.filter(o => HABITUAL.has(o.id)) : []; return { L, propias, G: GONDOLAS_ORDEN.filter(g => cuantasEn(g) && L.some(o => o.g === g)) }; }

/* Las gondolas de abajo entran de a una por cuadro: lo que se ve primero no espera al resto. */
let resto = [], turno = 0, topes = null;
function sigue() { turno = 0; if (!resto.length) return; $('#todo').insertAdjacentHTML('beforeend', resto.shift()()); topes = null; if (resto.length) turno = requestAnimationFrame(sigue); }
function completar() { cancelAnimationFrame(turno); turno = 0; if (resto.length) $('#todo').insertAdjacentHTML('beforeend', resto.splice(0).map(f => f()).join('')); topes = null; }
function pintar() {
  cancelAnimationFrame(turno); turno = 0; resto = []; topes = null;
  const { L, propias, G } = hay();
  if (busca) {
    const p = limpio(busca).split(/\s+/).filter(Boolean), R = L.filter(o => p.every(q => limpio(o.nombre + ' ' + o.g).includes(q)));
    $('#todo').innerHTML = R.length ? `<section class="gondola"><div class="cartel"><h2 class="cifra">${esc(busca)}</h2><span>${R.length} ${R.length === 1 ? 'oferta' : 'ofertas'}</span></div><ul class="estantes">${R.map(producto).join('')}${R.length % 2 ? '<li class="pro" aria-hidden="true"><span class="lugar-pro"></span><span class="estante"></span></li>' : ''}</ul></section>`
      : `<div class="vacio"><h2>Hoy no hay ofertas de “${esc(busca)}” ${elegido === 'Todos' ? 'cerca' : 'en ' + elegido}</h2><button class="boton" id="avisa" aria-pressed="${avisos.has(busca)}">${ic(avisos.has(busca) ? 'si' : 'campana')}${avisos.has(busca) ? 'Te avisamos al entrar' : 'Avisame cuando haya'}</button>${elegido === 'Todos' ? '' : '<button class="boton claro" id="en-todos">Buscar en todos los súper</button>'}</div>`;
    return;
  }
  const F = (propias.length ? [() => gondola('', 'Lo que comprás', propias, propias.length, 'tuyo')] : []).concat(G.map(g => () => gondola(g, g, L.filter(o => o.g === g), cuantasEn(g), claveDe(g))));
  $('#todo').innerHTML = F.shift()(); resto = F; turno = requestAnimationFrame(sigue);
}
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function cabeza() {
  const c = cerca[elegido], { propias, G } = hay();
  $('#donde').innerHTML = `${ic('lugar')}<span>${c ? `${c[1]}<small>A ${metros(c[4])}. Cambiar de sucursal</small>` : 'Almagro<small>4 súper cerca</small>'}</span><b class="cifra">${num(total())}</b><span class="oculto" style="flex:none;font-size:13px">ofertas</span>`;
  $('#gondolas').innerHTML = (propias.length ? [['tuyo', 'Lo tuyo', 'comprado']] : []).concat(G.map(g => [claveDe(g), g, claveDe(g)])).map(([k, t, f]) => `<button data-va="${k}"><img src="${GONDOLAS[f]}" alt="" decoding="async">${t}</button>`).join('');
  $('#nombres').innerHTML = (propias.length ? [['tuyo', 'Lo tuyo']] : []).concat(G.map(g => [claveDe(g), g])).map(([k, t]) => `<button data-va="${k}">${t}</button>`).join('');
  $('#fija-super').innerHTML = `${elegido}${ic('baja')}`; $('#fija-super').setAttribute('aria-label', `${elegido}. Cambiar de súper`);
  $('#banco').innerHTML = BANCO[elegido] ? `${ic('tarjeta')}<span>${BANCO[elegido]}</span>` : '';
  $('#gondolas').scrollLeft = $('#nombres').scrollLeft = 0;
}
function raya() { const b = $('#supers [aria-pressed=true]'); $('#raya').style.transform = `translateX(${b.offsetLeft}px) scaleX(${b.offsetWidth / 100})`; }
function elegirSuper(s) {
  if (s === elegido) return; elegido = s; abiertas.clear();
  $$('#supers button').forEach(b => b.setAttribute('aria-pressed', b.textContent === s)); raya(); cabeza(); pintar(); marcar();
  if (!quieto()) $('#todo').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
}

/* ---- la tira de nombres: aparece al pasar la cabeza y sigue a la gondola ---- */
const rueda = $('#rueda'); let marcada = '', pidio = 0, yendo = 0, altoCabeza = $('#cabeza').offsetHeight;
function marcar() {
  pidio = 0; const f = $('#fija'), ve = !busca && rueda.scrollTop > altoCabeza - 30;
  if (f.classList.contains('ve') !== ve) { f.classList.toggle('ve', ve); f.inert = !ve; }
  if (!ve) { marcada = ''; return; }
  if (performance.now() < yendo) return;
  topes ||= $$('.gondola').map(s => [s.dataset.g, s.offsetTop]); const y = rueda.scrollTop + 90; let k = topes[0]?.[0]; for (const [g, t] of topes) if (t <= y) k = g; senalar(k);
}
function senalar(k) {
  if (k === marcada) return; marcada = k; const n = $('#nombres');
  $$('button', n).forEach(b => { if (b.dataset.va === k) { b.setAttribute('aria-current', 'true'); n.scrollTo({ left: b.offsetLeft - n.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto() ? 'auto' : 'smooth' }); } else b.removeAttribute('aria-current'); });
}
rueda.addEventListener('scroll', () => { pidio ||= requestAnimationFrame(marcar); }, { passive: true });
function irA(k) { completar(); const s = $('#g-' + k); if (!s) return; yendo = performance.now() + 120; s.scrollIntoView({ block: 'start', behavior: 'auto' }); $('h2', s).focus({ preventScroll: true }); marcada = ''; marcar(); $('#fija').classList.add('ve'); $('#fija').inert = false; senalar(k); }

/* ---- sumar: el producto salta al changuito ---- */
function sumar(o, desde) {
  const estaba = compra.has(o.id); estaba ? compra.delete(o.id) : compra.add(o.id);
  $$(`[data-suma]`).forEach(b => { if (O[b.dataset.suma].id === o.id) { b.setAttribute('aria-pressed', !estaba); b.setAttribute('aria-label', `${estaba ? 'Sumar a' : 'Sacar de'} Mi compra: ${o.nombre}`); $('i', b).innerHTML = ic(estaba ? 'mas' : 'si'); } });
  const cuenta = () => { $('.centro b').textContent = compra.size || ''; }; navigator.vibrate?.(10);
  if (estaba || quieto() || !desde || !FOTOS[o.id]) return cuenta();
  const T = $('#tel').getBoundingClientRect(), a = desde.getBoundingClientRect(), c = $('.centro i').getBoundingClientRect(), m = document.createElement('img');
  m.src = FOTOS[o.id]; m.className = 'vuela'; m.style.cssText = `width:${a.width}px;height:${a.height}px`; $('#tel').append(m);
  const x0 = a.left - T.left, y0 = a.top - T.top, x1 = c.left + c.width / 2 - T.left - a.width / 2, y1 = c.top + c.height / 2 - T.top - a.height / 2;
  m.animate([{ transform: `translate(${x0}px,${y0}px)`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translate(${(x0 * 2 + x1) / 3}px,${y0 - 46}px) scale(.8) rotate(-7deg)`, offset: .38, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x1}px,${y1}px) scale(.16) rotate(16deg)`, opacity: .7 }], { duration: 460 }).finished.catch(() => {}).then(() => { m.remove(); cuenta(); $('.centro i').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' }); });
}

/* ---- hojas ---- */
let hoja = null;
function abrir(h) { hoja = { h, foco: document.activeElement }; h.inert = false; h.classList.add('ve'); $('#velo').classList.add('ve'); rueda.inert = $('#barra').inert = $('#fija').inert = true; $('.cierra', h).focus({ preventScroll: true }); }
function cerrar() { if (!hoja) return; const { h, foco } = hoja; hoja = null; h.classList.remove('ve'); h.inert = true; $('#velo').classList.remove('ve'); rueda.inert = $('#barra').inert = false; $('#fija').inert = !$('#fija').classList.contains('ve'); foco?.isConnected && foco.focus({ preventScroll: true }); }
$('#velo').onclick = cerrar; addEventListener('keydown', e => e.key === 'Escape' && cerrar());
function ficha(o) {
  const h = $('#ficha'), pinta = () => { const si = compra.has(o.id), av = avisos.has(o.id), c = cerca[o.s];
    h.innerHTML = `<button class="cierra" aria-label="Cerrar">${ic('x')}</button><div class="foto">${foto(o)}</div><div class="cuerpo"><h2>${o.nombre}</h2><div class="precio"><span class="cifra">${pesos(o.precio)}</span><span class="baja cifra">−${o.baja}%</span><s>${pesos(o.antes)}</s></div><p class="cual">${ic('lugar')}<span>${o.s}, ${c[1]}<small>A ${metros(c[4])}${o.hasta ? `. Hasta el ${o.hasta}` : ''}</small></span></p><button class="boton" data-a="suma">${ic(si ? 'si' : 'mas')}${si ? 'En tu compra' : 'Sumar a Mi compra'}</button><button class="boton claro" data-a="avisa" aria-pressed="${av}">${ic(av ? 'si' : 'campana')}${av ? 'Te avisamos si vuelve' : 'Avisame cuando vuelva'}</button></div>`;
    $('.cierra', h).onclick = cerrar; $('[data-a=suma]', h).onclick = () => { sumar(o); pinta(); $('[data-a=suma]', h).focus(); }; $('[data-a=avisa]', h).onclick = () => { av ? avisos.delete(o.id) : avisos.add(o.id); pinta(); $('[data-a=avisa]', h).focus(); }; };
  pinta(); abrir(h);
}

/* ---- el mapa: las avenidas pasan por donde estan las sucursales reales ---- */
const CASA = [-34.609, -58.421];
const CALLES = [['Rivadavia', [-34.6095, -58.396], [-34.6102, -58.4096], [-34.6109, -58.4168], [-34.6112, -58.4204], [-34.61265, -58.42396], [-34.6163, -58.4318], [-34.6195, -58.4405]], ['Corrientes', [-34.6045, -58.395], [-34.604, -58.4073], [-34.604, -58.4149], [-34.6034, -58.4188], [-34.6029, -58.423], [-34.6025, -58.4282], [-34.601, -58.4355], [-34.5967, -58.4423]], ['Córdoba', [-34.5992, -58.398], [-34.5988, -58.4031], [-34.5976, -58.4192], [-34.5972, -58.4246], [-34.5936, -58.4306], [-34.589, -58.4372]], ['Díaz Vélez', [-34.6093, -58.4125], [-34.6085, -58.4216], [-34.6083, -58.43], [-34.6082, -58.4445]], ['Belgrano', [-34.6142, -58.3969], [-34.615, -58.4091], [-34.6157, -58.4126], [-34.6155, -58.4151], [-34.616, -58.424], [-34.6163, -58.4318]], ['Independencia', [-34.6184, -58.3984], [-34.619, -58.4039], [-34.6206, -58.4127], [-34.6208, -58.4189], [-34.6217, -58.4226], [-34.6222, -58.4275]], ['Medrano', [-34.59, -58.4187], [-34.595, -58.4197], [-34.6022, -58.4209], [-34.6056, -58.4216], [-34.6112, -58.4212]], ['Boedo', [-34.6109, -58.4168], [-34.615, -58.4167], [-34.6178, -58.4169], [-34.6236, -58.4163]], ['La Plata', [-34.6148, -58.4287], [-34.6198, -58.4281], [-34.6296, -58.4259]], ['Pueyrredón', [-34.592, -58.402], [-34.5979, -58.4038], [-34.6037, -58.4052], [-34.6099, -58.4063]]];
const plano = $('#plano'), lienzo = $('canvas', plano); let vista = { x: 0, y: 0, z: 1 }, tocada = null;
const xy = (la, lo) => [(lo - CASA[1]) * 91500, -(la - CASA[0]) * 111000]; // metros desde la casa
const visibles = () => SUCURSALES.filter(s => elegido === 'Todos' || s[0] === elegido);
const aPantalla = ([x, y]) => { const w = plano.clientWidth, k = w / 1500 * vista.z; return [w / 2 + (x - vista.x) * k, plano.clientHeight / 2 + (y - vista.y) * k]; };
function dibujar() {
  const w = plano.clientWidth, h = plano.clientHeight, r = Math.min(devicePixelRatio, 2), osc = $('#tel').dataset.t === 'dark', c = lienzo.getContext('2d'); if (!w) return;
  lienzo.width = w * r; lienzo.height = h * r; c.scale(r, r); c.lineJoin = c.lineCap = 'round';
  // Las cuadras: una trama suave cada 110 m, para dar la escala.
  c.strokeStyle = osc ? '#221e3f' : '#f8f6fd'; c.lineWidth = 3 * vista.z; c.beginPath(); for (let m = -30; m <= 30; m++) { const [a, b] = aPantalla([m * 110, m * 110]); c.moveTo(a, 0); c.lineTo(a - 20, h); c.moveTo(0, b); c.lineTo(w, b + 16); } c.stroke();
  for (const [n, ...P] of CALLES) { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...aPantalla(xy(...p)))); c.strokeStyle = osc ? '#37316a' : '#fff'; c.lineWidth = 11 * Math.sqrt(vista.z); c.stroke(); }
  c.font = '700 12px Manrope,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
  for (const [n, ...P] of CALLES) for (let i = 1; i < P.length; i++) { const a = aPantalla(xy(...P[i - 1])), b = aPantalla(xy(...P[i])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 84 || mx < 44 || mx > w - 44 || my < 40 || my > h - 34) continue; let g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(g) > Math.PI / 2) g += Math.PI; c.save(); c.translate(mx, my); c.rotate(g); c.fillStyle = osc ? '#cfc8f2' : '#6a6588'; c.fillText(n, 0, .5); c.restore(); break; }
  const [ux, uy] = aPantalla([0, 0]); c.fillStyle = osc ? '#fff' : '#14122b'; c.beginPath(); c.arc(ux, uy, 8, 0, 7); c.fill(); c.strokeStyle = osc ? '#14122b' : '#fff'; c.lineWidth = 3; c.stroke();
  const V = visibles().filter(s => s !== tocada).sort((a, b) => b[4] - a[4]); if (tocada) V.push(tocada);
  for (const s of V) { const [x, y] = aPantalla(xy(s[2], s[3])); if (x < -30 || y < -40 || x > w + 30 || y > h + 50) continue; const si = s === tocada, R = si ? 19 : 11; c.fillStyle = COLOR[s[0]]; c.strokeStyle = '#fff'; c.lineWidth = si ? 3 : 2;
    if (si) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9, y - 14); c.lineTo(x + 9, y - 14); c.fill(); } const cy = si ? y - 28 : y; c.beginPath(); c.arc(x, cy, R, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `800 ${si ? 18 : 12}px Manrope,sans-serif`; c.fillText(s[0][0], x, cy + .5); }
}
function elegirSucursal(s, centrar) { tocada = s; if (centrar) [vista.x, vista.y] = xy(s[2], s[3]); $$('.sucu').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(SUCURSALES.indexOf(s)))); listado(); dibujar(); }
function listado() {
  const L = visibles().sort((a, b) => a[4] - b[4]).slice(0, 6); if (tocada && !L.includes(tocada)) L.unshift(tocada);
  $('#cercanas').innerHTML = L.map(s => `<button class="sucu" data-k="${SUCURSALES.indexOf(s)}" aria-pressed="${s === tocada}"><i class="punto" style="background:${COLOR[s[0]]}"></i><span>${elegido === 'Todos' ? s[0] + ', ' : ''}${s[1]}<small>A ${metros(s[4])}</small></span><b class="cifra" aria-label="${s[5]} ofertas">${num(s[5])}</b></button>`).join('');
  $$('.sucu').forEach(b => b.onclick = () => { elegirSucursal(SUCURSALES[b.dataset.k], true); $(`.sucu[data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true }); });
  $('#mapa .boton').textContent = tocada ? `Ver las ${num(tocada[5])} de ${tocada[1]}` : 'Elegí una sucursal'; $('#mapa .boton').disabled = !tocada;
}
function mapa() { tocada = elegido === 'Todos' ? visibles().sort((a, b) => a[4] - b[4])[0] : cerca[elegido]; vista = { x: 0, y: 0, z: 1 }; $('#t-mapa').textContent = elegido === 'Todos' ? 'Súper cerca de Almagro' : `${elegido} cerca de Almagro`; listado(); $('#cercanas').scrollTop = 0; abrir($('#mapa')); requestAnimationFrame(() => requestAnimationFrame(dibujar)); }
$('#mapa .boton').onclick = () => { const s = tocada; cerca[s[0]] = s; cerrar(); if (elegido !== s[0]) elegirSuper(s[0]); else { cabeza(); pintar(); } rueda.scrollTop = 0; marcar(); };
{ const D = new Map(); let movio = 0, ancho = 0;
  plano.onpointerdown = e => { plano.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); if (D.size === 1) movio = 0; };
  plano.onpointermove = e => { const a = D.get(e.pointerId); if (!a) return; const k = plano.clientWidth / 1500 * vista.z, dx = e.clientX - a[0], dy = e.clientY - a[1]; movio += Math.hypot(dx, dy); vista.x = Math.max(-1600, Math.min(1600, vista.x - dx / k / D.size)); vista.y = Math.max(-1600, Math.min(1600, vista.y - dy / k / D.size)); D.set(e.pointerId, [e.clientX, e.clientY]);
    if (D.size === 2) { const [p, q] = [...D.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (ancho) vista.z = Math.max(.7, Math.min(3, vista.z * d / ancho)); ancho = d; } requestAnimationFrame(dibujar); };
  const suelta = e => { const era = D.delete(e.pointerId); ancho = 0; if (!era || D.size || movio > 8 || e.type !== 'pointerup') return; const r = plano.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let m = null, d = 34; for (const s of visibles()) { const p = aPantalla(xy(s[2], s[3])), n = Math.hypot(p[0] - x, p[1] - y); if (n < d) { d = n; m = s; } } if (m) elegirSucursal(m); };
  plano.onpointerup = suelta; plano.onpointercancel = suelta;
  plano.addEventListener('wheel', e => { e.preventDefault(); vista.z = Math.max(.7, Math.min(3, vista.z * (e.deltaY > 0 ? .9 : 1.1))); dibujar(); }, { passive: false }); }

/* ---- toques ---- */
$('#todo').onclick = e => {
  const s = e.target.closest('[data-suma]'), a = e.target.closest('.abre'), m = e.target.closest('[data-mas]');
  if (s) sumar(O[s.dataset.suma], $('.lugar-pro img', s.closest('.pro'))); else if (a) ficha(O[a.dataset.n]);
  else if (m) { const k = m.dataset.mas, y = rueda.scrollTop; abiertas.add(k); pintar(); completar(); rueda.scrollTop = y; $$(`#g-${k} .abre`)[DE_ENTRADA]?.focus({ preventScroll: true }); }
  else if (e.target.closest('#avisa')) { avisos.has(busca) ? avisos.delete(busca) : avisos.add(busca); pintar(); $('#avisa').focus(); }
  else if (e.target.closest('#en-todos')) { elegirSuper('Todos'); $('.buscar input').focus(); }
};
$('#gondolas').onclick = $('#nombres').onclick = e => { const b = e.target.closest('[data-va]'); if (!b) return; if (busca) { busca = $('.buscar input').value = ''; $('#borra').hidden = true; pintar(); } irA(b.dataset.va); };
$('#fija-super').onclick = () => { rueda.scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); $('#supers [aria-pressed=true]').focus({ preventScroll: true }); };
$('.buscar input').oninput = e => { busca = e.target.value.trim(); $('#borra').hidden = !e.target.value; pintar(); marcar(); };
$('#borra').onclick = e => { e.preventDefault(); busca = $('.buscar input').value = ''; $('#borra').hidden = true; pintar(); $('.buscar input').focus(); };
$('#donde').onclick = $('#ver-mapa').onclick = mapa;

/* ---- armado ---- */
$('.volver').innerHTML = ic('atras'); $('#ver-mapa').innerHTML = ic('mapa') + 'Mapa'; $('#lupa').innerHTML = ic('lupa'); $('#borra').innerHTML = ic('x'); $('#mapa .cierra').innerHTML = ic('x'); $('#mapa .cierra').onclick = cerrar;
$('#supers').innerHTML = SUPERS.map(s => `<button aria-pressed="${s === elegido}">${s}</button>`).join('') + '<span id="raya"></span>'; $$('#supers button').forEach(b => b.onclick = () => elegirSuper(b.textContent));
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['', 'Mi compra'], ['fitness', 'Fitness'], ['escanear', 'Escanear']].map(([i, n]) => i ? `<button ${i === 'casa' ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>` : `<button class="centro"><i>${LOGO}<b></b></i><span>${n}</span></button>`).join('');
function caso(k, v) { if (k === 'quien') { quien = v; abiertas.clear(); cabeza(); pintar(); rueda.scrollTop = 0; } else { $('#tel').dataset.t = v; dibujar(); } $$(`[data-op=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
$$('[data-op] button').forEach(b => b.onclick = () => caso(b.parentNode.dataset.op, b.dataset.v));
if (innerWidth <= 760) $('#casos').open = false;
caso('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); caso('quien', quien); raya(); document.fonts.ready.then(raya); new ResizeObserver(() => { altoCabeza = $('#cabeza').offsetHeight; topes = null; raya(); dibujar(); }).observe($('#tel'));
}
