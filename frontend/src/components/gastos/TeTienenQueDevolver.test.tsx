// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Gasto } from "../../types";
import { reintegrosDelMes } from "../../utils/reintegros";
import TeTienenQueDevolver from "./TeTienenQueDevolver";

/* Reintegros que te tienen que devolver (openspec tope-restante-y-reintegro-esperado). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gasto = (id: string, cadena: string, fecha: string, pago: Gasto["pago"]): Gasto => ({
  id, origen: "mano", cadena, cadenas_sepa: [cadena], sucursal: null, fecha, comprobante: null, total: 20000,
  lineas: [], descuentos: [], creado: Number(id), pago,
});

// El escenario de la spec: hoy 07-12, uno de MODO del 03-11 vencido y uno de Cuenta DNI del 28-11.
const DIA = gasto("1", "Día", "2026-11-03", {
  entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 4000, promo_id: "dia-modo", acredita_desde: "2026-11-13", acredita_hasta: "2026-12-03",
});
const CARREFOUR = gasto("2", "Carrefour", "2026-11-28", {
  entidad: "Cuenta DNI", tipo: "reintegro", porcentaje: 10, ahorro: 2500, acredita_desde: "2026-12-08", acredita_hasta: "2026-12-28",
});
const EN_CAJA = gasto("3", "Coto", "2026-11-10", { entidad: "Banco Ciudad", tipo: "descuento", porcentaje: 25, ahorro: 5000 });

describe("reintegrosDelMes", () => {
  it("pendiente, vencido y total; los descuentos en caja no cuentan", () => {
    const { filas, pendiente } = reintegrosDelMes([CARREFOUR, EN_CAJA, DIA], "2026-12-07");
    expect(filas.map((f) => [f.gasto.id, f.estado])).toEqual([["1", "vencido"], ["2", "pendiente"]]);
    expect(pendiente).toBe(6500);
  });

  it("lo que llegó sale del pendiente; lo que no llegó sigue", () => {
    const llego = { ...DIA, pago: { ...DIA.pago!, recibido: "si" as const } };
    const noLlego = { ...CARREFOUR, pago: { ...CARREFOUR.pago!, recibido: "no" as const } };
    const { filas, pendiente } = reintegrosDelMes([llego, noLlego], "2026-12-07");
    expect(filas.map((f) => f.estado)).toEqual(["recibido", "no-llego"]);
    expect(pendiente).toBe(2500);
  });
});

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
const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");

describe("Te tienen que devolver", () => {
  it("muestra el total, el plazo y el vencido, y deja marcar", async () => {
    const onMarcar = vi.fn();
    await act(async () => raiz.render(<TeTienenQueDevolver gastos={[DIA, CARREFOUR]} hoy="2026-12-07" promos={[]} onMarcar={onMarcar} />));
    const t = texto();
    expect(t).toContain("Te tienen que devolver$ 6.500");
    expect(t).toContain("Llega entre el 8/12 y el 28/12.");
    expect(t).toContain("Debería haber llegado el 3/12: ¿te llegó? Si no, reclamalo.");
    await act(async () => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Ya me llegó")!.click());
    expect(onMarcar).toHaveBeenCalledWith(DIA, "si");
  });

  it("sin reintegros en el mes no aparece", async () => {
    await act(async () => raiz.render(<TeTienenQueDevolver gastos={[EN_CAJA]} hoy="2026-12-07" promos={[]} />));
    expect(contenedor.textContent).toBe("");
  });
});
