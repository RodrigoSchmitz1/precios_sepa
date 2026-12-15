// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { nombreParaLista } from "../utils/nombreParaLista";
import PromoCard from "./PromoCard";

/* El nombre desplegado y el original de SEPA (openspec abreviaturas-de-sepa). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PROMO = {
  descripcion: "HAMB CLASICA X12 SWIFT",
  nombre: "HAMBURGUESA CLÁSICA X12 SWIFT",
  marca: "SWIFT",
  categoria: "Congelados",
  cadena: "Coto",
  provincia: "AR-C",
  precio_lista: 1000,
  precio_promo: 700,
  descuento_pct: 30,
  leyenda: "Promo",
};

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

const titulo = () => contenedor.querySelector("h3")?.textContent;

describe("PromoCard con abreviaturas", () => {
  it("muestra el nombre completo y el original recién en el detalle", () => {
    act(() => raiz.render(<PromoCard promo={PROMO} />));
    expect(titulo()).toBe("Hamburguesa clásica x12 Swift");
    expect(contenedor.textContent).not.toContain("En SEPA figura como");
    const boton = contenedor.querySelector("button")!;
    expect(boton.textContent).toBe("Ver cómo figura en SEPA");
    act(() => boton.click());
    expect(contenedor.textContent).toContain("En SEPA figura como: HAMB CLASICA X12 SWIFT");
  });

  it("si la API no manda el nombre, no hay nada que desplegar", () => {
    act(() => raiz.render(<PromoCard promo={{ ...PROMO, nombre: undefined }} />));
    expect(titulo()).toBe("Hamb clasica x12 Swift");
    expect(contenedor.querySelector("button")).toBeNull();
  });

  it("Tu lista guarda el nombre completo", () => {
    expect(nombreParaLista(PROMO)).toBe("Hamburguesa clásica x12 Swift");
  });
});
