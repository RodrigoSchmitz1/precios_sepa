// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import Pared from "./Pared";
import ProveedorComunidad from "./ProveedorComunidad";

const andar = vi.fn();
vi.mock("../motorDeLaPared", () => ({ crearPared: () => ({ andar, pintar() {}, repintar() {}, tocar: () => null, destruir() {} }) }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => vi.unstubAllGlobals());

it("anda solo si se ve, sin pantalla encima y sin frenar", () => {
  let verse: (si: boolean) => void = () => {};
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(avisar: (e: { isIntersecting: boolean }[]) => void) {
        verse = (si) => avisar([{ isIntersecting: si }]);
      }
      observe() {}
      disconnect() {}
    },
  );
  const contenedor = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(contenedor);
  const mostrar = (tapada: boolean) =>
    act(() =>
      raiz.render(
        <ProveedorComunidad>
          <Pared tapada={tapada} abrirPerfil={() => {}} />
        </ProveedorComunidad>,
      ),
    );
  const ultimo = () => andar.mock.lastCall![0];
  const boton = () => contenedor.querySelector<HTMLButtonElement>(".pausa")!;

  mostrar(false);
  expect(ultimo()).toBe(true);
  mostrar(true);
  expect(ultimo()).toBe(false);
  mostrar(false);
  act(() => verse(false));
  expect(ultimo()).toBe(false);
  act(() => verse(true));
  expect(ultimo()).toBe(true);
  act(() => boton().click());
  expect(ultimo()).toBe(false);
  act(() => raiz.unmount());
  contenedor.remove();
});
