// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { CarritoDelSuper, ProductoConParecidos } from "../api/client";
import type { Gasto, ItemLista } from "../types";
import { cambiosPosibles } from "./bajaElTotal";
import { haceCuanto, teEstaraFaltando, ultimaCompra } from "./compraHabitual";
import { CLAVE_COMPRA_ONLINE, leerPendiente } from "./compraOnline";
import { leerCompras, leerTodas, VIVE_EN_CURSO_MS } from "./comprasDelHogar";
import { guardarGastos, leerGastos } from "./gastos";
import type { OpcionDeCompra } from "./listaEnZona";
import { salidas, supersConCarrito } from "./salidas";
import { compraDeEseTicket, confirmarPago, corregirGasto, listaSinLoLlevado, llevarAlSitio, todaviaNo } from "./terminarCompra";

beforeEach(() => window.localStorage.clear());

const linea = (id: string, cantidad = 1) => ({ id_producto: id, nombre: `Producto ${id}`, descripcion: `PRODUCTO ${id}`, cantidad, importe: 100 * cantidad, precio_unitario: 100, categoria: null });
const gasto = (fecha: string, ids: (string | [string, number])[], extra: Partial<Gasto> = {}): Gasto =>
  ({
    id: `${fecha}-${ids.length}`,
    fecha,
    total: 1000,
    cadena: "Día",
    origen: "foto",
    tipo: "Supermercado",
    lineas: ids.map((x) => (Array.isArray(x) ? linea(...x) : linea(x))),
    descuentos: [],
    creado: 1,
    actualizado: 1,
    ...extra,
  }) as unknown as Gasto;

describe("Te estará faltando", () => {
  const gastos = [gasto("2026-10-01", ["leche", "yerba", "pan"]), gasto("2026-10-31", ["leche", "yerba", "pan"]), gasto("2026-11-28", ["yerba", "pan"])];

  it("ofrece lo que ya toca comprar según su ritmo, con hace cuánto", () => {
    // leche: cada 30 días, hace 30. yerba: cada 29 días, comprada hace 2.
    expect(teEstaraFaltando(gastos, "2026-11-30", new Set())).toEqual([expect.objectContaining({ id_producto: "leche", dias: 30 })]);
  });

  it("con el 80 % del tiempo ya alcanza, y antes no", () => {
    expect(teEstaraFaltando(gastos, "2026-11-24", new Set())).toHaveLength(3);
    expect(teEstaraFaltando(gastos.slice(0, 2), "2026-11-23", new Set())).toEqual([]);
  });

  it("no repite lo que ya está en la lista", () => {
    expect(teEstaraFaltando(gastos, "2026-11-30", new Set(["leche"]))).toEqual([]);
  });

  it("dice hace cuánto en palabras", () => {
    expect([haceCuanto(1), haceCuanto(9), haceCuanto(28), haceCuanto(75)]).toEqual(["ayer", "hace 9 días", "hace 4 semanas", "hace 3 meses"]);
  });
});

describe("Repetir la última compra", () => {
  it("trae la última con cinco productos reconocidos, con sus cantidades", () => {
    const larga = gasto("2026-11-01", ["1", "2", "3", "4", ["5", 3]]);
    const chica = gasto("2026-11-20", ["9"]);
    expect(ultimaCompra([larga, chica])?.map((p) => [p.id_producto, p.cantidad])).toEqual([["1", 1], ["2", 1], ["3", 1], ["4", 1], ["5", 3]]);
  });

  it("sin ninguna así, no hay nada para repetir", () => {
    expect(ultimaCompra([{ ...gasto("2026-11-20", ["1", "2"]), origen: "foto" }])).toBeNull();
    expect(ultimaCompra([{ ...gasto("2026-11-20", ["1", "2"]), origen: "mano" }])).toHaveLength(2);
    expect(ultimaCompra([{ ...gasto("2026-11-20", ["1"]), origen: "mano" }])).toBeNull();
  });
});

const opcion = (cadena: string, total: number, costo = total) => ({ cadena: { cadena, total }, faltan: 0, relleno: 0, costo, fuera: false }) as unknown as OpcionDeCompra;
const datos = (extra: Partial<CarritoDelSuper>): CarritoDelSuper => ({ cadena: "x", sitio: "x", modo: "carrito", url: "https://super.example", faltan: [], sin_respuesta: [], envio: null, retiro: null, ...extra });
const retiro = (precio: number) => ({ lugar: "Almagro", km: 0.5, precio });

describe("el mejor súper para cada salida", () => {
  const supers = supersConCarrito([opcion("Carrefour", 9000), opcion("Coto", 9100), opcion("Día", 10000)], ["Dia", "Carrefour", "Coto"], (c) => (c === "Dia" ? "Día" : c));
  const porSitio = new Map([
    ["Carrefour", datos({ envio: { precio: 3990 } })],
    ["Día", datos({ envio: { precio: 4999 }, retiro: retiro(799) })],
  ]);
  const items = [{ id_producto: "1", cantidad: 2 }];
  const precios = () => 500;

  it("Coto no tiene carrito y queda afuera", () => {
    expect(supers.map((s) => s.sitio)).toEqual(["Carrefour", "Día"]);
  });

  it("retirar: solo quien lo confirma, con el costo sumado", () => {
    expect(salidas("retira", supers, porSitio, items, precios)).toEqual([expect.objectContaining({ sitio: "Día", compra: 10000, extra: 799, total: 10799, lugar: "Almagro" })]);
  });

  it("que la traigan: el de menor total con el envío, y el elegido antes primero", () => {
    expect(salidas("traen", supers, porSitio, items, precios).map((s) => [s.sitio, s.total])).toEqual([["Carrefour", 12990], ["Día", 14999]]);
    expect(salidas("traen", supers, porSitio, items, precios, "Día")[0].sitio).toBe("Día");
  });

  it("lo que no vende online sale del total y queda como faltante", () => {
    const s = salidas("traen", supers, new Map([["Carrefour", datos({ faltan: ["1"] })]]), items, precios);
    expect(s[0]).toMatchObject({ faltan: ["1"], compra: 8000, extra: null, total: 8000 });
  });
});

const compra = { cadena: "Dia", cadenas_sepa: ["Dia"], sitio: "Día", modo: "retira" as const, total: 12000, items: [{ id_producto: "1", nombre: "Leche", cantidad: 1, precio_unitario: 1500, categoria: null }] };
const item = (id: string, cantidad: number): ItemLista => ({ id_producto: id, nombre: id, cantidad });

describe("la compra pendiente", () => {
  it("al pagar queda en curso, y confirmar dos veces deja un solo gasto estimado", () => {
    llevarAlSitio(compra);
    expect(leerCompras()).toEqual([expect.objectContaining({ sitio: "Día", modo: "retira", estado: "en_curso" })]);
    const pendiente = leerPendiente()!;
    const a = confirmarPago(pendiente, "2026-11-30");
    const b = confirmarPago(pendiente, "2026-11-30");
    expect(a.ok && a.confirmada.gasto).toMatchObject({ id: `compra-${pendiente.id}`, estimado: true, total: 12000, origen: "online" });
    expect(b.ok && b.confirmada.yaEstaba).toBe(true);
    expect(leerGastos()).toHaveLength(1);
    expect(leerPendiente()).toBeNull();
    expect(leerCompras()).toEqual([expect.objectContaining({ estado: "pagada" })]);
  });

  it("«Todavía no» la deja sin pagar y saca el aviso", () => {
    llevarAlSitio(compra);
    todaviaNo();
    expect(leerPendiente()).toMatchObject({ sin: true });
    expect(leerTodas()).toEqual([]);
  });

  it("el aviso en curso vence a las dos horas", () => {
    llevarAlSitio(compra, 1000);
    expect(leerCompras(1000 + VIVE_EN_CURSO_MS + 1)).toEqual([]);
  });

  it("una guardada antes se lee como que la traen", () => {
    window.localStorage.setItem(CLAVE_COMPRA_ONLINE, JSON.stringify({ ...compra, modo: undefined, llevada: Date.now() }));
    expect(leerPendiente()).toMatchObject({ modo: "traen" });
  });

  it("de la lista sale lo llevado; lo subido o sumado después queda", () => {
    expect(listaSinLoLlevado([item("1", 3), item("2", 1), item("3", 1)], [{ id_producto: "1", cantidad: 1 }, { id_producto: "3", cantidad: 1 }])).toEqual([item("1", 2), item("2", 1)]);
  });

  it("al corregir deja de ser estimado", () => {
    llevarAlSitio(compra);
    const r = confirmarPago(leerPendiente()!, "2026-11-30");
    expect(r.ok && corregirGasto(r.confirmada.gasto.id, { total: 13500, fecha: "2026-11-30" })).toBe(true);
    expect(leerGastos()[0]).toMatchObject({ total: 13500 });
    expect(leerGastos()[0].estimado).toBeUndefined();
  });

  it("reconoce el ticket de una compra estimada del mismo súper, hasta 7 días", () => {
    const estimado = gasto("2026-11-20", [], { id: "compra-a", origen: "online", estimado: true, cadenas_sepa: ["Dia"] });
    guardarGastos([estimado]);
    const ticket = gasto("2026-11-27", ["1"], { id: "t", cadena: "Día" });
    expect(compraDeEseTicket(leerGastos(), ticket)?.id).toBe("compra-a");
    expect(compraDeEseTicket(leerGastos(), { ...ticket, fecha: "2026-11-28" })).toBeNull();
    expect(compraDeEseTicket(leerGastos(), { ...ticket, cadena: "Coto", cadenas_sepa: ["Coto"] })).toBeNull();
  });
});

describe("Bajá el total", () => {
  const parecido = (id: string, precio: number) => ({ id_producto: id, nombre: id, marca: null, categoria: null, precios: { Día: precio } });
  const con = (id: string, precio: number, ...otros: ReturnType<typeof parecido>[]): ProductoConParecidos => ({ id_producto: id, precios: { Día: precio }, parecidos: otros });
  const items = [{ id_producto: "a", cantidad: 1 }, { id_producto: "b", cantidad: 3 }];
  const super_ = () => "Día";

  it("ofrece los que ahorran $200 y 5 %, por cantidad y de mayor a menor", () => {
    const r = cambiosPosibles(items, [con("a", 2000, parecido("x", 1500)), con("b", 3000, parecido("y", 2750), parecido("z", 2700))], super_, new Set());
    expect(r.map((c) => [c.id_producto, c.por.id_producto, c.ahorro])).toEqual([["b", "z", 900], ["a", "x", 500]]);
  });

  it("no alcanza con menos de $200 o de 5 %", () => {
    expect(cambiosPosibles(items, [con("a", 1000, parecido("x", 850)), con("b", 9000, parecido("y", 8750))], super_, new Set())).toEqual([]);
  });

  it("no ofrece lo destildado ni un parecido que ya está en la lista", () => {
    const datosP = [con("a", 2000, parecido("b", 1000)), con("b", 3000, parecido("z", 2000))];
    expect(cambiosPosibles(items, datosP, super_, new Set(["b"]))).toEqual([]);
  });
});
