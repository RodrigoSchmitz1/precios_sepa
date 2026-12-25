/* Recorta los productos de la maqueta: node recortar-marcas.cjs <carpeta con las fotos> [captura]. Escribe marcas-fotos.js: [imagen, ancho, alto, color del envase].
   1) lo blanco conectado con el borde es fondo; 2) queda la pieza con mas colores (los carteles
   de "1 L" son lisos y se van); 3) borde blanco, sin sombra. */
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
      const mejor = piezas.reduce((x, y) => y.area * y.colores > x.area * x.colores ? y : x), quedan = new Set([mejor.n]);
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let k = 0; k < w * h; k++) { if (!quedan.has(de[k])) { a[k * 4 + 3] = 0; continue; } const X = k % w, Y = k / w | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      x.putImageData(d, 0, 0);
      // El color: el tono que mas pesa en el envase, contando mas lo saturado.
      const tonos = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
      for (let k = 0; k < w * h; k += 2) { if (!a[k * 4 + 3]) continue; const [r, g, v] = [a[k * 4], a[k * 4 + 1], a[k * 4 + 2]], mx = Math.max(r, g, v), mn = Math.min(r, g, v), sat = mx ? (mx - mn) / mx : 0; if (sat < .35 || mx < 60) continue;
        const D = mx - mn, H0 = mx === r ? ((g - v) / D + 6) % 6 : mx === g ? (v - r) / D + 2 : (r - g) / D + 4, t = tonos[Math.floor(H0 * 4) % 24], q = sat * sat; t[0] += q; t[1] += r * q; t[2] += g * q; t[3] += v * q; }
      const gana = tonos.reduce((m, t) => t[0] > m[0] ? t : m), color = gana[0] > 60 ? gana.slice(1).map(v => Math.round(v / gana[0])) : null;
      const W = x1 - x0 + 1, H = y1 - y0 + 1, e = 184 / Math.max(W, H), pw = W * e, ph = H * e, px = 7, py = 7, A = Math.ceil(pw + 14), L = Math.ceil(ph + 14);
      const s = lienzo(A, L), y = s.getContext('2d'); for (let t = 0; t < 48; t++) y.drawImage(c, x0, y0, W, H, px + Math.cos(t * .1309) * 4, py + Math.sin(t * .1309) * 4, pw, ph);
      y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, A, L);
      // Lo que queda encerrado dentro del borde es figurita: se tapa de blanco para que no se vea el fondo.
      const q = y.getImageData(0, 0, A, L), fuera = new Uint8Array(A * L); fuera[0] = 1; pila.push(0);
      while (pila.length) { const k = pila.pop(), X = k % A; for (const m of [X ? k - 1 : -1, X < A - 1 ? k + 1 : -1, k - A, k + A]) if (m >= 0 && m < A * L && !fuera[m] && q.data[m * 4 + 3] < 128) { fuera[m] = 1; pila.push(m); } }
      for (let k = 0; k < A * L; k++) if (!fuera[k]) q.data.fill(255, k * 4, k * 4 + 4); y.putImageData(q, 0, 0);
      const f = lienzo(A, L), z = f.getContext('2d'); z.drawImage(s, 0, 0); z.drawImage(c, x0, y0, W, H, px, py, pw, ph);
      sale[id] = [f.toDataURL('image/webp', .8), A, L, color];
    }
    return sale;
  }, D);
  fs.writeFileSync(path.join(__dirname, 'marcas-fotos.js'), 'const FOTOS=' + JSON.stringify(R));
  await p.setViewportSize({ width: 1300, height: 600 });
  await p.setContent('<body style="margin:0;background:#ff7a59">' + Object.entries(R).map(([i, r]) => `<img src="${r[0]}" width=78 style="background:rgb(${r[3]})" title="${i}">`).join('')); await p.waitForTimeout(300);
  if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true });
  await b.close();
})();
