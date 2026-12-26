{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const pesos = n => '$\u00a0' + Math.round(n).toLocaleString('es-AR');
// Iconos de Lucide (ISC).
const T = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  fitness: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', sigue: '<path d="m9 18 6-6-6-6"/>',
  yo: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  compartir: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  promo: '<path d="m15 9-6 6"/><path d="M9 9h.01"/><path d="M15 15h.01"/><circle cx="12" cy="12" r="10"/>',
  tarjeta: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  vuelve: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  fijo: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  etiqueta: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  barras: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="#fff" fill-opacity=".3"/><circle cx="9" cy="19.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="19.5" r="1.8" fill="#fff"/></svg>';

/* ---- el ejemplo: viernes 25 de diciembre de 2026 ---- */
const HOY = 25, DIAS = 31, HUECOS = 1, SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaSem = d => (d + 1) % 7; // el 1 es martes
// dia: [super, monto, lo que ahorro]
const COMPRAS = { 2: ['Día', 28400, 3100], 5: ['Coto', 61200, 9800], 8: ['Día', 19900, 2400], 11: ['Carrefour', 47300, 6250], 15: ['Día', 22600, 3400], 18: ['Coto', 54100, 8700], 21: ['Verdulería', 14800, 0], 22: ['Día', 31700, 4600], 23: ['Coto', 32600, 3600] };
const AHORRO = { mes: [['Frente al súper más caro', 22300], ['Ofertas de la góndola', 11550], ['Tu banco', 8000]], todo: [['Frente al súper más caro', 61200], ['Ofertas de la góndola', 29200], ['Tu banco', 22000]] };
const VIENE = [
  { d: 25, i: 'promo', t: '20% en Día con MODO', s: 'Te devuelven hasta $\u00a020.000', banco: 1 },
  { d: 26, i: 'promo', t: '20% en Día con MODO', s: 'Te devuelven hasta $\u00a020.000', banco: 1 },
  { d: 28, i: 'tarjeta', t: 'Cierra tu Visa', s: 'Vence el 8 de enero', m: 148000 },
  { d: 29, i: 'promo', t: '25% en Coto con MODO', s: 'Reintegro', banco: 1 },
  { d: 29, i: 'vuelve', t: 'Te tienen que devolver', s: 'Por tu compra en Día del 22', m: 4000, gano: 1 },
  { d: 31, i: 'fijo', t: 'Internet', s: 'Todos los meses', m: 28900 },
];
const suma = a => a.reduce((x, y) => x + y, 0);
let quien = 'usa', alcance = 'mes', dia = null, presupuesto = 420000, contesto = false;
const nuevo = () => quien === 'nuevo', compras = () => nuevo() ? {} : COMPRAS, gastado = () => suma(Object.values(compras()).map(c => c[1])), viene = () => nuevo() ? [] : VIENE;

function pintarAhorro() {
  const z = $('#ahorro'); z.classList.toggle('nuevo', nuevo());
  const cab = `<div class="arriba"><button aria-label="Volver">${ic('atras')}</button><h1>Tu mes</h1><button class="yo" aria-label="Más secciones">${ic('yo')}</button></div>`;
  if (nuevo()) z.innerHTML = cab + `<h2>Tu primer ticket te dice cuánto ahorraste</h2><button class="boton lima">${ic('escanear')}Escanear un ticket</button>`;
  else {
    const P = AHORRO[alcance], t = suma(P.map(p => p[1]));
    z.innerHTML = cab + `<div class="alcance" role="group" aria-label="Desde cuándo"><button data-al="mes" aria-pressed="${alcance === 'mes'}">Ahorraste en diciembre</button><button data-al="todo" aria-pressed="${alcance === 'todo'}">Desde octubre</button></div><div class="total"><b class="cifra">${pesos(t)}</b><button class="redondo" id="comparte" aria-label="Compartir tu ahorro">${ic('compartir')}</button></div><ul class="bloques">${P.map(([n, v]) => `<li style="height:${Math.round(44 + 74 * v / t)}px"><span>${n}</span><b class="cifra">${pesos(v)}</b></li>`).join('')}</ul>`;
    $$('[data-al]', z).forEach(b => b.onclick = () => { alcance = b.dataset.al; pintarAhorro(); $(`[data-al=${alcance}]`).focus({ preventScroll: true }); }); $('#comparte').onclick = compartir;
  }
  $('.yo', z).onclick = menu;
}
function pintarQueda() {
  const g = gastado(), z = $('#queda');
  if (!presupuesto || nuevo()) { z.innerHTML = `<p>${nuevo() ? 'Diciembre' : 'Gastaste en el súper'}</p>${nuevo() ? '' : `<b class="cifra">${pesos(g)}</b>`}<div class="fila2"><p>${nuevo() ? 'Acá vas a ver tus compras y lo que vence' : 'Poné un presupuesto y mirá cuánto te queda por día'}</p>${nuevo() ? '' : '<button class="enlace">Ponerlo</button>'}</div>`; }
  else {
    const q = presupuesto - g, ritmo = g / HOY * DIAS - presupuesto;
    z.innerHTML = `<p>${q >= 0 ? 'Te quedan para el súper' : 'Gastaste de más en el súper'}</p><b class="cifra">${pesos(Math.abs(q))}</b><div class="fila2"><p>${q >= 0 ? `<b>${pesos(q / (DIAS - HOY + 1))} por día.</b> A este paso ${Math.abs(ritmo) < 1000 ? 'terminás justo' : ritmo < 0 ? `te sobran ${pesos(-ritmo)}` : `te faltan ${pesos(ritmo)}`}` : `Llevás ${pesos(g)} de ${pesos(presupuesto)}`}</p><button class="enlace">Cambiar</button></div>`;
  }
  const b = $('.enlace', z); if (b) b.onclick = editar;
}
function pintarCal() {
  const C = compras(), max = Math.max(1, ...Object.values(C).map(c => c[1])), L = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; let n = 0;
  $('#cal').innerHTML = L.map(l => `<span aria-hidden="true">${l}</span>`).join('') + '<span></span>'.repeat(HUECOS) + Array.from({ length: DIAS }, (_, k) => {
    const d = k + 1, c = C[d], V = viene().filter(e => e.d === d);
    return `<button data-d="${d}" class="${c ? '' : V.length ? 'viene' : 'vacio'}${d === HOY ? ' hoy' : ''}" aria-pressed="${d === dia}" aria-label="${LARGOS[diaSem(d)]} ${d}${d === HOY ? ', hoy' : ''}${c ? `, ${c[0]}, ${pesos(c[1])}` : ''}${V.length ? `, ${V.map(e => e.t).join(', ')}` : ''}">${d}${c ? `<i style="--h:${(.28 + .72 * c[1] / max).toFixed(2)};--n:${n++}"></i>` : V.length ? `<div class="marcas${V.length > 1 ? ' dos' : ''}">${V.map(e => ic(e.i)).join('')}</div>` : ''}</button>`;
  }).join('');
}
const renglon = (e, fecha) => `<li><button class="ren">${fecha ? `<span class="fecha">${e.d === HOY ? 'hoy' : SEMANA[diaSem(e.d)]}<b class="cifra">${e.d}</b></span>` : ic(e.i)}<div>${e.t}<small>${e.s}</small></div>${e.m ? `<b class="cifra${e.gano ? ' gano' : ''}">${pesos(e.m)}</b>` : ic('sigue')}</button></li>`;
/* La misma promo dos dias seguidos va en un renglon. */
function pintarDia() {
  const z = $('#dia'), c = compras()[dia], V = viene();
  if (dia === null) {
    const E = []; for (const e of V) { const a = E.at(-1); if (a && a.t === e.t && e.d === (a.h || a.d) + 1) { a.h = e.d; a.s = 'También mañana. ' + e.s; } else E.push({ ...e }); }
    z.innerHTML = `<header><h2 tabindex="-1">${nuevo() ? "Para empezar" : "Lo que viene"}</h2></header>` + (E.length ? `<ul>${E.map(e => renglon(e, true)).join('')}</ul>` : `<ul><li><button class="ren">${ic('promo')}<div>Marcá tus bancos<small>Y ves qué día conviene cada súper</small></div>${ic('sigue')}</button></li><li><button class="ren">${ic('tarjeta')}<div>Sumá tu tarjeta<small>Y ves cuándo cierra y cuándo vence</small></div>${ic('sigue')}</button></li></ul>`);
  } else {
    const L = V.filter(e => e.d === dia), nada = !c && !L.length;
    z.innerHTML = `<header><h2 tabindex="-1">${dia === HOY ? 'Hoy' : LARGOS[diaSem(dia)][0].toUpperCase() + LARGOS[diaSem(dia)].slice(1) + ' ' + dia}</h2><button class="enlace">Lo que viene</button></header><ul>${c ? `<li><button class="ren">${ic('gastos')}<div>${c[0]}<small>${c[2] ? `<span class="gano">Ahorraste ${pesos(c[2])}</span>` : 'Compra del súper'}</small></div><b class="cifra">${pesos(c[1])}</b></button></li>` : ''}${L.map(e => renglon(e)).join('')}${nada ? `<li><button class="ren">${ic(dia <= HOY ? 'escanear' : 'fijo')}<div>${dia <= HOY ? '¿Compraste algo ese día?' : 'Nada anotado'}<small>${dia <= HOY ? 'Anotalo o sacale foto al ticket' : 'Anotá algo que se paga ese día'}</small></div>${ic('sigue')}</button></li>` : ''}</ul>`;
    $('.enlace', z).onclick = () => elegir(null);
  }
}
function elegir(d) { dia = d; $$('#cal button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === d)); pintarDia(); }
$('#cal').onclick = e => { const b = e.target.closest('button'); if (b) elegir(+b.dataset.d === dia ? null : +b.dataset.d); };

function pintarResto() {
  $('#pregunta').innerHTML = nuevo() || contesto ? '' : `<div class="pregunta"><p>La semana pasada anotaste 2 compras y solés hacer 3. ¿Falta una?</p><div><button>Anotarla</button><button id="completa">No falta</button></div></div>`;
  if ($('#completa')) $('#completa').onclick = () => { contesto = true; pintarResto(); avisar('Listo, esa semana está completa'); };
  const par = (n, der, a, b, k) => `<article class="par"><h3>${n}<b class="${k ? 'gano' : ''}">${der}</b></h3>${[a, b].map(([t, v], j) => `<div class="barra ${k ? 'ab'[j] : 'cd'[j]}" style="--w:${Math.max(62, v / Math.max(a[1], b[1]) * 100)}%"><span>${t}</span><b class="cifra">${pesos(v)}</b></div>`).join('')}</article>`;
  $('#menos').innerHTML = nuevo() ? '' : `<section class="sec"><h2>En otro súper salía menos</h2>${par('Pañales', `${pesos(6500)} menos`, ['Pagaste', 38000], ['En Coto', 31500], 1)}${par('Café', `${pesos(2500)} menos`, ['Pagaste', 17400], ['En Día', 14900], 1)}</section><section class="sec"><h2>Contra noviembre</h2>${par('Almacén', '18% más', ['Diciembre', 98400], ['Noviembre', 83400], 0)}</section>`;
  $('#nota').textContent = nuevo() ? '' : 'Las otras cadenas se comparan con sus precios de lista de hoy.';
}

/* ---- hojas ---- */
let hoja = null;
function abrir(h) { hoja = { h, foco: document.activeElement }; h.inert = false; h.scrollTop = 0; h.classList.add('ve'); $('#velo').classList.add('ve'); $('#rueda').inert = $('#barra').inert = true; ($('input', h) || $('.cierra', h)).focus({ preventScroll: true }); $$('.cierra', h).forEach(b => b.onclick = cerrar); }
function cerrar() { if (!hoja) return; const { h, foco } = hoja; hoja = null; h.classList.remove('ve'); h.inert = true; $('#velo').classList.remove('ve'); $('#rueda').inert = $('#barra').inert = false; if (foco?.isConnected) foco.focus({ preventScroll: true }); }
$('#velo').onclick = cerrar; addEventListener('keydown', e => e.key === 'Escape' && cerrar());
let reloj; function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ve'), 2200); }
const cab = t => `<header><h2>${t}</h2><button class="cierra" aria-label="Cerrar">${ic('x')}</button></header>`;
let anonimos = true;
function menu() {
  const h = $('#menu'), n = nuevo(), max = Math.max(...Object.values(COMPRAS).map(c => c[2]));
  h.innerHTML = cab('Más') + `<div class="fichas"><button class="f-mes"><span>Tu mes</span><span>${n ? '<small style="max-width:20ch">Mirá cuánto ahorrás con cada ticket</small>' : `<small>Ahorraste</small><b class="cifra">${pesos(suma(AHORRO.mes.map(p => p[1])))}</b>`}</span>${n ? '' : `<span class="mini" aria-hidden="true">${Object.values(COMPRAS).filter(c => c[2]).map(c => `<i style="height:${Math.round(c[2] / max * 100)}%"></i>`).join('')}</span>`}</button><button class="f-tar"><span>Tarjetas</span><span>${n ? '<small>Sumá la tuya</small>' : `<small>Visa cierra el lunes</small><b class="cifra">${pesos(148000)}</b>`}</span></button><button class="f-hog"><span>Tu hogar</span><span>${n ? '<small>Compartí la compra y los gastos</small>' : '<span class="caras" aria-hidden="true"><i>S</i><i>M</i></span><small style="margin-top:7px">Con Sofía y Martín</small>'}</span></button></div>
  <ul class="lineas"><li><button class="ren">${ic('etiqueta')}<div>Más barato<small>La marca que menos sale de cada cosa</small></div>${ic('sigue')}</button></li><li><button class="ren">${ic('barras')}<div>Inflación<small>Cuánto subió el súper</small></div>${ic('sigue')}</button></li><li><button class="ren llave" role="switch" aria-checked="${anonimos}"><div>Datos anónimos<small>Sumás a las estadísticas</small></div><i></i></button></li></ul><div class="pie"><div><button>Cómo se calcula</button><button>Privacidad</button></div></div>`;
  $('.f-mes', h).onclick = cerrar; $('.llave', h).onclick = e => { anonimos = !anonimos; e.currentTarget.setAttribute('aria-checked', anonimos); }; abrir(h);
}
function editar() {
  const h = $('#tope'); h.innerHTML = cab('Para el súper, por mes') + `<label class="monto cifra">$<input inputmode="numeric" aria-label="Presupuesto del mes" placeholder="0" value="${presupuesto ? presupuesto.toLocaleString('es-AR') : ''}"></label><div class="cuerpo"><button class="boton">Guardar</button></div>`;
  const i = $('input', h), v = () => +i.value.replace(/\D/g, '').slice(0, 8); i.oninput = () => { i.value = v() ? v().toLocaleString('es-AR') : ''; };
  const g = () => { presupuesto = v() || null; cerrar(); pintarQueda(); $('.enlace', $('#queda'))?.focus({ preventScroll: true }); }; $('.boton', h).onclick = g; i.onkeydown = e => e.key === 'Enter' && g(); abrir(h);
}
function compartir() {
  const h = $('#mostrar'), t = suma(AHORRO[alcance].map(p => p[1]));
  h.innerHTML = cab('Compartí tu ahorro') + `<div class="cuerpo"><div id="afiche"><p>Ahorré<b class="cifra">${pesos(t)}</b>${alcance === 'mes' ? 'en el súper en diciembre' : 'en el súper desde octubre'}</p><span class="firma"><i>${LOGO}</i>Changuito</span></div><button class="boton">${ic('compartir')}Compartir</button></div>`;
  $('.boton', h).onclick = () => { cerrar(); avisar('Acá se abre el menú de compartir del teléfono'); }; abrir(h);
}

/* ---- armado ---- */
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['', 'Mi compra'], ['fitness', 'Fitness'], ['escanear', 'Escanear']].map(([i, n]) => i ? `<button>${ic(i)}${n}</button>` : `<button class="centro"><i>${LOGO}<b>5</b></i><span>${n}</span></button>`).join('');
function todo() { $("#queda").hidden = $("#calendario").hidden = nuevo(); pintarAhorro(); pintarQueda(); pintarCal(); pintarDia(); pintarResto(); }
function caso(k, v) {
  if (k === 'tema') $('#tel').dataset.t = v; else { quien = v; dia = null; alcance = 'mes'; contesto = false; presupuesto = { usa: 420000, paso: 280000 }[v] || null; $('#cal').classList.add('quieto-aun'); todo(); $('#rueda').scrollTop = 0; mirar(); }
  $$(`[data-op=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
}
// Las compras suben una vez, cuando el calendario entra en pantalla.
const ojo = new IntersectionObserver(E => { if (E.some(e => e.isIntersecting)) { ojo.disconnect(); $('#cal').classList.remove('quieto-aun'); } }, { root: $('#rueda'), rootMargin: '0px 0px -90px', threshold: .3 });
function mirar() { ojo.disconnect(); requestAnimationFrame(() => ojo.observe($('#cal'))); }
$$('[data-op] button').forEach(b => b.onclick = () => caso(b.parentNode.dataset.op, b.dataset.v)); $('#ver-menu').onclick = () => { if (innerWidth <= 760) $('#casos').open = false; menu(); };
if (innerWidth <= 760) $('#casos').open = false;
caso('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); caso('quien', 'usa');
}
