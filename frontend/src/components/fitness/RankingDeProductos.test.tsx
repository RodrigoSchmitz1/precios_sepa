// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerRankingNutricional } from "../../api/client";
import ProveedorLista from "../ProveedorLista";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { FilaNutricional, Nutriente, RankingNutricional } from "../../types";
import type { Zona } from "../../utils/zona";
import RankingDeProductos from "./RankingDeProductos";

/* Los rankings de Alimentos (openspec nutricion-por-peso y seccion-fitness). */

function Con({ nutriente }: { nutriente: Nutriente }) {
  const [categoria, setCategoria] = useState("");
  return <RankingDeProductos nutriente={nutriente} categoria={categoria} onCategoria={setCategoria} />;
}

vi.mock("../../api/client", () => ({
  obtenerRankingNutricional: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  cotizarLista: vi.fn(() => new Promise(() => {})),
  obtenerBasicos: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fila: FilaNutricional = {
  id_producto: "1", descripcion: "ATUN AL NATURAL 170G", marca: null, categoria: "Conservas",
  cantidad_normalizada: 170, unidad_normalizada: "g", cadena: "Día", precio: 1750, precio_nutriente: 411.76, por_100: 25,
};

const RANKING: RankingNutricional = {
  nutriente: "proteina", porcion: 10, filas: [fila], comparados: 1234, categorias: ["Conservas", "Yogur"],
  fecha: "2026-12-15", umbrales: { minimo_por_100: 5, minimo_de_calorias: 0.2, maximo_filas: 20 }, motivo: null,
};

const nada = () => {};
const SIN_ZONA: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
const PALERMO = { nombre: "Palermo", provincia: "AR-C", latitud: 0, longitud: 0, cadenas: ["Dia", "Coto"] } as Zona;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerRankingNutricional).mockResolvedValue(RANKING);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");

async function mostrar(zona: Zona | null = null, nutriente: Nutriente = "proteina") {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/nutricion"]}>
        <ContextoZona.Provider value={{ ...SIN_ZONA, zona }}>
          <ProveedorLista>
            <Con nutriente={nutriente} />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === nombre)!;

describe("Nutrición por peso", () => {
  it("el titular dice el primero, y la lista cuántos se compararon y la fuente", async () => {
    await mostrar();
    expect(contenedor.querySelector("[data-testid=frase-del-ranking]")?.textContent?.replace(/\u00a0/g, " ")).toContain(
      "La proteína más barata en todo el país: Atun al natural 170g en Día, $ 412 cada 10 g",
    );
    expect(texto()).toContain("25 g de proteína cada 100 g");
    expect(texto()).toContain("Se compararon 1.234 productos con tabla y al menos 5 g de proteína");
    expect(texto()).toContain("donde la proteína aporta al menos el 20% de las calorías");
    expect(texto()).toContain("Open Food Facts (ODbL), al 15/12");
    expect(obtenerRankingNutricional).toHaveBeenCalledWith("proteina", undefined, undefined);
  });

  it("con zona compara sus cadenas y lo dice", async () => {
    await mostrar(PALERMO);
    expect(obtenerRankingNutricional).toHaveBeenCalledWith("proteina", undefined, ["Dia", "Coto"]);
    expect(texto()).toContain("La proteína más barata de tu zona");
  });

  it("elegir categoría y nutriente vuelve a pedir", async () => {
    await mostrar();
    const select = contenedor.querySelector("select")!;
    await act(async () => {
      select.value = "Yogur";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(obtenerRankingNutricional).toHaveBeenLastCalledWith("proteina", "Yogur", undefined);
  });

  it("proteína liviana pide su ranking, dice los g cada 100 kcal y no muestra precio por nutriente", async () => {
    vi.mocked(obtenerRankingNutricional).mockResolvedValue({
      ...RANKING,
      nutriente: "proteina_liviana",
      porcion: null,
      filas: [{ ...fila, precio_nutriente: null, por_100: 22.4 }],
    });
    await mostrar(null, "proteina_liviana");
    expect(obtenerRankingNutricional).toHaveBeenCalledWith("proteina_liviana", undefined, undefined);
    expect(texto()).toContain("La proteína más liviana en todo el país: Atun al natural 170g en Día, 22,4 g de proteína cada 100 kcal");
    expect(texto()).not.toContain("cada 10 g");
  });

  it("la fibra pide su ranking", async () => {
    await mostrar(null, "fibra");
    expect(obtenerRankingNutricional).toHaveBeenCalledWith("fibra", undefined, undefined);
  });

  it("Sumar deja el producto en la lista", async () => {
    await mostrar();
    await act(async () => boton("Sumar").click());
    expect(texto()).toContain("✓ En la lista");
    expect(boton("Sumar")).toBeUndefined();
  });

  it("sin precios en la zona dice por qué", async () => {
    vi.mocked(obtenerRankingNutricional).mockResolvedValue({ ...RANKING, filas: [], comparados: 0, motivo: "Ninguna de esas cadenas tiene precios hoy" });
    await mostrar(PALERMO);
    expect(texto()).toContain("Ninguna de esas cadenas tiene precios hoy");
  });

  it("si la llamada falla muestra el error", async () => {
    vi.mocked(obtenerRankingNutricional).mockRejectedValue(new Error("No anda"));
    await mostrar();
    expect(texto()).toContain("No anda");
  });
});
