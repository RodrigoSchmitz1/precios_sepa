// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComparacionGuardada, Gasto, LineaGasto } from "../../types";
import TicketRecienLeido from "./TicketRecienLeido";

/* El resultado despues de cada ticket (openspec ahorro-por-ticket). */

const productos = vi.hoisted(() => ({ listos: [] as { tabla: boolean }[] }));
vi.mock("../../utils/nutricionDeProductos", () => ({ useNutricionDeProductos: () => ({}) }));
vi.mock("../../utils/loQueCompraste", () => ({ idsComprados: () => [], loQueCompraste: () => productos.listos }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const linea: LineaGasto = {
  descripcion: "LECHE", cantidad: 1, precio_unitario: 36000, importe: 36000, codigo: "1", id_producto: "1", nombre: "Leche", categoria: "Lacteos",
  vinculo: "codigo",
};
const comparacion: ComparacionGuardada = {
  cara: { cadena: "Vea", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000, productos: 12, productos_del_ticket: 15,
};
const gasto = (extra: Partial<Gasto> = {}): Gasto => ({
  id: "g", origen: "foto", cadena: "CARREFOUR", cadenas_sepa: ["Carrefour"], sucursal: null, fecha: "2026-12-19", comprobante: null, total: 34500,
  lineas: [linea], descuentos: [{ descripcion: "PROMO", importe: 1500 }], creado: 1, comparacion, ...extra,
});

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  productos.listos = [];
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
});

async function ver(g: Gasto, props: { sinZona?: boolean; comparando?: boolean } = {}) {
  await act(async () =>
    raiz.render(
      <MemoryRouter>
        <TicketRecienLeido gasto={g} {...props} onCerrar={() => {}} />
      </MemoryRouter>,
    ),
  );
  return (contenedor.textContent ?? "").replace(/\u00a0/g, " ");
}

describe("resultado después del ticket", () => {
  it("dice el ahorro con sus partes y cuánto menos salía en la más barata", async () => {
    const t = await ver(gasto());
    expect(t).toContain("Ahorraste $ 5.000");
    expect(t).toContain("Frente a Vea, la más cara de tu zona$ 3.500");
    expect(t).toContain("Promos de góndola$ 1.500");
    expect(t).toContain("En Coto este ticket te salía $ 2.300 menos");
    expect(t).toContain("12 de 15 productos del ticket");
    expect(t).not.toMatch(/nivel|insignia|racha|felicit/i);
  });

  it("si compró en la más barata lo dice", async () => {
    const t = await ver(gasto({ cadena: "COTO", cadenas_sepa: ["Coto"] }));
    expect(t).toContain("Compraste en la más barata de tu zona");
    expect(t).not.toContain("te salía");
  });

  it("sin zona muestra las promos e invita a elegirla", async () => {
    const t = await ver(gasto({ comparacion: undefined }), { sinZona: true });
    expect(t).toContain("Ahorraste $ 1.500");
    expect(t).toContain("Elegí tu zona");
  });

  it("con comida dice que quedaron los gastos y las comidas; sin comida, solo el gasto", async () => {
    productos.listos = Array.from({ length: 9 }, () => ({ tabla: true }));
    const con = await ver(gasto());
    expect(con).toContain("Con esta foto también quedaron tus gastos y tus comidas.");
    expect(con).toContain("9 productos quedaron listos");
    productos.listos = [];
    const sin = await ver(gasto({ id: "otro" }));
    expect(sin).toContain("Con esta foto quedó cargado tu gasto.");
    expect(sin).not.toMatch(/Fitness|comidas/);
  });

  it("ofrece compartir el ahorro del mes si el ticket llega al mínimo, y no insiste tras 'Ahora no'", async () => {
    window.localStorage.clear();
    const t = await ver(gasto());
    expect(t).toContain("Este mes ya ahorraste $ 5.000");
    expect(t).toContain("Compartir mi ahorro");
    const ahoraNo = [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Ahora no")!;
    await act(async () => ahoraNo.click());
    expect(contenedor.textContent).not.toContain("Compartir mi ahorro");
    expect(await ver(gasto())).not.toContain("Compartir mi ahorro");
  });

  it("con poco ahorro no ofrece compartir", async () => {
    window.localStorage.clear();
    const t = await ver(gasto({ id: "poco", comparacion: undefined }), { sinZona: true });
    expect(t).not.toContain("Compartir mi ahorro");
  });
});
