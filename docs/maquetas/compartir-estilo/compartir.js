{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const pesos = n => '$\u00a0' + Math.round(n).toLocaleString('es-AR'), esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
// Iconos de Lucide (ISC).
const T = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  fitness: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', suma: '<path d="M5 12h14"/><path d="M12 5v14"/>', cruz: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', sigue: '<path d="m9 18 6-6-6-6"/>',
  mandar: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  mas: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  voz: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="#fff" fill-opacity=".3"/><circle cx="9" cy="19.5" r="1.8" fill="#fff"/><circle cx="16.5" cy="19.5" r="1.8" fill="#fff"/></svg>';
const TONOS = [['#5b3df5', '#fff'], ['#ff7657', '#14122b'], ['#ffc62e', '#14122b'], ['#ff9ed2', '#14122b'], ['#0c7d74', '#fff'], ['#14122b', '#fff']];

const corto = n => n >= 1e6 ? (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' M' : Math.round(n).toLocaleString('es-AR');
let V, yo, caso, hoja, reloj;
const viaje = () => ({ nombre: 'Bariloche', gente: ['Caro', 'Juan', 'Sofi', 'Nico'], pagos: [], gastos: [['Cabaña', 300000, 0, [0, 1, 2, 3]], ['Nafta', 84000, 1, [0, 1, 2, 3]], ['Súper', 96400, 2, [0, 1, 2, 3]], ['Cena', 72000, 1, [0, 1, 2]], ['Excursión', 120000, 3, [0, 1, 2, 3]]] });
const color = k => `--c:${TONOS[k % TONOS.length][0]};--s:${TONOS[k % TONOS.length][1]}`, ini = k => `<i class="ini" style="${color(k)};font-style:normal" aria-hidden="true">${esc(V.gente[k][0].toUpperCase())}</i>`;
const quien = k => k === yo ? 'vos' : esc(V.gente[k]);
/* Lo que puso menos lo que le tocaba, en centavos: los que sobran van a los primeros. */
function saldos() {
  const s = V.gente.map(() => 0);
  for (const [, m, p, e] of V.gastos) { const c = Math.round(m * 100), b = Math.floor(c / e.length); s[p] += c; e.forEach((k, i) => s[k] -= b + (i < c - b * e.length ? 1 : 0)); }
  for (const [d, a, c] of V.pagos) { s[d] += c; s[a] -= c; } return s;
}
function arreglo(s) { s = [...s]; const P = []; for (;;) { const a = s.indexOf(Math.max(...s)), d = s.indexOf(Math.min(...s)), c = Math.min(s[a], -s[d]); if (c <= 0) return P; P.push([d, a, c]); s[a] -= c; s[d] += c; } }

function pantalla(html, barra) { const r = $('#rueda'); r.innerHTML = html; r.scrollTop = 0; r.classList.toggle('conbarra', barra); $('#barra').hidden = !barra; }
const arriba = (t, extra = '') => `<div class="arriba"><button class="vuelve">${ic('atras')}${t}</button>${extra}</div>`;
const volver = () => { const b = $('.vuelve'); if (b) b.onclick = () => avisar('Acá se vuelve a la pantalla anterior'); };

/* ---- viaje ---- */
let maximo, cero;
function verViaje(medir = true) {
  const s = saldos(), P = arreglo(s), mio = s[yo], total = V.gastos.reduce((t, g) => t + g[1], 0), hay = V.gastos.length;
  if (medir) { maximo = Math.max(...s.map(Math.abs), 1); const a = Math.max(...s, 0), b = -Math.min(...s, 0); cero = hay && a + b ? Math.min(.76, Math.max(.3, a / (a + b))) : .5; }
  const misP = P.filter(p => p[0] === yo), resp = !hay ? ['Todavía no hay gastos', ''] : mio > 0 ? ['Te deben', pesos(mio / 100)] : mio < 0 ? [misP.length === 1 ? `Le debés a ${esc(V.gente[misP[0][1]])}` : 'Debés', pesos(-mio / 100)] : P.length ? ['Vos ya estás a mano', ''] : ['Están todos a mano', ''];
  const alto = innerHeight <= 760 && innerWidth <= 760 ? 200 : 238, largo = (alto - 64) * Math.max(cero, 1 - cero);
  V.o ||= [...s];
  // Entran cinco columnas: la de quien mira y las de mayor diferencia.
  const orden = s.map((v, k) => k).sort((a, b) => (b === yo) - (a === yo) || Math.abs(V.o[b]) - Math.abs(V.o[a])).slice(0, 5).sort((a, b) => V.o[b] - V.o[a]), faltan = s.length - orden.length;
  const cols = orden.map(k => { const v = s[k], mas = v > 0 || (v === 0 && V.o[k] > 0); return `<div class="col ${mas ? 'mas' : ''}" data-k="${k}" style="${color(k)};--alto:${largo.toFixed(0)}px;--e:${(Math.abs(v) / maximo).toFixed(3)}"><i></i><span class="nom">${k === yo ? 'Vos' : esc(V.gente[k])}</span><span class="cifra">${v ? corto(Math.abs(v) / 100) : ''}</span></div>`; }).join('');
  const antes = medir ? null : Object.fromEntries($$('.col').map(c => [c.dataset.k, c.style.getPropertyValue('--e')])), y = $('#rueda').scrollTop;
  pantalla(`<section class="cielo">${arriba('Gastos', `<button id="opciones" aria-label="Opciones del viaje" style="justify-content:center">${ic('mas')}</button>`)}<h1 tabindex="-1">${esc(V.nombre)}</h1><div class="resp ${resp[1] ? '' : 'sola'}"><p>${resp[0]}</p>${resp[1] ? `<b class="cifra">${resp[1]}</b>` : ''}</div>
    ${hay ? `<div id="cols" class="${orden.length > 4 ? "cinco" : ""}" role="img" aria-label="${orden.map(k => `${k === yo ? 'Vos' : esc(V.gente[k])}: ${s[k] > 0 ? 'puso de más' : s[k] < 0 ? 'le falta poner' : 'a mano'} ${s[k] ? pesos(Math.abs(s[k]) / 100) : ''}`).join('. ')}" style="--cero:${(32 + (alto - 64) * cero).toFixed(0)}px">${cols}</div>${faltan > 0 ? `<p style="padding:8px 20px 0;font-weight:700;font-size:15px">Y ${faltan} más</p>` : ''}` : ''}</section>
  <div class="sec" style="padding-top:16px"><button class="boton" id="anotar">${ic('suma')}Anotar un gasto</button>${hay ? '' : `<div class="par" style="padding-top:8px"><button class="boton claro" id="invitar">${ic('mandar')}Mandar el link al grupo</button></div><p class="nota" style="padding-inline:0">Cada uno entra con el link y elige quién es, sin crear una cuenta.</p>`}</div>
  ${P.length ? `<section class="sec"><h2>Para quedar a mano</h2><ul>${P.map(([d, a, c], i) => [d, a, c, i]).sort((x, z) => (z[0] === yo) - (x[0] === yo)).map(([d, a, c]) => `<li class="pago ${d === yo || a === yo ? 'mio' : ''}">${ini(d)}<span>${d === yo ? `Le pagás a ${esc(V.gente[a])}` : a === yo ? `${esc(V.gente[d])} te paga` : `${esc(V.gente[d])} le paga a ${esc(V.gente[a])}`}<b class="cifra">${pesos(c / 100)}</b></span><button data-p="${d},${a},${c}" aria-label="${d === yo ? 'Ya le pagué a ' + esc(V.gente[a]) : esc(V.gente[d]) + ' ya pagó'}">${d === yo ? 'Ya pagué' : 'Ya pagó'}</button></li>`).join('')}</ul><div class="par"><button class="boton claro" id="cuentas">${ic('mandar')}Mandar las cuentas al grupo</button></div></section>` : ''}
  ${hay ? `<section class="sec"><header><h2>Los gastos</h2><b class="cifra" style="font-size:30px;padding-top:4px" aria-label="Total ${pesos(total)}">${pesos(total)}</b></header><ul>${V.gastos.map((g, i) => `<li><button class="gasto" data-g="${i}">${ini(g[2])}<span>${esc(g[0])}<small>${g[2] === yo ? 'Pagaste vos' : 'Pagó ' + esc(V.gente[g[2]])}${g[3].length < V.gente.length ? `, entre ${g[3].length}` : ''}</small></span><b class="cifra">${pesos(g[1])}</b></button></li>`).reverse().join('')}</ul></section><p class="nota">No suma a tus gastos del mes. Quien tenga el link puede ver y anotar.</p>` : ''}`, true);
  if (antes) { $('#rueda').scrollTop = y; const n = $$('.col'); const fin = n.map(c => c.style.getPropertyValue('--e')); n.forEach(c => c.style.setProperty('--e', antes[c.dataset.k] ?? 0)); $('#cols')?.getBoundingClientRect(); n.forEach((c, i) => c.style.setProperty('--e', fin[i])); }
  volver(); $('#anotar').onclick = () => anotar(); if ($('#invitar')) $('#invitar').onclick = link; if ($('#cuentas')) $('#cuentas').onclick = () => avisar('Acá se abre WhatsApp con las cuentas escritas'); $('#opciones').onclick = opciones;
  $$('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p.split(',').map(Number); V.pagos.push(p); verViaje(false); $('#rueda').scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#rueda h1').focus({ preventScroll: true }); avisar(`${p[0] === yo ? 'Le pagaste' : esc(V.gente[p[0]]) + (p[1] === yo ? ' te pagó' : ' pagó')} ${pesos(p[2] / 100)}`, () => { V.pagos.pop(); verViaje(false); }); });
  $$('[data-g]').forEach(b => b.onclick = () => anotar(+b.dataset.g));
}
const link = () => avisar('Acá se abre WhatsApp con el link');
function opciones() {
  const h = hojaNueva(esc(V.nombre), `<button class="boton claro" id="o1">${ic('mandar')}Mandar el link</button><button class="boton claro" id="o2" style="margin-top:8px">No soy ${esc(V.gente[yo])}</button><button class="boton claro" id="o3" style="margin-top:8px">Terminar el viaje</button><p class="nota" style="padding-inline:0">Terminado, se sigue viendo pero no se anota más. Se puede reabrir.</p>`);
  $('#o1').onclick = () => { cerrar(); link(); }; $('#o2').onclick = () => { cerrar(); verQuien(); }; $('#o3').onclick = () => { cerrar(); avisar('El viaje queda terminado, con sus cuentas a la vista'); };
}
function anotar(i) {
  const g = i == null ? null : V.gastos[i], ya = ['Comida', 'Nafta', 'Súper', 'Alojamiento', 'Salida'];
  let que = g?.[0] || '', pago = g?.[2] ?? yo, entre = [...(g?.[3] || V.gente.map((_, k) => k))], abierto = false;
  const h = hojaNueva(g ? 'Cambiar el gasto' : 'Anotar un gasto', `<div class="monto"><span class="cifra" aria-hidden="true">$</span><input class="cifra" id="m" inputmode="numeric" autocomplete="off" aria-label="Monto en pesos" placeholder="0"><button class="voz" aria-label="Decirlo en voz alta">${ic('voz')}</button></div><div class="chips" id="que" role="group" aria-label="Qué fue">${ya.map(t => `<button>${t}</button>`).join('')}</div><input class="campo" id="otro" maxlength="60" placeholder="O escribí qué fue" aria-label="Qué fue"><button class="frase" aria-expanded="false"></button><div class="mas" hidden><h3>Quién pagó</h3><div class="chips" id="pago"></div><h3>Entre quiénes</h3><div class="chips" id="entre"></div></div><button class="boton" id="listo">${g ? 'Guardar' : 'Anotar'}</button>${g ? '<button class="boton claro" id="borra" style="margin-top:8px">Borrar para todos</button>' : ''}`);
  const m = $('#m'), valor = () => +m.value.replace(/\D/g, ''), pon = n => m.value = n ? n.toLocaleString('es-AR') : '';
  const pinta = () => {
    const n = valor(); $$('#que button').forEach(b => b.setAttribute('aria-pressed', b.textContent === que)); m.style.fontSize = m.value.length > 7 ? '58px' : '';
    $('.frase').innerHTML = `<span>${pago === yo ? 'Pagaste vos' : 'Pagó ' + esc(V.gente[pago])}, ${entre.length === V.gente.length ? 'entre todos' : 'entre ' + new Intl.ListFormat('es-AR').format(entre.map(quien))}<small>${n && entre.length ? `${pesos(n / entre.length)} cada uno` : 'En partes iguales'}</small></span><b>${abierto ? 'Listo' : 'Cambiar'}</b>`; $('.frase').setAttribute('aria-expanded', abierto); $('.mas').hidden = !abierto;
    for (const [d, on] of [['#pago', k => k === pago], ['#entre', k => entre.includes(k)]]) $$(d + ' button').forEach((b, k) => b.setAttribute('aria-pressed', on(k)));
    $('#listo').disabled = !n || !que.trim() || !entre.length;
  };
  $('#pago').innerHTML = $('#entre').innerHTML = V.gente.map((p, k) => `<button>${k === yo ? 'Vos' : esc(p)}</button>`).join('');
  $$('#pago button').forEach((b, k) => b.onclick = () => { pago = k; pinta(); }); $$('#entre button').forEach((b, k) => b.onclick = () => { entre = entre.includes(k) ? entre.filter(x => x !== k) : [...entre, k].sort(); pinta(); });
  $$('#que button').forEach(b => b.onclick = () => { que = b.textContent; $('#otro').value = ''; pinta(); }); $('#otro').oninput = e => { que = e.target.value; pinta(); }; m.oninput = () => { pon(valor()); pinta(); };
  $('.voz').onclick = () => { pon(42000); que = 'Nafta'; $('#otro').value = ''; pinta(); avisar('Ejemplo: dijiste “nafta, cuarenta y dos mil”'); };
  $('.frase').onclick = () => { abierto = !abierto; pinta(); }; if (g) { pon(g[1]); if (!ya.includes(que)) $('#otro').value = que; }
  const fin = t => { cerrar(); V.o = null; verViaje(); avisar(t); };
  $('#listo').onclick = () => { const n = [que.trim(), valor(), pago, entre]; if (g) V.gastos[i] = n; else V.gastos.push(n); fin(g ? 'Guardado' : 'Anotado para todos'); };
  if (g) $('#borra').onclick = () => { V.gastos.splice(i, 1); cerrar(); V.o = null; verViaje(); avisar('Lo borraste para todos', () => { V.gastos.splice(i, 0, g); V.o = null; verViaje(); }); };
  pinta();
}
function verCrear() {
  pantalla(`<section class="cielo lleno">${arriba('Gastos')}<div class="cuerpo"><h1 tabindex="-1">¿Qué van a compartir?</h1><p>Un viaje, un asado, un regalo. Va aparte de tus gastos del mes.</p><label for="n">Nombre</label><input class="campo" id="n" maxlength="40" placeholder="Bariloche" autocomplete="off"><label for="yo">Tu nombre</label><input class="campo" id="yo" maxlength="30" value="Caro" autocomplete="given-name"><div class="fondo"><button class="boton noche" id="ya" disabled>${ic('mandar')}Crear y mandar el link</button><p style="font-size:15px;font-weight:600;text-align:center">Los demás se anotan solos al abrirlo.</p></div></div></section>`, false);
  volver(); const v = () => $('#ya').disabled = !$('#n').value.trim() || !$('#yo').value.trim(); $('#n').oninput = $('#yo').oninput = v;
  $('#ya').onclick = () => { V = { nombre: $('#n').value.trim(), gente: [$('#yo').value.trim()], pagos: [], gastos: [] }; yo = 0; verViaje(); link(); };
}
function verQuien() {
  pantalla(`<section class="cielo lleno"><div class="cuerpo" style="padding-top:36px"><h1 tabindex="-1">${esc(V.nombre)}. ¿Quién sos?</h1><p>Vas a ver los gastos y anotar los tuyos. No hace falta una cuenta.</p><div class="gente">${V.gente.map((p, k) => `<button data-k="${k}">${ini(k)}${esc(p)}</button>`).join('')}<button class="otra"><i class="ini" style="--c:#14122b;--s:#fff" aria-hidden="true">${ic('suma')}</i>No estoy en la lista</button></div></div></section>`, false);
  $$('[data-k]').forEach(b => b.onclick = () => { yo = +b.dataset.k; V.o = null; verViaje(); });
  $('.otra').onclick = () => { const h = hojaNueva('¿Cómo te llamás?', `<input class="campo" id="nn" maxlength="30" aria-label="Tu nombre" autocomplete="given-name" placeholder="Tu nombre"><p class="nota" id="mal" role="alert" style="padding:8px 0 0" hidden>Ya hay alguien con ese nombre. Sumale el apellido o un apodo.</p><button class="boton" id="soy" style="margin-top:14px" disabled>Sumarme</button>`); $('#nn').oninput = e => { const n = e.target.value.trim().toLowerCase(), r = V.gente.some(g => g.toLowerCase() === n); $('#mal').hidden = !r; $('#soy').disabled = !n || r; }; $('#soy').onclick = () => { V.gente.push($('#nn').value.trim()); yo = V.gente.length - 1; cerrar(); V.o = null; verViaje(); avisar('Ya estás en ' + esc(V.nombre)); }; };
}

/* ---- hogar ---- */
const casa = L => { const X = [[118, 118], [218, 118], [118, 202], [218, 202]]; return `<svg id="casa" viewBox="40 0 310 296" role="img" aria-label="${L.filter(Boolean).length ? 'Una casa con luz en las ventanas de ' + new Intl.ListFormat('es-AR').format(L.filter(Boolean)) : 'Una casa con las luces apagadas'}"><path d="M268 60V22h32v66" fill="#8570ff"/><path d="M80 100h230v196H80z" fill="#5b3df5"/><path d="M195 14 336 108H54z" fill="#ff7657"/>${X.map(([x, y], i) => `<g class="ven ${L[i] ? 'prende' : ''}"><rect x="${x - 6}" y="${y}" width="66" height="66" rx="5" fill="#2b2170"/><rect class="luz" x="${x - 6}" y="${y}" width="66" height="66" rx="5"/><text x="${x + 27}" y="${y + 41}">${L[i] ? esc(L[i][0]) : ''}</text></g>`).join('')}<path d="M0 294.500h400" stroke="#8570ff" stroke-width="3"/></svg>`; };
function verInvitado(con) {
  let llevar = false;
  pantalla(`<section class="nochecita lleno"><div class="cuerpo">${casa(con ? ['Sofi', 'Tomi'] : [])}<h1 tabindex="-1" style="margin-top:22px">${con ? 'Sofi te invita a su hogar' : 'Te invitaron a un hogar'}</h1><p>Anotan los gastos entre todos y la app dice quién le debe a quién.</p><div class="fondo">${con ? `<button class="llave" role="switch" aria-checked="false"><span>Llevar mis 12 gastos<small>Si no, quedan solo para vos</small></span><i></i></button><button class="boton blanco" id="si">Sumarme</button><button class="suave">Ahora no</button>` : `<button class="boton blanco google">Seguir con Google</button><button class="boton blanco apple">Seguir con Apple</button>`}</div></div></section>`, false);
  if (con) { $('.llave').onclick = e => e.currentTarget.setAttribute('aria-checked', llevar = !llevar); $('.suave').onclick = () => avisar('La invitación sigue sirviendo hasta que venza'); $('#si').onclick = () => adentro(llevar); }
  else $$('.boton').forEach(b => b.onclick = () => ir('caso', 'concuenta'));
}
function adentro(llevar) {
  const v = $$('.ven')[2]; $('text', v).textContent = 'C'; v.classList.add('prende'); $('#casa').setAttribute('aria-label', 'Una casa con luz en las ventanas de Sofi, Tomi y vos');
  const h = $('#rueda h1'); h.textContent = 'Ya estás en casa'; h.nextElementSibling.textContent = llevar ? 'Sofi y Tomi ya ven tus 12 gastos, y vos los de ellos.' : 'Desde ahora, lo que anotes lo ven los tres.';
  $('.fondo').innerHTML = `<button class="boton blanco">Ver los gastos del hogar</button>`; $('.fondo .boton').onclick = () => avisar('Acá se abre Gastos con lo del hogar'); h.focus({ preventScroll: true });
}
function verUsado() {
  pantalla(`<section class="nochecita lleno"><div class="cuerpo">${casa([])}<h1 tabindex="-1" style="margin-top:22px">Esta invitación ya se usó</h1><p>Cada una sirve para una sola persona. Pedí otra y entrás.</p><div class="fondo"><button class="boton blanco">${ic('mandar')}Pedir otra por WhatsApp</button><button class="suave">Ir a Gastos</button></div></div></section>`, false);
  $('.boton').onclick = () => avisar('Acá se abre WhatsApp con el pedido escrito'); $('.suave').onclick = () => avisar('Acá se abre Gastos');
}
function verHogar() {
  let L = ['Caro', 'Sofi', 'Tomi'];
  const p = () => {
    pantalla(`<section class="nochecita" style="padding-bottom:0">${arriba('Gastos')}<h1 tabindex="-1" style="font-size:33px;letter-spacing:-.04em;line-height:1.05;padding:8px 20px 0">Tu hogar</h1>${casa(L)}</section><div class="sec" style="padding-top:16px"><button class="boton" id="inv">${ic('suma')}Invitar a alguien</button></div><section class="sec" style="padding-top:14px"><ul>${L.map((n, k) => `<li class="pago">${`<i class="ini" style="--c:#ffc62e;--s:#14122b;font-style:normal" aria-hidden="true">${n[0]}</i>`}<span>${k ? n : n + ' (vos)'}</span>${k ? `<button data-s="${k}" aria-label="Sacar a ${n}">Sacar</button>` : ''}</li>`).join('')}</ul></section><section class="sec" style="padding-top:12px"><button class="frase" id="salir" style="margin:0"><span>Salir o borrar el hogar<small>Lo que anotaste te queda a vos</small></span>${ic('sigue')}</button></section>`, true);
    volver(); $('#inv').onclick = invitar; $('#salir').onclick = () => { const h = hojaNueva('¿Qué querés hacer?', `<button class="boton claro" id="s1">Salir yo</button><p class="nota" style="padding:8px 0 16px">Dejás de ver los gastos de los demás. Las cuentas del hogar no cambian.</p><button class="boton claro" id="s2">Borrar el hogar para todos</button><p class="nota" style="padding:8px 0 0">Cada uno conserva los gastos que anotó.</p>`); $('#s1').onclick = $('#s2').onclick = () => { cerrar(); avisar('Acá se pide confirmar antes de hacerlo'); }; };
    $$('[data-s]').forEach(b => b.onclick = () => { const k = +b.dataset.s, n = L[k]; const h = hojaNueva(`¿Sacar a ${n}?`, `<p style="font-weight:600;padding-bottom:16px">Deja de ver los gastos del hogar. Las cuentas no cambian.</p><button class="boton" id="s">Sacar a ${n}</button>`); $('#s').onclick = () => { cerrar(); L = L.filter(x => x !== n); p(); avisar(`${n} ya no está en el hogar`); }; });
  }; p();
}
function invitar() {
  // Dibujo de muestra: no es un codigo que se pueda leer.
  let q = '', r = 7; for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { const e = (a, b) => x >= a && x < a + 7 && y >= b && y < b + 7 ? [x - a, y - b] : null, m = e(0, 0) || e(18, 0) || e(0, 18); r = (r * 73 + 41) % 1009; if (m ? (m[0] % 6 === 0 || m[1] % 6 === 0 || (m[0] > 1 && m[0] < 5 && m[1] > 1 && m[1] < 5)) : r % 2 && !(x < 8 && y < 8) && !(x > 16 && y < 8) && !(x < 8 && y > 16)) q += `M${x} ${y}h1v1h-1z`; }
  const h = hojaNueva('Invitar a alguien', `<svg class="qr" viewBox="0 0 25 25" role="img" aria-label="Código para escanear"><path d="${q}" fill="#14122b"/></svg><button class="boton" id="w">${ic('mandar')}Mandar el link</button><p class="nota" style="padding-inline:0">Que lo escanee o mandale el link. Sirve para una persona y vence en 7 días.</p>`); $('#w').onclick = () => { cerrar(); link(); };
}

/* ---- comunes ---- */
function hojaNueva(titulo, cuerpo) {
  $('.sube')?.remove(); const h = document.createElement('section'); h.className = 'sube'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true'); h.setAttribute('aria-label', titulo.replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)));
  h.innerHTML = `<header><h2>${titulo}</h2><button class="cierra" aria-label="Cerrar">${ic('cruz')}</button></header><div class="c">${cuerpo}</div>`; $('#tel').append(h); hoja = { h, foco: document.activeElement }; h.getBoundingClientRect(); h.classList.add('ve'); $('#velo').classList.add('ve'); $('#rueda').inert = $('#barra').inert = true; $('.cierra', h).onclick = cerrar; ($('.monto input', h) || $('.campo', h) || $('.cierra', h)).focus({ preventScroll: true }); return h;
}
function cerrar() { if (!hoja) return; const { h, foco } = hoja; hoja = null; h.classList.remove('ve'); h.inert = true; $('#velo').classList.remove('ve'); $('#rueda').inert = $('#barra').inert = false; if (foco?.isConnected) foco.focus({ preventScroll: true }); }
$('#velo').onclick = cerrar; addEventListener('keydown', e => e.key === 'Escape' && cerrar());
function avisar(t, deshacer) { const a = $('#aviso'); a.innerHTML = `<span>${t}</span>${deshacer ? '<button>Deshacer</button>' : ''}`; if (deshacer) $('button', a).onclick = () => { a.classList.remove('ve'); deshacer(); }; a.style.bottom = $('#barra').hidden || hoja ? '20px' : ''; a.classList.add('ve'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ve'), deshacer ? 6000 : 2400); }
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['', 'Mi compra'], ['fitness', 'Fitness'], ['escanear', 'Escanear']].map(([i, n]) => i ? `<button ${n === 'Gastos' ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>` : `<button class="centro"><i>${LOGO}</i><span>${n}</span></button>`).join('');
const VER = { crear: verCrear, link: () => { V = viaje(); yo = 2; verQuien(); }, medeben: () => { V = viaje(); yo = 0; verViaje(); }, debo: () => { V = viaje(); yo = 2; verViaje(); }, vacio: () => { V = { ...viaje(), gastos: [] }; yo = 0; verViaje(); }, invitado: () => verInvitado(false), concuenta: () => verInvitado(true), usado: verUsado, hogar: verHogar };
function ir(k, v) { if (k === 'tema') $('#tel').dataset.t = v; else { caso = v; cerrar(); $('#aviso').classList.remove('ve'); VER[v](); } $$(`[data-op=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
$$('[data-op] button').forEach(b => b.onclick = () => { ir(b.parentNode.dataset.op, b.dataset.v); if (innerWidth <= 760) $('#casos').open = false; });
if (innerWidth <= 760) $('#casos').open = false;
ir('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); ir('caso', 'medeben');
}
