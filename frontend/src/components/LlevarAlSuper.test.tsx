// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { llevarAlSuper } from "../api/client";
import type { ItemLista, TotalCadenaLista } from "../types";
import LlevarAlSuper from "./LlevarAlSuper";
import { leerPendiente } from "../utils/compraOnline";

/* Llevar la compra a Carrefour o Día (openspec carrito-del-super, carrito-solo-carrefour-y-dia). */

vi.mock("../api/client", () => ({ llevarAlSuper: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LISTA: ItemLista[] = [
  { id_producto: "7790070433114", nombre: "Arroz Gallo Oro", cantidad: 3 },
  { id_producto: "7792710000175", nombre: "Yerba Amanda", cantidad: 1 },
];
const total = (cadena: string, monto: number) => ({ cadena, total: monto, productos_con_precio: 2, completa: true, faltan: [] }) as unknown as TotalCadenaLista;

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

async function mostrar(cadenasZona: string[], cadenaCifra: string | null, totales: TotalCadenaLista[] = []) {
  await act(async () => {
    raiz.render(<LlevarAlSuper cadenasZona={cadenasZona} cadenaCifra={cadenaCifra} totales={totales} lista={LISTA} />);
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
  it("con Día como cifra, al abrir arma el carrito y no pide nada antes", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({ cadena: "Dia", sitio: "Día", modo: "carrito", url: "https://diaonline.supermercadosdia.com.ar/?orderFormId=abc", faltan: [], sin_respuesta: [] });
    await mostrar(["Dia", "Coto"], "Día");
    expect(texto()).toContain("Llevá tu compra a Día");
    expect(llevarAlSuper).not.toHaveBeenCalled();
    await abrir();
    expect(llevarAlSuper).toHaveBeenCalledWith("Dia", [
      { id_producto: "7790070433114", cantidad: 3 },
      { id_producto: "7792710000175", cantidad: 1 },
    ]);
    const boton = [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.includes("Cargar en el carrito de Día"))!;
    expect(boton.getAttribute("href")).toBe("https://diaonline.supermercadosdia.com.ar/?orderFormId=abc");
    expect(boton.getAttribute("target")).toBe("_blank");
    // Coto no se ofrece.
    expect(contenedor.querySelector('[aria-label="Llevarla a"]')).toBeNull();
  });

  it("al tocar el botón, recuerda la compra con los productos que el súper tiene online", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({ cadena: "Dia", sitio: "Día", modo: "carrito", url: "https://diaonline.supermercadosdia.com.ar/?orderFormId=abc", faltan: ["7792710000175"], sin_respuesta: [] });
    await act(async () => {
      raiz.render(
        <LlevarAlSuper
          cadenasZona={["Dia"]}
          cadenaCifra="Día"
          totales={[]}
          lista={LISTA}
          productos={[{ id_producto: "7790070433114", categoria: "Arroz", precios: { "Día": 1711 } }]}
        />,
      );
    });
    await abrir();
    const boton = [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.includes("Cargar en el carrito de Día"))!;
    boton.addEventListener("click", (e) => e.preventDefault());
    await act(async () => boton.click());
    const pendiente = leerPendiente();
    expect(pendiente?.sitio).toBe("Día");
    expect(pendiente?.items).toEqual([{ id_producto: "7790070433114", nombre: "Arroz Gallo Oro", cantidad: 3, precio_unitario: 1711, categoria: "Arroz" }]);
    expect(pendiente?.total).toBe(5133);
  });

  it("Market y Express son una sola opción, y lo que no está online se nombra", async () => {
    vi.mocked(llevarAlSuper).mockResolvedValue({ cadena: "Market (Carrefour)", sitio: "Carrefour", modo: "carrito", url: "https://www.carrefour.com.ar/checkout/?orderFormId=abc#/cart", faltan: ["7792710000175"], sin_respuesta: [], corregir: [] });
    await mostrar(["Market (Carrefour)", "Express (Carrefour)", "Dia"], "Market (Carrefour)");
    expect([...contenedor.querySelectorAll('[aria-label="Llevarla a"] button')].map((b) => b.textContent)).toEqual(["Carrefour", "Día"]);
    await abrir();
    expect(contenedor.querySelectorAll("a").length).toBe(1);
    expect(texto()).toContain("No está en Carrefour online: Yerba Amanda");
  });

  it("si la cifra es de otro súper, arranca en el más barato de los dos y muestra su total", async () => {
    await mostrar(["Coto", "Market (Carrefour)", "Dia"], "Coto", [total("Coto", 54000), total("Market (Carrefour)", 57300), total("Día", 56100)]);
    expect(texto()).toContain("Llevá tu compra a Día");
    expect(texto()).toContain("Tu compra en Día: $ 56.100");
  });

  it("las tres banderas de ChangoMás son una opción, y con cifra en Coto arranca en el más barato de los súper con carrito", async () => {
    await mostrar(["Coto", "Changomas", "HiperChangomas", "Dia"], "Coto", [total("Coto", 50000), total("Changomás", 52000), total("HiperChangomás", 51000), total("Día", 53000)]);
    expect([...contenedor.querySelectorAll('[aria-label="Llevarla a"] button')].map((b) => b.textContent?.split(" ·")[0])).toEqual(["ChangoMás", "Día"]);
    expect(texto()).toContain("Llevá tu compra a ChangoMás");
  });

  it("una zona sin Carrefour ni Día no lo muestra", async () => {
    await mostrar(["Jumbo", "Coto", "Maxi (Carrefour)"], "Coto");
    expect(contenedor.textContent).toBe("");
  });
});
