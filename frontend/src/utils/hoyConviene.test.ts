import { describe, expect, it } from "vitest";
import type { PromoBancaria, PromoVidriera } from "../types";
import { ofertasDeHoy } from "./hoyConviene";

const HOY = "2026-12-21"; // lunes
const oferta = (id: string, cadena = "Día") => ({ id_producto: id, cadena }) as PromoVidriera;
const banco = (entidad: string, porcentaje: number, extra: Partial<PromoBancaria> = {}) =>
  ({
    id: entidad, entidad, porcentaje, cadenas: ["Dia"], dias: ["lunes"], canal: "sucursal",
    vigente_desde: "2026-12-01", vigente_hasta: "2026-12-31", ...extra,
  }) as PromoBancaria;
const SIN_TARJETAS = { entidades: [], segmentos: [] };
const bancoDe = (promos: PromoBancaria[], tarjetas: { entidades: string[]; segmentos: string[] } = SIN_TARJETAS) =>
  ofertasDeHoy([oferta("a")], promos, tarjetas, HOY)[0].banco?.entidad;

describe("ofertasDeHoy", () => {
  it("toma las tres primeras y cada una con la promo de su cadena", () => {
    const filas = ofertasDeHoy([oferta("a"), oferta("b", "Coto"), oferta("c"), oferta("d")], [banco("MODO", 20)], SIN_TARJETAS, HOY);
    expect(filas.map((f) => [f.promo.id_producto, f.banco?.entidad ?? null])).toEqual([["a", "MODO"], ["b", null], ["c", "MODO"]]);
  });

  it("con tarjetas marcadas, solo las propias", () => {
    expect(bancoDe([banco("MODO", 30), banco("Galicia", 15)], { entidades: ["Galicia"], segmentos: [] })).toBe("Galicia");
  });

  it.each([
    ["online", { canal: "online" }],
    ["limitada a un rubro", { rubros: ["Carnes"] }],
    ["de un segmento sin marcar", { segmento: "jubilados" }],
    ["vencida", { vigente_hasta: "2026-12-20" }],
    ["de otro día", { dias: ["martes"] }],
  ] as [string, Partial<PromoBancaria>][])("deja afuera una promo %s", (_caso, extra) => {
    expect(bancoDe([banco("MODO", 20, extra)])).toBeUndefined();
  });
});
