{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const pesos = n => '$\u00a0' + Math.round(n).toLocaleString('es-AR'), quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Iconos de Lucide (ISC).
const T = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  fitness: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', sigue: '<path d="m9 18 6-6-6-6"/>', suma: '<path d="M5 12h14"/><path d="M12 5v14"/>', resta: '<path d="M5 12h14"/>',
  compartir: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  campana: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  ticket: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="#fff" fill-opacity=".3"/><circle cx="9" cy="19.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="19.5" r="1.8" fill="#fff"/></svg>';

const DULCE = '7790742625304', FIDEOS = '7790070336316', LECHE = '7790742348302', ATUN = '7790580131364';
const ZONA = ['Dia', 'Carrefour', 'Market (Carrefour)', 'Express (Carrefour)', 'Disco', 'Jumbo', 'Vea', 'Maxi (Carrefour)'];
const NOMBRE = { Changomas: 'Changomás', HiperChangomas: 'HiperChangomás', SuperChangomas: 'SuperChangomás', Dia: 'Día', 'Market (Carrefour)': 'Carrefour Market', 'Express (Carrefour)': 'Carrefour Express', 'Maxi (Carrefour)': 'Carrefour Maxi', 'La Anonima': 'La Anónima' }, cad = c => NOMBRE[c] || c;
const CASOS = {
  oferta: { id: DULCE, promo: { cadena: 'Dia', precio: 2715, lista: 4175, pct: 35, donde: 'Bartolomé Mitre 3977, a 100 m', hasta: 'Hasta agotar stock' }, antes: ['Lo pagaste $\u00a04.500 el 5 de diciembre.', 1785] },
  lista: { id: FIDEOS, alt: ['7790070336309', 'Con más proteína', 'Spaghetti 3 Matarazzo, 14,1 g', 'Mismo precio en Vea'] },
  igual: { id: LECHE, sin: 'Maxi (Carrefour)' }, sinzona: { id: FIDEOS, sinZona: 1 }, lejos: { id: ATUN, lejos: 1 },
};
let caso = 'oferta', cuantos = 0, enLista = 5, avisa = false;
const lista = L => new Intl.ListFormat('es-AR').format(L);
/* Las cadenas con el mismo precio van juntas. */
function juntar(P) { const G = []; for (const [c, p, k] of P) { const a = G.find(g => g.p === p); if (a) { a.c.push(cad(c)); a.k ||= k; } else G.push({ c: [cad(c)], p, k }); } return G.sort((a, b) => a.p - b.p); }
const cambio = k => k ? `<small class="${k[0] < 0 ? 'baja' : 'sube'}">${k[0] < 0 ? 'Bajó' : 'Subió'} ${Math.round(Math.abs(k[0]))}% el ${+k[1].slice(8)}/${+k[1].slice(5, 7)}</small>` : '';

function pintar() {
  const C = CASOS[caso], D = PROD[C.id], cerca = C.lejos ? [] : C.sinZona ? D.p : D.p.filter(p => ZONA.includes(p[0]) && p[0] !== C.sin), G = juntar(cerca.filter(p => p[0] !== C.promo?.cadena)), otras = juntar(D.p.filter(p => !cerca.includes(p)));
  const base = C.promo?.precio ?? (G[0] || otras[0]).p, caro = G.at(-1), dif = caro ? caro.p - base : 0, parejo = !C.promo && G.length && dif / base < .05;
  const quien = (G[0] || otras[0]).c, titulo = !G.length ? '' : parejo ? 'Sale casi lo mismo en todos' : C.promo ? 'Cuánto más pagás en otro súper' : `En ${lista(caro.c)} pagás ${pesos(dif)} más`;
  const donde = C.promo ? `<p>Oferta en ${cad(C.promo.cadena)}<small>${C.promo.donde}. ${C.promo.hasta}</small></p>`
    : !G.length ? `<p>Cerca tuyo ningún súper informa su precio<small>En el país, el más bajo es el de ${quien[0]}</small></p>`
    : C.sinZona ? `<p>El más bajo del país, en ${quien[0]}</p><button class="elegir">Elegir mi zona y ver los de cerca</button>` : `<p>${parejo ? `En ${lista(quien)}, y parecido en los demás` : `En ${lista(quien)}, el más bajo cerca tuyo`}</p>`;
  // La barra es la diferencia contra el precio de arriba; una diferencia chica se ve chica.
  const escala = Math.max(.35, dif / base);
  const fila = g => g.p === base && !C.promo ? `<li class="super gana ${parejo ? 'parejo' : ''}"><b>${lista(g.c)}${cambio(g.k)}</b><span class="cifra">${pesos(g.p)}</span></li>` : `<li class="super"><b>${lista(g.c)}${cambio(g.k)}</b><span class="cifra">${pesos(g.p)}</span><p><i style="--w:${((g.p - base) / base / escala).toFixed(3)}"></i>+ ${pesos(g.p - base)}</p></li>`;
  const n = D.nut, num = v => v.toLocaleString('es-AR'), may = D.may.filter(m => m[1] < base);
  $('#rueda').innerHTML = `<section id="cara"><div class="arriba"><button>${ic('atras')}Mi compra</button><button id="comparte" aria-label="Compartir">${ic('compartir')}</button></div>
    <div class="pieza"><h1>${D.n}</h1><p>${D.m}, ${D.t.replace(" ", "\u00a0")}</p><img id="foto" src="${FOTOS[C.id]}" alt=""></div></section>
  <div class="donde ${C.promo ? 'oferta' : ''}"><div class="vale"><b class="cifra">${pesos(base)}</b>${C.promo ? `<span><b class="cifra">-${C.promo.pct}%</b><s aria-label="Precio de lista ${pesos(C.promo.lista)}">${pesos(C.promo.lista)}</s></span>` : ''}</div>${donde}</div>
  <div class="hacer" id="hacer"></div>
  ${C.antes ? `<p class="antes">${ic('ticket')}<span>${C.antes[0]} Hoy sale <b>${pesos(C.antes[1])} menos</b></span></p>` : ''}
  ${G.length ? `<section class="sec"><h2>${titulo}</h2><ul>${C.promo ? `<li class="super gana"><b>${cad(C.promo.cadena)}<small>Con la oferta</small></b><span class="cifra">${pesos(base)}</span></li>` : ''}${G.slice(0, C.sinZona ? 6 : 99).map(fila).join('')}</ul></section>` : ''}
  <div id="plegados">${otras.length || C.sinZona ? `<details ${G.length ? '' : 'open'}><summary><span>${C.sinZona ? 'Las demás cadenas' : 'En el resto del país'}<small>Desde ${pesos((C.sinZona ? G.slice(6) : otras)[0].p)} en ${lista((C.sinZona ? G.slice(6) : otras)[0].c)}</small></span>${ic('sigue')}</summary><ul>${(C.sinZona ? G.slice(6) : otras).map(g => `<li class="fila"><span>${lista(g.c)}${cambio(g.k)}</span><b class="cifra">${pesos(g.p)}</b></li>`).join('')}</ul></details>` : ''}
  ${may.length ? `<details><summary><span>Comprando por bulto<small>En mayoristas, desde ${pesos(Math.min(...may.map(m => m[1])))} cada uno</small></span>${ic('sigue')}</summary><ul>${may.map(m => `<li class="fila"><span>${m[0]}<small>${m[2] > 1 ? `Bulto de ${m[2]}, ${pesos(m[3])}` : 'Por unidad'}</small></span><b class="cifra">${pesos(m[1])}</b></li>`).join('')}</ul></details>` : ''}</div>
  ${n ? `<section class="sec"><h2>Cada 100 ${D.t.includes('litro') ? 'ml' : 'gramos'}</h2><dl class="cuatro">${[['kcal', 'Calorías', ''], ['proteinas', 'Proteína', ' g'], ['azucares', 'Azúcar', ' g'], ['grasas', 'Grasas', ' g']].filter(([k]) => n[k] != null).map(([k, t, u]) => `<div><dt>${t}</dt><dd class="cifra">${num(n[k])}${u}</dd></div>`).join('')}</dl><details><summary><span>Ver la tabla completa</span>${ic('sigue')}</summary><dl>${[['hidratos', 'Hidratos', ' g'], ['saturadas', 'Grasas saturadas', ' g'], ['fibra', 'Fibra', ' g'], ['sodio', 'Sodio', ' mg']].filter(([k]) => n[k] != null).map(([k, t, u]) => `<div class="fila"><dt>${t}</dt><dd>${num(n[k])}${u}</dd></div>`).join('')}</dl></details>${C.alt ? `<button class="otra"><i><img src="${FOTOS[C.alt[0]]}" alt=""></i><span>${C.alt[1]}<small>${C.alt[2]}</small><small>${C.alt[3]}</small></span>${ic('sigue')}</button>` : ''}</section>` : ''}
  <p class="pie">Precios de lista del 23 de diciembre. Son los de cada cadena en todo el país: en tu sucursal pueden variar.${n ? ' Nutrición: Open Food Facts, puede tener errores.' : ''}</p>`;
  $('#comparte').onclick = () => avisar('Acá se abre el menú de compartir del teléfono'); if ($('.elegir')) $('.elegir').onclick = () => { ir('caso', 'lista'); avisar('Zona: Almagro'); }; if ($('.otra')) $('.otra').onclick = () => avisar('Acá se abre el detalle de ese producto');
  pintarHacer();
}
function pintarHacer(foco) {
  const h = $('#hacer');
  h.innerHTML = (cuantos ? `<div class="cuantos" role="group" aria-label="Cantidad en Mi compra"><button id="menos" aria-label="${cuantos > 1 ? 'Uno menos' : 'Sacar de Mi compra'}">${ic('resta')}</button><span aria-live="polite">${cuantos} en tu compra</span><button id="mas" aria-label="Uno más">${ic('suma')}</button></div>` : `<button class="boton" id="mas">${ic('suma')}Sumar a mi compra</button>`) + `<button class="boton claro" id="avisa" aria-pressed="${avisa}" aria-label="Avisame cuando haya oferta">${ic('campana')}${cuantos ? '' : `<span>${avisa ? 'Listo' : 'Avisame'}</span>`}</button>`;
  $('#mas').onclick = () => { if (!cuantos) { volar(); enLista++; } cuantos++; pintarHacer('#mas'); }; if ($('#menos')) $('#menos').onclick = () => { if (!--cuantos) enLista--; pintarHacer(cuantos ? '#menos' : '#mas'); };
  $('#avisa').onclick = () => { avisa = !avisa; pintarHacer('#avisa'); avisar(avisa ? 'Te avisamos cuando haya oferta cerca' : 'Ya no te avisamos'); };
  $('.centro b').textContent = enLista; if (foco) $(foco).focus({ preventScroll: true });
}
function volar() {
  if (quieto()) return; const f = $('#foto').getBoundingClientRect(), t = $('#tel').getBoundingClientRect(), c = $('.centro i').getBoundingClientRect(), v = $('#foto').cloneNode(); v.removeAttribute('id'); v.className = 'vuela';
  v.style.cssText = `left:${f.x - t.x}px;top:${f.y - t.y}px;width:${f.width}px;height:${f.height}px`; $('#tel').append(v);
  const x = c.x + c.width / 2 - f.x - f.width / 2, y = c.y + c.height / 2 - f.y - f.height / 2;
  v.animate([{ transform: 'none' }, { transform: `translate(${x * .35}px,${y * .2 - 40}px) scale(.62) rotate(-9deg)`, offset: .42 }, { transform: `translate(${x}px,${y}px) scale(.12) rotate(14deg)` }], { duration: 560, easing: 'cubic-bezier(.45,.05,.55,.95)' }).onfinish = () => { v.remove(); $('.centro i').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); };
}
let reloj; function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ve'), 2200); }
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['', 'Mi compra'], ['fitness', 'Fitness'], ['escanear', 'Escanear']].map(([i, n]) => i ? `<button>${ic(i)}${n}</button>` : `<button class="centro"><i>${LOGO}<b></b></i><span>${n}</span></button>`).join('');
function ir(k, v) {
  if (k === 'tema') $('#tel').dataset.t = v; else { caso = v; cuantos = 0; enLista = 5; avisa = false; pintar(); $('#rueda').scrollTop = 0; }
  $$(`[data-op=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
}
$$('[data-op] button').forEach(b => b.onclick = () => { ir(b.parentNode.dataset.op, b.dataset.v); if (innerWidth <= 760) $('#casos').open = false; });
if (innerWidth <= 760) $('#casos').open = false;
ir('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); ir('caso', 'oferta');
}
