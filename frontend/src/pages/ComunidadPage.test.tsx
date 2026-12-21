// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ComunidadPage from "./ComunidadPage";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
});

function mostrar(ruta: string) {
  const router = createMemoryRouter([{ path: "/comunidad/*", element: <ComunidadPage /> }], { initialEntries: [ruta] });
  act(() => raiz.render(<RouterProvider router={router} />));
  return router;
}
const franja = (nombre: string) => contenedor.querySelector<HTMLButtonElement>(`button[aria-label="${nombre}"]`);

describe("Comunidad", () => {
  it("dice que es un ejemplo", () => {
    mostrar("/comunidad");
    expect(contenedor.textContent).toContain("Ejemplo");
  });

  it("el primer toque abre la franja y el segundo entra al desafio", async () => {
    const router = mostrar("/comunidad");
    act(() => franja("Ver Café Ejemplo")!.click());
    expect(router.state.location.pathname).toBe("/comunidad");
    await act(async () => franja("Participar en Cafetera italiana, de Café Ejemplo")!.click());
    expect(router.state.location.pathname).toBe("/comunidad/cafe");
    expect(contenedor.textContent).toContain("cupos para ganar cafetera italiana");
  });

  it("enviar el video avisa que todavia no se puede", () => {
    mostrar("/comunidad/yerba");
    act(() => contenedor.querySelector("form")!.requestSubmit());
    expect(contenedor.querySelector('[role="status"]')!.textContent).toContain("todavía no se pueden enviar");
  });

  it("un desafio que no existe vuelve a la lista", () => {
    const router = mostrar("/comunidad/nada");
    expect(router.state.location.pathname).toBe("/comunidad");
  });
});
