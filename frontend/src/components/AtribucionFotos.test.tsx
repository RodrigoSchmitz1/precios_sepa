// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import AtribucionFotos from "./AtribucionFotos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AtribucionFotos", () => {
  it("nombra a los catálogos de los súper y ya no a Open Food Facts", () => {
    const contenedor = document.createElement("div");
    const raiz = createRoot(contenedor);
    act(() => raiz.render(<AtribucionFotos />));
    expect(contenedor.textContent).toBe(
      "Fotos de productos: catálogos de los supermercados. Las de lo que se vende suelto son ilustrativas.",
    );
    expect(contenedor.querySelector("a")).toBeNull();
    act(() => raiz.unmount());
  });
});
