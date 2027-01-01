/* Comunidad en una sola pantalla. Datos en marcas-datos.js, fotos en marcas-fotos.js. */
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const T = { lugar: '<path d="M20 10c0 5-5.5 10.200-7.400 11.800a1 1 0 0 1-1.200 0C9.500 20.200 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>', busca: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.300-4.300"/>', mas: '<path d="M5 12h14"/><path d="M12 5v14"/>', si: '<path d="M20 6 9 17l-5-5"/>', atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  compra: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.050 2.050h2l2.660 12.420a2 2 0 0 0 2 1.580h9.780a2 2 0 0 0 1.950-1.570l1.650-7.430H5.120"/>', fitness: '<path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.990-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M19.500 12a2.500 2.500 0 0 0 .4-2.200A2 2 0 0 0 19 3a2 2 0 0 0-1.500.7 2 2 0 0 0-3.300.4 2.500 2.500 0 0 0-3.200 2.060A3 3 0 0 0 12 12l4-4"/>',
  comunidad: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.500 2.500a1 1 0 1 0 3-3l-3.880-3.880a3 3 0 0 0-4.240 0l-.88.88a1 1 0 1 1-3-3l2.810-2.810a5.790 5.790 0 0 1 7.060-.87l.47.28a2 2 0 0 0 1.420.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.500 6.500a1 1 0 1 0 3-3"/><path d="M3 4h8"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;
const plata = n => '$ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'), sin = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const foto = (id, x = '') => `<img src="${FOTOS[id][0]}" width="${FOTOS[id][1]}" height="${FOTOS[id][2]}" alt="" ${x}>`;
MARCAS.forEach((m, i) => { m.i = i; m.of = m.p.filter(p => p[3]).sort((a, b) => b[3][2] / b[3][1] < a[3][2] / a[3][1] ? 1 : -1); });
const de = n => MARCAS.findIndex(m => m.n === n), EJEMPLO = ['La Serenísima', 'Playadito', 'Cocinero', 'Lucchetti', 'Skip', 'Quilmes'].map(de);
const ORDEN = (() => { const g = {}, o = []; MARCAS.forEach(m => (g[m.r] ||= []).push(m)); Object.values(g).forEach(l => l.sort((a, b) => !!b.of.length - !!a.of.length)); for (let k = 0; o.length < MARCAS.length; k++) for (const l of Object.values(g)) if (l[k]) o.push(l[k]); return o; })();
const RUBROS = ['Todas', ...new Set(MARCAS.map(m => m.r))], ALCOHOL = ['Quilmes', 'Brahma', 'Stella Artois', 'Branca'].map(de), PEDIBLES = ['Milka', 'Pedigree', 'Coca-Cola', 'Dove'].map(de);
let caso = 'sigue', rubro = 'Todas', texto = '', nuevas = new Set(), verTodas = false; const sigo = new Set(EJEMPLO), pedidas = new Set(), lista = new Set();

/* El estante: con oferta cerca, grande y con precio; las demas, de a cuatro. */
const conPrecio = m => { const [id, nombre, , [cadena, antes, ahora]] = m.of[0]; return `<li><button class="e" data-marca="${m.i}"><span class="pared">${foto(id, nuevas.has(m.i) ? 'class="entra-al-estante"' : '')}</span><span class="tabla"><span class="ficha"><b>${m.n}</b><i>${plata(ahora)} <em>−${Math.round((1 - ahora / antes) * 100)}%</em></i><small>${cadena} · antes ${plata(antes)}<span class="sr">, ${nombre}</span></small></span></span></button></li>`; };
const sola = i => { const m = MARCAS[i]; return `<li><button class="e" data-marca="${i}"><span class="pared">${foto(m.p[0][0], nuevas.has(i) ? 'class="entra-al-estante"' : '')}</span><span class="tabla">${m.n}${m.of.length ? '<small>En oferta</small>' : ''}</span></button></li>`; };
function estante() {
  const S = [...sigo].map(i => MARCAS[i]), A = S.filter(m => m.of.length), B = S.filter(m => !m.of.length), G = A.slice(0, A.length - A.length % 2), resto = [...A.slice(G.length), ...B];
  const fila = l => { const h = [...l]; while (h.length % 4) h.push(null); return `<ul class="estantes chicos">${h.map(i => i === null ? '<li aria-hidden="true"><span class="pared"></span><span class="tabla"></span></li>' : sola(i)).join('')}</ul>`; };
  if (!S.length) return caso === 'compra' ? fila(EJEMPLO) + `<div class="aire"><button class="boton" data-a="seguir">Seguir a las ${EJEMPLO.length}</button></div>` : '';
  return (G.length ? `<ul class="estantes">${G.map(conPrecio).join('')}</ul>` : '') + (resto.length ? fila(resto.map(m => m.i)) : '');
}
const frase = () => { const n = [...sigo].filter(i => MARCAS[i].of.length).length; return sigo.size ? (n ? `<b>${n} de tus marcas</b> ${n === 1 ? 'está' : 'están'} en oferta cerca` : 'Hoy tus marcas no tienen ofertas cerca') : caso === 'compra' ? 'Estas marcas las comprás seguido' : 'Elegí tus marcas y mirá cuándo están en oferta'; };
function pedir() {
  const L = [...new Set([...sigo, ...(caso === 'compra' ? EJEMPLO : []), ...PEDIBLES])].filter(i => !ALCOHOL.includes(i)), v = verTodas ? L.slice(0, 12) : L.slice(0, 3);
  return v.map(i => `<div class="pide"><span>${foto(MARCAS[i].p[0][0])}</span><b>${MARCAS[i].n}</b><button data-pido="${i}" aria-pressed="${pedidas.has(i)}" aria-label="Pedir un desafío a ${MARCAS[i].n}">${pedidas.has(i) ? 'Pedido' : 'Pedir'}</button></div>`).join('') + (verTodas ? '' : `<div style="padding:4px 20px 0"><button class="link" data-a="mas-pedir">Ver más marcas</button></div>`);
}
function grilla() {
  const q = sin(texto.trim()), L = ORDEN.filter(m => q ? sin(m.n).includes(q) : rubro === 'Todas' || m.r === rubro);
  $('#grilla').innerHTML = L.length ? L.map(m => `<li><button class="e" data-marca="${m.i}"><span class="foto">${foto(m.p[0][0], 'loading="lazy"')}</span><b>${m.n}</b>${m.of.length ? '<small>En oferta</small>' : ''}</button><button class="mas" data-sigo="${m.i}" aria-pressed="${sigo.has(m.i)}" aria-label="Seguir a ${m.n}"><i>${ic(sigo.has(m.i) ? 'si' : 'mas')}</i></button></li>`).join('') : '<li class="nada">No encontramos esa marca en los precios de hoy.</li>';
}
function armar() {
  const explorar = `<section class="bloque"><h2>${sigo.size ? 'Sumar más marcas' : 'Todas las marcas'}</h2><label class="busca">${ic('busca')}<span class="sr">Buscar una marca</span><input type="search" placeholder="Buscar una marca" enterkeyhint="search" autocomplete="off"></label><div class="tira" role="group" aria-label="Rubros">${RUBROS.map(r => `<button data-r="${r}" aria-pressed="${r === rubro}">${r}</button>`).join('')}</div><ul id="grilla" class="grilla"></ul></section>`;
  const desafios = `<section class="bloque"><h2>Pedile un desafío a tu marca</h2><p class="suave" style="padding:8px 20px 6px">Van a ser así: mostrás lo que compraste en tus redes y la marca da un premio. Todavía no hay ninguno. A la marca le mostramos cuánta gente lo pidió, no quién.</p><div id="pedir">${pedir()}</div></section>`;
  $('#inicio').innerHTML = `<header class="cab"><div><h1>Comunidad</h1><button>${ic('lugar')}Almagro</button></div><p id="frase" role="status">${frase()}</p></header><section id="estante" aria-label="Tus marcas">${estante()}</section>` + (caso === 'nueva' ? explorar + desafios : desafios + explorar);
  const c = $('.busca input'); c.value = texto; c.oninput = () => { texto = c.value; $('.tira').hidden = !!texto.trim(); $('.tira').style.display = texto.trim() ? 'none' : ''; grilla(); }; grilla();
}
const refrescar = () => { $('#frase').innerHTML = frase(); const r = $('#inicio'), antes = $('#estante').offsetHeight; $('#estante').innerHTML = estante(); $('#pedir').innerHTML = pedir(); r.scrollTop += $('#estante').offsetHeight - antes; nuevas.clear(); };

function marca(i) {
  const m = MARCAS[i], foco = document.activeElement, c = document.createElement('div'), R = m.p.filter(p => !p[3]);
  const suma = p => `<button data-suma="${p[0]}" aria-pressed="${lista.has(p[0])}" aria-label="Sumar ${p[1]} a Mi compra">${ic(lista.has(p[0]) ? 'si' : 'mas')}</button>`;
  c.className = 'capa'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', m.n);
  c.innerHTML = `<div class="rueda" style="padding-bottom:32px"><header class="cab"><button class="volver" aria-label="Volver">${ic('atras')}</button><h1>${m.n}</h1></header><div class="pared">${m.p.map(p => foto(p[0])).join('')}</div><div class="tabla"></div>
   <div class="doble"><button class="boton" data-sigo="${i}" data-t="Seguir|Siguiendo" aria-pressed="${sigo.has(i)}">${sigo.has(i) ? 'Siguiendo' : 'Seguir'}</button>${ALCOHOL.includes(i) ? '' : `<button class="boton claro" data-pido="${i}" data-t="Pedir desafío|Ya lo pediste" aria-pressed="${pedidas.has(i)}">${pedidas.has(i) ? 'Ya lo pediste' : 'Pedir desafío'}</button>`}</div>
   ${m.of.length ? `<h3>En oferta cerca</h3>${m.of.map(p => `<div class="item"><span>${foto(p[0])}</span><p>${p[1]}<small>${p[3][0]}, a ${String(p[3][3]).replace('.', ',')} km</small></p><b class="baja"><s>${plata(p[3][1])}</s>${plata(p[3][2])}</b>${suma(p)}</div>`).join('')}` : ''}
   ${R.length ? `<h3>${m.of.length ? 'Más de la marca' : 'Sus productos'}</h3>${R.map(p => `<div class="item"><span>${foto(p[0])}</span><p>${p[1]}</p><b><small>desde</small><br>${plata(p[2])}</b>${suma(p)}</div>`).join('')}` : ''}
   <p class="suave" style="padding:22px 20px 0">Armada por Changuito con precios públicos. No es una página oficial de ${m.n}.</p></div>`;
  $('#tel').append(c); $('#inicio').inert = $('#barra').inert = true; $('.volver', c).focus({ preventScroll: true });
  const cerrar = () => { c.classList.add('sale'); $('#inicio').inert = $('#barra').inert = false; refrescar(); grilla(); ($(`#inicio [data-marca="${i}"]`) || foco)?.focus({ preventScroll: true }); setTimeout(() => c.remove(), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 300); };
  $('.volver', c).onclick = cerrar; c.onkeydown = e => e.key === 'Escape' && cerrar();
}
const cambia = (s, v) => s.has(v) ? (s.delete(v), false) : (s.add(v), true);
$('#tel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.marca) marca(+D.marca);
  else if (D.sigo) { const si = cambia(sigo, +D.sigo); if (si) nuevas.add(+D.sigo); b.setAttribute('aria-pressed', si); if (D.t) b.textContent = D.t.split('|')[+si]; else { b.innerHTML = `<i>${ic(si ? 'si' : 'mas')}</i>`; refrescar(); } }
  else if (D.pido) { const si = cambia(pedidas, +D.pido); b.setAttribute('aria-pressed', si); b.textContent = (D.t || 'Pedir|Pedido').split('|')[+si]; }
  else if (D.suma) { const si = cambia(lista, D.suma); b.setAttribute('aria-pressed', si); b.innerHTML = ic(si ? 'si' : 'mas'); }
  else if (D.r) { rubro = D.r; $$('.tira button').forEach(x => x.setAttribute('aria-pressed', x === b)); grilla(); }
  else if (D.a === 'seguir') { EJEMPLO.forEach(i => { sigo.add(i); nuevas.add(i); }); armar(); nuevas.clear(); }
  else if (D.a === 'mas-pedir') { verTodas = true; $('#pedir').innerHTML = pedir(); }
});
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['compra', 'Mi compra'], ['fitness', 'Fitness'], ['comunidad', 'Comunidad']].map(([k, t]) => k === 'compra' ? `<button class="c"><i>${ic(k)}</i>${t}</button>` : `<button ${k === 'comunidad' ? 'aria-current="page"' : ''}>${ic(k)}${t}</button>`).join('');
const pinta = () => { $$('[data-op=caso] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === caso)); $$('[data-op=tema] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ($('#tel').dataset.t || 'light'))); };
$('#panel').onclick = e => { const b = e.target.closest('.ops button'); if (!b) return; if (b.parentNode.dataset.op === 'tema') $('#tel').dataset.t = b.dataset.v; else { caso = b.dataset.v; sigo.clear(); pedidas.clear(); verTodas = false; rubro = 'Todas'; texto = ''; if (caso === 'sigue') EJEMPLO.forEach(i => sigo.add(i)); $('.capa')?.remove(); $('#inicio').inert = $('#barra').inert = false; armar(); $('#inicio').scrollTop = 0; } pinta(); };
if (matchMedia('(max-width:760px)').matches) $('#casos').open = false;
if (matchMedia('(prefers-color-scheme: dark)').matches) $('#tel').dataset.t = 'dark';
pinta(); armar();
}
