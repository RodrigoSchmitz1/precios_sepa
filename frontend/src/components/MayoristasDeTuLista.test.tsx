// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import MayoristasDeTuLista from "./MayoristasDeTuLista";

/* Tu lista en los mayoristas cerca, y el titular sin sus promos (openspec sumar-mayoristas). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

describe("MayoristasDeTuLista", () => {
  it("dice cuántos productos tiene cada mayorista y cuánto suman por unidad", () => {
    act(() =>
      raiz.render(<MayoristasDeTuLista filas={[{ cadena: "Maxiconsumo", productos_con_precio: 7, productos: 10, total: 18500 }]} />),
    );
    const texto = contenedor.textContent?.replace(/\s+/g, " ") ?? "";
    expect(texto).toContain("En mayoristas cerca");
    expect(texto).toContain("No entra en la comparación de arriba");
    expect(texto).toMatch(/Maxiconsumo\s?\$\s?18\.500 por 7 de 10/);
  });

  it("sin mayoristas no muestra nada", () => {
    act(() => raiz.render(<MayoristasDeTuLista filas={[]} />));
    expect(contenedor.innerHTML).toBe("");
  });
});
