/*
  La pared de elegidos: dos filas de gente en una sola imagen que pasan en
  sentidos contrarios. Con WebGL se curva, se estira y se borronea a los
  costados; sin WebGL se ve plana. Va aparte de React: recibe el lienzo y la
  lista, y devuelve andar, pintar, tocar y destruir.
*/
import { colorDe, figuraSvg } from "./figura";
import { DEGRADADOS, TONOS } from "./trazos";

export type EnLaPared = { id: number; nombre: string };

export const POR_FILA = 8;
/** Ancho de cada persona en la pantalla, en px. */
const ANCHO = 122;
const FLARE = 0.34;
const MEDIO = 0.4;
const ALTO_FILA = 0.78;
/* La imagen: 8 columnas de 256 px y 2 filas de 512 px. */
const COLUMNA = 256;
const FILA = 512;
const MARGEN_X = 10;
const MARGEN_Y = 12;
const TARJETA_W = 236;
const TARJETA_H = 488;

const borde = (a: number) => Math.max(0, a - MEDIO) / (1 - MEDIO);
const corre = (a: number) => a + borde(a) ** 2 * 0.22;
const abre = (a: number) => {
  const q = borde(a);
  return 1 + FLARE * q * q * (3 - 2 * q);
};
const modulo1 = (x: number) => ((x % 1) + 1) % 1;

/**
 * Que persona hay en (x, y) del lienzo, con la misma cuenta que la dibuja; null
 * en los huecos y afuera. `corrimiento` es cuanto avanzo cada fila, en vueltas.
 */
export function personaEnToque(
  x: number,
  y: number,
  ancho: number,
  alto: number,
  corrimiento: readonly [number, number],
  curva = true,
): number | null {
  if (x < 0 || y < 0 || x > ancho || y > alto) return null;
  let fila: number;
  let dentro: number; // 0..1 de arriba a abajo en su fila
  let u: number; // en vueltas
  if (curva) {
    const d = (x / ancho) * 2 - 1;
    const a = Math.abs(d);
    const v = ((y / alto) * 2 - 1) / (ALTO_FILA * abre(a));
    if (Math.abs(v) > 1) return null;
    fila = v >= 0 ? 1 : 0;
    dentro = (v * 0.5 + 0.5) * 2 - fila;
    u = (corre(a) * Math.sign(d) * (ancho / 2)) / (POR_FILA * ANCHO) + corrimiento[fila];
  } else {
    const v = (y / alto - 0.11) / 0.39;
    if (v < 0 || v >= 2) return null;
    fila = Math.floor(v);
    dentro = v - fila;
    u = x / (POR_FILA * ANCHO) + modulo1(corrimiento[fila]);
  }
  const enColumna = modulo1(u) * POR_FILA;
  const columna = Math.floor(enColumna);
  const px = (enColumna - columna) * COLUMNA;
  const py = dentro * FILA;
  if (px < MARGEN_X || px > MARGEN_X + TARJETA_W || py < MARGEN_Y || py > MARGEN_Y + TARJETA_H) return null;
  return fila * POR_FILA + columna;
}

const VERTICES = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y);gl_Position=vec4(p,0,1);}";
// Al medio la gente se lee; hacia el borde crece, se junta y se corre el color.
const PIXELES = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 u;
vec4 l(float x,float y,float f){return abs(y)>1.?vec4(0.):texture2D(t,vec2(x,(clamp((y*.5+.5)*2.-f,.004,.996)+f)*.5));}
void main(){float a=abs(v.x),s=sign(v.x),q=max(0.,a-${MEDIO})/${(1 - MEDIO).toFixed(2)},e=q*q*(3.-2.*q),y=v.y/(u.w*(1.+${FLARE}*e)),f=step(0.,y),x=(a+q*q*.22)*s*u.z+mix(u.x,u.y,f),b=.055*e*s;
vec4 c=vec4(0.);for(int i=0;i<12;i++){float o=float(i)/11.*b;vec4 m=l(x-o,y,f);c+=vec4(l(x-o-b*.14,y,f).r,m.g,l(x-o+b*.14,y,f).b,m.a);}gl_FragColor=c/12.*(1.-.75*smoothstep(.93,1.,a));}`;

function cargarImagen(svg: string): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const imagen = new Image();
    imagen.onload = () => ok(imagen);
    imagen.onerror = mal;
    imagen.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

/** La imagen con las 16 personas. `aplaste` compensa que despues se dibuja mas baja. */
async function armarImagen(lienzo: HTMLCanvasElement, gente: readonly EnLaPared[]): Promise<HTMLCanvasElement> {
  const atlas = document.createElement("canvas");
  atlas.width = POR_FILA * COLUMNA;
  atlas.height = 2 * FILA;
  try {
    await document.fonts?.load("800 40px Manrope");
  } catch {
    // Con la letra del sistema.
  }
  const x = atlas.getContext("2d")!;
  const aplaste = FILA / ((lienzo.clientHeight || 366) * 0.39) / (atlas.width / POR_FILA / ANCHO);
  const alto = TARJETA_H / aplaste;
  const altoVista = (alto / TARJETA_W) * 100;
  const zoom = Math.min(1.1, (altoVista - 4) / 114);
  const imagenes = await Promise.all(
    gente.map((g) =>
      cargarImagen(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${TARJETA_W}" height="${alto}" viewBox="0 0 100 ${altoVista}"><defs>${DEGRADADOS}</defs><rect width="100" height="${altoVista}" fill="url(#com-f${colorDe(g.id)})"/><g transform="translate(${50 - 50 * zoom} ${altoVista - 114 * zoom}) scale(${zoom})">${figuraSvg(g.id)}</g></svg>`,
      ),
    ),
  );
  imagenes.forEach((imagen, i) => {
    const color = TONOS[colorDe(gente[i].id)][5];
    x.save();
    x.translate((i % POR_FILA) * COLUMNA + MARGEN_X, Math.floor(i / POR_FILA) * FILA + MARGEN_Y);
    x.scale(1, aplaste);
    x.beginPath();
    x.roundRect?.(0, 0, TARJETA_W, alto, 36);
    x.clip();
    x.drawImage(imagen, 0, 0, TARJETA_W, alto);
    const sombra = x.createLinearGradient(0, alto - 96, 0, alto);
    sombra.addColorStop(0, `${color}00`);
    sombra.addColorStop(0.62, `${color}e6`);
    sombra.addColorStop(1, color);
    x.fillStyle = sombra;
    x.fillRect(0, alto - 96, TARJETA_W, 96);
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.font = "800 37px Manrope,sans-serif";
    x.fillText(gente[i].nombre, TARJETA_W / 2, alto - 16, TARJETA_W - 16);
    x.strokeStyle = "rgb(255 255 255/.55)";
    x.lineWidth = 4;
    x.beginPath();
    x.roundRect?.(1, 1, TARJETA_W - 2, alto - 2, 35);
    x.stroke();
    x.restore();
  });
  return atlas;
}

type Dibujante = (corrimiento: readonly [number, number]) => void;

function conWebGl(gl: WebGLRenderingContext, lienzo: HTMLCanvasElement, atlas: HTMLCanvasElement): Dibujante | null {
  const programa = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, PIXELES]] as const) {
    const sombreador = gl.createShader(tipo)!;
    gl.shaderSource(sombreador, fuente);
    gl.compileShader(sombreador);
    gl.attachShader(programa, sombreador);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = gl.getUniformLocation(programa, "u");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return (corrimiento) => {
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform4f(u, corrimiento[0], corrimiento[1], lienzo.clientWidth / 2 / (POR_FILA * ANCHO), ALTO_FILA);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

function plana(d: CanvasRenderingContext2D, lienzo: HTMLCanvasElement, atlas: HTMLCanvasElement): Dibujante {
  return (corrimiento) => {
    d.clearRect(0, 0, lienzo.width, lienzo.height);
    const total = POR_FILA * ANCHO * (lienzo.width / lienzo.clientWidth);
    const alto = lienzo.height * 0.39;
    for (const fila of [0, 1]) {
      const desde = -modulo1(corrimiento[fila]) * total;
      for (let k = 0; k < 2; k++) d.drawImage(atlas, 0, fila * FILA, atlas.width, FILA, desde + k * total, lienzo.height * 0.11 + fila * alto, total, alto);
    }
  };
}

export type Pared = {
  /** Con false no se dibuja ningun cuadro hasta que se vuelva a pedir. */
  andar: (si: boolean) => void;
  pintar: () => void;
  /** La posicion en la lista de la persona tocada, o null. Coordenadas de la ventana. */
  tocar: (clientX: number, clientY: number) => number | null;
  destruir: () => void;
};

export function crearPared(lienzo: HTMLCanvasElement, gente: readonly EnLaPared[]): Pared {
  const corrimiento: [number, number] = [0, 0.06];
  let dibujar: Dibujante | null = null;
  let curva = true;
  let cuadro = 0;
  let antes = 0;
  let andando = false;
  let viva = true;
  let atlas: HTMLCanvasElement | null = null;
  const gl = lienzo.getContext("webgl", { antialias: false, premultipliedAlpha: true });

  const medir = () => {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(lienzo.clientWidth * r);
    const h = Math.floor(lienzo.clientHeight * r);
    if (lienzo.width !== w || lienzo.height !== h) {
      lienzo.width = w;
      lienzo.height = h;
    }
  };
  const pintar = () => {
    if (!dibujar) return;
    medir();
    dibujar(corrimiento);
  };
  const bucle = (ahora: number) => {
    const paso = Math.min(ahora - antes, 50) / 1000;
    antes = ahora;
    corrimiento[0] += 0.021 * paso;
    corrimiento[1] -= 0.017 * paso;
    pintar();
    cuadro = andando ? requestAnimationFrame(bucle) : 0;
  };
  const andar = (si: boolean) => {
    andando = si;
    if (!si) {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    } else if (!cuadro && dibujar) {
      antes = performance.now();
      cuadro = requestAnimationFrame(bucle);
    }
  };
  const armar = () => {
    if (!atlas) return;
    if (gl) dibujar = conWebGl(gl, lienzo, atlas);
    else {
      const d = lienzo.getContext("2d");
      curva = false;
      dibujar = d ? plana(d, lienzo, atlas) : null;
    }
    pintar();
    andar(andando);
  };
  // Android puede soltar el contexto para ahorrar memoria: se rehace cuando vuelve.
  const perdido = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    dibujar = null;
  };
  lienzo.addEventListener("webglcontextlost", perdido);
  lienzo.addEventListener("webglcontextrestored", armar);
  void armarImagen(lienzo, gente)
    .then((a) => {
      if (!viva) return;
      atlas = a;
      armar();
    })
    .catch(() => {
      // Sin imagen no hay pared; la lista para teclado y lectores sigue estando.
    });

  return {
    andar,
    pintar,
    tocar: (clientX, clientY) => {
      const r = lienzo.getBoundingClientRect();
      return personaEnToque(clientX - r.left, clientY - r.top, r.width, r.height, corrimiento, curva);
    },
    destruir: () => {
      viva = false;
      andar(false);
      lienzo.removeEventListener("webglcontextlost", perdido);
      lienzo.removeEventListener("webglcontextrestored", armar);
    },
  };
}
