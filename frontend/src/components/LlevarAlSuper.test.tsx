// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { llevarAlSuper } from "../api/client";
import type { ItemLista } from "../types";
import LlevarAlSuper from "./LlevarAlSuper";

/* Llevar la compra al super (openspec carrito-del-super). */

vi.mock("../api/client", () => ({ llevarAlSuper: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LISTA: ItemLista[] = [
  { id_producto: "7790070433114", nombre: "Arroz Gallo Oro", cantidad: 3 },
  { id_producto: "7792710000175", nombre: "Yerba Amanda", cantidad: 1 },
];

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(cadenasZona: string[], cadenaCifra: string | null) {
  await act(async () => {
    raiz.render(<LlevarAlSuper cadenasZona={cadenasZona} cadenaCifra={cadenaCifra} lista={LISTA} />);
  });
}

async function abrir() {
  const detalles = contenedor.querySelector("details")!;
  await act(async () => {
    detalles.open = true;
    detalles.dispatchEvent(new Event("toggle"));
  });
  await act(async () => {});
}

const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");

describe("Llevá tu compra al súper", () => {
  it("con Día como cifra, al abrir arma el link y no pide nada antes", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({ cadena: "Dia", sitio: "Día", modo: "link", url: "https://diaonline.supermercadosdia.com.ar/checkout/cart/add?x", faltan: [], sin_respuesta: [] });
    await mostrar(["Dia", "Coto"], "Día");
    expect(texto()).toContain("Llevá tu compra a Día");
    expect(llevarAlSuper).not.toHaveBeenCalled();
    await abrir();
    expect(llevarAlSuper).toHaveBeenCalledWith("Dia", [
      { id_producto: "7790070433114", cantidad: 3 },
      { id_producto: "7792710000175", cantidad: 1 },
    ]);
    const boton = [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.includes("Cargar en el carrito de Día"))!;
    expect(boton.getAttribute("href")).toBe("https://diaonline.supermercadosdia.com.ar/checkout/cart/add?x");
    expect(boton.getAttribute("target")).toBe("_blank");
    expect(texto()).toContain("Se suma a lo que ya tengas");
  });

  it("en Carrefour, con cantidades distintas, un solo botón con el carrito armado", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({ cadena: "Market (Carrefour)", sitio: "Carrefour", modo: "carrito", url: "https://www.carrefour.com.ar/checkout/?orderFormId=abc#/cart", faltan: ["7792710000175"], sin_respuesta: [], corregir: [] });
    await mostrar(["Market (Carrefour)", "Express (Carrefour)", "Dia"], "Market (Carrefour)");
    // Market y Express son el mismo sitio: una sola opción "Carrefour".
    expect([...contenedor.querySelectorAll('[aria-label="Llevarla a"] button')].map((b) => b.textContent)).toEqual(["Carrefour", "Día"]);
    await abrir();
    expect(contenedor.querySelectorAll("a").length).toBe(1);
    expect(texto()).toContain("carrito nuevo con tu compra");
    expect(texto()).toContain("No está en Carrefour online: Yerba Amanda");
  });

  it("en Coto, un link por producto y los tildes quedan guardados", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({
      cadena: "Coto", sitio: "Coto", modo: "lista", faltan: [], sin_respuesta: [],
      items: LISTA.map((i) => ({ id_producto: i.id_producto, cantidad: i.cantidad, url: `https://www.coto.com.ar/productos/${i.id_producto}` })),
    });
    await mostrar(["Coto"], "Coto");
    await abrir();
    const links = [...contenedor.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["https://www.coto.com.ar/productos/7790070433114", "https://www.coto.com.ar/productos/7792710000175"]);
    expect(texto()).toContain("Agregá 3");
    const tilde = contenedor.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await act(async () => tilde.click());
    expect(texto()).toContain("1 de 2 agregados");

    // Volver a Mi compra con la misma lista: el tilde sigue.
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await mostrar(["Coto"], "Coto");
    await abrir();
    expect(contenedor.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true);
  });

  it("si la cifra es de una cadena sin tienda, arranca en la primera soportada de la zona", async () => {
    await mostrar(["Maxi (Carrefour)", "Coto", "Dia"], "Maxi (Carrefour)");
    expect(texto()).toContain("Llevá tu compra a Coto");
  });

  it("una zona sin cadenas soportadas no lo muestra", async () => {
    await mostrar(["Maxi (Carrefour)", "La Anonima"], "Maxi (Carrefour)");
    expect(contenedor.textContent).toBe("");
  });
});
