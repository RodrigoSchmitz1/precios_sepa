/*
  Recorta las poses de Gemini (fondo verde) y arma, por personaje, un atlas y sus
  medidas para marioneta.js.

    node docs/maquetas/fitness-estilo/recortar-poses.cjs <carpeta de las fotos>

  `escala`: unidades de la marioneta por pixel de la foto. Gemini no dibuja
  siempre al mismo tamaño; se ajusta a ojo para que la cabeza no cambie.
*/
const fs = require("fs")
const path = require("path")
const raiz = path.resolve(__dirname, "../../..")
const { chromium } = require(path.join(raiz, "frontend/node_modules/playwright"))

const F = (n) => `Gemini_Generated_Image_${n}.jpeg`
const PERSONAJES = {
  gorila: {
    impulso: { foto: F("2211fb07dc5f75ce"), escala: 0.88 },
    bolita: { foto: F("2211fb07dc5f75ce (1)"), escala: 0.86 },
    estirado: { foto: F("2211fb07dc5f75ce (2)"), escala: 1.08 },
  },
  coneja: {
    impulso: { foto: F("2211fb07dc5f75ce (3)"), escala: 0.95 },
    // Miraba a la izquierda: se espeja para que el giro sea hacia atras.
    bolita: { foto: F("c4d4bdc85460c975 (3)"), escala: 0.88, espejar: true },
  },
}
/** Pixeles del atlas por unidad de la marioneta. */
const DETALLE = 0.75

async function main() {
  const carpeta = process.argv[2]
  if (!carpeta) throw new Error("Falta la carpeta de las fotos")
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage()
  for (const [quien, poses] of Object.entries(PERSONAJES)) {
    const entradas = Object.entries(poses).map(([nombre, p]) => ({
      nombre,
      ...p,
      datos: "data:image/jpeg;base64," + fs.readFileSync(path.join(carpeta, p.foto)).toString("base64"),
    }))
    const { url, medidas } = await pagina.evaluate(recortar, { entradas, detalle: DETALLE })
    const destino = path.join(raiz, "frontend/src/components/fitness/marioneta", `${quien}-poses`)
    fs.writeFileSync(destino + ".webp", Buffer.from(url.split(",")[1], "base64"))
    fs.writeFileSync(destino + ".js", `// Lo escribe docs/maquetas/fitness-estilo/recortar-poses.cjs.\nexport default ${JSON.stringify(medidas)};\n`)
    console.log(quien, medidas.ancho, "x", medidas.alto, fs.statSync(destino + ".webp").size, "bytes")
  }
  await navegador.close()
}

/** Corre en el navegador. */
async function recortar({ entradas, detalle }) {
  const recortes = []
  for (const e of entradas) {
    const img = new Image()
    img.src = e.datos
    await img.decode()
    const W = img.width, H = img.height
    const c = new OffscreenCanvas(W, H), g = c.getContext("2d")
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, W, H), px = d.data
    for (let i = 0; i < px.length; i += 4) {
      const resto = Math.max(px[i], px[i + 2]), verde = px[i + 1] - resto
      const a = 1 - Math.min(1, Math.max(0, (verde - 30) / 90))
      px[i + 3] = Math.round(a * 255)
      if (verde > 0) px[i + 1] = resto
    }
    // Solo la mancha mas grande: afuera quedan la marca de Gemini y el ruido.
    const marca = new Int32Array(W * H), pila = new Int32Array(W * H)
    let mejor = 0, tope = 0, n = 0
    for (let s = 0; s < W * H; s++) {
      if (marca[s] || px[s * 4 + 3] < 128) continue
      let cuantos = 0, t = 0
      pila[t++] = s
      marca[s] = ++n
      while (t) {
        const k = pila[--t]
        cuantos++
        for (const v of [k - 1, k + 1, k - W, k + W]) {
          if (v >= 0 && v < W * H && !marca[v] && px[v * 4 + 3] >= 128) {
            marca[v] = n
            pila[t++] = v
          }
        }
      }
      if (cuantos > tope) { tope = cuantos; mejor = n }
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x
      // El borde suave queda si toca la mancha.
      const cerca = [k, k - 2, k + 2, k - 2 * W, k + 2 * W].some((v) => marca[v] === mejor)
      if (!cerca) px[k * 4 + 3] = 0
      else if (px[k * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    }
    g.putImageData(d, 0, 0)
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    recortes.push({ e, c, x0, y0, w, h, ancho: Math.round(w * e.escala), alto: Math.round(h * e.escala) })
  }
  const margen = 8
  const atlasW = recortes.reduce((s, r) => s + Math.round(r.ancho * detalle) + margen, margen)
  const atlasH = Math.max(...recortes.map((r) => Math.round(r.alto * detalle))) + margen * 2
  const atlas = new OffscreenCanvas(atlasW, atlasH), g = atlas.getContext("2d")
  g.imageSmoothingQuality = "high"
  const poses = {}
  let u = margen
  for (const r of recortes) {
    const w = Math.round(r.ancho * detalle), h = Math.round(r.alto * detalle)
    g.save()
    g.translate(u + (r.e.espejar ? w : 0), margen)
    g.scale(r.e.espejar ? -1 : 1, 1)
    g.drawImage(r.c, r.x0, r.y0, r.w, r.h, 0, 0, w, h)
    g.restore()
    poses[r.e.nombre] = { u, v: margen, uw: w, vh: h, w: r.ancho, h: r.alto }
    u += w + margen
  }
  const blob = await atlas.convertToBlob({ type: "image/webp", quality: 0.86 })
  const url = await new Promise((ok) => { const l = new FileReader(); l.onload = () => ok(l.result); l.readAsDataURL(blob) })
  return { url, medidas: { ancho: atlasW, alto: atlasH, poses } }
}

main()
