// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNumeroQueCuenta } from "./useNumeroQueCuenta";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Prueba({ valor, duracion }: { valor: number; duracion?: number }) {
  return <p data-testid="n">{Math.round(useNumeroQueCuenta(valor, duracion))}</p>;
}

let contenedor: HTMLDivElement;
let raiz: Root;

function mostrar(valor: number, duracion?: number) {
  act(() => raiz.render(<Prueba valor={valor} duracion={duracion} />));
}
const leer = () => contenedor.querySelector('[data-testid="n"]')?.textContent;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useNumeroQueCuenta", () => {
  it("la primera vez ya muestra el valor final", () => {
    mostrar(330);
    expect(leer()).toBe("330");
  });

  it("al cambiar sube contando y termina justo en el valor nuevo", () => {
    mostrar(100);
    mostrar(500);
    act(() => void vi.advanceTimersByTime(250));
    const a_medias = Number(leer());
    expect(a_medias).toBeGreaterThan(100);
    expect(a_medias).toBeLessThan(500);
    act(() => void vi.advanceTimersByTime(800));
    expect(leer()).toBe("500");
  });

  it("con una duracion mas larga tarda mas en llegar", () => {
    mostrar(0, 900);
    mostrar(1000, 900);
    act(() => void vi.advanceTimersByTime(600));
    expect(Number(leer())).toBeLessThan(1000);
    act(() => void vi.advanceTimersByTime(500));
    expect(leer()).toBe("1000");
  });

  it("con reducir movimiento salta directo al valor", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    mostrar(100);
    mostrar(500);
    expect(leer()).toBe("500");
  });
});
