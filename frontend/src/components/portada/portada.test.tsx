// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { PromoVidriera, Vidriera } from "../../types";
import { aperturaVista, recordarApertura } from "../../utils/apertura";
import Apertura from "./Apertura";
import PortadaCelular from "./PortadaCelular";
import { mesEnPalabras } from "../../utils/formato";
import { gastoAMano, guardarGastos, hoyEnArgentina } from "../../utils/gastos";

vi.mock("../../api/client", () => ({ obtenerPromosDeProductos: vi.fn(), obtenerLugares: vi.fn(() => Promise.resolve([])) }));
vi.mock("../BloqueAvisos", () => ({ default: () => null }));
vi.mock("../../contexto/useCadenasTiendaOnline", () => ({ useCadenasTiendaOnline: () => new Set<string>() }));
vi.mock("../../api/puntos", () => ({ estadoDePuntos: vi.fn(() => Promise.resolve({ activo: false })), misPuntos: vi.fn() }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === nombre)!;

const promo = (cadena: string, descripcion: string) =>
  ({ id_producto: descripcion, descripcion, marca: "", cadena, precio_lista: 1000, precio_promo: 700, descuento_pct: 30, nivel_evidencia: "leyenda", requiere_compra_multiple: false }) as unknown as PromoVidriera;

const vidriera = {
  cadenas: [
    { cadena: "Coto", cantidad: 1, promos: [promo("Coto", "Yerba de prueba")] },
    { cadena: "Dia", cantidad: 1, promos: [promo("Dia", "Aceite de prueba")] },
  ],
} as unknown as Vidriera;

function pintar({ v = vidriera, error = null, zona = {} }: { v?: Vidriera | null; error?: string | null; zona?: Partial<EstadoZona> } = {}) {
  act(() =>
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={{ zona: null, lista: true, ...zona } as unknown as EstadoZona}>
          <PortadaCelular vidriera={v} error={error} />
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );
}
const texto = () => (contenedor.textContent ?? "").replace(/\s/g, " ");
const ZONA = { nombre: "Colegiales" } as EstadoZona["zona"];
const unaCadena = (promos: PromoVidriera[]) => ({ cadenas: [{ cadena: "Coto", cantidad: promos.length, promos }] }) as unknown as Vidriera;

describe("Inicio: la frase del ahorro", () => {
  it("con ahorro en el mes, la cifra y de cuántos tickets sale", () => {
    const hoy = hoyEnArgentina();
    const pago = { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro: 11700 };
    guardarGastos([1, 2].map((n) => ({ ...gastoAMano("Coto", hoy, 60000, n), pago })));
    pintar();
    expect(texto()).toContain(`En ${mesEnPalabras(hoy)} ahorraste$ 23.400en 2 tickets`);
    expect(texto()).not.toContain("puntos");
  });

  it("con zona y sin ahorro pregunta, sin cifra, y lleva a Ofertas", () => {
    pintar({ zona: { zona: ZONA } });
    const link = [...contenedor.querySelectorAll("a")].find((a) => a.textContent === "¿Cuánto podés ahorrar esta semana?")!;
    expect(link.getAttribute("href")).toBe("/ofertas");
    expect(texto()).not.toContain("ahorraste");
  });

  it("sin zona invita a decir el barrio y usa la ubicación", () => {
    const usarUbicacion = vi.fn();
    pintar({ zona: { usarUbicacion } });
    expect(texto()).toContain("Decinos tu barrio y te mostramos dónde sale menos.");
    act(() => boton("Usar mi ubicación").click());
    expect(usarUbicacion).toHaveBeenCalled();
    expect(texto()).not.toContain("puntos");
  });
});

describe("Inicio: las promos", () => {
  it("muestra hasta 6, con foto, descuento, precios y enlace a la ficha", () => {
    pintar({ v: unaCadena(Array.from({ length: 8 }, (_, i) => promo("Coto", `77${i}`))) });
    expect(contenedor.querySelectorAll("li")).toHaveLength(6);
    expect(contenedor.querySelector("li img")?.getAttribute("src")).toContain("/fotos/770");
    expect(texto()).toContain("−30%");
    expect(texto()).toContain("$ 700$ 1.000");
    expect(contenedor.querySelector('li a[href="/?ver=770"]')).not.toBeNull();
  });

  it("sin foto va un ícono en el mismo recuadro", () => {
    pintar({ v: unaCadena([promo("Coto", "77")]) });
    act(() => contenedor.querySelector("li img")!.dispatchEvent(new Event("error")));
    expect(contenedor.querySelector("li img")).toBeNull();
    expect(contenedor.querySelector("li [data-plato] svg")).not.toBeNull();
  });

  it("sin código no se presenta como algo que se abre", () => {
    pintar({ v: unaCadena([{ ...promo("Coto", "Pan suelto"), id_producto: null }]) });
    expect(texto()).toContain("Pan suelto");
    expect(contenedor.querySelector("li a, li button")).toBeNull();
  });

  it("dice mayorista y llevando varios sin abrirla", () => {
    pintar({ v: unaCadena([{ ...promo("Coto", "77"), mayorista: true, unidades_bulto: 6, requiere_compra_multiple: true }]) });
    expect(contenedor.querySelector("li")!.textContent).toContain("mayorista · bulto de 6 · llevando varios");
  });
});

describe("Inicio: carga, error y sin promos", () => {
  it("cargando muestra la forma de las tarjetas", () => {
    pintar({ v: null });
    expect(contenedor.querySelector('[role="status"]')?.textContent).toBe("Cargando promos…");
    expect(contenedor.querySelector('[role="status"] .w-\\[172px\\]')).not.toBeNull();
  });

  it("con error lo dice y deja ir a Ofertas", () => {
    pintar({ v: null, error: "sin red" });
    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain("sin red");
    expect(contenedor.querySelector('a[href="/ofertas"]')).not.toBeNull();
  });

  it("sin promos lo dice", () => {
    pintar({ v: { cadenas: [] } as unknown as Vidriera });
    expect(texto()).toContain("No encontramos promos vigentes");
  });
});

describe("Portada del celular", () => {
  it("muestra las promos de un solo súper y cambia al tocar otro", () => {
    act(() =>
      raiz.render(
        <MemoryRouter>
          <ContextoZona.Provider value={{ zona: null, lista: true } as unknown as EstadoZona}>
            <PortadaCelular vidriera={vidriera} error={null} />
          </ContextoZona.Provider>
        </MemoryRouter>,
      ),
    );
    expect(contenedor.textContent).toContain("Yerba de prueba");
    expect(contenedor.textContent).not.toContain("Aceite de prueba");
    act(() => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Dia")!.click());
    expect(contenedor.textContent).toContain("Aceite de prueba");
    expect(contenedor.querySelector('a[href="/promos/super/dia"]')).not.toBeNull();
  });

  it("la apertura se puede saltar y se recuerda", () => {
    const cerrar = vi.fn(recordarApertura);
    expect(aperturaVista()).toBe(false);
    act(() => raiz.render(<Apertura alCerrar={cerrar} />));
    act(() => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Saltar")!.click());
    expect(cerrar).toHaveBeenCalled();
    expect(aperturaVista()).toBe(true);
  });
});

describe("Inicio: las destacadas y el súper elegido", () => {
  it("muestra las destacadas de la API y no las de la fila", () => {
    const v = { cadenas: [{ cadena: "Coto", cantidad: 2, promos: [promo("Coto", "Criollitos")], destacadas: [promo("Coto", "Zanahoria")] }] } as unknown as Vidriera;
    pintar({ v });
    expect(texto()).toContain("Zanahoria");
    expect(texto()).not.toContain("Criollitos");
  });

  it("dice la condición de la promo en la tarjeta", () => {
    pintar({ v: unaCadena([{ ...promo("Coto", "Chipá"), condicion: "solo por la tarde" }]) });
    expect(texto()).toContain("solo por la tarde");
  });

  it("al salir y volver sigue el súper elegido", () => {
    pintar();
    act(() => boton("Dia").click());
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    pintar();
    expect(boton("Dia").getAttribute("aria-pressed")).toBe("true");
    expect(texto()).toContain("Aceite de prueba");
  });
});
