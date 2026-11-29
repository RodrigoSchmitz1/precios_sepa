// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerQuienGana } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { QuienGana } from "../types";
import QuienGanaPage from "./QuienGanaPage";

/* Más barato como vidriera (openspec diseno-v2). */

vi.mock("../api/client", () => ({
  obtenerQuienGana: vi.fn(),
  obtenerQuienGanaZona: vi.fn(),
  obtenerEjemplosPorCategoria: vi.fn(() => Promise.resolve({ "Yerba mate": "7790387000014" })),
  obtenerCadenasDeOtroDia: vi.fn(() => Promise.resolve({ cadenas: [] })),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fila = (categoria: string, rubro: string, cadena: string, pct: number) =>
  ({ categoria, rubro, cadena, pct_gana_cuando_compite: pct, productos_ganados: pct, productos_ofrecidos: 100, total_productos_categoria: 100, pct_victorias: pct }) as QuienGana;
const FILAS = [
  fila("Yerba mate", "Infusiones y azucares", "Coto", 62),
  fila("Yerba mate", "Infusiones y azucares", "Dia", 40),
  fila("Aceite", "Aceites y grasas", "Dia", 58),
  fila("Aceite", "Aceites y grasas", "Coto", 30),
  fila("Lavanderia", "Limpieza", "Coto", 70),
  fila("Lavanderia", "Limpieza", "Dia", 20),
];

const nada = () => {};
const SIN_ZONA: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerQuienGana).mockResolvedValue(FILAS);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={SIN_ZONA}>
          <QuienGanaPage />
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
}
const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");
const boton = (t: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(t))!;

describe("Más barato como vidriera", () => {
  it("la líder en una línea y una tarjeta con foto por categoría de Alimentos", async () => {
    await mostrar();
    expect(texto()).toContain("La que gana en más cosas en el país");
    expect(texto()).toContain("más barata en 2 de 3 categorías");
    expect(texto()).toContain("Yerba mate");
    expect(texto()).toContain("más barata en 62% de lo que vende");
    expect(texto()).not.toContain("Lavandería");
    expect(contenedor.querySelector('img[src*="/fotos/7790387000014"]')).not.toBeNull();
  });

  it("Limpieza muestra solo las categorías de limpieza", async () => {
    await mostrar();
    await act(async () => boton("Limpieza").click());
    expect(texto()).toContain("Lavandería");
    expect(texto()).not.toContain("Yerba mate");
  });

  it("tocar una tarjeta abre el detalle cadena por cadena", async () => {
    await mostrar();
    await act(async () => boton("Yerba mate").click());
    expect(texto()).toContain("Yerba mate: de lo que ofrece, en cuánto tiene el precio más bajo");
  });
});
