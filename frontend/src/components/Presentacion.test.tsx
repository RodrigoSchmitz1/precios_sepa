// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, obtenerProducto } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { ProductoDetalle } from "../types";
import Presentacion from "./Presentacion";

/* El ejemplo de la portada en el celular (openspec portada-rapida-en-el-celular). */

vi.mock("../api/client", () => ({
  buscarLocalidades: vi.fn(),
  buscarProductos: vi.fn(),
  cotizarCanastaPorCadena: vi.fn(),
  obtenerComposicionCanasta: vi.fn(() => Promise.reject(new Error("sin canasta"))),
  obtenerProducto: vi.fn(),
}));
vi.mock("./CifraDeAhorro", () => ({ default: () => <p>TU COMPRA</p> }));
vi.mock("./BotonDeTicket", () => ({ default: () => null }));
vi.mock("./AvisoCadenasDeOtroDia", () => ({ default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FRASE = "Mismo producto, distinto precio";

const EJEMPLO = {
  id_producto: "779",
  descripcion: "COCA COLA 2,25 L",
  marca: "COCA COLA",
  cantidad_normalizada: 2.25,
  unidad_normalizada: "l",
  diferencia_pct: 63,
  cadenas: 17,
  fecha_datos: "2026-12-12",
  precios: Array.from({ length: 17 }, (_, i) => ({ cadena: `Cadena ${i + 1}`, precio_mediano: 3000 + i * 100, precio_creible: true })),
} as unknown as ProductoDetalle;

const nada = () => {};
const SIN_ZONA: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(buscarProductos).mockResolvedValue([{ id_producto: "779" }] as Awaited<ReturnType<typeof buscarProductos>>);
  vi.mocked(obtenerProducto).mockResolvedValue(EJEMPLO);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(estado: EstadoZona = SIN_ZONA) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={estado}>
          <Presentacion enMedio={<p>PROMOS DEL DIA</p>} despues={<p>FILAS</p>} />
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  return contenedor.textContent ?? "";
}

const compacta = () => [...contenedor.querySelectorAll("a")].filter((a) => a.textContent?.includes(FRASE));

describe("Presentacion en el celular", () => {
  it("la compacta es un renglón: frase, producto y cifra, sin lista de cadenas", async () => {
    await mostrar();
    expect(compacta()[0].querySelectorAll("li")).toHaveLength(0);
    expect(compacta()[0].textContent).toContain("Coca");
    expect(compacta()[0].textContent).toContain("+63%");
  });

  it("con una zona sin cadenas que comparar, dice que la cifra es del país", async () => {
    const zona = { nombre: "Rafaela", provincia: "AR-S", latitud: -31.25, longitud: -61.49, cadenas: ["La Anonima"] };
    await mostrar({ ...SIN_ZONA, zona });
    expect(compacta()[0].textContent).toContain("en todo el país");
  });

  it("va una sola vez, después de las promos del día y antes de las filas, solo en el celular", async () => {
    const texto = await mostrar();
    expect(compacta()).toHaveLength(1);
    expect(compacta()[0].parentElement?.classList.contains("lg:hidden")).toBe(true);
    expect(texto.indexOf("TU COMPRA")).toBeLessThan(texto.indexOf("PROMOS DEL DIA"));
    // Guia del rediseño: el ejemplo (un indice) va debajo de las promos del dia.
    expect(texto.indexOf("PROMOS DEL DIA")).toBeLessThan(texto.indexOf(FRASE));
    expect(texto.slice(texto.indexOf("FILAS"))).not.toContain("+63%");
  });

  it("sin producto de ejemplo no queda título suelto", async () => {
    vi.mocked(buscarProductos).mockResolvedValue([]);
    const texto = await mostrar();
    expect(texto).not.toContain(FRASE);
    expect(contenedor.querySelector('[class*="lg:hidden"]')).toBeNull();
  });
});
