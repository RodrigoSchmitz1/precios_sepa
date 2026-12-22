// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PromosPage from "./PromosPage";

/* La bienvenida y el enlace directo a una promo. */

vi.mock("../contexto/useVidriera", () => ({ useVidriera: () => ({ vidriera: null, error: null }) }));
vi.mock("../contexto/useEsCelular", () => ({ useEsCelular: () => true }));
vi.mock("../components/portada/PortadaCelular", () => ({
  default: ({ bienvenida }: { bienvenida?: boolean }) => <p aria-label={bienvenida ? "Bienvenida a Changuito" : "Inicio"}>Inicio</p>,
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});
const abrir = (ruta: string) =>
  act(() =>
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <PromosPage />
      </MemoryRouter>,
    ),
  );
const bienvenida = () => contenedor.querySelector('[aria-label="Bienvenida a Changuito"]');

it("la primera vez muestra la bienvenida", () => {
  abrir("/");
  expect(bienvenida()).not.toBeNull();
});

it("con el enlace a una promo no la muestra, y queda para la próxima visita", () => {
  abrir("/?ver=77");
  expect(bienvenida()).toBeNull();
  expect(localStorage.getItem("changuito.apertura")).toBeNull();
});
