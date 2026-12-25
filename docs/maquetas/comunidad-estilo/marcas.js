/* Maqueta de Comunidad con marcas reales. Datos en marcas-datos.js, fotos en marcas-fotos.js. */
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, HOJA = 'cubic-bezier(.32,.72,0,1)', SALE = 'cubic-bezier(.23,1,.32,1)';
const TRAZOS = {
  casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gastos: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  escanear: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  fitness: '<path d="M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4"/><path d="M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z"/><path d="M7 21h10"/><path d="M9.85 6.907A3.5 3.5 0 0 0 5.05 12"/>',
  comunidad: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  lugar: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  baja: '<path d="m6 9 6 6 6-6"/>', sigue: '<path d="m9 18 6-6-6-6"/>', si: '<path d="M20 6 9 17l-5-5"/>', atras: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  yo: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>', afuera: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  copiar: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  ojo: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  gusta: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  ticket: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/>',
  pausa: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>', dale: '<path d="M6 4v16l14-8Z"/>',
  gusta: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  ticket: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/>', mas: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  pausa: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>', dale: '<path d="M6 4v16l14-8Z"/>',
  aviso: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  mudo: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742"/><path d="m2 2 20 20"/><path d="M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05"/>',
  busca: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;
const plata = n => '$ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'), sin = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const foto = (id, extra = '') => `<img src="${FOTOS[id][0]}" width="${FOTOS[id][1]}" height="${FOTOS[id][2]}" alt="" ${extra}>`;

/* ---- el color de la marca sale de su envase, corregido hasta que el nombre se lea ---- */
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, TINTA = [20, 18, 43];
const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), css = c => `rgb(${c.join(' ')})`;
MARCAS.forEach((m, i) => { m.i = i; let c = FOTOS[m.p[0][0]][3] || [91, 61, 245]; const claro = lum(c) > .3; let luz;
  for (let k = 0; k < 40; k++) { luz = mezcla(c, [255, 255, 255], claro ? .3 : .1); if (claro ? (lum(c) + .05) / (lum(TINTA) + .05) >= 4.8 : 1.05 / (lum(luz) + .05) >= 4.6) break; c = mezcla(c, claro ? [255, 255, 255] : [0, 0, 0], .05); }
  m.e = `--c:${css(c)};--luz:${css(luz)};--t:${claro ? css(TINTA) : '#fff'}`; m.c = css(c); m.luz = css(luz); m.t = claro ? css(TINTA) : '#fff'; m.o = m.p.filter(p => p[3]).length; });
const de = n => MARCAS.findIndex(m => m.n === n);
const SUYAS = ['Playadito', 'La Serenísima', 'Cocinero', 'Lucchetti', 'Skip'].map(de), PARED = ['Playadito', 'Coca-Cola', 'Lucchetti', 'Poett', 'Oreo', 'Quilmes', 'Cocinero', 'Milkaut', 'Pedigree', 'Fanta', "Hellmann's", 'Rexona', 'La Serenísima', "Lay's", 'Sedal', 'Arcor'].map(de);
// Primero las que tienen oferta cerca; se mezclan los rubros para que no salgan todas las yerbas juntas.
const ORDEN = (() => { const g = {}; MARCAS.forEach(m => (g[m.r] ||= []).push(m)); Object.values(g).forEach(l => l.sort((a, b) => !!b.o - !!a.o)); const o = []; for (let k = 0; o.length < MARCAS.length; k++) for (const l of Object.values(g)) if (l[k]) o.push(l[k]); return o; })();
const RUBROS = ['Todas', ...new Set(MARCAS.map(m => m.r))];
let caso = 'si', solapa = 'marcas', rubro = 'Todas', texto = '', ultima = null; const sigo = new Set(), pedidas = new Set(), mudas = new Set(), lista = new Set();

/* ---- la pared: dos filas de marcas en una sola imagen, que pasan en sentidos contrarios ---- */
const lente = { off: [0, .06], para: false, pintar() {} };
const POR = 8, ANCHO = 122, FLARE = .34, MEDIO = .4;
const borde = a => Math.max(0, a - MEDIO) / (1 - MEDIO), corre = a => { const q = borde(a); return a + q * q * .22; }, abre = a => { const q = borde(a); return 1 + FLARE * q * q * (3 - 2 * q); };
async function armarPared() {
  const cv = $('#lente'), at = document.createElement('canvas'), x = at.getContext('2d'); at.width = 2048; at.height = 1024;
  try { await document.fonts.load('800 40px Manrope'); } catch {}
  // La imagen se achica de alto al dibujarse: E compensa para que nada salga aplastado.
  const E = 512 / (cv.clientHeight * .39) / (2048 / POR / ANCHO), W = 236, H = 488 / E;
  const L = await Promise.all(PARED.map(async i => { const g = new Image(); g.src = FOTOS[MARCAS[i].p[0][0]][0]; await g.decode(); return g; }));
  L.forEach((g, k) => { const m = MARCAS[PARED[k]], f = k / POR | 0; x.save(); x.translate(k % POR * 256 + 10, f * 512 + 12); x.scale(1, E); x.beginPath(); x.roundRect(0, 0, W, H, 36); x.clip();
    const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, m.luz); s.addColorStop(1, m.c); x.fillStyle = s; x.fillRect(0, 0, W, H);
    const e = Math.min((W - 40) / g.width, (H - 74) / g.height), w = g.width * e, h = g.height * e; x.shadowColor = 'rgb(0 0 0/.3)'; x.shadowBlur = 14; x.shadowOffsetY = 8; x.drawImage(g, (W - w) / 2, 62 + (H - 74 - h) / 2, w, h); x.shadowColor = 'transparent';
    x.fillStyle = m.t; x.textAlign = 'center'; x.font = '800 34px Manrope,sans-serif'; x.fillText(m.n, W / 2, 45, W - 24);
    x.strokeStyle = 'rgb(255 255 255/.55)'; x.lineWidth = 4; x.beginPath(); x.roundRect(1, 1, W - 2, H - 2, 35); x.stroke(); x.restore(); });
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  const medir = () => { const r = Math.min(devicePixelRatio, 2), w = cv.clientWidth * r | 0, h = cv.clientHeight * r | 0, n = cv.width !== w || cv.height !== h; if (n) { cv.width = w; cv.height = h; } return n; };
  if (!gl) { const d = cv.getContext('2d'); lente.pintar = () => { medir(); d.clearRect(0, 0, cv.width, cv.height); const e = cv.width / cv.clientWidth, T = POR * ANCHO * e, h = cv.height * .39; for (const f of [0, 1]) { const o = -((lente.off[f] % 1 + 1) % 1) * T; for (let k = 0; k < 2; k++) d.drawImage(at, 0, f * 512, 2048, 512, o + k * T, cv.height * .11 + f * h, T, h); } }; return; }
  const pr = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); };
  sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y);gl_Position=vec4(p,0,1);}');
  // Al medio la gente se lee; hacia el borde crece, se junta y se corre el color.
  sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 u;
    vec4 l(float x,float y,float f){return abs(y)>1.?vec4(0.):texture2D(t,vec2(x,(clamp((y*.5+.5)*2.-f,.004,.996)+f)*.5));}
    void main(){float a=abs(v.x),s=sign(v.x),q=max(0.,a-${MEDIO})/${(1 - MEDIO).toFixed(2)},e=q*q*(3.-2.*q),y=v.y/(u.w*(1.+${FLARE}*e)),f=step(0.,y),x=(a+q*q*.22)*s*u.z+mix(u.x,u.y,f),b=.055*e*s;
      vec4 c=vec4(0.);for(int i=0;i<12;i++){float o=float(i)/11.*b;vec4 m=l(x-o,y,f);c+=vec4(l(x-o-b*.14,y,f).r,m.g,l(x-o+b*.14,y,f).b,m.a);}gl_FragColor=c/12.*(1.-.75*smoothstep(.93,1.,a));}`);
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const uu = gl.getUniformLocation(pr, 'u'); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
  lente.pintar = () => { if (medir()) gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(uu, lente.off[0], lente.off[1], cv.clientWidth / 2 / (POR * ANCHO), .78); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
}
let ve = true, rf = 0, t0 = 0;
const bucle = t => { const dt = Math.min(t - t0, 50) / 1000; t0 = t; lente.off[0] += .021 * dt; lente.off[1] -= .017 * dt; lente.pintar(); rf = ve && !lente.para && !pila.length ? requestAnimationFrame(bucle) : 0; };
const andar = () => { if (quieto() || lente.para) return lente.pintar(); if (!rf && ve && !pila.length) { t0 = performance.now(); rf = requestAnimationFrame(bucle); } };
$('#lente').onclick = e => { const r = e.currentTarget.getBoundingClientRect(), d = (e.clientX - r.left) / r.width * 2 - 1, a = Math.abs(d), y = ((e.clientY - r.top) / r.height * 2 - 1) / (.78 * abre(a)); if (Math.abs(y) > 1) return; const f = y >= 0 ? 1 : 0, u = corre(a) * Math.sign(d) * r.width / 2 / (POR * ANCHO) + lente.off[f]; marca(PARED[f * POR + Math.floor(((u % 1) + 1) % 1 * POR)]); };
const botonPausa = () => { $('#pausa').innerHTML = ic(lente.para ? 'dale' : 'pausa'); $('#pausa').setAttribute('aria-label', lente.para ? 'Mover la pared' : 'Frenar la pared'); };
$('#pausa').onclick = () => { lente.para = !lente.para; botonPausa(); andar(); };

/* ---- las tres solapas ---- */
const enOferta = n => n === 1 ? '1 en oferta cerca' : n + ' en oferta cerca';
const mas = m => `<button class="mas" data-sigo="${m.i}" aria-pressed="${sigo.has(m.i)}" aria-label="Seguir a ${m.n}">${ic(sigo.has(m.i) ? 'si' : 'mas')}</button>`;
const carta = (m, k) => { const ancha = k % 7 === 6 && m.p.length > 1; return `<li class="marca${ancha ? ' ancha' : ''}" style="${m.e}"><button class="entra" data-marca="${m.i}">${m.n}</button><span class="pro">${m.p.slice(0, ancha ? 2 : 1).map(p => foto(p[0], 'loading="lazy"')).join('')}</span>${m.o ? `<span class="oferta">${m.o} en oferta</span>` : ''}${mas(m)}</li>`; };
function grilla() {
  const q = sin(texto.trim()), L = ORDEN.filter(m => (rubro === 'Todas' || m.r === rubro) && (!q || sin(m.n).replace(/[^a-z0-9 ]/g, '').includes(q) || sin(m.n).includes(q)));
  $('#grilla').innerHTML = L.length ? `<ul class="grilla">${L.map(carta).join('')}</ul>` : `<p class="nada">No encontramos esa marca en los precios de hoy.</p>`;
}
const pedible = () => [...new Set([...sigo, ...(caso === 'si' ? SUYAS : []), ...['Quilmes', 'Pedigree', 'Milka', 'Arcor', 'Coca-Cola', 'Dove', 'Pampers'].map(de)])].map(i => MARCAS[i]);
function escalon(cae) {
  const m = ultima === null ? null : MARCAS[ultima];
  $('.escalon .sube').innerHTML = m ? foto(m.p[0][0]) : ''; $('.escalon .hueco').hidden = !!m; $('.escalon p').textContent = m ? `Se lo pedimos a ${m.n}` : 'Todavía no hay desafíos';
  if (m && cae && !quieto()) $('.escalon .sube img').animate([{ transform: 'translateY(-260px) rotate(-14deg)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', offset: .5, easing: 'cubic-bezier(.1,.6,.4,1)' }, { transform: 'translateY(-34px) rotate(4deg)', offset: .68, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: 'none', offset: .84 }, { transform: 'translateY(-7px)', offset: .92 }, { transform: 'none' }], { duration: 720 });
}
function muro(entra) {
  const d = $('#muro');
  if (solapa === 'marcas') {
    const faltan = SUYAS.filter(i => !sigo.has(i));
    d.innerHTML = `${caso === 'si' && faltan.length ? `<section class="tuyas"><p>Estas las comprás seguido</p><div class="monton">${SUYAS.map((i, k) => `<button data-marca="${i}" aria-label="${MARCAS[i].n}" style="--g:${[-7, 4, -2, 5, -4][k]}deg">${foto(MARCAS[i].p[0][0])}</button>`).join('')}</div><button class="boton" data-a="todas">Seguir a las ${SUYAS.length}</button></section>` : ''}
      <label class="busca">${ic('busca')}<span class="sr">Buscar una marca</span><input type="search" placeholder="Buscar una marca" enterkeyhint="search" autocomplete="off"></label>
      <div class="tira" role="group" aria-label="Rubros">${RUBROS.map(r => `<button data-r="${r}" aria-pressed="${r === rubro}">${r}</button>`).join('')}</div><div id="grilla"></div>`;
    const c = $('.busca input'); c.value = texto; c.oninput = () => { texto = c.value; grilla(); }; grilla();
  } else if (solapa === 'retos') {
    d.innerHTML = `<div class="escalon"><span class="luz"></span><svg class="base" viewBox="0 0 300 116" aria-hidden="true"><path d="M20 20v96h260V20z" fill="#241180"/><path d="M20 20v96h130V20z" fill="#3a21bd"/><ellipse cx="150" cy="20" rx="130" ry="18" fill="#a493ff"/><ellipse cx="150" cy="17" rx="130" ry="17" fill="#cfc5ff"/></svg><span class="hueco" aria-hidden="true">?</span><span class="sube"></span><p role="status"></p></div>
      <h3>¿A qué marca le pedimos el primero?</h3><div class="pedir">${pedible().map(m => `<button data-pido="${m.i}" aria-pressed="${pedidas.has(m.i)}" style="${m.e}"><span>${foto(m.p[0][0])}</span>${m.n}<i>${ic('si')}</i></button>`).join('')}</div>
      <p class="suave">Le mostramos a la marca cuánta gente lo pidió. Tu nombre no.</p>
      <h3>Cómo van a ser</h3><ol class="pasos"><li>Comprás el producto y escaneás el ticket</li><li>Subís un video a Instagram o TikTok</li><li>La marca elige, y el premio entero es para vos</li></ol>`; escalon();
  } else {
    const L = [...sigo].map(i => MARCAS[i]).sort((a, b) => b.o - a.o), n = L.filter(m => m.o).length;
    d.innerHTML = L.length ? `<p class="dice">${n ? `${n === 1 ? 'Una' : n} de tus marcas ${n === 1 ? 'tiene' : 'tienen'} ofertas cerca` : 'Te avisamos cuando tus marcas tengan una oferta cerca'}</p><ul class="seguidas">${L.map(m => { const p = m.p.find(p => p[3]) || m.p[0]; return `<li class="sigue" style="${m.e}"><button class="entra" data-marca="${m.i}"><b>${m.n}</b><small>${p[3] ? `<span class="pastilla">${plata(p[3][2])} en ${p[3][0]}</span><br>Antes ${plata(p[3][1])}` : 'Sin ofertas cerca hoy'}</small></button>${foto(p[0])}<button class="mas" data-muda="${m.i}" aria-pressed="${!mudas.has(m.i)}" aria-label="Avisos de ${m.n}">${ic(mudas.has(m.i) ? 'mudo' : 'aviso')}</button></li>`; }).join('')}</ul>`
      : `<p class="dice">Seguí tus marcas y te avisamos cuando tengan una oferta cerca</p><div style="padding:18px 20px 0"><button class="boton" data-a="elegir">Elegir marcas</button></div>`;
  }
  $$('#solapas button').forEach((b, i) => { const s = b.dataset.s === solapa; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; if (s) $('#solapas i').style.transform = `translateX(${i * 100}%)`; });
  if (entra && !quieto()) d.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: SALE });
}
const irA = s => { solapa = s; muro(true); const r = $('#inicio'), t = $('.hoja').offsetTop - 36; if (r.scrollTop > t) r.scrollTop = t; };
$$('#solapas button').forEach((b, i, T) => { b.onclick = () => irA(b.dataset.s); b.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const n = T[(i + k + 3) % 3]; irA(n.dataset.s); n.focus({ preventScroll: true }); } }; });

/* ---- la pagina de una marca ---- */
const pila = [];
function marca(i) {
  const m = MARCAS[i], foco = document.activeElement, c = document.createElement('div'), abajo = pila.at(-1)?.c || $('#inicio'), O = m.p.filter(p => p[3]), R = m.p.filter(p => !p[3]), larga = Math.max(...m.n.split(' ').map(t => t.length));
  const suma = p => `<button class="suma" data-suma="${p[0]}" aria-pressed="${lista.has(p[0])}" aria-label="Sumar ${p[1]} a Mi compra">${ic(lista.has(p[0]) ? 'si' : 'mas')}</button>`;
  c.className = 'capa'; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', m.n]]) c.setAttribute(k, v);
  c.innerHTML = `<div class="rueda"><div class="encab" style="${m.e};--tam:${larga > 10 ? 50 : 60}px"><h2>${m.n}</h2><span class="pro">${m.p.map(p => foto(p[0])).join('')}</span></div><div class="cuerpo">
    <div class="doble"><button class="boton" data-sigo="${i}" data-texto aria-pressed="${sigo.has(i)}">${sigo.has(i) ? 'Siguiendo' : 'Seguir'}</button><button class="boton claro" data-pido="${i}" data-texto aria-pressed="${pedidas.has(i)}">${pedidas.has(i) ? 'Ya lo pediste' : 'Pedir desafío'}</button></div>
    ${O.length ? `<h3>En oferta cerca</h3>${O.map(p => `<div class="item"><span class="foto">${foto(p[0])}</span><span class="que">${p[1]}<small>${p[3][0]}, a ${String(p[3][3]).replace('.', ',')} km</small></span><span class="precio baja"><s>${plata(p[3][1])}</s>${plata(p[3][2])}</span>${suma(p)}</div>`).join('')}` : ''}
    ${R.length ? `<h3>${O.length ? 'Más de la marca' : 'Sus productos'}</h3>${R.map(p => `<div class="item"><span class="foto">${foto(p[0])}</span><span class="que">${p[1]}</span><span class="precio"><small>desde</small>${plata(p[2])}</span>${suma(p)}</div>`).join('')}` : ''}
    <p class="suave" style="margin-top:26px">Armada por Changuito con precios públicos. No es una página oficial de ${m.n}.</p><p class="suave" style="margin-top:0"><button class="link" data-a="reclamar">¿Trabajás en la marca?</button></p></div></div><button class="volver" aria-label="Volver">${ic('atras')}</button>`;
  $('#tel').insertBefore(c, $('#dicho')); abajo.inert = $('#barra').inert = true;
  const va = al => quieto() ? Promise.resolve() : c.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: al ? 240 : 320, easing: HOJA, direction: al ? 'reverse' : 'normal', fill: 'both' }).finished; va();
  if (!quieto()) $$('.encab .pro img', c).forEach((g, k) => g.animate([{ transform: 'translateY(90px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 150 + k * 60, easing: SALE, fill: 'backwards' }));
  const cerrar = async () => { if (c.dataset.sale) return; c.dataset.sale = 1; const y = $('#inicio').scrollTop; muro(); $('#inicio').scrollTop = y; await va(true); pila.pop(); c.remove(); abajo.inert = false; if (!pila.length) { $('#barra').inert = false; andar(); } (foco?.isConnected && foco !== document.body ? foco : $('#solapas [aria-selected=true]')).focus({ preventScroll: true }); };
  $('.volver', c).onclick = cerrar; c.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }; pila.push({ c, cerrar }); $('.volver', c).focus({ preventScroll: true });
}
const decir = t => { const d = $('#dicho'); d.textContent = t; d.classList.add('si'); clearTimeout(decir.t); decir.t = setTimeout(() => d.classList.remove('si'), 2600); };
const cambiar = (s, v) => s.has(v) ? (s.delete(v), false) : (s.add(v), true), late = b => quieto() || b.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 260, easing: SALE });

$('#tel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.marca) marca(+D.marca);
  else if (D.sigo) { const m = MARCAS[+D.sigo], si = cambiar(sigo, m.i); b.setAttribute('aria-pressed', si); if ('texto' in D) b.textContent = si ? 'Siguiendo' : 'Seguir'; else { b.innerHTML = ic(si ? 'si' : 'mas'); late(b); } if (si) decir(`Te avisamos cuando ${m.n} tenga una oferta cerca`); }
  else if (D.pido) { const m = MARCAS[+D.pido], si = cambiar(pedidas, m.i); b.setAttribute('aria-pressed', si); ultima = si ? m.i : [...pedidas].at(-1) ?? null; if ('texto' in D) { b.textContent = si ? 'Ya lo pediste' : 'Pedir desafío'; if (si) decir(`Se lo pedimos a ${m.n}`); } else escalon(si); }
  else if (D.muda) { const m = MARCAS[+D.muda], muda = cambiar(mudas, m.i); b.setAttribute('aria-pressed', !muda); b.innerHTML = ic(muda ? 'mudo' : 'aviso'); decir(muda ? `Sin avisos de ${m.n}` : `Avisos de ${m.n} prendidos`); }
  else if (D.suma) { const si = cambiar(lista, D.suma); b.setAttribute('aria-pressed', si); b.innerHTML = ic(si ? 'si' : 'mas'); late(b); decir(si ? 'Sumado a Mi compra' : 'Sacado de Mi compra'); }
  else if (D.r) { rubro = D.r; $$('.tira button').forEach(x => x.setAttribute('aria-pressed', x === b)); grilla(); }
  else if (D.a === 'todas') { SUYAS.forEach(i => sigo.add(i)); irA('sigo'); $('#solapas [aria-selected=true]').focus({ preventScroll: true }); }
  else if (D.a === 'elegir') irA('marcas');
  else if (D.a === 'reclamar') decir('Acá la marca deja su contacto.');
});

/* ---- arranque ---- */
$('#zona').innerHTML = ic('lugar') + 'Almagro' + ic('baja'); $('.yo').innerHTML = ic('yo');
$('#lista').innerHTML = PARED.map(i => `<li><button data-marca="${i}">${MARCAS[i].n}</button></li>`).join('');
$('#barra').innerHTML = [['casa', 'Inicio'], ['gastos', 'Gastos'], ['escanear', 'Escanear'], ['fitness', 'Fitness'], ['comunidad', 'Comunidad']].map(([k, t]) => k === 'escanear' ? `<button class="escanear"><i>${ic(k)}</i>${t}</button>` : `<button ${k === 'comunidad' ? 'aria-current="page"' : ''}>${ic(k)}${t}</button>`).join('');
const pinta = () => { $$('[data-op=caso] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === caso)); const t = $('#tel').dataset.t || 'light'; $$('[data-op=tema] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === t)); };
$('#panel').onclick = async e => { const b = e.target.closest('.ops button'); if (!b) return; if (b.parentNode.dataset.op === 'tema') $('#tel').dataset.t = b.dataset.v; else { caso = b.dataset.v; for (const s of [sigo, pedidas, mudas, lista]) s.clear(); ultima = null; rubro = 'Todas'; texto = ''; solapa = 'marcas'; while (pila.length) await pila.at(-1).cerrar(); muro(); $('#inicio').scrollTop = 0; } pinta(); };
if (matchMedia('(max-width:760px)').matches) $('#casos').open = false;
if (matchMedia('(prefers-color-scheme: dark)').matches) $('#tel').dataset.t = 'dark';
pinta(); botonPausa(); muro();
armarPared().then(() => { andar(); new IntersectionObserver(([x]) => { ve = x.isIntersecting; if (ve) andar(); }, { root: $('#inicio') }).observe($('#lente')); addEventListener('resize', () => lente.pintar()); });
}
