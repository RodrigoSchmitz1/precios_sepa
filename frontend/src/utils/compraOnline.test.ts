// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { compraHabitual } from "./compraHabitual";
import { CLAVE_COMPRA_ONLINE, VENCE_MS, conProductos, descartarPendiente, gastoDeCompraOnline, guardarPendiente, leerPendiente, type CompraOnline } from "./compraOnline";
import { filasGastos } from "./excelGastos";
import { guardarGastos, leerGastos } from "./gastos";

/* La compra llevada al súper y su gasto (openspec confirmar-compra-online). */

const COMPRA: Omit<CompraOnline, "llevada"> = {
  cadena: "Día",
  cadenas_sepa: ["Dia"],
  sitio: "Día",
  items: [
    { id_producto: "7792710000175", nombre: "Yerba Amanda 1 kg", cantidad: 1, precio_unitario: 5060, categoria: "Yerba mate" },
    { id_producto: "7790070433114", nombre: "Arroz Gallo Oro", cantidad: 2, precio_unitario: 1711, categoria: null },
  ],
  total: 8482,
};

beforeEach(() => window.localStorage.clear());

describe("Compra pendiente", () => {
  it("se guarda, se lee y se descarta", () => {
    guardarPendiente(COMPRA);
    expect(leerPendiente()?.sitio).toBe("Día");
    descartarPendiente();
    expect(leerPendiente()).toBeNull();
  });

  it("una compra nueva reemplaza a la anterior", () => {
    guardarPendiente(COMPRA);
    guardarPendiente({ ...COMPRA, cadena: "Market (Carrefour)", cadenas_sepa: ["Market (Carrefour)"], sitio: "Carrefour" });
    expect(leerPendiente()?.sitio).toBe("Carrefour");
  });

  it("vence a los 3 días y se borra sola", () => {
    const ahora = Date.now();
    guardarPendiente({ ...COMPRA, llevada: ahora - VENCE_MS - 1000 });
    expect(leerPendiente(ahora)).toBeNull();
    expect(window.localStorage.getItem(CLAVE_COMPRA_ONLINE)).toBeNull();
  });
});

describe("El gasto de una compra online", () => {
  const gasto = gastoDeCompraOnline({ ...COMPRA, llevada: 1 }, { total: 8300, fecha: "2026-12-03" });

  it("tiene origen online, el total confirmado y una línea por producto vinculada por su código", () => {
    expect(gasto.origen).toBe("online");
    expect(gasto.total).toBe(8300);
    expect(gasto.lineas.map((l) => [l.id_producto, l.cantidad, l.importe, l.vinculo, l.categoria])).toEqual([
      ["7792710000175", 1, 5060, "codigo", "Yerba mate"],
      ["7790070433114", 2, 3422, "codigo", "Otros"],
    ]);
    expect(conProductos(gasto)).toBe(true);
  });

  it("se guarda en el teléfono y se vuelve a leer", () => {
    expect(guardarGastos([gasto])).toBe(true);
    expect(leerGastos()).toHaveLength(1);
  });

  it("cuenta para la compra habitual como un ticket", () => {
    // La compra habitual pide al menos 3 productos que se repitan en 2 compras.
    const tres = { ...COMPRA, items: [...COMPRA.items, { id_producto: "7790272001029", nombre: "Aceite Natura 1,5 l", cantidad: 1, precio_unitario: 7460, categoria: "Aceite" }], llevada: 2 };
    const una = gastoDeCompraOnline(tres, { total: 15900, fecha: "2026-11-20" });
    const otra = gastoDeCompraOnline(tres, { total: 15900, fecha: "2026-12-01" });
    const habitual = compraHabitual([una, otra], "2026-12-03");
    expect(habitual.map((p) => p.id_producto)).toContain("7792710000175");
  });

  it("en el Excel dice Compra online", () => {
    expect(filasGastos([gasto]).flat()).toContain("Compra online");
  });
});
