// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nutricionDeProductos } from "../api/client";
import type { Gasto, InfoDeProducto, LineaGasto } from "../types";
import { cuandoFue, costoDeAnotacion, textoDelCosto } from "./comidas";
import type { Anotacion, Dias } from "./comidasGuardadas";
import { anotacionDelTicket, idsComprados, loQueCompraste, sacarDeLoQueTengo, textoDeLoQueQueda } from "./loQueCompraste";
import { completarNutricion, leerCacheDeProductos } from "./nutricionDeProductos";

vi.mock("../api/client", () => ({ nutricionDeProductos: vi.fn() }));

const HOY = "2026-12-17"; // jueves
const TABLA = { kcal: 350, proteinas: 12, hidratos: 72, grasas: 1.5 };

const linea = (id: string | null, mas: Partial<LineaGasto> = {}): LineaGasto => ({
  descripcion: "x", cantidad: 1, precio_unitario: 1500, importe: 1500, codigo: null,
  id_producto: id, nombre: "x", categoria: "Fideos", vinculo: id ? "codigo" : "ninguno", ...mas,
});
const ticket = (lineas: LineaGasto[], mas: Partial<Gasto> = {}): Gasto => ({
  id: "g1", origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-12-15", comprobante: null,
  total: 1500, lineas, descuentos: [], creado: 1, ...mas,
});
const info = (mas: Partial<InfoDeProducto> = {}): InfoDeProducto => ({ tabla: TABLA, tamano: 500, unidad_normalizada: "g", nombre: "Fideos Matarazzo 500 g", ...mas });
const productos = { fideos: info(), sintabla: info({ tabla: null, nombre: "Salsa" }), leche: info({ tamano: 1000, unidad_normalizada: "cc", nombre: "Leche" }), lavandina: null };

const armar = (gastos: Gasto[], dias: Dias = {}, yaNoTengo: Record<string, string> = {}) => loQueCompraste({ gastos, productos, dias, yaNoTengo, hoy: HOY });
const comido = (gramos: number, renglon = 0): Anotacion => ({ id: `a${gramos}${renglon}`, nombre: "Fideos", origen: "sepa", gramos, por100: TABLA, desde: "ticket", del_ticket: { gasto: "g1", renglon } });

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("loQueCompraste", () => {
  it("los fideos del martes: con súper, fecha, tamaño y lo pagado por el envase", () => {
    const [p] = armar([ticket([linea("fideos")])]);
    expect(p).toMatchObject({ nombre: "Fideos Matarazzo 500 g", cadena: "Coto", fecha: "2026-12-15", tamano: 500, unidad: "g", quedan: 1, precioEnvase: 1500, tabla: TABLA });
    expect(cuandoFue(p.fecha, HOY)).toBe("el martes");
  });

  it("sin vincular y lo que no se come quedan afuera; sin tabla aparece sin poder anotarse", () => {
    const lista = armar([ticket([linea(null), linea("lavandina"), linea("sintabla")])]);
    expect(lista.map((p) => p.nombre)).toEqual(["Salsa"]);
    expect(lista[0].tabla).toBeNull();
    expect(anotacionDelTicket(lista[0], 100)).toBeNull();
  });

  it("sin tabla, pero cargada desde el envase: se puede anotar", () => {
    const [p] = loQueCompraste({ gastos: [ticket([linea("sintabla")])], productos, dias: {}, yaNoTengo: {}, hoy: HOY, propios: [{ id: "p1", nombre: "Salsa", codigo: "sintabla", tabla: TABLA }] });
    expect(anotacionDelTicket(p, 100)).toMatchObject({ origen: "propio", codigo: "sintabla", desde: "ticket", costo: { fuente: "ticket" } });
  });

  it("los últimos 14 días, del ticket más nuevo al más viejo, y solo del súper", () => {
    const lista = armar([
      ticket([linea("fideos")], { id: "viejo", fecha: "2026-12-03" }),
      ticket([linea("fideos")], { id: "limite", fecha: "2026-12-04" }),
      ticket([linea("fideos")], { id: "g1" }),
      ticket([linea("fideos")], { id: "otro", rubro: "salidas" }),
    ]);
    expect(lista.map((p) => p.gasto)).toEqual(["g1", "limite"]);
  });

  it("solo envases enteros", () => {
    expect(armar([ticket([linea("fideos", { cantidad: 0.75 })])])).toEqual([]);
  });

  it("descuenta lo anotado: te quedan ¾, y se va al terminarlo", () => {
    const gastos = [ticket([linea("fideos")])];
    expect(textoDeLoQueQueda(armar(gastos, { [HOY]: [comido(125)] })[0].quedan, 1)).toBe("te quedan ¾");
    expect(textoDeLoQueQueda(armar(gastos, { [HOY]: [comido(250)] })[0].quedan, 1)).toBe("te queda la mitad");
    expect(armar(gastos, { [HOY]: [comido(250)], "2026-12-16": [comido(250, 0)] })).toEqual([]);
  });

  it("con cantidad 2 hace falta terminar los dos", () => {
    const gastos = [ticket([linea("fideos", { cantidad: 2, importe: 3000 })])];
    expect(textoDeLoQueQueda(armar(gastos)[0].quedan, 2)).toBe("compraste 2");
    const [p] = armar(gastos, { [HOY]: [comido(500)] });
    expect(textoDeLoQueQueda(p.quedan, p.envases)).toBe("te queda 1 entero");
    expect(armar(gastos, { [HOY]: [comido(500), comido(500, 0)] })).toEqual([]);
  });

  it("Ya no tengo lo saca y olvida lo de tickets viejos", () => {
    const gastos = [ticket([linea("fideos")])];
    const nuevos = sacarDeLoQueTengo(armar(gastos)[0], { "v#0": "2026-11-01" }, HOY);
    expect(nuevos).toEqual({ "g1#0": "2026-12-15" });
    expect(armar(gastos, {}, nuevos)).toEqual([]);
  });

  it("junta los ids una sola vez", () => {
    expect(idsComprados([ticket([linea("fideos"), linea("fideos"), linea(null)])], HOY)).toEqual(["fideos"]);
  });
});

describe("porciones del envase", () => {
  it("medio paquete de 500 g son 250 g", () => {
    const [p] = armar([ticket([linea("fideos")])]);
    const a = anotacionDelTicket(p, Math.round(p.tamano * 0.5), 0.5)!;
    expect(a).toMatchObject({ gramos: 250, desde: "ticket", del_ticket: { gasto: "g1", renglon: 0 }, porcion: "½ del envase de 500 g", producto: "fideos" });
  });

  it("un cuarto de 2 paquetes de $ 3.000 cuesta $ 375, precio del ticket", () => {
    const [p] = armar([ticket([linea("fideos", { cantidad: 2, importe: 3000 })])]);
    const a = anotacionDelTicket(p, 125, 0.25)!;
    expect(costoDeAnotacion(a)).toBeCloseTo(375);
    expect(textoDelCosto(a.costo!, HOY)).toBe("precio de tu ticket, Coto, el martes");
  });

  it("la leche va en mililitros", () => {
    const [p] = armar([ticket([linea("leche")])]);
    expect(anotacionDelTicket(p, 250, 0.25)).toMatchObject({ gramos: 250, porcion: "¼ del envase de 1 L, 250 ml" });
  });
});

describe("la caché de tablas", () => {
  const respuesta = (fecha: string, ids: string[]) => ({ fecha, productos: Object.fromEntries(ids.map((id) => [id, info()])) });

  it("pide solo los que faltan y recuerda el que la API no conoce", async () => {
    vi.mocked(nutricionDeProductos).mockResolvedValueOnce(respuesta("2026-12-15", ["a"]));
    await completarNutricion(["a", "b"]);
    expect(leerCacheDeProductos().productos.b).toBeNull();
    vi.mocked(nutricionDeProductos).mockResolvedValueOnce(respuesta("2026-12-15", ["c"]));
    await completarNutricion(["a", "b", "c"]);
    expect(vi.mocked(nutricionDeProductos).mock.calls.map((l) => l[0])).toEqual([["a", "b"], ["c"]]);
    await completarNutricion(["a", "c"]);
    expect(nutricionDeProductos).toHaveBeenCalledTimes(2);
  });

  it("con datos más nuevos vuelve a pedir lo que tenía", async () => {
    vi.mocked(nutricionDeProductos).mockResolvedValueOnce(respuesta("2026-12-15", ["a"]));
    await completarNutricion(["a"]);
    vi.mocked(nutricionDeProductos).mockImplementation(async (ids) => respuesta("2026-12-20", ids));
    const cache = await completarNutricion(["a", "b"]);
    expect(vi.mocked(nutricionDeProductos).mock.calls.map((l) => l[0])).toEqual([["a"], ["b"], ["a"]]);
    expect(cache.fecha).toBe("2026-12-20");
    expect(Object.keys(cache.productos).sort()).toEqual(["a", "b"]);
  });

  it("pide de a 60 y, si falla, deja lo que había", async () => {
    vi.mocked(nutricionDeProductos).mockImplementation(async (ids) => respuesta("2026-12-15", ids));
    await completarNutricion(Array.from({ length: 70 }, (_, i) => `p${i}`));
    expect(vi.mocked(nutricionDeProductos).mock.calls.map((l) => l[0].length)).toEqual([60, 10]);
    vi.mocked(nutricionDeProductos).mockRejectedValue(new Error("sin red"));
    expect(Object.keys((await completarNutricion(["otro"])).productos)).toHaveLength(70);
  });
});
