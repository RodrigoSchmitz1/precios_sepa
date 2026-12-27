/* Recorta los productos de la maqueta del detalle: node recortar.cjs <carpeta con las fotos> [hoja.png].
   Es el recorte de inicio-estilo/figuritas.cjs, sin el borde blanco y ajustado a la pieza. */
const { chromium } = require('../../../frontend/node_modules/@playwright/test'), fs = require('fs'), path = require('path');
(async () => {
  const dir = process.argv[2], b = await chromium.launch(), p = await b.newPage();
  const D = fs.readdirSync(dir).map(f => [path.parse(f).name, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64')]);
  const R = await p.evaluate(async D => {
    const sale = {};
    for (const [id, src] of D) {
      const im = new Image(); im.src = src; await im.decode();
      const M = 4, w = im.naturalWidth + 2 * M, h = im.naturalHeight + 2 * M, lienzo = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; };
      const c = lienzo(w, h), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, M, M);
      const d = x.getImageData(0, 0, w, h), a = d.data, fondo = new Uint8Array(w * h), pila = [0]; fondo[0] = 1;
      const vecinos = (k, f) => { const X = k % w; if (X) f(k - 1); if (X < w - 1) f(k + 1); if (k >= w) f(k - w); if (k < w * (h - 1)) f(k + w); };
      while (pila.length) vecinos(pila.pop(), m => { if (!fondo[m] && Math.min(a[m * 4], a[m * 4 + 1], a[m * 4 + 2]) > 238) { fondo[m] = 1; pila.push(m); } });
      const de = new Int16Array(w * h), piezas = [];
      for (let s = 0; s < w * h; s++) { if (fondo[s] || de[s]) continue; const n = piezas.length + 1, col = new Map(); let area = 0; de[s] = n; pila.push(s);
        while (pila.length) { const k = pila.pop(); area++; const q = (a[k * 4] >> 5) << 6 | (a[k * 4 + 1] >> 5) << 3 | a[k * 4 + 2] >> 5; col.set(q, (col.get(q) || 0) + 1); vecinos(k, m => { if (!fondo[m] && !de[m]) { de[m] = n; pila.push(m); } }); }
        piezas.push({ n, area, colores: [...col.values()].filter(v => v > area * .004).length }); }
      const mejor = piezas.reduce((x, y) => y.area * y.colores > x.area * x.colores ? y : x), quedan = new Set(piezas.filter(q => q === mejor || (q.area > mejor.area * .3 && q.colores > mejor.colores * .7)).map(q => q.n));
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let k = 0; k < w * h; k++) { if (!quedan.has(de[k])) { a[k * 4 + 3] = 0; continue; } const X = k % w, Y = k / w | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      x.putImageData(d, 0, 0);
      const W = x1 - x0 + 1, H = y1 - y0 + 1, parte = piezas.filter(q => quedan.has(q.n)).reduce((n, q) => n + q.area, 0) / (w * h);
      // Ajustado al borde, sin marco: el producto se apoya en el estante. Si el recorte no es confiable, va la foto entera.
      const mal = parte < .06 || parte > .9 || W < 30, e = Math.min(1, 460 / (mal ? h : H), 420 / (mal ? w : W)), s = lienzo((mal ? w : W) * e | 0, (mal ? h : H) * e | 0), z = s.getContext('2d'); z.imageSmoothingQuality = 'high';
      mal ? z.drawImage(im, 0, 0, s.width, s.height) : z.drawImage(c, x0, y0, W, H, 0, 0, s.width, s.height);
      sale[id] = [s.toDataURL('image/webp', .84), mal];
    }
    return sale;
  }, D);
  fs.writeFileSync(path.join(__dirname, 'producto-fotos.js'), 'const FOTOS=' + JSON.stringify(Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v[0]]))));
  console.log('enteras', Object.entries(R).filter(([, v]) => v[1]).map(([k]) => k));
  await p.setViewportSize({ width: 1300, height: 600 });
  await p.setContent('<body style="margin:0;background:#f1eef9;font:9px Arial">' + Object.entries(R).map(([i, r]) => `<div style="display:inline-block;width:98px"><img src="${r[0]}" style="max-height:100px;max-width:94px"><br>${i}</div>`).join('')); await p.waitForTimeout(300);
  if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true });
  await b.close();
})();
