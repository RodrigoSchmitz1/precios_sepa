// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GESTOS, crearAyudante, gestosDe } from "./marioneta/marioneta.js";

/*
  Los movimientos de marioneta.js (openspec fitness-con-estilo-nuevo), con un
  WebGL de mentira: se mira que funcion de gesto corre en cada cuadro.
*/

// Responde a todo: cualquier llamada o propiedad devuelve lo mismo.
const nada: unknown = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nada),
  apply: () => nada,
  set: () => true,
});

let cuadros: FrameRequestCallback[] = [];
let ahora = 0;
const corridos: string[] = [];
const originales = Object.fromEntries(Object.entries(GESTOS).map(([id, g]) => [id, (g as unknown as { f: (...a: unknown[]) => void }).f]));

function avanzar(n: number) {
  for (let i = 0; i < n; i++) {
    ahora += 50;
    const cola = cuadros;
    cuadros = [];
    cola.forEach((c) => c(ahora));
  }
}

beforeEach(() => {
  cuadros = [];
  ahora = 0;
  corridos.length = 0;
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("requestAnimationFrame", (c: FrameRequestCallback) => cuadros.push(c));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("Image", class { src = ""; decode = () => Promise.resolve(); });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(nada as never);
  vi.spyOn(performance, "now").mockImplementation(() => ahora);
  for (const [id, g] of Object.entries(GESTOS)) {
    (g as unknown as { f: (...a: unknown[]) => void }).f = (...a) => {
      corridos.push(id);
      originales[id](...a);
    };
  }
});
afterEach(() => {
  for (const [id, g] of Object.entries(GESTOS)) (g as unknown as { f: unknown }).f = originales[id];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const crear = async (quien: "gorila" | "coneja") => {
  const caja = document.body.appendChild(document.createElement("div"));
  return (await crearAyudante(caja, { quien, sinAzar: true }))!;
};

describe.each(["gorila", "coneja"] as const)("los movimientos de %s", (quien) => {
  it("son los de su personaje y todos se dibujan", async () => {
    const g = await crear(quien);
    const ids = gestosDe(quien).map(([id]) => id);
    expect(ids).toHaveLength(quien === "coneja" ? 9 : 8);
    for (const id of ids) {
      corridos.length = 0;
      g.hacer(id);
      avanzar(200);
      expect(new Set(corridos)).toEqual(new Set([id]));
    }
    g.soltar();
  });

  it("para felicitar la coneja manda un corazón y el gorila hace un mortal", async () => {
    const g = await crear(quien);
    g.felicitar();
    avanzar(200);
    expect(new Set(corridos)).toEqual(new Set([quien === "coneja" ? "corazon" : "vuelta"]));
    g.soltar();
  });

  it("al azar no repite el último", async () => {
    const g = await crear(quien);
    vi.spyOn(Math, "random").mockReturnValue(0);
    let anterior = "";
    for (let i = 0; i < 6; i++) {
      corridos.length = 0;
      g.alAzar();
      avanzar(200);
      expect(corridos[0]).toBeDefined();
      expect(corridos[0]).not.toBe(anterior);
      anterior = corridos[0];
    }
    g.soltar();
  });

  it("levantar (lo que hace anotar) corta el movimiento", async () => {
    const g = await crear(quien);
    const [id] = gestosDe(quien)[0];
    g.hacer(id);
    avanzar(5);
    g.levantar(true);
    avanzar(20);
    corridos.length = 0;
    avanzar(10);
    expect(corridos).toEqual([]);
    expect(g.arriba()).toBe(true);
    g.soltar();
  });
});
