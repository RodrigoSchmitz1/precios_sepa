/* Recorta las ilustraciones del gorila en piezas y las junta en gorila-piezas.webp + gorila-piezas.js.
   Uso, desde la raiz del repo: node docs/maquetas/fitness-estilo/recortar-gorila.cjs */
const { chromium } = require('../../../frontend/node_modules/@playwright/test'), fs = require('fs'), P = require('path');
const D = P.join(__dirname, '../ayudantes-originales/Gemini_Generated_Image_'), F = { A: '08459efb0a128fbc.jpeg', B: '08459efb0a128fbc (1).jpeg', C: '08459efb0a128fbc (2).jpeg', D: '08459efb0a128fbc (3).jpeg', E: '4b25313d5e2f34fe.jpeg' };
const piezas = {
  // f: imagen. p: contorno. ext: cuanto se estira el color hacia adentro de `en` (lo que tapaba otra pieza).
  torso: { f: 'B', p: [[252,271],[300,244],[327,228],[352,206],[366,196],[420,190],[590,190],[582,250],[578,290],[590,312],[601,341],[615,375],[626,404],[633,437],[633,464],[622,498],[616,514],[614,548],[599,586],[592,622],[599,655],[600,680],[553,707.5],[503,719.5],[453,718.5],[403,709.5],[357,694.5],[328,681],[300,678],[304,660],[309,612],[296,596],[272,562],[254,528],[266,520],[289,513],[310,495],[322,472],[329,442],[331,413],[329,384],[322,351],[310,320],[293,295],[277,279],[256,277]], hueco: true },
  cabeza: { f: 'B', p: [[290,30],[640,30],[640,235],[584,258],[574,290],[560,316],[545,346],[515,363],[490,372],[462,363],[430,347],[395,324],[375,297],[362,264],[357,226],[364,203],[290,203]], suave: 3 },
  frente: { f: 'E', p: [[60,90],[800,90],[740,560],[724,625],[712,690],[672,765],[585,850],[500,892],[432,925],[365,892],[280,850],[195,765],[156,690],[142,625],[140,540],[60,530]], suave: 3, escala: .5 },
  brazoBI: { f: 'B', p: [[0,200],[238,260],[246,278],[254,284],[275,287],[286,301],[302,325],[314,354],[321,386],[323,413],[321,439],[314,467],[303,487],[283,504],[262,511],[249,521],[256,560],[256,815],[245,845],[233,874],[233,900],[0,900]], ext: 34, en: [[252,284],[282,284],[312,310],[334,360],[336,440],[322,490],[290,512],[258,520]] },
  brazoBD: { f: 'B', p: [[864,250],[590,250],[585,293],[599,314],[610,343],[623,377],[634,405],[640,438],[640,463],[629,497],[623,513],[620,548],[640,600],[690,700],[690,900],[864,900]], ext: 34, en: [[588,300],[604,316],[650,400],[640,520],[626,530],[606,500],[598,400]] },
  brazoAI: { f: 'A', p: [[0,0],[300,0],[300,322],[306,358],[320,386],[325,419],[325,458],[314,492],[293,521],[262,529],[250,560],[0,560]], ext: 34, en: [[298,334],[318,342],[340,390],[342,460],[326,506],[300,530],[262,532]] },
  brazoAD: { f: 'A', p: [[864,0],[558,0],[558,325],[552,338],[574,386],[591,419],[605,458],[607,491],[610,530],[622,560],[864,560]], ext: 34, en: [[560,342],[574,350],[610,440],[616,530],[600,540],[574,470],[556,390]] },
  shortB: { f: 'B', p: [[309,682],[328,688],[357,702],[403,717],[453,726],[503,726],[553,715],[598,688],[602,697],[606,718],[615,760],[631,812],[631,820],[570,853],[537,858],[499,854],[465,846],[457,801],[440,840],[432,860],[399,866],[337,853],[293,834],[289,818],[276,827],[259,814],[262,800],[285,740]], ext: 50, en: [[330,645],[576,645],[592,700],[600,722],[503,735],[312,712]] },
  piernaBI: { pelo: 1, f: 'B', p: [[276,829],[289,820],[293,836],[337,856],[399,869],[432,863],[440,1000],[440,1130],[170,1130],[170,1000],[234,920],[236,872],[252,826]], ext: 90, en: [[300,762],[400,762],[402,868],[290,842]] },
  piernaBD: { pelo: 1, f: 'B', p: [[465,849],[499,857],[537,861],[570,856],[616,826],[640,900],[720,1000],[720,1130],[446,1130],[446,860]], ext: 90, en: [[505,762],[590,762],[602,850],[498,860]] },
  shortC: { f: 'C', p: [[272,660],[297,662],[336,679],[379,699],[423,714],[462,718],[510,710],[553,682],[581,659],[601,670],[640,690],[673,728],[671,738],[640,734],[611,747],[581,771],[559,796],[540,825],[543,830],[563,843],[549,851],[530,853],[520,842],[470,806],[444,796],[418,801],[377,853],[362,858],[347,849],[366,836],[357,811],[338,785],[312,761],[283,747],[244,745],[222,744],[215,736]], ext: 50, en: [[318,620],[545,620],[570,668],[585,690],[462,730],[284,690]] },
  piernaCI: { f: 'C', p: [[252,747],[283,750],[312,764],[338,788],[355,813],[362,836],[345,848],[362,880],[362,935],[345,1000],[345,1130],[150,1130],[150,1000],[203,930],[200,866],[214,866],[241,836],[254,800],[250,786]], ext: 60, en: [[232,728],[300,728],[345,790],[260,900],[204,862],[208,800],[213,745]], linea: [[213,741],[208,775],[206,815],[204,862]] },
  piernaCD: { f: 'C', p: [[540,835],[545,824],[561,798],[583,773],[612,750],[641,737],[668,741],[671,757],[667,775],[668,795],[677,832],[688,835],[700,935],[770,1000],[770,1130],[510,1130],[510,1000],[525,850]], ext: 60, en: [[600,722],[655,722],[686,752],[691,790],[693,838],[640,880],[560,800]], linea: [[673,735],[685,754],[690,790],[692,838]] },
  abierta: { f: 'D', p: [[100,30],[646,30],[650,250],[640,370],[600,410],[100,410]] },
  pulgar: { f: 'D', p: [[200,725],[646,725],[650,980],[640,1100],[600,1110],[200,1110]] },
};
async function recortar(nombre, F, piezas) {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(); const fotos = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, 'data:image/jpeg;base64,' + fs.readFileSync(D + f).toString('base64')]));
  const r = await p.evaluate(async ([fotos, piezas]) => {
    const W = 864, H = 1152, lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, img = {};
    for (const k in fotos) {
      const i = new Image(); i.src = fotos[k]; await i.decode(); const x = lienzo(W, H).getContext('2d'); x.drawImage(i, 0, 0); const im = x.getImageData(0, 0, W, H), d = im.data, f = new Uint8Array(W * H), cola = [], min = j => Math.min(d[j * 4], d[j * 4 + 1], d[j * 4 + 2]);
      const mete = j => { if (!f[j] && min(j) > 224) { f[j] = 1; cola.push(j); } }; for (let a = 0; a < W; a++) { mete(a); mete((H - 1) * W + a); } for (let a = 0; a < H; a++) { mete(a * W); mete(a * W + W - 1); } if (k === 'C') { mete(690 * W + 225); mete(660 * W + 690); mete(600 * W + 240); mete(620 * W + 650); }
      while (cola.length) { const j = cola.pop(), a = j % W; if (a) mete(j - 1); if (a < W - 1) mete(j + 1); if (j >= W) mete(j - W); if (j < W * (H - 1)) mete(j + W); }
      // Motas sueltas del fondo
      const visto = new Uint8Array(W * H); for (let j = 0; j < W * H; j++) if (!f[j] && !visto[j]) { const l = [j]; visto[j] = 1; for (let q = 0; q < l.length; q++) { const a = l[q] % W; for (const k of [a ? l[q] - 1 : -1, a < W - 1 ? l[q] + 1 : -1, l[q] - W, l[q] + W]) if (k >= 0 && k < W * H && !f[k] && !visto[k]) { visto[k] = 1; l.push(k); } } if (l.length < 400) for (const q of l) f[q] = 1; }
      // Borde: el blanco del fondo mezclado con la linea oscura pasa a transparencia.
      const cerca = new Uint8Array(W * H); for (let j = 0; j < W * H; j++) if (f[j]) for (let y = -2; y <= 2; y++) for (let a = -2; a <= 2; a++) { const q = j + y * W + a; if (q >= 0 && q < W * H) cerca[q] = 1; }
      for (let j = 0; j < W * H; j++) { if (f[j]) d[j * 4 + 3] = 0; else if (cerca[j]) { const a = Math.max(0, Math.min(1, (252 - min(j)) / 150)); d[j * 4 + 3] = a * 255; if (a > .02) for (let q = 0; q < 3; q++) d[j * 4 + q] = Math.max(0, Math.min(255, (d[j * 4 + q] - 255 * (1 - a)) / a)); } }
      img[k] = im;
    }
    const forma = (p, s = 0) => { const x = lienzo(W, H).getContext('2d'); if (s) x.filter = `blur(${s}px)`; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); return x.getImageData(0, 0, W, H).data; };
    const sale = {};
    for (const [n, z] of Object.entries(piezas)) {
      const s = img[z.f].data, m = forma(z.p, z.suave ?? .6), o = new ImageData(W, H), d = o.data; for (let j = 0; j < W * H * 4; j += 4) { d[j] = s[j]; d[j + 1] = s[j + 1]; d[j + 2] = s[j + 2]; d[j + 3] = s[j + 3] * m[j + 3] / 255; }
      if (z.pelo) { const en = forma(z.en); for (let j = 0; j < W * H; j++) if (d[j * 4 + 3] < 250 && en[j * 4 + 3] > 128 || en[j * 4 + 3] > 128 && d[j * 4 + 2] > d[j * 4] + 8 && !z.pelo.length) { [d[j * 4], d[j * 4 + 1], d[j * 4 + 2]] = z.pelo.length ? z.pelo : [46, 34, 30]; d[j * 4 + 3] = 255; } }
      else if (z.ext) { // estira el color hacia adentro, capa por capa, promediando vecinos
        const en = forma(z.en), ok = new Uint8Array(W * H); let borde = []; for (let j = 0; j < W * H; j++) { if (d[j * 4 + 3] > 235) ok[j] = 1; } for (let j = W; j < W * H - W; j++) if (!ok[j] && en[j * 4 + 3] > 128) borde.push(j);
        for (let v = 0; v < z.ext && borde.length; v++) { const ya = [], resto = []; for (const j of borde) { let r = 0, g = 0, b = 0, c = 0; for (const q of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) { const k = j + q; if (ok[k]) { r += d[k * 4]; g += d[k * 4 + 1]; b += d[k * 4 + 2]; c++; } } if (c) ya.push([j, r / c, g / c, b / c]); else resto.push(j); } for (const [j, r, g, b] of ya) { ok[j] = 1; d[j * 4] = r; d[j * 4 + 1] = g; d[j * 4 + 2] = b; d[j * 4 + 3] = 255; } borde = resto; }
      }
      const c = lienzo(W, H), x = c.getContext('2d'); x.putImageData(o, 0, 0);
      if (z.linea) { x.lineWidth = 4.5; x.strokeStyle = '#1c0f0c'; x.lineCap = x.lineJoin = 'round'; x.beginPath(); z.linea.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }
      if (z.parpado) { // ojos cerrados, pintados con los colores de la cara
        x.clearRect(0, 0, W, H); x.lineCap = 'round'; for (const [cx, cy, rx, ry, g, l] of z.parpado) { x.save(); x.translate(cx, cy); x.rotate(g); x.fillStyle = '#a3969a'; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); x.strokeStyle = '#120d14'; x.lineWidth = l; x.beginPath(); x.ellipse(0, -ry * .1, rx * .98, ry * .95, 0, .12, Math.PI - .12); x.stroke(); x.restore(); } }
      if (z.hueco) { // detras de la cabeza: cuello
        x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); piezas.cabeza.p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill(); x.restore(); x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#2d211d'; x.beginPath(); x.ellipse(462, 318, 122, 100, 0, 0, 7); x.fill(); x.restore(); }
      const q = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) if (q[(y * W + a) * 4 + 3] > 8) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      x0 -= 2; y0 -= 2; x1 += 3; y1 += 3; const e = z.escala ?? 1; sale[n] = { c, x: x0, y: y0, w: x1 - x0, h: y1 - y0, e };
    }
    // Atlas por estantes
    const A = 2048; let X = 2, Y = 2, alto = 0; const l = Object.entries(sale).sort((a, b) => b[1].h * b[1].e - a[1].h * a[1].e); for (const [, z] of l) { const w = Math.ceil(z.w * z.e), h = Math.ceil(z.h * z.e); if (X + w + 4 > A) { X = 2; Y += alto + 4; alto = 0; } z.u = X; z.v = Y; X += w + 4; alto = Math.max(alto, h); } const T = lienzo(A, Y + alto + 2), t = T.getContext('2d'); t.imageSmoothingQuality = 'high';
    const datos = { ancho: A, alto: T.height, piezas: {} }; for (const [n, z] of l) { t.drawImage(z.c, z.x, z.y, z.w, z.h, z.u, z.v, z.w * z.e, z.h * z.e); const lleno = [], N = 26, q = z.c.getContext('2d').getImageData(z.x, z.y, z.w, z.h).data, nx = Math.ceil(z.w / N), ny = Math.ceil(z.h / N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let y = Math.floor(j * z.h / ny); y < (j + 1) * z.h / ny && !s; y++) for (let a = Math.floor(i * z.w / nx); a < (i + 1) * z.w / nx; a++) if (q[(y * z.w + a) * 4 + 3] > 4) { s = 1; break; } lleno.push(s); } datos.piezas[n] = { x: z.x, y: z.y, w: z.w, h: z.h, u: z.u, v: z.v, e: z.e, nx, ny, lleno: lleno.join('') }; }
    return { datos, webp: T.toDataURL('image/webp', .9) };
  }, [fotos, piezas]);
  fs.writeFileSync(P.join(__dirname, nombre + '-piezas.webp'), Buffer.from(r.webp.split(',')[1], 'base64')); fs.writeFileSync(P.join(__dirname, nombre + '-piezas.js'), `// Lo escribe recortar-${nombre}.cjs\n` + 'export default ' + JSON.stringify(r.datos) + ';\n'); console.log(r.datos.ancho, r.datos.alto, Math.round(r.webp.length * .75 / 1024) + ' KB'); await b.close();
}
module.exports = recortar; if (require.main === module) recortar('gorila', F, piezas);
