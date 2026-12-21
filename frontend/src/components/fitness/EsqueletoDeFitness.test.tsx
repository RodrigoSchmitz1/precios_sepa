// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import EsqueletoDeFitness from "./EsqueletoDeFitness";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("EsqueletoDeFitness", () => {
  it("avisa que esta cargando y se queda quieto con reducir movimiento", () => {
    const contenedor = document.createElement("div");
    const raiz = createRoot(contenedor);
    act(() => raiz.render(<EsqueletoDeFitness />));
    const estado = contenedor.querySelector('[role="status"]');
    expect(estado?.getAttribute("aria-label")).toBe("Cargando");
    expect(contenedor.querySelectorAll(".animate-pulse.motion-reduce\\:animate-none").length).toBeGreaterThan(3);
    act(() => raiz.unmount());
  });
});
