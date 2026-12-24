{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const num = n => Math.round(n).toLocaleString('es-AR'), pesos = n => '$\u00a0' + num(n);
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const tel = $('#tel'), SUPERS = ['Maxi', 'Vea', 'Día', 'Coto', 'Carrefour Market', 'Carrefour Express', 'Disco', 'Jumbo'];
// Iconos de Lucide (ISC).
const TRAZOS = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  codigo: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M17 7v10"/>',
  fitness: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>',
  compra: '<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
  lupa: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', micro: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
  lugar: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  baja: '<path d="m6 9 6 6 6-6"/>', sigue: '<path d="m9 18 6-6-6-6"/>', si: '<path d="M20 6 9 17l-5-5"/>', atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', va: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  mas: '<path d="M5 12h14"/><path d="M12 5v14"/>', menos: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', yo: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  manda: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const foto = id => `<img src="${FIGURAS[id][0]}" alt="" draggable="false">`;
for (const k in FIGURAS) { const [t, b] = FIGURAS[k][0].split(','), n = atob(b), a = new Uint8Array(n.length); for (let i = 0; i < n.length; i++) a[i] = n.charCodeAt(i); FIGURAS[k][0] = URL.createObjectURL(new Blob([a], { type: t.slice(5, -7) })); }

const ARMADA = [['7793704000928', 1], ['7790742363107', 2], ['7790070336316', 2], ['7790272001029', 1], ['7790250015536', 1], ['7793940054006', 1], ['7790990003022', 1], ['7790150006320', 1], ['7790895000997', 1], ['7791337061361', 1], ['7790580146115', 2], ['7798051590078', 1]];
const SIEMPRE = ['7793704000928', '7790742363107', '7790150006320', '7790070433114', '7790070336293', '7792540250450', '7622201735258', '7790132098459', '7792180004871', '7790742625304', '7794000006072', '7791337010802'];
const HACE = Object.fromEntries(SIEMPRE.map((i, n) => [i, [6, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2][n]]));
// Mismo tipo y tamaño, otra marca o version: solo se ofrece si ahi sale menos.
const PARECIDOS = { '7790250015536': '7790250016182', '7790070336316': '7790070336118', '7790272001029': '7790060023684' };
const cambios = () => { const P = plan(); return [...compra].flatMap(([id, n]) => { const o = PARECIDOS[id], a = precio(id, P.de(id)), b = o && precio(o, P.de(id)); return b && a > b && !compra.has(o) ? [{ id, o, n, d: (a - b) * n }] : []; }).sort((x, y) => y.d - x.d); };
const DE_SOFIA = ['7793940054006', '7790895000997', '7798051590078'];
let hogar = 'solo', pedido = null, acuerdo = 'hoy', enInicio = false;
let compra = new Map(), elegido = null, enSuper = false, tachados = new Set(), tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', caso = 'armada';

/* ---- cuentas ---- */
const precio = (id, s) => PRODUCTOS[id].p[s];
function totales() {
  return SUPERS.map(s => { let t = 0; const faltan = []; for (const [id, n] of compra) precio(id, s) ? t += precio(id, s) * n : faltan.push(id); 
    // Para ordenar, lo que falta se suma al precio mas bajo de otro super: un producto ausente no abarata ni descarta.
    const e = t + faltan.reduce((x, id) => x + barato(PRODUCTOS[id])[1] * compra.get(id), 0); return { s, t, e, faltan, corto: faltan.length > Math.max(1, compra.size * .1) }; })
    .sort((a, b) => a.corto - b.corto || a.e - b.e);
}
function enDos() {
  let mejor = null; for (let i = 0; i < SUPERS.length; i++) for (let j = i + 1; j < SUPERS.length; j++) {
    const a = SUPERS[i], b = SUPERS[j], va = { [a]: [], [b]: [] }; let t = 0, ok = true;
    for (const [id, n] of compra) { const x = precio(id, a) ?? 1e9, y = precio(id, b) ?? 1e9; if (Math.min(x, y) === 1e9) { ok = false; break; } va[x <= y ? a : b].push(id); t += Math.min(x, y) * n; }
    if (ok && va[a].length && va[b].length && (!mejor || t < mejor.t)) mejor = { t, va, dos: [a, b] }; }
  if (mejor) mejor.dos.sort((a, b) => mejor.va[b].length - mejor.va[a].length); return mejor;
}
const suma = (s, ids) => ids.reduce((t, id) => t + (precio(id, s) || 0) * compra.get(id), 0);
/** Lo elegido: un super o dos. Sin eleccion, el mas barato con todo. */
function plan() { if (elegido === 2) { const d = enDos(); if (d) return { ...d, nombre: d.dos.join(' y '), de: id => d.va[d.dos[0]].includes(id) ? d.dos[0] : d.dos[1] }; }
  const T = totales(), x = T.find(q => q.s === elegido) || T[0]; return { t: x.t, nombre: x.s, faltan: x.faltan, de: () => x.s, otro: T.filter(q => q.s !== x.s && q.faltan.every(i => x.faltan.includes(i))).map(q => ({ s: q.s, t: suma(q.s, [...compra.keys()].filter(i => !x.faltan.includes(i))) })).sort((a, b) => a.t - b.t)[0] }; }
const corto = id => PRODUCTOS[id].n.split(' ')[0].toLowerCase();
const enumera = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);

/* ---- numeros que giran ---- */
function rollos(el, texto) {
  const forma = texto.replace(/\d/g, '0'), nuevo = el.dataset.forma !== forma;
  if (nuevo) { el.dataset.forma = forma; el.innerHTML = [...texto].map(c => /\d/.test(c) ? `<span class="rollo" aria-hidden="true"><span>${[...'0123456789'].map(n => `<i>${n}</i>`).join('')}</span></span>` : `<b aria-hidden="true">${c}</b>`).join(''); el.offsetWidth; }
  el.setAttribute('role', 'text'); el.setAttribute('aria-label', texto);
  const d = texto.replace(/\D/g, ''); $$('.rollo>span', el).forEach((s, i) => { s.style.transitionDelay = i * 40 + 'ms'; s.style.transform = `translateY(-${d[i] * 10}%)`; });
}

/* ---- el changuito ----
   Cada producto son tres bolitas en fila (dos puntas unidas y el medio). Con eso alcanza para que caiga, gire y se
   apoye en los otros sin traer una libreria de fisica. Se apaga solo cuando todo queda quieto. */
const PAREDES = (() => { const l = (x1, y1, x2, y2) => { const L = Math.hypot(x2 - x1, y2 - y1); return { x: x1, y: y1, nx: -(y2 - y1) / L, ny: (x2 - x1) / L }; }; return [l(86, 194, 52, 62), l(340, 194, 86, 194), l(374, 62, 340, 194)].map(p => (p.nx * (213 - p.x) + p.ny * (100 - p.y) < 0 ? { ...p, nx: -p.nx, ny: -p.ny } : p)); })();
let cosas = [], escala = 1, meta = 1, corre = 0, antes = 0, calma = 0, tomada = null;
$('#frente').innerHTML = (() => { let m = ''; const T = [52, 374], B = [86, 340]; for (let i = 1; i < 11; i++) { const f = i / 11; m += `M${T[0] + (T[1] - T[0]) * f} 62L${B[0] + (B[1] - B[0]) * f} 194`; } for (let i = 1; i < 4; i++) { const f = i / 4; m += `M${52 + 34 * f} ${62 + 132 * f}H${374 - 34 * f}`; }
  const rueda = x => `<g class="rueda" style="transform-origin:${x}px 236px"><circle cx="${x}" cy="236" r="11" fill="#14122b" stroke="#14122b" stroke-width="3"/><path d="M${x - 5} 236h10M${x} 231v10" stroke="#fff" stroke-width="2.4"/></g>`;
  return `<path d="${m}" stroke-width="2.2" opacity=".62"/><path d="M52 62L86 194H340L374 62Z" stroke-width="7"/><path d="M52 62L34 28H10" stroke-width="8"/><path d="M28 28H8" stroke="#14122b" stroke-width="13"/>${rueda(112)}${rueda(326)}`; })();
function medir() { const A = cosas.reduce((s, c) => s + c.w * c.h, 0); meta = Math.min(1, Math.sqrt(43000 / (A || 1))); if (quieto()) escala = meta; }
function soltar(id, x = 130 + Math.random() * 170, y = -70, vx = 0) {
  if (cosas.some(c => c.id === id)) return saltar(id);
  const [, fw, fh] = FIGURAS[id], h = PRODUCTOS[id].a, w = h * fw / fh, el = new Image(); el.src = FIGURAS[id][0]; el.className = 'cosa'; el.alt = ''; el.draggable = false; el.style.cssText = `width:${w}px;height:${h}px`; el.dataset.id = id; $('#cosas').append(el);
  const parado = h >= w, largo = Math.max(w, h), ancho = Math.min(w, h), g = (Math.random() - .5) * 1.1 + (parado ? Math.PI / 2 : 0), L = Math.max(largo / 2 - ancho / 2, 4) * escala, dx = Math.cos(g) * L, dy = Math.sin(g) * L;
  cosas.push({ id, el, w, h, parado, r0: ancho / 2, L0: Math.max(largo / 2 - ancho / 2, 4), a: { x: x - dx, y: y - dy, px: x - dx - vx, py: y - dy }, b: { x: x + dx, y: y + dy, px: x + dx - vx, py: y + dy } });
  medir(); despertar();
}
function saltar(id) { const c = cosas.find(c => c.id === id); if (!c || quieto()) return; c.a.py += 2.1; c.b.py += 1.7; c.a.px += .5; despertar(); }
function sacar(id) { const i = cosas.findIndex(c => c.id === id); if (i < 0) return; const { el } = cosas.splice(i, 1)[0]; const base = el.style.transform;
  if (quieto()) el.remove(); else el.animate([{ transform: base, opacity: 1 }, { transform: base + ' translateY(-90px) scale(.6)', opacity: 0 }], { duration: 240, easing: 'ease-in' }).finished.then(() => el.remove()); medir(); despertar(); }
function vaciarCarro() { cosas.forEach(c => c.el.remove()); cosas = []; tomada = null; meta = escala = 1; }
function choca(p, r, c, s, q, R) {
  // p contra q; el medio (null) reparte el empuje entre las dos puntas.
  const px = p.x, py = p.y, qx = q.x, qy = q.y; let dx = qx - px, dy = qy - py; const d2 = dx * dx + dy * dy, m = r + R; if (d2 >= m * m || !d2) return; const d = Math.sqrt(d2), e = (m - d) / d * .42; dx *= e; dy *= e; p.mueve(-dx, -dy); q.mueve(dx, dy);
}
function paso() {
  for (const c of cosas) for (const p of [c.a, c.b]) { let vx = (p.x - p.px) * .9975, vy = (p.y - p.py) * .9975; const v = Math.hypot(vx, vy); if (v > 7) { vx *= 7 / v; vy *= 7 / v; } p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + .042; }
  if (tomada) { const p = tomada.c[tomada.p]; p.x += (tomada.x - p.x) * .16; p.y += (tomada.y - p.y) * .16; }
  for (const c of cosas) { const D = c.L0 * 2 * escala, dx = c.b.x - c.a.x, dy = c.b.y - c.a.y, d = Math.hypot(dx, dy) || 1, k = (d - D) / d / 2; c.a.x += dx * k; c.a.y += dy * k; c.b.x -= dx * k; c.b.y -= dy * k; c.r = c.r0 * escala * .98; }
  const bolas = cosas.map(c => { const { a, b } = c, mv = p => (x, y) => { p.x += x; p.y += y; }; a.mueve ??= mv(a); b.mueve ??= mv(b); const m = c.m ??= { get x() { return (a.x + b.x) / 2; }, get y() { return (a.y + b.y) / 2; }, mueve(x, y) { a.x += x; a.y += y; b.x += x; b.y += y; } }; return c.L0 > c.r0 * .6 ? [a, m, b] : [a, b]; });
  for (let i = 0; i < cosas.length; i++) for (let j = i + 1; j < cosas.length; j++) { const A = cosas[i], B = cosas[j], M = A.r + B.r + (A.L0 + B.L0) * escala, x = A.m.x - B.m.x, y = A.m.y - B.m.y; if (x * x + y * y > M * M) continue; for (const p of bolas[i]) for (const q of bolas[j]) choca(p, A.r, A, B, q, B.r); }
  for (const c of cosas) for (const p of [c.a, c.b]) {
    for (const w of PAREDES) { if (p.y < 62 && w.ny > -.9) continue; const d = (p.x - w.x) * w.nx + (p.y - w.y) * w.ny - 5; if (d < c.r) { const e = c.r - d; p.x += w.nx * e; p.y += w.ny * e; const vx = p.x - p.px, vy = p.y - p.py, t = vx * -w.ny + vy * w.nx; p.px += -w.ny * t * .12; p.py += w.nx * t * .12; } }
    if (p.y < 62) { p.x = Math.max(56 + c.r * .8, Math.min(370 - c.r * .8, p.x)); }
  }
}
function pintar() { for (const c of cosas) { const g = Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x) - (c.parado ? Math.PI / 2 : 0); c.el.style.transform = `translate3d(${((c.a.x + c.b.x - c.w) / 2).toFixed(2)}px,${((c.a.y + c.b.y - c.h) / 2).toFixed(2)}px,0) rotate(${g.toFixed(4)}rad) scale(${escala.toFixed(3)})`; } }
function cuadro(t) {
  const dt = Math.min(t - antes, 34); antes = t; escala += (meta - escala) * .09; const n = Math.max(1, Math.round(dt / 4.17)); let mov = Math.abs(meta - escala) * 50;
  for (let i = 0; i < n; i++) paso(); for (const c of cosas) mov = Math.max(mov, Math.abs(c.a.x - c.a.px) + Math.abs(c.a.y - c.a.py), Math.abs(c.b.x - c.b.px) + Math.abs(c.b.y - c.b.py));
  pintar(); calma = mov < .09 && !tomada ? calma + 1 : 0; corre = calma > 24 ? 0 : requestAnimationFrame(cuadro);
}
function despertar() { calma = 0; if (quieto()) { cancelAnimationFrame(corre); corre = requestAnimationFrame(() => { corre = 0; escala = meta; for (let i = 0; i < 900; i++) paso(); pintar(); }); return; } if (!corre) { antes = performance.now(); corre = requestAnimationFrame(cuadro); } }
function llenar(ids) { ids.forEach((id, i) => { const y = -60 - i * 62; soltar(id, 110 + (i * 97) % 220, y); }); }
{ // agarrar un producto: arrastrarlo de costado lo mueve, un toque abre su ficha
  const z = $('#cosas'); let x0, y0, movio;
  const lugar = e => { const r = $('#carro').getBoundingClientRect(), k = r.width / 390; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  z.onpointerdown = e => { const id = e.target.dataset?.id, c = cosas.find(c => c.id === id); if (!c) return; [x0, y0] = lugar(e); movio = false; const da = Math.hypot(c.a.x - x0, c.a.y - y0), db = Math.hypot(c.b.x - x0, c.b.y - y0); tomada = { c, p: da < db ? 'a' : 'b', x: x0, y: y0 }; z.setPointerCapture(e.pointerId); if (!quieto()) despertar(); };
  z.onpointermove = e => { if (!tomada) return; const [x, y] = lugar(e); if (Math.hypot(x - x0, y - y0) > 8) movio = true; tomada.x = x; tomada.y = Math.max(-60, y); };
  z.onpointerup = () => { const c = tomada?.c; tomada = null; if (c && !movio) ficha(c.id); }; z.onpointercancel = () => { tomada = null; };
}
/** El changuito se va por un lado y vuelve por el otro. */
async function rodar(enElMedio) {
  if (quieto()) return enElMedio(); const c = $('#carro'), gira = d => $$('.rueda').forEach(r => r.animate([{ transform: 'none' }, { transform: `rotate(${d}deg)` }], { duration: 420, easing: 'ease-in-out' }));
  gira(720); await c.animate([{ transform: 'none' }, { transform: 'translateX(-14px)', offset: .25 }, { transform: 'translateX(470px)' }], { duration: 400, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).finished; enElMedio(); gira(720);
  c.getAnimations().forEach(a => a.cancel()); c.animate([{ transform: 'translateX(-470px)' }, { transform: 'translateX(10px)', offset: .75 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' });
}

/* ---- pantalla ---- */
function medirCarro() { const h = tel.clientHeight; tel.style.setProperty('--k', enSuper ? (h < 700 ? .5 : .68) : h < 700 ? .7 : h < 780 ? .84 : 1); $('#total') && ($('#total').style.fontSize = h < 700 ? '84px' : ''); }
function arriba() {
  const T = $('#texto'), P = plan(); tel.classList.toggle('en-super', enSuper); tel.classList.toggle('vacio', !compra.size && !pedido?.pagando);
  const modo = enSuper ? 'super' : pedido?.pagando ? 'pago' : compra.size ? 'lista' : 'vacio';
  if (T.dataset.modo !== modo) { T.dataset.modo = modo; const zona = `<div class="arriba"><button>${ic('lugar')}Almagro${ic('baja')}</button><button class="yo" aria-label="Tu perfil y más">${ic('yo')}</button></div>`;
    T.innerHTML = modo === 'pago' ? `${zona}<div class="pago"><h2>¿Ya pagaste en ${pedido.s}?</h2><p>${pedido.modo === 'retira' ? 'Tu compra queda lista para retirar.' : 'Te la llevan a tu casa.'}</p><div><button class="boton" id="pague">Sí, pagué</button><button class="boton suave" id="no-pague">Todavía no</button></div></div>` : enSuper ? `<div class="arriba"><button id="salir">${ic('atras')}<span></span></button></div><div class="llevas"><div>Llevás<div class="cifra" id="van"></div></div><span></span></div>`
      : compra.size ? `${zona}<button id="donde"><span class="frase"></span><span class="cifra" id="total"></span><span class="menos"></span></button>`
      : `${zona}<div id="donde"><h2>¿Qué falta en casa?</h2><p>Sumá productos y te decimos dónde conviene.</p></div>`;
    if ($('#salir')) $('#salir').onclick = () => rodar(() => { enSuper = false; caso = 'armada'; vaciarCarro(); todo(); llenar([...compra.keys()]); });
    if (modo === 'pago') { $('#pague').onclick = pagado; $('#no-pague').onclick = () => { pedido.pagando = false; pedido.sin = true; todo(); llenar([...compra.keys()]); }; }
    if (modo === 'lista') $('#donde').onclick = opciones; }
  if (enSuper) { const v = [...tachados].reduce((s, id) => s + (precio(id, P.de(id)) || 0) * compra.get(id), 0); $('#salir span').textContent = P.nombre; rollos($('#van'), '$' + num(v)); $('.llevas>span').innerHTML = `${tachados.size} de ${compra.size}<br>de ${pesos(P.t)}`; }
  else if (modo === 'lista') { $('#donde .frase').innerHTML = `${elegido ? 'Comprás en' : 'Te conviene'} ${P.nombre}${ic('sigue')}`; rollos($('#total'), '$' + num(P.t));
    const b = totales()[0], solo = P.dos ? b.t - P.t : 0, m = $('#donde .menos'); m.hidden = false;
    if (P.dos) m.textContent = `${pesos(solo)} menos que solo en ${b.s}`; else if (P.faltan.length > 1) m.textContent = `Le faltan ${P.faltan.length} productos`;
    else if (P.otro && P.otro.t > P.t) m.textContent = P.faltan.length ? `${pesos(P.otro.t - P.t)} menos, pero sin ${corto(P.faltan[0])}` : `${pesos(P.otro.t - P.t)} menos que en ${P.otro.s}`; else if (P.otro) m.textContent = `${P.otro.s} sale ${pesos(P.t - P.otro.t)} menos`; else m.hidden = true; }
  medirCarro();
}
const pasos = (id, n) => `<div class="mas-menos" data-id="${id}"><button data-d="-1" aria-label="Una menos de ${PRODUCTOS[id].n}">${ic(n > 1 ? 'menos' : 'x')}</button><span>${n}</span><button data-d="1" aria-label="Una más de ${PRODUCTOS[id].n}">${ic('mas')}</button></div>`;
function lista(nuevo) {
  const L = $('#lista'), P = plan(); if (enSuper) return listaSuper(L, P); if (pedido?.pagando) return L.replaceChildren();
  const x = $('.desliza', L)?.scrollLeft || 0, quedan = SIEMPRE.filter(i => !compra.has(i));
  const C = compra.size ? cambios() : [], baja$ = C.reduce((t, c) => t + c.d, 0);
  L.innerHTML = `${pedido?.sin ? `<div class="espera"><span>Sin pagar en ${pedido.s}</span><button id="ya-pague">Ya pagué</button></div>` : pedido ? `<div class="espera"><span>${hogar === 'solo' ? pedido.modo === 'retira' ? 'Retirás en' : 'Te la trae' : pedido.modo === 'retira' ? 'Para retirar en' : 'La trae'} ${pedido.s}</span><button id="tengo">Ya la tengo</button></div>` : hogar === 'otra' && compra.size ? '<div class="espera"><span>Sofía la está pidiendo en Día</span></div>' : ''}<div class="buscar"><button class="campo" id="abre-busca">${ic('lupa')}Sumá yerba, leche…</button><button aria-label="Escanear un código de barras" style="width:52px">${ic('codigo')}</button></div>${baja$ ? `<button class="baja" id="baja"><span class="cifra">$${num(baja$)}</span><span>menos cambiando ${C.length === 1 ? '1 producto' : C.length + ' productos'}</span>${ic('sigue')}</button>` : ''}
  ${quedan.length ? `<div class="titulo"><h2>Te estará faltando</h2><button id="todo">Sumar ${quedan.length === 1 ? 'el que falta' : `los ${quedan.length}`}</button></div><div class="desliza">${quedan.map(i => `<button class="suelto" data-id="${i}" aria-label="Sumar ${PRODUCTOS[i].n} ${PRODUCTOS[i].t}"><span>${foto(i)}<i>${ic('mas')}</i></span>${PRODUCTOS[i].n}<small>hace ${HACE[i] || 4} semanas</small></button>`).join('')}</div>` : ''}
  ${compra.size ? `<div class="titulo"><h2>${compra.size === 1 ? '1 producto' : compra.size + ' productos'}</h2><button id="manda">${ic('manda')}Compartir</button></div><div>${[...compra].reverse().map(([id, n]) => { const p = PRODUCTOS[id], s = P.de(id), $p = precio(id, s), o = p.o && p.o.c !== s && !p.o.v && (!$p || p.o.p < $p) ? p.o : null;
    return `<div class="ren ${id === nuevo ? 'alta' : ''}"><button class="prod" data-ficha="${id}"><span class="mini">${foto(id)}</span><span><b>${p.n}</b><small>${$p ? pesos($p * n) : `No está en ${s}`} · ${p.t}${hogar !== 'solo' && DE_SOFIA.includes(id) ? ' · Sofía' : ''}</small>${o ? `<small class="promo">En ${o.c}, ${pesos(o.p)} hasta el ${o.h}</small>` : ''}</span></button>${pasos(id, n)}</div>`; }).join('')}</div>` : ''}`;
  if ($('.desliza', L)) $('.desliza', L).scrollLeft = x;
  $('#abre-busca').onclick = () => buscar(); if ($('#ya-pague')) $('#ya-pague').onclick = pagado; if ($('#baja')) $('#baja').onclick = bajar; if ($('#tengo')) $('#tengo').onclick = () => { pedido = null; todo(); avisar('¡Listo!'); }; if ($('#manda')) $('#manda').onclick = () => avisar('Lista copiada para mandar');
  if ($('#todo')) $('#todo').onclick = () => { const antes = new Map(compra); quedan.forEach(i => compra.set(i, 1)); todo(); $('#rueda').scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); llenar(quedan); avisar(`${quedan.length} productos sumados`, () => { compra = antes; quedan.forEach(sacar); todo(); }); };
  $$('.suelto', L).forEach(b => b.onclick = () => { const i = b.dataset.id; volar($('img', b), i, () => {}); compra.set(i, 1); todo(i); });
}
function cambiar(id, d) {
  const n = (compra.get(id) || 0) + d; if (n < 1) { const orden = [...compra]; compra.delete(id); sacar(id); todo(); return avisar(`Sacaste ${PRODUCTOS[id].n}`, () => { compra = new Map(orden); todo(); soltar(id); }); }
  const era = compra.has(id); compra.set(id, n); era ? saltar(id) : soltar(id); todo(era ? null : id);
}
tel.addEventListener('click', e => { const m = e.target.closest('.mas-menos button'); if (m) { const id = m.parentNode.dataset.id, d = +m.dataset.d, enFicha = m.closest('#ficha'); cambiar(id, d); if (enFicha) { compra.has(id) ? ficha(id, true) : cerrar(); } else $(`#lista [data-id="${id}"] [data-d="${d}"]`)?.focus({ preventScroll: true }); }
  const f = e.target.closest('[data-ficha]'); if (f) ficha(f.dataset.ficha); });
/** La foto sale de donde la tocaste y cae en el changuito. */
function volar(img, id, fin) {
  const c = $('#carro').getBoundingClientRect(); if (quieto() || c.bottom < tel.getBoundingClientRect().top + 60) { soltar(id); return; }
  const o = img.getBoundingClientRect(), t = tel.getBoundingClientRect(), k = c.width / 390, x = 120 + Math.random() * 180, dx = c.left + x * k - o.left - o.width / 2, dy = c.top - 10 * k - o.top - o.height / 2, v = img.cloneNode(); v.className = 'volando'; v.style.cssText = `left:${o.left - t.left}px;top:${o.top - t.top}px;width:${o.width}px;height:${o.height}px`; tel.append(v);
  v.animate([{ transform: 'none', easing: 'cubic-bezier(.2,.6,.4,1)' }, { transform: `translate(${dx * .55}px,${dy - 34}px) rotate(-10deg) scale(1.1)`, offset: .62, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: `translate(${dx}px,${dy}px) rotate(6deg)` }], { duration: 430 }).finished.then(() => { v.remove(); if (enSuper ? tachados.has(id) : compra.has(id)) soltar(id, x, -8, 0); });
}
function listaSuper(L, P) {
  const grupos = new Map(), orden = ['Almacén', 'Bebidas', 'Limpieza', 'Heladera']; for (const [id, n] of compra) { const g = P.dos ? 'En ' + P.de(id) : PRODUCTOS[id].g; grupos.has(g) || grupos.set(g, []); grupos.get(g).push([id, n]); }
  const G = [...grupos].sort((a, b) => P.dos ? 0 : orden.indexOf(a[0]) - orden.indexOf(b[0]));
  L.innerHTML = G.map(([g, x]) => `<h2 class="gondola">${g}</h2>${x.map(([id, n]) => { const p = PRODUCTOS[id], $p = precio(id, P.de(id)); return `<button class="tacha" role="checkbox" aria-checked="${tachados.has(id)}" data-id="${id}"><span class="hueco">${ic('si')}</span><span class="mini">${foto(id)}</span><span class="txt"><span>${p.n}</span><small>${n > 1 ? `<b class="por">Llevá ${n}</b> · ` : ''}${p.t}</small></span><span class="cifra">${$p ? '$' + num($p * n) : 'No está'}</span></button>`; }).join('')}`).join('');
  $$('.tacha', L).forEach(b => b.onclick = () => { const id = b.dataset.id, si = !tachados.has(id); b.setAttribute('aria-checked', si); navigator.vibrate?.(10); if (si) { tachados.add(id); volar($('img', b), id); } else { tachados.delete(id); sacar(id); } arriba(); pie(); });
}
function pie() {
  const p = $('#pie'); centro(); if (pedido?.pagando) return p.replaceChildren(); const modo = enSuper ? 'super' : compra.size ? 'lista' : 'vacia'; if (p.dataset.modo !== modo || !p.children.length) { p.dataset.modo = modo;
    p.innerHTML = enSuper ? `<div class="corre suelta"><div class="lleno"></div><p>Deslizá para terminar</p><button aria-label="Terminar la compra">${ic('va')}</button></div>` : compra.size ? `<button class="boton" id="ir">Terminar la compra${ic('va')}</button>` : '<button class="boton" id="repite">Repetir la última compra</button>';
    if (enSuper) deslizador($('.corre')); else if (compra.size) $('#ir').onclick = como; else $('#repite').onclick = () => { compra = new Map(ARMADA); todo(); llenar([...compra.keys()]); avisar(`${compra.size} productos sumados`, () => { compra = new Map(); vaciarCarro(); todo(); }); }; }
}
function bajar() {
  const B = abrir('#bajar'), C = cambios(), si = new Set(C.map(c => c.id));
  const ver = () => { const T = C.filter(c => si.has(c.id)), t = T.reduce((x, c) => x + c.d, 0); $('#cambiar').textContent = T.length ? `Cambiar ${T.length === 1 ? '1' : 'los ' + T.length}, ${pesos(t)} menos` : 'Dejar como está'; };
  B.innerHTML = `<header>Bajá el total${cierra}</header>${C.map(c => `<button class="cambio" role="checkbox" aria-checked="true" data-id="${c.id}" aria-label="Cambiar ${PRODUCTOS[c.id].n} por ${PRODUCTOS[c.o].n}, ${pesos(c.d)} menos">${foto(c.id)}${ic('va')}${foto(c.o)}<span>${PRODUCTOS[c.o].n}<small>${pesos(c.d)} menos · ${PRODUCTOS[c.o].t}</small></span><span class="hueco">${ic('si')}</span></button>`).join('')}<button class="boton" id="cambiar"></button>`;
  $$('.cambio', B).forEach(b => b.onclick = () => { const id = b.dataset.id; si.has(id) ? si.delete(id) : si.add(id); b.setAttribute('aria-checked', si.has(id)); ver(); });
  $('#cambiar').onclick = () => { cerrar(); const T = C.filter(c => si.has(c.id)); if (!T.length) return; const antes = new Map(compra); compra = new Map([...compra].map(([i, n]) => { const c = T.find(x => x.id === i); return c ? [c.o, n] : [i, n]; })); T.forEach(c => { sacar(c.id); soltar(c.o); }); todo(); avisar(`${T.length === 1 ? '1 cambiado' : T.length + ' cambiados'}`, () => { T.forEach(c => { sacar(c.o); soltar(c.id); }); compra = antes; todo(); }); }; ver();
}
/* ---- terminar: retirar, que la traigan o ir ---- */
const ABREN = { hoy: ['Día', 'Carrefour Market'], todos: ['Día', 'Carrefour Market', 'Vea', 'Coto', 'Disco', 'Jumbo'] }, ENVIO = { 'Día': 4999, 'Carrefour Market': 3990 }, RETIRO = { 'Día': 799 }; // vistos el 23/12; Carrefour no confirma el retiro
const extra = (m, s) => m === 'retira' ? RETIRO[s] ?? 0 : ENVIO[s] ?? 4000;
const abren = m => totales().filter(q => ABREN[acuerdo].includes(q.s) && (m !== 'retira' || acuerdo === 'todos' || RETIRO[q.s])).sort((x, y) => x.corto - y.corto || x.e + extra(m, x.s) - y.e - extra(m, y.s)), sinQue = q => q.faltan.length ? `, sin ${q.faltan.length > 2 ? q.faltan.length + ' productos' : enumera(q.faltan.map(corto))}` : '';
function como() {
  const C = abrir('#como'), P = plan(), a = abren('retira')[0], b = abren('traen')[0];
  C.innerHTML = `<header>¿Cómo la terminás?${cierra}</header>${hogar === 'otra' ? '<p style="font-weight:700;margin:0 0 12px">Ojo: Sofía la está pidiendo en Día.</p>' : ''}<button class="como retira" data-m="retira"><b>La retiro</b><span class="cifra">$${num(a.t + extra('retira', a.s))}</span><small>en ${a.s}${sinQue(a)}</small></button><button class="como traen" data-m="traen"><b>Me la traen</b><span class="cifra">$${num(b.t + extra('traen', b.s))}</span><small>de ${b.s}, con envío${sinQue(b)}</small></button><button class="como" data-m="voy"><b>Voy yo</b><span class="cifra">$${num(P.t)}</span><small>a ${P.nombre}${P.faltan ? sinQue(P) : ''}</small></button>`;
  $$('.como', C).forEach(x => x.onclick = () => { const m = x.dataset.m; if (m === 'voy') { cerrar(); irAlSuper(); } else { cerrar(); pedir(m, (m === 'retira' ? a : b).s); } });
}
function pedir(modo, s) {
  const D = $('#pedir'); if (!D.classList.contains('ve')) abrir('#pedir'); const T = abren(modo), q = T.find(x => x.s === s), env = extra(modo, s);
  D.innerHTML = `<header>${modo === 'retira' ? 'La retirás en' : 'Te la trae'} ${s}${cierra}</header><div class="elige" role="group" aria-label="Súper">${T.map(x => `<button aria-pressed="${x.s === s}">${x.s}<small>${pesos(x.t + extra(modo, x.s))}</small></button>`).join('')}</div><div class="cifra gordo">$${num(q.t + env)}</div>${env ? `<div class="cuenta"><span>Tu compra</span><span>${pesos(q.t)}</span></div><div class="cuenta"><span>${modo === 'retira' ? 'Retiro en sucursal' : 'Envío'}</span><span>${pesos(env)}</span></div>` : ''}${q.faltan.length ? `<div class="quedan">${q.faltan.slice(0, 3).map(foto).join('')}<span>${s} no ${q.faltan.length > 1 ? 'los tiene. Quedan' : 'lo tiene. Queda'} en tu lista.</span></div>` : ''}<button class="boton" id="pagar">Pagar en ${s}${ic('va')}</button><p class="nota">Se abre ${s} con todo cargado. Ahí elegís ${modo === 'retira' ? '“Retiro”, ' : ''}el horario y pagás.</p>`;
  $$('.elige button', D).forEach((b, i) => b.onclick = () => { const x = $('.elige', D).scrollLeft; pedir(modo, T[i].s); $('.elige', D).scrollLeft = x; $$('.elige button', D)[i].focus({ preventScroll: true }); });
  $('#pagar').onclick = () => { while (abiertas.length) cerrar(); $('#rueda').scrollTop = 0; rodar(() => { pedido = { modo, s, total: q.t + env, faltan: q.faltan, pagando: true }; vaciarCarro(); todo(); }); };
}
function pagado() { const total = pedido.total; pedido.pagando = pedido.sin = false; compra = new Map([...compra].filter(([i]) => pedido.faltan.includes(i))); elegido = null; todo(); llenar([...compra.keys()]); avisar(`Guardada en Gastos: ${pesos(total)}`, () => corregir(total), 'Corregir'); }
function corregir(t) { const F = abrir('#fin'); F.innerHTML = `<header>¿Cuánto pagaste?${cierra}</header><label class="pague cifra">$<input inputmode="numeric" aria-label="Cuánto pagaste" value="${num(t)}"></label><button class="boton" id="guardar">Guardar</button>`; $('input', F).oninput = e => { const v = e.target.value.replace(/\D/g, '').slice(0, 8); e.target.value = v ? num(v) : ''; }; $('#guardar').onclick = () => { cerrar(); avisar('Corregido'); }; }
function irAlSuper() { rodar(() => { enSuper = true; caso = 'super'; tachados = new Set(); vaciarCarro(); todo(); $('#rueda').scrollTop = 0; }); }
function deslizador(c) {
  const b = $('button', c); let x0 = null, x = 0, arrastro = false; const fin = () => c.clientWidth - 60, pon = v => { x = v; c.style.setProperty('--x', v + 'px'); $('p', c).style.opacity = 1 - v / fin() * 1.6; };
  b.onpointerdown = e => { x0 = e.clientX; arrastro = false; c.classList.remove('suelta'); b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 4) arrastro = true; pon(Math.max(0, Math.min(fin(), e.clientX - x0))); };
  b.onpointerup = b.onpointercancel = () => { if (x0 === null) return; x0 = null; c.classList.add('suelta'); if (x > fin() * .72) { pon(fin()); terminar(); setTimeout(() => pon(0), 500); } else pon(0); };
  b.onclick = e => { if (e.detail === 0 && !arrastro) terminar(); };
}
function todo(nuevo) { arriba(); lista(nuevo); pie(); }

/* ---- capas ---- */
let abiertas = [];
function abrir(s) { const c = $(s); $('#aviso').classList.remove('ve'); if (!abiertas.some(a => a.c === c)) { abiertas.push({ c, foco: document.activeElement }); c.style.zIndex = 8 + abiertas.length; } c.inert = false; c.scrollTop = 0; c.classList.add('ve'); $('#velo').classList.add('ve'); $('#rueda').inert = $('#pie').inert = $('#barra').inert = true; return c; }
function cerrar() { const a = abiertas.pop(); if (!a) return; a.c.classList.remove('ve'); a.c.inert = true; if (!abiertas.length) { $('#velo').classList.remove('ve'); $('#barra').inert = false; $('#rueda').inert = $('#pie').inert = enInicio; } if (a.c.id === 'voz') clearTimeout(reloj); a.foco?.isConnected && a.foco.focus({ preventScroll: true }); }
$('#velo').onclick = cerrar; addEventListener('keydown', e => e.key === 'Escape' && cerrar());
tel.addEventListener('click', e => e.target.closest('.cierra') && cerrar());
const cierra = `<button class="cierra" aria-label="Cerrar">${ic('x')}</button>`;

let vista = 1;
function opciones() {
  vista = elegido === 2 ? 2 : 1; const O = abrir('#opciones'), D = enDos(), T = totales(), base = T[0], act = plan();
  const ver = () => { O.innerHTML = `<header>¿Dónde la comprás?${cierra}</header>${D ? `<div class="dos"><button aria-pressed="${vista === 1}">En un súper</button><button aria-pressed="${vista === 2}">En dos</button></div>` : ''}` + (vista === 1
    ? T.map((q, n) => `<button class="tira crece" style="--n:${n}" aria-pressed="${!act.dos && act.nombre === q.s}" data-s="${q.s}"><span>${q.s}${q.faltan.length ? `<small>Sin ${q.faltan.length > 2 ? q.faltan.length + ' productos' : enumera(q.faltan.map(corto))}</small>` : n && !base.faltan.length ? `<small>${pesos(q.t - base.t)} más</small>` : ''}</span><span class="cifra">$${num(q.t)}</span></button>`).join('') + '<p class="nota">Precio de lista de cada cadena, del 21 de diciembre. En tu sucursal puede variar.</p>'
    : D.dos.map(s => `<div class="bolsa"><div><span>${s}</span><span class="cifra">$${num(suma(s, D.va[s]))}</span></div><p>${D.va[s].map(i => foto(i).replace('<img', `<img style="--a:${PRODUCTOS[i].a}"`)).join('')}</p></div>`).join('') + `<div class="gano"><span class="cifra">$${num(base.t - D.t)}</span><span>menos que comprar todo en ${base.s}</span></div><button class="boton" id="en-dos">Comprar en los dos</button>`);
    $$('.dos button', O).forEach((b, i) => b.onclick = () => { vista = i + 1; ver(); $$('.dos button', O)[i].focus({ preventScroll: true }); });
    $$('.tira', O).forEach(b => b.onclick = () => { elegido = b.dataset.s === base.s ? null : b.dataset.s; cerrar(); todo(); }); if ($('#en-dos')) $('#en-dos').onclick = () => { elegido = 2; cerrar(); todo(); }; };
  ver();
}
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let gondola = '';
function buscar(texto = '') {
  const B = abrir('#busca'); gondola = ''; B.innerHTML = `<div class="fila"><button class="cierra" style="margin:0" aria-label="Volver a la lista">${ic('atras')}</button><input type="search" enterkeyhint="search" placeholder="Yerba, leche, jabón…" aria-label="Buscar un producto" value="${texto}"></div><div class="gondolas" role="group" aria-label="Góndolas">${['Almacén', 'Bebidas', 'Heladera', 'Limpieza'].map(g => `<button aria-pressed="false">${g}</button>`).join('')}</div><div id="hallados"></div><div id="llevo"></div>`;
  $('input', B).oninput = hallar; $$('.gondolas button', B).forEach(b => b.onclick = () => { gondola = gondola === b.textContent ? '' : b.textContent; $$('.gondolas button', B).forEach(x => x.setAttribute('aria-pressed', x.textContent === gondola)); hallar(); });
  hallar(); setTimeout(() => $('input', B).focus({ preventScroll: true }), quieto() ? 0 : 300);
}
const barato = p => Object.entries(p.p).sort((a, b) => a[1] - b[1])[0];
function hallar() {
  const q = llano($('#busca input').value).split(/\s+/).filter(Boolean), R = Object.entries(PRODUCTOS).filter(([, p]) => (!gondola || p.g === gondola) && q.every(w => llano(p.n + ' ' + p.t).includes(w)));
  $('#hallados').innerHTML = R.length ? R.map(([id, p]) => { const [s, v] = barato(p), n = compra.get(id); return `<div class="ren"><button class="prod" data-ficha="${id}"><span class="mini">${foto(id)}</span><span><b>${p.n}</b><small>${p.t} · ${pesos(v)} en ${s}</small></span></button><button class="agrega ${n ? 'ya' : ''}" data-id="${id}" aria-label="Sumar ${p.n}${n ? `, llevás ${n}` : ''}">${n || ic('mas')}</button></div>`; }).join('') : `<p style="padding:28px 0;font-weight:600;color:var(--media)">No encontramos eso en Almagro. Probá con la marca o una palabra más corta.</p>`;
  $('#hallados').scrollTop = 0; $$('.agrega').forEach(b => b.onclick = () => { const id = b.dataset.id; compra.set(id, (compra.get(id) || 0) + 1); b.textContent = compra.get(id); b.classList.add('ya'); navigator.vibrate?.(8); if (!quieto()) b.animate([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,1.6,.4,1)' }); soltar(id); todo(); llevo(); }); llevo();
}
function llevo() { const L = $('#llevo'), P = plan(); L.innerHTML = `<span>${compra.size ? `${compra.size} ${compra.size === 1 ? 'producto' : 'productos'}, en ${P.nombre}<span class="cifra">$${num(P.t)}</span>` : 'Tu changuito está vacío'}</span><button class="boton cierra-busca">Listo</button>`; $('.cierra-busca').onclick = cerrar; }
function ficha(id, queda) {
  const F = $('#ficha'), p = PRODUCTOS[id], n = compra.get(id), X = Object.entries(p.p).sort((a, b) => a[1] - b[1]), y = F.scrollTop; if (!queda) abrir('#ficha');
  F.innerHTML = `<div class="foto">${foto(id)}${cierra}</div><div class="cuerpo"><h2>${p.n}</h2><p>${p.t}</p>${p.o ? `<div class="gano"><span class="cifra">$${num(p.o.p)}</span><span>${p.o.v ? 'cada una llevando dos, ' : ''}en ${p.o.c}${p.o.h ? ` hasta el ${p.o.h}` : ''}</span></div>` : ''}${X.map(([s, v], i) => `<div class="tira finita ${i ? '' : 'gana'} ${queda ? '' : 'crece'}" style="--n:${i}"><span>${s}</span><span class="cifra">$${num(v)}</span></div>`).join('')}
  <div class="accion">${n && !enSuper ? pasos(id, n) : ''}<button class="boton ${n ? 'suave' : ''}" id="hacer">${n ? 'Cambiar por otro' : ic('mas') + 'Sumar a mi compra'}</button></div></div>`; if (queda) F.scrollTop = y;
  $('#hacer').onclick = () => { cerrar(); if (n) { while (abiertas.length) cerrar(); const [a, b] = llano(p.n).split(' '); buscar(['papel', 'pure', 'queso', 'jabon', 'dulce', 'sal'].includes(a) ? a + ' ' + b : a); } else { compra.set(id, 1); soltar(id); todo(id); if ($('#busca').classList.contains('ve')) hallar(); } };
}
let reloj;
function dictar() {
  const DICE = [['doce', 'huevos,', '7798051590245', 1], ['dos', 'arroces,', '7790070433114', 2], ['unas', 'Oreo', '7622201735258', 1], ['y', 'una', null], ['cerveza', 'Quilmes', '7792798007387', 1]], V = abrir('#voz');
  V.innerHTML = `<header style="font-size:17px">Te escucho${cierra}</header><p>${DICE.map(d => `<span>${d[0]} ${d[1]}</span>`).join(' ')}</p><div class="onda" aria-hidden="true">${Array.from({ length: 13 }, (_, n) => `<i style="--n:${n};--m:${(.35 + .65 * Math.abs(Math.sin(n * 1.9))).toFixed(2)}"></i>`).join('')}</div>`;
  let i = 0; const S = $$('p span', V); const sigue = () => { if (i < S.length) { S[i++].classList.add('si'); reloj = setTimeout(sigue, 430); } else reloj = setTimeout(() => { cerrar(); $('#rueda').scrollTop = 0; const nuevos = DICE.filter(d => d[2]); nuevos.forEach(d => compra.set(d[2], (compra.get(d[2]) || 0) + d[3])); todo(nuevos.at(-1)[2]); nuevos.forEach((d, k) => setTimeout(() => soltar(d[2]), quieto() ? 0 : 250 + k * 170)); avisar(enInicio ? 'Anotado en tu compra' : 'Sumamos 4 productos'); }, 520); }; reloj = setTimeout(sigue, 650);
}
function terminar() {
  const P = plan(), van = [...tachados], quedan = [...compra.keys()].filter(i => !tachados.has(i)), t = van.reduce((s, i) => s + (precio(i, P.de(i)) || 0) * compra.get(i), 0);
  // Contra el siguiente super que tiene todo lo que llevaste: solo si fue mas barato.
  const otro = P.dos ? null : SUPERS.filter(s => s !== P.nombre && van.every(i => precio(i, s))).map(s => ({ s, t: suma(s, van) })).sort((a, b) => a.t - b.t)[0], F = abrir('#fin');
  F.innerHTML = `<header>¿Cuánto pagaste?${cierra}</header><label class="pague cifra">$<input inputmode="numeric" aria-label="Cuánto pagaste" value="${t ? num(t) : ''}" placeholder="0"></label>${van.length && otro && otro.t > t ? `<div class="gano"><span class="cifra">$${num(otro.t - t)}</span><span>menos que en ${otro.s}, a precio de lista</span></div>` : ''}${quedan.length ? `<p style="font-weight:600;margin:0 0 14px">${quedan.length === 1 ? 'Queda 1 producto sin tachar: sigue' : `Quedan ${quedan.length} productos sin tachar: siguen`} en tu lista.</p>` : ''}<button class="boton" id="guardar">Guardar en Gastos</button><button class="boton suave" id="ticket">${ic('escanear')}Escanear el ticket</button>`;
  $('input', F).oninput = e => { const v = e.target.value.replace(/\D/g, '').slice(0, 8); e.target.value = v ? num(v) : ''; };
  $('#guardar').onclick = $('#ticket').onclick = () => { cerrar(); rodar(() => { van.forEach(i => compra.delete(i)); enSuper = false; elegido = null; tachados = new Set(); vaciarCarro(); todo(); $('#rueda').scrollTop = 0; llenar([...compra.keys()]); avisar('Guardado en Gastos'); }); };
}
let relojAviso; function avisar(t, deshacer, rotulo = 'Deshacer') { const a = $('#aviso'); a.innerHTML = `<span>${t}</span>${deshacer ? `<button>${rotulo}</button>` : ''}`; a.classList.add('ve'); clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ve'), 4200); if (deshacer) $('button', a).onclick = () => { deshacer(); a.classList.remove('ve'); }; }

// El boton del medio es el logo: abre Mi compra desde cualquier lado y, ya adentro, es el microfono. Mantenerlo apretado dicta siempre.
const LOGO = '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="#fff" fill-opacity=".3"/><circle cx="9" cy="19.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="19.5" r="1.8" fill="#fff"/></svg>';
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['', 'Mi compra'], ['fitness', 'Fitness'], ['escanear', 'Escanear']].map(([i, n]) => i ? `<button data-ir="${i}">${ic(i)}${n}</button>` : `<button class="centro"><i>${LOGO}${ic('micro').replace('class="i"', 'class="i micro"')}<b></b></i><span>${n}</span></button>`).join('');
function centro() { const c = $('.centro'); c.classList.toggle('dicta', !enInicio); $('span', c).textContent = enInicio ? 'Mi compra' : 'Dictar'; c.setAttribute('aria-label', enInicio ? `Mi compra, ${compra.size} productos` : 'Dictar lo que falta'); $('b', c).textContent = compra.size; $('b', c).hidden = !enInicio || !compra.size; tel.classList.toggle('en-inicio', enInicio); $('[data-ir=casa]').toggleAttribute('aria-current', enInicio); $('#rueda').inert = $('#pie').inert = enInicio || abiertas.length > 0; }
$('[data-ir=casa]').onclick = () => { enInicio = true; caso = 'inicio'; centro(); panel(); };
{ const c = $('.centro'); let espera, largo = false; c.onpointerdown = () => { largo = false; espera = setTimeout(() => { largo = true; navigator.vibrate?.(15); dictar(); }, 450); }; c.onpointerup = c.onpointerleave = c.onpointercancel = () => clearTimeout(espera); c.oncontextmenu = e => e.preventDefault();
  c.onclick = () => { if (largo) { largo = false; return; } if (!enInicio) return dictar(); enInicio = false; caso = 'armada'; vaciarCarro(); todo(); llenar([...compra.keys()]); panel(); }; }
function empezar() {
  while (abiertas.length) cerrar(); vaciarCarro(); elegido = null; tachados = new Set(); enSuper = caso === 'super'; enInicio = caso === 'inicio'; pedido = null; compra = new Map(caso === 'vacia' ? [] : ARMADA); $('#rueda').scrollTop = 0; $('#aviso').classList.remove('ve');
  todo(); if (caso === 'armada' || enInicio) llenar([...compra.keys()]); else if (enSuper) { ['7793704000928', '7790070336316', '7790272001029'].forEach(i => tachados.add(i)); todo(); llenar([...tachados]); } panel();
}
function panel() { tel.dataset.t = tema; $$('[data-op]').forEach(g => $$('button', g).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ({ tema, caso, acuerdo, hogar })[g.dataset.op]))); }
$$('[data-op] button').forEach(b => b.onclick = () => { if (b.parentNode.dataset.op === 'tema') { tema = b.dataset.v; panel(); } else if (b.parentNode.dataset.op === 'acuerdo') { acuerdo = b.dataset.v; panel(); } else if (b.parentNode.dataset.op === 'hogar') { hogar = b.dataset.v; caso = 'armada'; empezar(); } else { caso = b.dataset.v; empezar(); } });
if (matchMedia('(max-width:800px)').matches) $('#casos').open = false;
new ResizeObserver(medirCarro).observe(tel); empezar();
}
