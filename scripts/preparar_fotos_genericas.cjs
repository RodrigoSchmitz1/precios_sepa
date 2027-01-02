// Deja las fotos genericas en 160 y 480 px sobre blanco puro (openspec fotos-sin-fallas, 3.3).
// Recorta el margen blanco para que se vean del mismo tamaño que las de catalogo.
// Uso, desde la raiz: node scripts/preparar_fotos_genericas.cjs docs/maquetas/fotos-genericas
const fs = require("fs");
const path = require("path");
const raiz = path.resolve(__dirname, "..");
const { chromium } = require(path.join(raiz, "frontend/node_modules/playwright"));

const ORIGEN = path.resolve(process.argv[2] || "docs/maquetas/fotos-genericas");
const DESTINO = path.join(raiz, "api/datos/fotos_genericas");
const TAMANOS = [
  { lado: 160, tope: 10 * 1024 },
  { lado: 480, tope: 40 * 1024 },
];

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  const fallas = [];
  const fuentes = fs.readdirSync(ORIGEN).filter((f) => f.endsWith(".jpg"));
  for (const archivo of fuentes) {
    const clave = archivo.slice(0, -4);
    const datos = "data:image/jpeg;base64," + fs.readFileSync(path.join(ORIGEN, archivo)).toString("base64");
    const salidas = await pagina.evaluate(async ({ datos, tamanos }) => {
      const imagen = new Image();
      imagen.src = datos;
      await imagen.decode();
      const entera = new OffscreenCanvas(imagen.width, imagen.height).getContext("2d");
      entera.drawImage(imagen, 0, 0);
      const pixeles = entera.getImageData(0, 0, imagen.width, imagen.height);
      const p = pixeles.data;
      // Lo casi blanco pasa a blanco puro; el resto marca el recorte.
      let x0 = imagen.width, y0 = imagen.height, x1 = 0, y1 = 0;
      for (let y = 0; y < imagen.height; y++) {
        for (let x = 0; x < imagen.width; x++) {
          const i = (y * imagen.width + x) * 4;
          const oscuro = Math.min(p[i], p[i + 1], p[i + 2]);
          if (oscuro >= 250) p[i] = p[i + 1] = p[i + 2] = 255;
          // La sombra suave no agranda el recorte.
          if (oscuro < 235) {
            x0 = Math.min(x0, x); x1 = Math.max(x1, x);
            y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          }
        }
      }
      entera.putImageData(pixeles, 0, 0);
      const cuadro = Math.round(Math.max(x1 - x0, y1 - y0) * 1.1);
      const izquierda = Math.round((x0 + x1 - cuadro) / 2);
      const arriba = Math.round((y0 + y1 - cuadro) / 2);
      const salidas = [];
      for (const { lado, tope } of tamanos) {
        const lienzo = new OffscreenCanvas(lado, lado);
        const c = lienzo.getContext("2d");
        c.fillStyle = "#fff";
        c.fillRect(0, 0, lado, lado);
        c.imageSmoothingQuality = "high";
        const escala = lado / cuadro;
        c.drawImage(entera.canvas, -izquierda * escala, -arriba * escala, imagen.width * escala, imagen.height * escala);
        let calidad = 0.86, blob;
        do {
          blob = await lienzo.convertToBlob({ type: "image/webp", quality: calidad });
          calidad -= 0.08;
        } while (blob.size > tope && calidad > 0.4);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        salidas.push({ lado, bytes: Array.from(bytes), pasa: blob.size <= tope, esquina: c.getImageData(0, 0, 1, 1).data[0] });
      }
      return salidas;
    }, { datos, tamanos: TAMANOS });
    for (const s of salidas) {
      fs.writeFileSync(path.join(DESTINO, `${clave}-${s.lado}.webp`), Buffer.from(s.bytes));
      if (!s.pasa || s.esquina < 250) fallas.push(`${clave} ${s.lado}: ${s.bytes.length} bytes, esquina ${s.esquina}`);
    }
  }
  await navegador.close();
  console.log(`${fuentes.length} imagenes, fallas: ${fallas.length ? fallas.join("; ") : "ninguna"}`);
  process.exit(fallas.length ? 1 : 0);
})();
