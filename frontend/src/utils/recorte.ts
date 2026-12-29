/*
  El recorte del fondo de una foto de catalogo (openspec inicio-con-promos-destacadas),
  sobre los pixeles RGBA, sin canvas: lo blanco unido al borde es fondo, queda la
  pieza con mas colores (los carteles de "1 L" son lisos y se van) y despues se
  suma un borde blanco. Ante la duda no se recorta: la foto va entera sobre una
  tarjeta blanca. Los umbrales estan todos aca.
*/

/** Desde este valor en los tres canales, un pixel es "blanco de fondo". */
export const BLANCO = 238;
/** Cuanto de la foto tiene que ocupar lo que queda. */
export const AREA_MINIMA = 0.08;
export const AREA_MAXIMA = 0.85;
/** Una pieza quitada mas chica que esta parte de la foto es ruido del JPEG. */
export const RUIDO = 0.001;
/** Mas claro que esto es fondo de estudio; entre BLANCO y esto puede ser el envase. */
export const BLANCO_PURO = 253;
/** Cuanto casi blanco puede quedar encerrado por el producto antes de pensar que se le quito un pedazo. */
export const MORDIDA_MAXIMA = 0.005;
/** Una segunda pieza tambien queda si es de este tamaño y variedad de la mayor. */
const AREA_DE_COMPANERA = 0.3;
const COLORES_DE_COMPANERA = 0.7;

export type Recorte = { x: number; y: number; ancho: number; alto: number };
type Pieza = { n: number; area: number; colores: number; x0: number; y0: number; x1: number; y1: number };

/** Los vecinos de arriba, abajo y costados. */
function vecinos(k: number, ancho: number, total: number, ver: (m: number) => void) {
  const x = k % ancho;
  if (x > 0) ver(k - 1);
  if (x < ancho - 1) ver(k + 1);
  if (k >= ancho) ver(k - ancho);
  if (k < total - ancho) ver(k + ancho);
}

const esBlanco = (p: Uint8ClampedArray, k: number) => p[k * 4 + 3] < 128 || Math.min(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) > BLANCO;

/**
 * Cuantos pixeles casi blancos se tomaron por fondo y estan entre partes del
 * producto, a lo ancho y a lo alto: un envase blanco al que se le entro el fondo.
 */
function mordida(p: Uint8ClampedArray, ancho: number, caja: Pieza, queda: (k: number) => boolean): number {
  const { x0, y0, x1, y1 } = caja;
  const arriba = new Int32Array(x1 - x0 + 1).fill(-1);
  const abajo = new Int32Array(x1 - x0 + 1).fill(-1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!queda(y * ancho + x)) continue;
      if (arriba[x - x0] < 0) arriba[x - x0] = y;
      abajo[x - x0] = y;
    }
  }
  let cuantos = 0;
  for (let y = y0; y <= y1; y++) {
    let izquierda = x0;
    let derecha = x1;
    while (izquierda <= x1 && !queda(y * ancho + izquierda)) izquierda++;
    while (derecha >= x0 && !queda(y * ancho + derecha)) derecha--;
    for (let x = izquierda + 1; x < derecha; x++) {
      const k = y * ancho + x;
      if (queda(k) || arriba[x - x0] < 0 || y < arriba[x - x0] || y > abajo[x - x0]) continue;
      if (Math.min(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) < BLANCO_PURO) cuantos++;
    }
  }
  return cuantos;
}

/**
 * Deja transparente lo que no es el producto (modifica los pixeles) y dice en que
 * recuadro quedo. null: el recorte no es confiable y los pixeles no se tocan.
 * soloLaMayor: queda la pieza principal aunque algo se meta en su recuadro, como
 * en las tarjetas de Comunidad (los carteles del costado se van).
 */
export function recortar(pixeles: Uint8ClampedArray, ancho: number, alto: number, soloLaMayor = false): Recorte | null {
  const total = ancho * alto;
  if (total === 0) return null;
  const esquinas = [0, ancho - 1, total - ancho, total - 1];
  if (!soloLaMayor && !esquinas.every((k) => esBlanco(pixeles, k))) return null;

  // 1. El fondo: lo blanco unido al borde.
  const fondo = new Uint8Array(total);
  const pila: number[] = [];
  const marcar = (m: number) => {
    if (!fondo[m] && esBlanco(pixeles, m)) {
      fondo[m] = 1;
      pila.push(m);
    }
  };
  for (let x = 0; x < ancho; x++) {
    marcar(x);
    marcar(total - ancho + x);
  }
  for (let y = 0; y < alto; y++) {
    marcar(y * ancho);
    marcar(y * ancho + ancho - 1);
  }
  while (pila.length) vecinos(pila.pop()!, ancho, total, marcar);

  // 2. Las piezas que no son fondo.
  const de = new Int32Array(total);
  const piezas: Pieza[] = [];
  for (let s = 0; s < total; s++) {
    if (fondo[s] || de[s]) continue;
    const pieza: Pieza = { n: piezas.length + 1, area: 0, colores: 0, x0: ancho, y0: alto, x1: 0, y1: 0 };
    const cuenta = new Map<number, number>();
    de[s] = pieza.n;
    pila.push(s);
    while (pila.length) {
      const k = pila.pop()!;
      const x = k % ancho;
      const y = (k - x) / ancho;
      pieza.area++;
      if (x < pieza.x0) pieza.x0 = x;
      if (x > pieza.x1) pieza.x1 = x;
      if (y < pieza.y0) pieza.y0 = y;
      if (y > pieza.y1) pieza.y1 = y;
      const color = ((pixeles[k * 4] >> 5) << 6) | ((pixeles[k * 4 + 1] >> 5) << 3) | (pixeles[k * 4 + 2] >> 5);
      cuenta.set(color, (cuenta.get(color) ?? 0) + 1);
      vecinos(k, ancho, total, (m) => {
        if (!fondo[m] && !de[m]) {
          de[m] = pieza.n;
          pila.push(m);
        }
      });
    }
    for (const veces of cuenta.values()) if (veces > pieza.area * 0.004) pieza.colores++;
    piezas.push(pieza);
  }
  if (piezas.length === 0) return null;

  // 3. Queda la pieza con mas colores, y las que se le parecen.
  const mejor = piezas.reduce((a, b) => (b.area * b.colores > a.area * a.colores ? b : a));
  const quedan = piezas.filter((p) => p === mejor || (!soloLaMayor && p.area > mejor.area * AREA_DE_COMPANERA && p.colores > mejor.colores * COLORES_DE_COMPANERA));
  const area = quedan.reduce((s, p) => s + p.area, 0);
  if (area < total * AREA_MINIMA || (!soloLaMayor && area > total * AREA_MAXIMA)) return null;
  const x0 = Math.min(...quedan.map((p) => p.x0));
  const y0 = Math.min(...quedan.map((p) => p.y0));
  const x1 = Math.max(...quedan.map((p) => p.x1));
  const y1 = Math.max(...quedan.map((p) => p.y1));
  // Algo quitado que se mete en el recuadro puede ser un pedazo del producto, o un cartel que lo tapa.
  const seMete = piezas.some((p) => !quedan.includes(p) && p.area > total * RUIDO && p.x0 <= x1 && p.x1 >= x0 && p.y0 <= y1 && p.y1 >= y0);
  if (seMete && !soloLaMayor) return null;
  // Sin las otras guardas, al menos el medio de la foto: si no, quedo un cartel del costado.
  if (soloLaMayor && !(x0 <= ancho / 2 && x1 >= ancho / 2)) return null;

  const sirve = new Set(quedan.map((p) => p.n));
  if (!soloLaMayor && mordida(pixeles, ancho, { ...mejor, x0, y0, x1, y1 }, (k) => sirve.has(de[k])) > area * MORDIDA_MAXIMA) return null;
  for (let k = 0; k < total; k++) if (!sirve.has(de[k])) pixeles[k * 4 + 3] = 0;
  return { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 };
}

/**
 * El borde blanco de la figurita alrededor de lo recortado; lo que queda encerrado
 * adentro del borde tambien se tapa de blanco, para que no se vea el fondo.
 * Modifica los pixeles.
 */
export function agregarBorde(pixeles: Uint8ClampedArray, ancho: number, alto: number, grosor: number): void {
  const total = ancho * alto;
  // Distancia a lo opaco, en dos pasadas (chaflan 1 / 1,41).
  const lejos = new Float32Array(total);
  for (let k = 0; k < total; k++) lejos[k] = pixeles[k * 4 + 3] >= 128 ? 0 : 1e9;
  const pasada = (desde: number, paso: number, previos: [number, number, number][]) => {
    for (let k = desde; k >= 0 && k < total; k += paso) {
      const x = k % ancho;
      const y = (k - x) / ancho;
      for (const [dx, dy, costo] of previos) {
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || px >= ancho || py < 0 || py >= alto) continue;
        const d = lejos[py * ancho + px] + costo;
        if (d < lejos[k]) lejos[k] = d;
      }
    }
  };
  pasada(0, 1, [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]);
  pasada(total - 1, -1, [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]);

  const fuera = new Uint8Array(total);
  const pila: number[] = [];
  const salir = (m: number) => {
    if (!fuera[m] && lejos[m] > grosor) {
      fuera[m] = 1;
      pila.push(m);
    }
  };
  for (let x = 0; x < ancho; x++) {
    salir(x);
    salir(total - ancho + x);
  }
  for (let y = 0; y < alto; y++) {
    salir(y * ancho);
    salir(y * ancho + ancho - 1);
  }
  while (pila.length) vecinos(pila.pop()!, ancho, total, salir);

  for (let k = 0; k < total; k++) {
    if (fuera[k]) continue;
    // Encima de blanco: lo semitransparente del borde queda opaco.
    const a = pixeles[k * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) pixeles[k * 4 + c] = pixeles[k * 4 + c] * a + 255 * (1 - a);
    pixeles[k * 4 + 3] = 255;
  }
}
