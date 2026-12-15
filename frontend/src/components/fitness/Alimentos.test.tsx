// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerNutricionDelProducto, obtenerPlatos, obtenerRankingNutricional } from "../../api/client";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { CortesRespuesta, FrescosRespuesta, NutricionProducto, RankingNutricional } from "../../types";
import ProveedorLista from "../ProveedorLista";
import Alimentos from "./Alimentos";

/* Alimentos (openspec seccion-fitness). */

vi.mock("../../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  obtenerPlatos: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerRankingNutricional: vi.fn(),
  cotizarLista: vi.fn(() => new Promise(() => {})),
  obtenerBasicos: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const UMBRALES = { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 };
const CORTES: CortesRespuesta = {
  fecha: "2026-12-15", fuente: "USDA", licencia: "CC0", umbrales: UMBRALES, tablas_compartidas: false,
  cortes: [
    { clave: "pollo-pechuga-sin-piel", nombre: "Pechuga sin piel (suprema)", grupo: "Pollo", crudo: { kcal: 120, proteinas: 22.5, hidratos: 0, grasas: 2.6 } },
    { clave: "vaca-nalga", nombre: "Nalga", grupo: "Carne vacuna", crudo: { kcal: 150, proteinas: 22, hidratos: 0, grasas: 6 } },
  ],
};
const FRESCOS: FrescosRespuesta = {
  fecha: "2026-12-15", fuente: "USDA", licencia: "CC0", umbrales: UMBRALES,
  alimentos: [
    {
      clave: "banana", nombre: "Banana", grupo: "Frutas", desperdicio: { porcentaje: 36, que: "cáscara" },
      crudo: { kcal: 89, proteinas: 1.1, hidratos: 20.2, grasas: 0.3, fibra: 2.6, unidades: [{ nombre: "1 mediana", gramos: 118 }] },
    },
    { clave: "papa", nombre: "Papa", grupo: "Verduras", crudo: { kcal: 77, proteinas: 2, hidratos: 15.4, grasas: 0.1 } },
  ],
};
const PLATOS = [{ clave: "milanesa-de-pollo", nombre: "Milanesa de pollo", grupo: "Platos" as const, crudo: { kcal: 230, proteinas: 18, hidratos: 12, grasas: 12 } }];
const RANKING: RankingNutricional = {
  nutriente: "proteina", porcion: 10, filas: [], comparados: 0, categorias: [], fecha: "2026-12-15",
  umbrales: { minimo_por_100: 5, minimo_de_calorias: 0.2, maximo_filas: 20 }, motivo: null,
};

const nada = () => {};
const SIN_ZONA: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerCortes).mockResolvedValue(CORTES);
  vi.mocked(obtenerFrutasYVerduras).mockResolvedValue(FRESCOS);
  vi.mocked(obtenerPlatos).mockResolvedValue(PLATOS);
  vi.mocked(obtenerRankingNutricional).mockResolvedValue(RANKING);
  vi.mocked(buscarProductos).mockResolvedValue([]);
  vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ tabla: null } as NutricionProducto);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre)!;
const tocar = (e: HTMLElement) => act(async () => e.click());

async function mostrar(url = "/fitness/alimentos") {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[url]}>
        <ContextoZona.Provider value={SIN_ZONA}>
          <ProveedorLista>
            <Alimentos />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

describe("Alimentos", () => {
  it("sin texto y sin filtro abre Proteína barata", async () => {
    await mostrar();
    expect(obtenerRankingNutricional).toHaveBeenCalledWith("proteina", undefined, undefined);
    expect(boton("Proteína barata").getAttribute("aria-pressed")).toBe("true");
  });

  it("Proteína liviana y Fibra barata llaman a su ranking", async () => {
    await mostrar();
    await tocar(boton("Proteína liviana"));
    expect(obtenerRankingNutricional).toHaveBeenLastCalledWith("proteina_liviana", undefined, undefined);
    await tocar(boton("Fibra barata"));
    expect(obtenerRankingNutricional).toHaveBeenLastCalledWith("fibra", undefined, undefined);
  });

  it("buscar \"pollo\" muestra los cortes y los platos con pollo, sin tildes", async () => {
    await mostrar("/fitness/alimentos?q=pollo");
    expect(texto()).toContain("Pechuga sin piel (suprema)");
    expect(texto()).toContain("Milanesa de pollo");
    expect(texto()).not.toContain("Nalga");
    expect(texto()).not.toContain("Banana");
  });

  it("buscar sin tilde encuentra lo que la tiene en la base", async () => {
    await mostrar("/fitness/alimentos?q=PECHUGA");
    expect(texto()).toContain("Pechuga sin piel (suprema)");
  });

  it("buscar suma los productos del súper con tabla", async () => {
    vi.mocked(buscarProductos).mockResolvedValue([{ id_producto: "7", descripcion: "POLLO DESHUESADO 1KG", marca: null } as never]);
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ tabla: { kcal: 120, proteinas: 22 } } as NutricionProducto);
    vi.useFakeTimers();
    await mostrar("/fitness/alimentos?q=pollo");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    vi.useRealTimers();
    expect(texto()).toContain("Del súper, con tabla");
    expect(texto()).toContain("22 g de proteína cada 100 g");
  });

  it("el filtro Frutas lista las frutas con las calorías de una unidad típica", async () => {
    await mostrar("/fitness/alimentos?filtro=frutas");
    expect(texto()).toContain("Banana");
    expect(texto()).toContain("una mediana: 105 kcal");
    expect(texto()).not.toContain("Papa");
    expect(obtenerRankingNutricional).not.toHaveBeenCalled();
  });

  it("la ficha de la banana muestra valores, porción, desperdicio, fuente y Anotar", async () => {
    await mostrar("/fitness/alimentos?filtro=frutas");
    await tocar([...contenedor.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Banana"))!);
    const ficha = contenedor.querySelector('section[aria-label="Ficha de Banana"]')!;
    const t = (ficha.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
    expect(t).toContain("89");
    expect(t).toContain("1 mediana = 118 g");
    expect(t).toContain("Se tira el 36%: cáscara");
    expect(t).toContain("USDA FoodData Central");
    expect(ficha.querySelector("a")?.textContent).toBe("Anotar");
    expect(ficha.querySelector("a")?.getAttribute("href")).toBe("/fitness?alimento=banana");
  });
});
