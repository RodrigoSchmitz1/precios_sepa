// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pedirFigurita, type Figurita } from "../../utils/figurita";
import Changuito, { ESPERA_DE_FOTO_MS, type CosaDelCarro } from "./Changuito";

/* El changuito dibujado (openspec mi-compra-con-buscar). */

vi.mock("../../utils/figurita", () => ({ pedirFigurita: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const YERBA: CosaDelCarro = { id: "1", nombre: "Yerba 1 kg", envase: 1000 };
const LECHE: CosaDelCarro = { id: "2", nombre: "Leche 1 L", envase: 1000 };

let contenedor: HTMLDivElement;
let raiz: Root;
let figuritas: Record<string, Figurita>;
let cuadros = 0;

const reducir = (si: boolean) => {
  window.matchMedia = ((q: string) => ({ matches: si && q.includes("reduce") })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  const pedir = window.requestAnimationFrame;
  cuadros = 0;
  window.requestAnimationFrame = (f) => pedir((t) => ((cuadros += 1), f(t)));
  reducir(false);
  figuritas = {};
  vi.mocked(pedirFigurita).mockImplementation((id, ver) => {
    if (figuritas[id]) ver(figuritas[id]);
    return () => {};
  });
  // jsdom no decodifica imagenes.
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
});

const mostrar = (cosas: CosaDelCarro[]) => act(async () => raiz.render(<Changuito cosas={cosas} />));
const pasar = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
const adentro = () => [...contenedor.querySelectorAll<HTMLElement>(".cosa")];

describe("el changuito", () => {
  it("sin foto cae un paquete liso con su nombre", async () => {
    figuritas["1"] = "sin-foto";
    await mostrar([YERBA]);
    await pasar(100);
    expect(adentro()[0].className).toBe("cosa paquete");
    expect(adentro()[0].textContent).toBe("Yerba 1 kg");
  });

  it("si la foto tarda, cae el paquete mientras tanto", async () => {
    await mostrar([YERBA]);
    await pasar(ESPERA_DE_FOTO_MS + 100);
    expect(adentro()[0].className).toBe("cosa paquete");
  });

  it("con recorte dudoso va la foto entera sobre una tarjeta", async () => {
    figuritas["1"] = { src: "blob:entera", recortada: false };
    await mostrar([YERBA]);
    await pasar(100);
    expect(adentro()[0].className).toBe("cosa entera");
    expect(adentro()[0].querySelector("img")!.getAttribute("src")).toBe("blob:entera");
  });

  it("lo que suma o saca otro del hogar entra y sale sin rehacer lo demás", async () => {
    figuritas = { "1": "sin-foto", "2": "sin-foto" };
    await mostrar([YERBA]);
    await pasar(100);
    const yerba = adentro()[0];
    await mostrar([YERBA, LECHE]);
    await pasar(100);
    expect(adentro()).toHaveLength(2);
    expect(adentro()[0]).toBe(yerba);
    await mostrar([LECHE]);
    expect(adentro().map((e) => e.dataset.id)).toEqual(["2"]);
  });

  it("con otra pantalla encima no arma ni anima nada, y lo nuevo cae al volver", async () => {
    figuritas = { "1": "sin-foto", "2": "sin-foto" };
    const ver = (cosas: CosaDelCarro[], tapado: boolean) => act(async () => raiz.render(<Changuito cosas={cosas} tapado={tapado} />));
    await ver([YERBA], false);
    await pasar(4000);
    const hasta = cuadros;
    await ver([YERBA, LECHE], true);
    await pasar(500);
    expect(adentro()).toHaveLength(1);
    expect(cuadros).toBe(hasta);
    await ver([YERBA, LECHE], false);
    await pasar(500);
    expect(adentro()).toHaveLength(2);
    expect(cuadros).toBeGreaterThan(hasta);
  });

  it("es un adorno: oculto para un lector de pantalla", async () => {
    await mostrar([]);
    expect(contenedor.querySelector(".carro-caja")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("deja de dibujar cuando todo queda quieto", async () => {
    figuritas["1"] = "sin-foto";
    await mostrar([YERBA]);
    await pasar(4000);
    const hasta = cuadros;
    expect(hasta).toBeGreaterThan(10);
    await pasar(2000);
    expect(cuadros).toBe(hasta);
  });

  it("no dibuja en segundo plano y sigue al volver", async () => {
    figuritas["1"] = "sin-foto";
    const oculto = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    await mostrar([YERBA]);
    await pasar(500);
    // Solo el turno en que entra, ningun cuadro de caida.
    expect(cuadros).toBe(1);
    oculto.mockReturnValue(false);
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    await pasar(500);
    expect(cuadros).toBeGreaterThan(10);
    oculto.mockRestore();
  });

  it("fuera de la vista se apaga", async () => {
    let ver: (v: boolean) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(f: (e: { isIntersecting: boolean }[]) => void) {
          ver = (v) => f([{ isIntersecting: v }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    figuritas["1"] = "sin-foto";
    await mostrar([YERBA]);
    await pasar(100);
    act(() => ver(false));
    const hasta = cuadros;
    await pasar(1000);
    expect(cuadros).toBe(hasta);
    vi.unstubAllGlobals();
  });

  it("con «Reducir movimiento» aparece ya acomodado, sin recorrido", async () => {
    reducir(true);
    figuritas["1"] = "sin-foto";
    await mostrar([YERBA]);
    await pasar(100);
    expect(cuadros).toBe(1);
    const lugar = adentro()[0].style.transform;
    expect(lugar).toContain("translate3d");
    await pasar(1000);
    expect(adentro()[0].style.transform).toBe(lugar);
  });
});
