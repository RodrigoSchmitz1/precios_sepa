// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CifraAnimada, { DURACION_CIFRA_MS } from "./CifraAnimada";

/* Las piezas de las pantallas personales (openspec gastos-y-tarjeta-con-otra-cara, 1.1 y 1.2). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let entrarEnPantalla: () => void;
let cuadros: FrameRequestCallback[];
let contenedor: HTMLDivElement;
let raiz: Root;

function movimientoReducido(reducido: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reducido, addEventListener() {}, removeEventListener() {} }));
}

beforeEach(() => {
  window.sessionStorage.clear();
  cuadros = [];
  movimientoReducido(false);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(aviso: (e: { isIntersecting: boolean }[]) => void) {
        entrarEnPantalla = () => aviso([{ isIntersecting: true }]);
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => cuadros.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
});

const dibujar = () => act(() => raiz.render(<CifraAnimada valor={260000} clave="prueba" />));
const cuadro = (ms: number) => act(() => cuadros.shift()!(ms));
/** Lo que se ve: sin el valor que queda para el lector de pantalla. */
const visto = () => (contenedor.querySelector('[aria-hidden="true"]') ?? contenedor).textContent!.replace(/\s/g, " ");

describe("CifraAnimada", () => {
  it("cuenta desde cero al entrar en pantalla y termina en el valor en formato es-AR", () => {
    dibujar();
    expect(visto()).toBe("$ 0");
    expect(cuadros).toHaveLength(0);
    act(() => entrarEnPantalla());
    cuadro(1000);
    cuadro(1000 + DURACION_CIFRA_MS / 2);
    expect(visto()).not.toBe("$ 0");
    expect(visto()).not.toBe("$ 260.000");
    cuadro(1000 + DURACION_CIFRA_MS);
    expect(contenedor.textContent!.replace(/\s/g, " ")).toBe("$ 260.000");
    expect(DURACION_CIFRA_MS).toBeLessThan(900);
  });

  it("se anima una sola vez por sesión", () => {
    dibujar();
    act(() => entrarEnPantalla());
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    dibujar();
    expect(visto()).toBe("$ 260.000");
  });

  it("con movimiento reducido muestra el valor final sin contar", () => {
    movimientoReducido(true);
    dibujar();
    expect(visto()).toBe("$ 260.000");
    expect(cuadros).toHaveLength(0);
  });
});
