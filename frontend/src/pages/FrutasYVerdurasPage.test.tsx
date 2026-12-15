// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerFrutasYVerduras } from "../api/client";
import type { FrescosRespuesta } from "../types";
import FrutasYVerdurasPage from "./FrutasYVerdurasPage";

/* Frutas y verduras (openspec frutas-y-verduras). */

vi.mock("../api/client", () => ({ obtenerFrutasYVerduras: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const UMBRALES = { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 };

const BASE: FrescosRespuesta = {
  fecha: "2026-12-15",
  fuente: "USDA",
  licencia: "CC0",
  umbrales: UMBRALES,
  alimentos: [
    {
      clave: "banana",
      nombre: "Banana",
      grupo: "Frutas",
      desperdicio: { porcentaje: 36, que: "cáscara" },
      crudo: { kcal: 89, proteinas: 1.1, hidratos: 20.2, grasas: 0.3, fibra: 2.6, unidades: [{ nombre: "1 mediana", gramos: 118 }] },
    },
    { clave: "papa", nombre: "Papa", grupo: "Verduras", crudo: { kcal: 77, proteinas: 2, hidratos: 15.4, grasas: 0.1 } },
  ],
};

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerFrutasYVerduras).mockResolvedValue(BASE);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <FrutasYVerdurasPage />
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

describe("Frutas y verduras", () => {
  it("lista las frutas con las kcal de una unidad y no muestra precios", async () => {
    await mostrar();
    expect(texto()).toContain("Banana");
    expect(texto()).toContain("una mediana: 105 kcal");
    expect(texto()).toContain("USDA FoodData Central");
    expect(texto()).not.toContain("$");
    expect(texto()).not.toContain("el kilo");
  });

  it("la frase de arriba es la fruta con más fibra", async () => {
    await mostrar();
    expect(texto()).toContain("La fruta con más fibra: banana");
  });

  it("el detalle trae las unidades, el peso con cáscara y anotar", async () => {
    await mostrar();
    await act(async () => contenedor.querySelector<HTMLButtonElement>("li button")!.click());
    expect(texto()).toContain("1 mediana = 118 g");
    expect(texto()).toContain("Se tira el 36%: cáscara");
    expect(texto()).toContain("Una mediana pesa unos 184 g con lo que se tira");
    expect(contenedor.querySelector<HTMLAnchorElement>('a[href="/comidas?alimento=banana"]')).not.toBeNull();
  });

  it("sin unidades muestra las kcal cada 100 g y no inventa el peso con desperdicio", async () => {
    await mostrar();
    await act(async () => [...contenedor.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((b) => b.textContent === "Verduras")!.click());
    expect(texto()).toContain("Papa");
    expect(texto()).toContain("77 kcal cada 100 g");
    await act(async () => contenedor.querySelector<HTMLButtonElement>("li button")!.click());
    expect(texto()).not.toContain("con lo que se tira");
  });

  it("si la base no carga lo dice", async () => {
    vi.mocked(obtenerFrutasYVerduras).mockRejectedValue(new Error("caído"));
    await mostrar();
    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain("caído");
  });
});
