// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import FotoProducto from "./FotoProducto";

/* La foto de producto (openspec diseno-v2). */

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

describe("FotoProducto", () => {
  it("pide la foto a la API, con carga diferida y tamaño fijo", () => {
    act(() => raiz.render(<FotoProducto idProducto="7790060023684" tam={52} />));
    const img = contenedor.querySelector("img")!;
    expect(img.getAttribute("src")).toContain("/fotos/7790060023684");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("width")).toBe("52");
  });

  it("si falla, muestra un ícono del mismo tamaño", () => {
    act(() => raiz.render(<FotoProducto idProducto="7790060023684" tam={52} />));
    act(() => contenedor.querySelector("img")!.dispatchEvent(new Event("error")));
    expect(contenedor.querySelector("img")).toBeNull();
    const icono = contenedor.querySelector("span")!;
    expect(icono.style.width).toBe("52px");
  });

  it("sin código, un ícono del juego y no un emoji", () => {
    act(() => raiz.render(<FotoProducto idProducto={null} />));
    expect(contenedor.querySelector("img")).toBeNull();
    expect(contenedor.querySelector("svg")).not.toBeNull();
    expect(contenedor.textContent).toBe("");
  });

  it("sin foto, respeta el ícono de rubro que le pasan", () => {
    act(() => raiz.render(<FotoProducto idProducto={null} icono="🥩" />));
    expect(contenedor.textContent).toBe("🥩");
  });
});
