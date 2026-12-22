import { describe, expect, it } from "vitest";
import type { FilaDeCadena, PromoVidriera } from "../types";
import { repartoDeInicio } from "./repartoDeInicio";

const promo = (id: string | null, descripcion = id ?? "suelto") => ({ id_producto: id, descripcion }) as PromoVidriera;
const fila = (destacadas: PromoVidriera[] | undefined, promos: PromoVidriera[]) => ({ cadena: "Dia", cantidad: 1, destacadas, promos }) as FilaDeCadena;
const ids = (lista: PromoVidriera[]) => lista.map((p) => p.id_producto ?? p.descripcion);
const codigos = (n: number, desde = 0) => Array.from({ length: n }, (_, i) => `779000000${String(desde + i).padStart(4, "0")}`);

describe("repartoDeInicio (openspec inicio-con-promos-destacadas)", () => {
  it("arriba las destacadas y abajo las demás, sin repetir", () => {
    const r = repartoDeInicio(fila([promo("a1"), promo("a2")], [promo("a2"), promo("b1")]));
    expect(ids(r.arriba)).toEqual(["a1", "a2"]);
    expect(ids(r.abajo)).toEqual(["b1"]);
  });

  it("la zanahoria por kilo y la que no tiene código bajan primeras", () => {
    const zanahoria = promo("2000000000017");
    const suelto = promo(null, "Pan");
    const r = repartoDeInicio(fila([zanahoria, promo("a1"), suelto], [promo("b1"), zanahoria]));
    expect(ids(r.arriba)).toEqual(["a1"]);
    expect(ids(r.abajo)).toEqual(["2000000000017", "Pan", "b1"]);
  });

  it("si ninguna puede tener foto, sube la primera", () => {
    const r = repartoDeInicio(fila([promo("2000000000017"), promo("2000000000024")], []));
    expect(ids(r.arriba)).toEqual(["2000000000017"]);
    expect(ids(r.abajo)).toEqual(["2000000000024"]);
  });

  it("con una API que no manda destacadas, usa las de la fila", () => {
    const r = repartoDeInicio(fila(undefined, [promo("a1"), promo("a2")]));
    expect(ids(r.arriba)).toEqual(["a1", "a2"]);
    expect(r.abajo).toEqual([]);
  });

  it("hasta 6 arriba y 6 abajo", () => {
    const r = repartoDeInicio(fila(codigos(8).map((c) => promo(c)), codigos(8, 100).map((c) => promo(c))));
    expect(r.arriba).toHaveLength(6);
    expect(r.abajo).toHaveLength(6);
  });
});
