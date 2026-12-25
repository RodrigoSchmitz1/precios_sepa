// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearPared, personaEnToque } from "./motorDeLaPared";

const quieta = [0, 0.06] as const;
const tocar = (x: number, y: number, curva = true) => personaEnToque(x, y, 390, 366, quieta, curva);

describe("tocar la pared", () => {
  it("al centro hay alguien arriba y alguien abajo, de filas distintas", () => {
    expect(tocar(195 + 40, 120)).toBeGreaterThanOrEqual(0);
    expect(tocar(195 + 40, 120)!).toBeLessThan(8);
    expect(tocar(195 + 40, 250)!).toBeGreaterThanOrEqual(8);
  });
  it("en el hueco entre filas no hay nadie", () => {
    expect(tocar(195 + 40, 183)).toBeNull();
  });
  it("arriba del todo y afuera del lienzo no hay nadie", () => {
    expect(tocar(195, 2)).toBeNull();
    expect(tocar(-5, 100)).toBeNull();
    expect(tocar(195, 400)).toBeNull();
  });
  it("en el borde las filas se estiran: se toca donde al centro no habia nada", () => {
    const y = 20;
    expect(tocar(235, y)).toBeNull();
    expect(Array.from({ length: 30 }, (_, i) => tocar(389 - i, y)).some((p) => p !== null)).toBe(true);
  });
  it("plana, las mismas filas", () => {
    expect(tocar(40, 100, false)!).toBeLessThan(8);
    expect(tocar(40, 250, false)!).toBeGreaterThanOrEqual(8);
  });
});

describe("la pared solo dibuja cuando se ve", () => {
  let cuadros: FrameRequestCallback[] = [];
  const dibujo = vi.fn();
  const contexto = {
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, roundRect() {}, clip() {}, stroke() {}, fillRect() {}, fillText() {},
    clearRect() {}, drawImage: dibujo, createLinearGradient: () => ({ addColorStop() {} }),
  };

  beforeEach(() => {
    cuadros = [];
    dibujo.mockClear();
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => cuadros.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => (cuadros = []));
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        set src(_: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    // Sin WebGL: solo hay 2D.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((tipo: string) => (tipo === "2d" ? contexto : null)) as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const pintada = vi.fn();
  const tarjeta = async (i: number) => () => pintada(i);

  async function armar() {
    const lienzo = document.createElement("canvas");
    Object.defineProperties(lienzo, { clientWidth: { value: 390 }, clientHeight: { value: 366 } });
    const pared = crearPared(lienzo, 16, tarjeta);
    await new Promise((r) => setTimeout(r));
    return pared;
  }
  const correr = () => {
    const pendientes = cuadros;
    cuadros = [];
    pendientes.forEach((f) => f(performance.now() + 16));
  };

  it("sin WebGL se ve plana: pinta las dos filas", async () => {
    await armar();
    expect(dibujo.mock.calls.filter((c) => c.length === 9)).toHaveLength(4);
  });

  it("cuando llega una foto se rehace solo esa tarjeta", async () => {
    const pared = await armar();
    expect(pintada).toHaveBeenCalledTimes(16);
    pintada.mockClear();
    pared.repintar(3);
    await new Promise((r) => setTimeout(r));
    expect(pintada.mock.calls).toEqual([[3]]);
  });

  it("frenada (o fuera de vista, o tapada) no dibuja ningun cuadro", async () => {
    const pared = await armar();
    pared.andar(true);
    correr();
    pared.andar(false);
    dibujo.mockClear();
    correr();
    correr();
    expect(dibujo).not.toHaveBeenCalled();
    expect(cuadros).toHaveLength(0);
    pared.andar(true);
    correr();
    expect(dibujo).toHaveBeenCalled();
    pared.destruir();
    expect(cuadros).toHaveLength(0);
  });
});
