// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import type { Gasto, GastoFijo, LineaGasto, PromoBancaria } from "../types";
import { textoDeImagen, textoDeImagenDelMes } from "./ahorroImagen";
import { gastoAMano, gastoNoSuper, guardarGastos } from "./gastos";
import { leerTarjeta, primeraCuotaSegunCierre, CLAVE_TARJETA, type ConsumoTarjeta, type TarjetaCredito } from "./tarjetaCredito";
import {
  GRUPOS,
  loQueComprasSeguido,
  productosParaGrupos,
  agendaDeLaPlata,
  ahorroAcumulado,
  ahorroDeUnMes,
  ofertaDeCierre,
  AHORRO_MINIMO_PARA_COMPARTIR,
  frasesDelMes,
  leerFundador,
  leerGastosPropios,
  leerSemanasCompletas,
  loQueTeQueda,
  marcarSemanaCompleta,
  mesCompleto,
  registrarFundador,
  textoFundador,
  type DatosDeAgenda,
} from "./tuMes";

/* openspec socios-fundadores. 2026-12-14 es lunes. */
const aLas12 = (fecha: string) => new Date(`${fecha}T12:00:00-03:00`).getTime();
const compra = (fecha: string, total = 1000, extra: Partial<Gasto> = {}): Gasto => ({ ...gastoAMano("Coto", fecha, total, aLas12(fecha)), ...extra });
const pago = { entidad: "Galicia", tipo: "reintegro" as const, porcentaje: 20, ahorro: 4000 };

beforeEach(() => window.localStorage.clear());

describe("lo que te queda", () => {
  it("mitad de mes: queda, por día contando hoy y ritmo", () => {
    const d = loQueTeQueda([compra("2026-12-03", 100000), compra("2026-12-15", 160000)], 400000, "2026-12-15");
    expect(d.avance?.queda).toBe(140000);
    expect(d.diasRestantes).toBe(17);
    expect(d.porDia).toBe(8235);
    expect(d.ritmo).toBe(137333);
    expect(d.acumulado).toHaveLength(15);
    expect(d.acumulado.at(-1)).toBe(260000);
  });

  it("antes del día 7 no hay ritmo", () => {
    expect(loQueTeQueda([compra("2026-12-02", 100000)], 400000, "2026-12-06").ritmo).toBeNull();
  });

  it("sin presupuesto: solo lo gastado", () => {
    const d = loQueTeQueda([compra("2026-12-02", 100), gastoNoSuper("alquiler", "2026-12-01", 500, null)], null, "2026-12-15");
    expect(d).toMatchObject({ avance: null, porDia: null, ritmo: null, gastado: 100, total: 600 });
  });

  it("presupuesto pasado: sin cifra por día", () => {
    const d = loQueTeQueda([compra("2026-12-02", 500000)], 400000, "2026-12-15");
    expect(d.avance).toMatchObject({ estado: "pasado", queda: -100000 });
    expect(d.porDia).toBeNull();
  });
});

const promo = (extra: Partial<PromoBancaria> = {}): PromoBancaria =>
  ({
    id: "g1",
    entidad: "Galicia",
    tipo: "reintegro",
    porcentaje: 20,
    dias: ["jueves"],
    cadenas: ["Coto"],
    canal: "sucursal",
    tope: 5000,
    tope_periodo: "mes",
    vigente_desde: "2026-12-01",
    vigente_hasta: "2026-12-31",
    ...extra,
  }) as PromoBancaria;
const visa: TarjetaCredito = { id: "v", nombre: "Visa", cierre: 18 };
const consumo = (tarjeta: string, fecha: string, total: number, cierre: number): ConsumoTarjeta => ({
  id: `${tarjeta}-${fecha}`,
  tarjeta,
  fecha,
  comercio: "Tienda",
  moneda: "ARS",
  total,
  cuotas: 1,
  primera_cuota: primeraCuotaSegunCierre(fecha, cierre),
  creado: 1,
  actualizado: 1,
});
const fijo: GastoFijo = { id: "a", rubro: "alquiler", descripcion: "Alquiler", monto: 350000, dia: 20, desde: "2026-10", saltear: [], actualizado: 1 };
const agenda = (extra: Partial<DatosDeAgenda> = {}) =>
  agendaDeLaPlata({
    hoy: "2026-12-16",
    gastos: [],
    fijos: [],
    promos: [],
    mias: { entidades: [], segmentos: [] },
    cadenasZona: null,
    tarjetas: [],
    consumos: [],
    yo: null,
    ...extra,
  });
const delDia = (dias: ReturnType<typeof agenda>, fecha: string) =>
  (dias.find((d) => d.fecha === fecha)?.eventos ?? []).map((e) => [e.texto, e.monto].filter(Boolean).join(" · ").replace(/\u00a0/g, " "));

describe("la agenda de la plata", () => {
  it("semana con eventos, cada uno en su día", () => {
    const dias = agenda({
      mias: { entidades: ["Galicia"], segmentos: [] },
      promos: [promo(), promo({ id: "otra", entidad: "Macro" })],
      tarjetas: [visa],
      consumos: [consumo("v", "2026-12-10", 85000, 18)],
      gastos: [compra("2026-12-02", 20000, { pago: { ...pago, acredita_hasta: "2026-12-19" } })],
      fijos: [fijo],
    });
    expect(dias).toHaveLength(7);
    expect(delDia(dias, "2026-12-17")).toEqual(["Galicia · 20% en Coto"]);
    expect(delDia(dias, "2026-12-18")).toEqual(["Cierra Visa · $ 85.000"]);
    expect(delDia(dias, "2026-12-19")).toEqual(["Debería llegar tu reintegro de $ 4.000"]);
    expect(delDia(dias, "2026-12-20")).toEqual(["Alquiler · $ 350.000"]);
    expect(dias[0]).toEqual({ fecha: "2026-12-16", eventos: [] });
  });

  it("el tope restante de la promo, contando lo ya usado en el mes", () => {
    const usado = compra("2026-12-03", 5000, { pago: { ...pago, ahorro: 1000, promo_id: "g1", tope: 5000, tope_periodo: "mes" } });
    const [evento] = agenda({ mias: { entidades: ["Galicia"], segmentos: [] }, promos: [promo()], gastos: [usado] })[1].eventos;
    expect(evento.detalle?.replace(/\u00a0/g, " ")).toBe("te quedan $ 4.000 de tope");
  });

  it("sin tarjetas, entidades ni fijos: siete días vacíos", () => {
    expect(agenda({ promos: [promo()] }).every((d) => d.eventos.length === 0)).toBe(true);
  });

  it("vencimiento en el mes que cruza: paga lo del cierre anterior", () => {
    const galicia: TarjetaCredito = { id: "g", nombre: "Visa Galicia", cierre: 25, vence: 5 };
    const dias = agenda({ hoy: "2026-12-30", tarjetas: [galicia], consumos: [consumo("g", "2026-12-20", 40000, 25)] });
    expect(dias.map((d) => d.fecha)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05"]);
    expect(delDia(dias, "2027-01-05")).toEqual(["Vence Visa Galicia · $ 40.000"]);
  });

  it("sin día de vencimiento no se inventa uno; un reintegro pasado se ve hoy", () => {
    const dias = agenda({ tarjetas: [visa], gastos: [compra("2026-11-02", 20000, { pago: { ...pago, acredita_hasta: "2026-12-01" } })] });
    expect(dias.flatMap((d) => d.eventos).map((e) => e.tipo)).toEqual(["reintegro", "cierre"]);
    expect(dias[0].eventos[0].texto).toContain("Se pasó el plazo");
  });
});

describe("el vencimiento de una tarjeta", () => {
  const guardada = (vence: unknown) => {
    window.localStorage.setItem(CLAVE_TARJETA, JSON.stringify({ tarjetas: [{ ...visa, vence }], consumos: [] }));
    return leerTarjeta().tarjetas[0];
  };

  it("se lee si es un día; si no, se descarta sin perder la tarjeta", () => {
    expect(guardada(5).vence).toBe(5);
    expect(guardada(40)).toEqual(visa);
  });
});

describe("el mes completo", () => {
  /** Dos compras por semana en las cuatro anteriores a la del 7 de diciembre. */
  const habituales = ["11-09", "11-11", "11-16", "11-18", "11-23", "11-25", "11-30", "12-02"].map((d) => compra(`2026-${d}`));

  it("semana con una compra menos: pregunta", () => {
    const m = mesCompleto([...habituales, compra("2026-12-08")], "2026-12-14", []);
    expect(m.pregunta).toEqual({ lunes: "2026-12-07", habitual: 2, cargadas: 1 });
  });

  it("poco historial: sin pregunta", () => {
    expect(mesCompleto([compra("2026-11-23"), compra("2026-11-30")], "2026-12-14", []).pregunta).toBeNull();
  });

  it("\"No, está completa\" queda guardado y no vuelve a preguntar", () => {
    marcarSemanaCompleta("2026-12-07");
    expect(mesCompleto(habituales, "2026-12-14", leerSemanasCompletas()).pregunta).toBeNull();
  });

  it("el calendario empieza en lunes y marca solo las compras del súper", () => {
    const m = mesCompleto([compra("2026-12-02"), gastoNoSuper("alquiler", "2026-12-03", 5, null)], "2026-12-14", []);
    // El 1 de diciembre de 2026 es martes.
    expect(m.huecos).toBe(1);
    expect(m.dias).toHaveLength(31);
    expect(m.dias.filter((d) => d.compra).map((d) => d.dia)).toEqual([2]);
  });
});

describe("el ahorro acumulado", () => {
  it("con reintegros pendientes, devueltos y uno que no llegó", () => {
    const con = (fecha: string, ahorro: number, recibido?: "si" | "no") => compra(fecha, 100000, { pago: { ...pago, ahorro, recibido } });
    const a = ahorroAcumulado([con("2026-11-03", 39000, "si"), con("2026-12-02", 6000), con("2026-12-03", 500, "no")], "2026-12-14");
    expect(a).toEqual({ total: 45000, gondola: 0, banco: 45000, zona: 0, desde: "2026-11", devuelto: 39000, pendiente: 6000 });
  });

  it("la imagen no dice gastos, productos ni súper", () => {
    const lineas = textoDeImagen(45000, "2026-12", "https://changuito.example").map((l) => l.replace(/\u00a0/g, " "));
    expect(lineas).toEqual(["Changuito", "Me ayudó a ahorrar", "$ 45.000", "desde diciembre 2026", "changuito.example"]);
  });
});

describe("compartir mi ahorro", () => {
  const con = (fecha: string, ahorro: number, recibido?: "si" | "no") => compra(fecha, 100000, { pago: { ...pago, ahorro, recibido } });

  it("el ahorro de un mes es el de la pantalla: sin otros meses ni reintegros no recibidos", () => {
    const g = [con("2026-11-03", 39000), con("2026-11-20", 2000, "no"), con("2026-12-02", 6000)];
    expect(ahorroDeUnMes(g, "2026-11")).toBe(39000);
    expect(ahorroDeUnMes(g, "2026-11")).toBe(ahorroAcumulado(g.slice(0, 2), "2026-11-30").total);
  });

  it("el cierre se ofrece del dia 1 al 5 si llega al minimo", () => {
    const g = [con("2026-11-03", 38400)];
    expect(ofertaDeCierre(g, "2026-12-01", [])).toEqual({ mes: "2026-11", total: 38400 });
    expect(ofertaDeCierre(g, "2026-12-05", [])).not.toBeNull();
    expect(ofertaDeCierre(g, "2026-12-06", [])).toBeNull();
  });

  it("no se ofrece con ahorro bajo, sin gastos ni descartado", () => {
    expect(ofertaDeCierre([con("2026-11-03", AHORRO_MINIMO_PARA_COMPARTIR - 1)], "2026-12-02", [])).toBeNull();
    expect(ofertaDeCierre([], "2026-12-02", [])).toBeNull();
    expect(ofertaDeCierre([con("2026-11-03", 38400)], "2026-12-02", ["2026-11"])).toBeNull();
  });

  it("en enero mira diciembre del año anterior", () => {
    expect(ofertaDeCierre([con("2026-12-03", 9000)], "2027-01-02", [])).toEqual({ mes: "2026-12", total: 9000 });
  });

  it("la imagen del mes dice solo marca, frase, cifra, mes y enlace", () => {
    const lineas = textoDeImagenDelMes(38400, "2026-12", "https://changuito.example").map((l) => l.replace(/\u00a0/g, " "));
    expect(lineas).toEqual(["Changuito", "Ahorré", "$ 38.400", "en diciembre 2026", "changuito.example"]);
  });
});

const linea = (categoria: string, importe: number, id = categoria): LineaGasto => ({
  descripcion: id, cantidad: 1, precio_unitario: importe, importe, codigo: id, id_producto: id, nombre: id, categoria, vinculo: "codigo",
});
const RUBROS = { Arroz: "Almacén", Leche: "Lácteos" };

describe("las frases del mes", () => {
  const conLineas = (fecha: string, lineas: LineaGasto[]) =>
    compra(fecha, lineas.reduce((s, l) => s + l.importe, 0), { origen: "foto", lineas, cadenas_sepa: ["Coto"] });

  it("Almacén arriba contra el mismo tramo del mes anterior", () => {
    const gastos = [
      conLineas("2026-11-10", [linea("Arroz", 50000)]),
      // Después del día 15 del mes anterior: no entra en la comparación.
      conLineas("2026-11-28", [linea("Arroz", 90000)]),
      conLineas("2026-12-10", [linea("Arroz", 59000)]),
    ];
    const [f] = frasesDelMes(gastos, "2026-12-15", RUBROS, null);
    expect(f.rubro).toBe("Almacén");
    expect(f.porcentaje).toBeCloseTo(0.18);
  });

  it("sin cambios grandes no hay frases", () => {
    const gastos = [conLineas("2026-11-10", [linea("Arroz", 50000)]), conLineas("2026-12-10", [linea("Arroz", 55000)])];
    expect(frasesDelMes(gastos, "2026-12-15", RUBROS, null)).toEqual([]);
  });

  it("pagado de más: aparece recién pasados los $ 5.000", () => {
    const zona = (precio: number) => ({ precios: { Leche: { Coto: 20000, Dia: precio } }, cadenas: new Set(["Coto", "Dia"]), coberturaMinima: 0 });
    const gastos = [conLineas("2026-12-10", [linea("Leche", 20000)])];
    expect(frasesDelMes(gastos, "2026-12-15", RUBROS, zona(16000))).toEqual([]);
    expect(frasesDelMes(gastos, "2026-12-15", RUBROS, zona(8000))).toMatchObject([{ rubro: "Lácteos", cadena: "Coto", diferencia: 12000 }]);
  });
});

describe("lo que comprás seguido", () => {
  const ticket = (fecha: string, cadena: string, lineas: LineaGasto[], extra: Partial<Gasto> = {}) =>
    compra(fecha, lineas.reduce((s, l) => s + l.importe, 0), { origen: "foto", cadena, cadenas_sepa: [cadena], lineas, ...extra });
  const GRUPO_DE = { p1: ["panales"], p2: ["panales"], v1: ["vino"], c1: ["cerveza"], d1: ["perro"] };
  const panales = () => [
    ticket("2026-12-02", "Carrefour", [linea("Panales", 20000, "p1")]),
    ticket("2026-12-10", "Carrefour", [linea("Panales", 18000, "p2"), linea("Arroz", 3000, "arroz")]),
    ticket("2026-11-05", "Carrefour", [linea("Panales", 30000, "p1")]),
  ];
  const zona = (p1: number, p2: number) => ({
    precios: { p1: { Carrefour: 20000, Coto: p1 }, p2: { Carrefour: 18000, Coto: p2 } },
    cadenas: new Set(["Carrefour", "Coto"]),
    coberturaMinima: 0.6,
  });

  it("pañales más baratos en otra cadena", () => {
    expect(loQueComprasSeguido(panales(), "2026-12-15", GRUPO_DE, zona(16500, 15000))).toEqual([
      { id: "panales", gastado: 38000, anterior: 30000, enOtra: { cadena: "Coto", total: 31500 } },
    ]);
  });

  it("menos de $ 1.000 de diferencia, o sin zona: no nombra otra cadena", () => {
    expect(loQueComprasSeguido(panales(), "2026-12-15", GRUPO_DE, zona(19600, 17500))[0].enOtra).toBeNull();
    expect(loQueComprasSeguido(panales(), "2026-12-15", GRUPO_DE, null)[0].enOtra).toBeNull();
  });

  it("una sola compra de vino en 60 días: no aparece", () => {
    const gastos = [ticket("2026-12-10", "Coto", [linea("Vino", 40000, "v1")]), ticket("2026-09-01", "Coto", [linea("Vino", 40000, "v1")])];
    expect(loQueComprasSeguido(gastos, "2026-12-15", GRUPO_DE, null)).toEqual([]);
  });

  it("menos de $ 5.000 en el mes, gastos a mano o de ejemplo: nada", () => {
    const poco = [1, 2].map((d) => ticket(`2026-12-0${d}`, "Coto", [linea("Vino", 2000, "v1")]));
    const ejemplo = [1, 2].map((d) => ticket(`2026-12-0${d}`, "Coto", [linea("Vino", 9000, "v1")], { id: `ejemplo-${d}` }));
    const aMano = [compra("2026-12-01", 50000), compra("2026-12-02", 50000)];
    expect(loQueComprasSeguido([...poco, ...ejemplo, ...aMano], "2026-12-15", GRUPO_DE, null)).toEqual([]);
  });

  it("como mucho tres, de más a menos gastado", () => {
    const gastos = [1, 2].map((d) =>
      ticket(`2026-12-0${d}`, "Coto", [linea("a", 4000, "p1"), linea("b", 7000, "v1"), linea("c", 6000, "c1"), linea("d", 5000, "d1")]),
    );
    expect(loQueComprasSeguido(gastos, "2026-12-15", GRUPO_DE, null).map((g) => g.id)).toEqual(["vino", "cerveza", "perro"]);
  });

  it("cotiza primero lo del mes y de más importe", () => {
    expect(productosParaGrupos(panales(), "2026-12-15")).toEqual(["p1", "p2", "arroz"]);
  });

  it("los grupos que muestra son los de la API", () => {
    const { grupos } = JSON.parse(readFileSync("../api/datos/grupos.json", "utf-8"));
    expect(GRUPOS).toEqual(Object.fromEntries(grupos.map((g: { id: string; nombre: string; icono: string }) => [g.id, { nombre: g.nombre, icono: g.icono }])));
  });
});

describe("socio fundador", () => {
  it("alta antes del cierre: desde el mes del primer gasto", () => {
    expect(registrarFundador([compra("2026-12-10")], null)).toEqual({ desde: "2026-12" });
    expect(textoFundador(leerFundador()!.desde)).toBe("Socio fundador desde diciembre 2026");
    // Ya guardado, no lo cambia un gasto posterior.
    expect(registrarFundador([compra("2027-05-01")], null)?.desde).toBe("2026-12");
  });

  it("quien llega después del cierre no lo es", () => {
    expect(registrarFundador([compra("2027-02-01")], "2027-01-01")).toBeNull();
    expect(registrarFundador([], null)).toBeNull();
  });

  it("en un hogar no cuentan los gastos que cargó otro", () => {
    guardarGastos([compra("2026-12-14", 10, { cargado_por: "otro" })]);
    expect(leerGastosPropios()).toEqual([]);
  });
});
