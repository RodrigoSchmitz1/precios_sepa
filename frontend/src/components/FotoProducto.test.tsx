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

/* openspec fotos-sin-fallas: sin foto, el icono de la gondola. */
describe("FotoProducto sin foto", () => {
  const dibujo = (categoria?: string | null) => {
    act(() => raiz.render(<FotoProducto idProducto={null} categoria={categoria} />));
    return contenedor.querySelector("svg")!.getAttribute("class")!;
  };

  it.each([
    ["Arroz", "lucide-wheat"],
    ["Gaseosas", "lucide-cup-soda"],
    ["Lavanderia", "lucide-spray-can"],
    ["Perfumeria", "lucide-bath"],
    ["Alimento para mascotas", "lucide-paw-print"],
    ["Verduras", "lucide-carrot"],
    ["Quesos", "lucide-refrigerator"],
  ])("%s tiene el de su góndola", (categoria, clase) => {
    expect(dibujo(categoria)).toContain(clase);
  });

  it("sin categoría o con una desconocida, un paquete", () => {
    for (const categoria of [undefined, null, "Otra cosa"]) expect(dibujo(categoria)).toContain("lucide-package");
  });

  it("si la foto falla, el de la góndola", () => {
    act(() => raiz.render(<FotoProducto idProducto="2509467000007" categoria="Verduras" />));
    act(() => contenedor.querySelector("img")!.dispatchEvent(new Event("error")));
    expect(contenedor.querySelector("svg")!.getAttribute("class")).toContain("lucide-carrot");
  });

  it("el ícono propio gana sobre la góndola", () => {
    act(() => raiz.render(<FotoProducto idProducto={null} categoria="Quesos" icono="🥩" />));
    expect(contenedor.textContent).toBe("🥩");
    expect(contenedor.querySelector("svg")).toBeNull();
  });
});
