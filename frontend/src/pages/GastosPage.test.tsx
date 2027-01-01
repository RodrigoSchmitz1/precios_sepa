// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista, dondeComprarLista, leerTicket, obtenerBasicos, obtenerEstadoGastos, obtenerPromosDeProductos } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { Basico, ComercioLeido, Gasto, LineaGasto, ProductoComparado, ResultadoLista, TicketLeido } from "../types";
import { achicarFoto } from "../utils/fotos";
import { guardarConstantes, guardarGastos, hoyEnArgentina, leerGastos } from "../utils/gastos";
import { MAXIMO_RUBROS, agregarRubro, guardarRubros, leerRubros } from "../utils/rubrosNoSuper";
import type { Zona } from "../utils/zona";
import { estadoDePuntos, sumarTicket } from "../api/puntos";
import GastosPage from "./GastosPage";
import { ContextoCuenta, CUENTA_APAGADA, type EstadoDeLaCuenta } from "../contexto/cuenta";

/* Mis gastos (openspec mis-gastos-y-barra-nueva). */

vi.mock("../api/client", () => ({
  leerTicket: vi.fn(),
  cotizarLista: vi.fn(),
  dondeComprarLista: vi.fn(),
  obtenerEstadoGastos: vi.fn(() => Promise.resolve({ fotos: true })),
  obtenerPromosDeProductos: vi.fn(() => Promise.resolve({})),
  obtenerBasicos: vi.fn(() => Promise.resolve([])),
  obtenerInflacionResumen: vi.fn(() => Promise.resolve([{ categoria: "Yerba", variacion_pct: 2 }])),
  obtenerPromosBancarias: vi.fn(() =>
    Promise.resolve({
      promos: [{
        id: "cd", cadenas: ["Carrefour"], entidad: "Carrefour Banco (Cuenta Digital)", medio: "debito", segmento: null, dias: ["viernes"],
        porcentaje: 15, tipo: "descuento", canal: "sucursal", tope: null, tope_periodo: null, compra_minima: null, rubros: null, acumula: "si",
        vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://www.carrefour.com.ar/descuentos-bancarios", revisada: "2026-11-27",
      }],
      revisadas_hasta: "2026-11-27",
    })),
}));
vi.mock("../utils/fotos", () => ({ achicarFoto: vi.fn() }));
vi.mock("../api/puntos", async (original) => {
  const real = await original<typeof import("../api/puntos")>();
  return { ...real, estadoDePuntos: vi.fn(real.estadoDePuntos), sumarTicket: vi.fn(real.sumarTicket) };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ZONA: Zona = { nombre: "Lomas", provincia: "AR-B", latitud: -34.7, longitud: -58.4, cadenas: ["Coto", "Dia"] };

function estadoZona(zona: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

const linea = (descripcion: string, importe: number, id: string | null = null, categoria = "Almacen"): LineaGasto => ({
  descripcion, cantidad: 1, precio_unitario: importe, importe, codigo: id, id_producto: id, nombre: id ? descripcion : null, categoria,
  vinculo: id ? "codigo" : "ninguno",
});

const TICKET: TicketLeido = {
  cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: "SUC68", fecha: "2026-11-20", comprobante: "2068-1", total: 43900,
  lineas: [linea("LECHE", 30000, "1"), linea("PAN", 11500, "2")],
  descuentos: [{ descripcion: "PROMO", importe: 300 }],
};

const texto = (el: Element) => (el.textContent ?? "").replace(/\u00a0/g, " ");

let contenedor: HTMLDivElement;
let raiz: Root;

// Un dia fijo: el mes dice el anio cuando no es el de hoy, y estas pruebas son de 2026.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-29T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

beforeEach(() => {
  window.localStorage.clear();
  // La hoja se dibuja fuera de la raiz: las consultas miran todo el documento.
  contenedor = document.body as HTMLDivElement;
  const montaje = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(montaje);
  vi.mocked(achicarFoto).mockResolvedValue("Zm90bw==");
  vi.mocked(dondeComprarLista).mockResolvedValue({ radio_km: 3, productos: 0, sin_precio_cerca: [], opciones: [] });
  vi.mocked(leerTicket).mockResolvedValue({ legible: true, tipo: "super", ticket: TICKET, constantes: { maximo_fotos: 3, cobertura_minima_comparacion: 0.6 } });
});

afterEach(() => {
  act(() => raiz.unmount());
  document.body.innerHTML = "";
  vi.clearAllMocks();
});

async function mostrar(zona: Zona | null = ZONA) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={estadoZona(zona)}>
          <GastosPage />
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
}

const boton = (texto: string) =>
  [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(texto)) as HTMLButtonElement | undefined;

async function tocar(texto: string) {
  const b = boton(texto);
  if (!b) throw new Error(`No hay botón "${texto}"`);
  await act(async () => b.click());
}

async function elegirFoto() {
  const entrada = contenedor.querySelector<HTMLInputElement>("input[type=file]")!;
  const archivo = new File(["x"], "ticket.jpg", { type: "image/jpeg" });
  Object.defineProperty(entrada, "files", { value: [archivo], configurable: true });
  await act(async () => entrada.dispatchEvent(new Event("change", { bubbles: true })));
}

const HOJA = '[role="dialog"] form';
/** Los campos del formulario de anotar: donde, fecha y monto. */
const camposDe = (selector = HOJA) => {
  const f = contenedor.querySelector<HTMLFormElement>(selector)!;
  return ["input[list]", 'input[type="date"]', 'input[inputmode="decimal"]'].map((c) => f.querySelector<HTMLInputElement>(c)!);
};
const chips = (selector = HOJA) => [...contenedor.querySelector(selector)!.querySelectorAll<HTMLButtonElement>('[aria-label="Rubro"] button')];
const rubroElegido = (selector = HOJA) => chips(selector).find((b) => b.getAttribute("aria-pressed") === "true")?.textContent ?? "";
const elegirRubro = (nombre: string, selector = HOJA) => act(() => chips(selector).find((b) => b.textContent === nombre)!.click());

/** Un botón de "En qué gastaste": los rubros tambien son laminas, arriba. */
const enQueGastaste = (nombre: string) =>
  act(async () => [...document.querySelectorAll<HTMLButtonElement>('[aria-labelledby="titulo-categorias"] button')].find((b) => b.textContent?.includes(nombre))!.click());

const leerMontoDe = (campo: HTMLInputElement) => Number(campo.value.replace(/[$\s.]/g, "").replace(",", "."));

function escribir(campo: HTMLInputElement, valor: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(campo, valor);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Mis gastos", () => {
  it("primera visita: explica y ofrece las dos formas de cargar", async () => {
    await mostrar();
    expect(texto(contenedor)).toContain("Mis gastos");
    expect(boton("Sacar foto del ticket")).toBeTruthy();
    expect(boton("Anotar un monto")).toBeTruthy();
  });

  it("con la lectura de fotos apagada, solo ofrece anotar el monto", async () => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValueOnce({ fotos: false });
    await mostrar();
    expect(boton("Sacar foto del ticket")).toBeUndefined();
    expect(boton("Anotar un monto")).toBeTruthy();
    expect(texto(contenedor)).toContain("Muy pronto vas a poder sacarle una foto al ticket");
  });

  it("el aviso aparece solo la primera vez", async () => {
    await mostrar();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    // arreglos-del-consejo: exacto, sin "no se guarda en ningún lado".
    expect(texto(contenedor)).toContain("Changuito no la guarda");
    expect(texto(contenedor)).toContain("detectar abusos");
    expect(texto(contenedor)).not.toContain("en ningún lado");
    expect(texto(contenedor)).toContain("Google Gemini");
    expect(texto(contenedor)).toContain("Estados Unidos");
    expect(click).not.toHaveBeenCalled();
    await tocar("Soy mayor de 18 y acepto");
    expect(click).toHaveBeenCalledTimes(1);
    await tocar("Sacar foto del ticket");
    expect(click).toHaveBeenCalledTimes(2);
    expect(texto(contenedor)).not.toContain("Antes de la primera foto");
  });

  it("revisión: avisa lo que falta y no guarda sin confirmar", async () => {
    await mostrar();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    await tocar("Soy mayor de 18 y acepto");
    await elegirFoto();
    expect(leerTicket).toHaveBeenCalledWith(["Zm90bw=="]);
    expect(texto(contenedor)).toContain("Revisá el ticket");
    expect(texto(contenedor)).toContain("Faltan $ 2.700 de líneas");
    expect(leerGastos()).toEqual([]);
    await tocar("Está bien, guardar");
    const guardados = leerGastos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ origen: "foto", cadena: "COTO", total: 43900, comprobante: "2068-1" });
    await tocar("Por día");
    expect(texto(contenedor)).toContain("Ahorraste $ 300 en promos");
  });

  it("un ticket ya cargado pide confirmación antes de duplicarlo", async () => {
    guardarGastos([{ id: "a", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-20", comprobante: "2068-1", total: 43900, lineas: [], descuentos: [], creado: 0 }]);
    window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
    await mostrar();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    await elegirFoto();
    await tocar("Está bien, guardar");
    expect(texto(contenedor)).toContain("Este ticket ya está cargado");
    expect(leerGastos()).toHaveLength(1);
    await tocar("Guardar igual");
    expect(leerGastos()).toHaveLength(2);
  });

  it("foto ilegible ofrece otra foto o anotar el monto", async () => {
    window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
    vi.mocked(leerTicket).mockResolvedValue({ legible: false });
    await mostrar();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    await elegirFoto();
    expect(texto(contenedor)).toContain("No pudimos leer el ticket");
    expect(boton("Sacar otra foto")).toBeTruthy();
    expect(boton("Anotar el monto")).toBeTruthy();
  });

  it("límite de pedidos: muestra el mensaje y deja reintentar con las mismas fotos", async () => {
    window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
    vi.mocked(leerTicket).mockRejectedValueOnce(new Error("Hay muchos tickets leyéndose al mismo tiempo. Probá de nuevo en un minuto."));
    await mostrar();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    await elegirFoto();
    expect(texto(contenedor)).toContain("Probá de nuevo en un minuto");
    await tocar("Probar de nuevo");
    expect(leerTicket).toHaveBeenCalledTimes(2);
    expect(vi.mocked(leerTicket).mock.calls[1][0]).toEqual(["Zm90bw=="]);
  });

  it("anotar un monto suma al mes y al súper, en Sin detalle", async () => {
    await mostrar();
    await tocar("Anotar un monto");
    const [supers, fecha, monto] = camposDe();
    escribir(supers, "Carrefour");
    escribir(fecha, "2026-11-20");
    escribir(monto, "25.000");
    await tocar("Guardar");
    expect(leerGastos()[0]).toMatchObject({ origen: "mano", cadena: "Carrefour", total: 25000 });
    expect(texto(contenedor)).toContain("En noviembre gastaste $ 25.000");
    // Un solo monto a mano no tiene nada que repartir: el bloque queda plegado.
    expect(texto(contenedor)).toContain("En qué gastasteCargá un ticket con foto");
  });

  it("el monto se escribe con puntos de miles mientras se tipea (pedido del 05-12)", async () => {
    await mostrar();
    await tocar("Anotar un monto");
    const monto = camposDe()[2];
    escribir(monto, "12000000");
    expect(monto.value).toBe("12.000.000");
    escribir(monto, "12.000.0005");
    expect(monto.value).toBe("120.000.005");
  });

  it("anotar un alquiler: suma al mes aparte del súper, sin Con qué pagaste (gastos-compartidos)", async () => {
    guardarGastos([{
      id: "c", origen: "mano", cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha: "2026-11-10", comprobante: null, total: 90000,
      lineas: [], descuentos: [], creado: 0,
    }]);
    await mostrar();
    await tocar("Anotar un monto");
    elegirRubro("Alquiler y expensas");
    expect(texto(contenedor)).not.toContain("¿Con qué pagaste?");
    const [detalle, fecha, monto] = camposDe();
    escribir(detalle, "Depto");
    escribir(fecha, "2026-11-01");
    escribir(monto, "450.000");
    await tocar("Guardar");
    expect(leerGastos().find((x) => x.rubro)).toMatchObject({ rubro: "alquiler", descripcion: "Depto", total: 450000 });
    expect(texto(contenedor)).toContain("En noviembre gastaste $ 540.000");
    // La pila dice cuanto fue al super y cuanto a otros rubros.
    expect([...contenedor.querySelectorAll("[data-lamina] > button")].map((b) => texto(b))).toEqual(["Alquiler y expensas83% · 1 gasto$ 450.000", "Súper17% · 1 compra$ 90.000"]);
    await tocar("Por día");
    expect(texto(contenedor)).toContain("Alquiler y expensas · Depto");
    expect(texto(contenedor)).toContain("no es del súper");
  });

  it("editar un gasto que no es del súper: monto, rubro y detalle, sin cuenta (bug 05-12)", async () => {
    guardarGastos([{
      id: "a", origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha: "2026-11-01", comprobante: null, total: 450000,
      lineas: [], descuentos: [], creado: 7, rubro: "alquiler", descripcion: "Depto",
    }]);
    await mostrar();
    await tocar("Por día");
    await tocar("Editar este gasto");
    const formulario = () => contenedor.querySelector<HTMLFormElement>("details form")!;
    const [detalle, fecha, monto] = camposDe("details form");
    // El formulario arranca con lo guardado.
    expect([detalle.value, fecha.value, leerMontoDe(monto)]).toEqual(["Depto", "2026-11-01", 450000]);
    expect(rubroElegido("details form")).toBe("Alquiler y expensas");
    elegirRubro("Servicios", "details form");
    escribir(detalle, "Luz");
    escribir(monto, "480.000");
    await act(async () => formulario().querySelector<HTMLButtonElement>('button[type="submit"]')!.click());
    const [g] = leerGastos();
    expect(g).toMatchObject({ id: "a", creado: 7, origen: "mano", cadena: "", rubro: "servicios", descripcion: "Luz", total: 480000, fecha: "2026-11-01" });
    expect(g.actualizado).toEqual(expect.any(Number));
    expect(texto(contenedor)).not.toContain("Editar el gasto");
    expect(texto(contenedor)).toContain("$ 480.000");
  });

  it("editar un gasto a mano del súper también deja cambiar súper y monto", async () => {
    guardarGastos([{
      id: "c", origen: "mano", cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha: "2026-11-10", comprobante: null, total: 90000,
      lineas: [], descuentos: [], creado: 0,
    }]);
    await mostrar();
    await tocar("Por día");
    await tocar("Editar este gasto");
    const [cadena, , monto] = camposDe("details form");
    escribir(cadena, "Día");
    escribir(monto, "95.000");
    await act(async () => contenedor.querySelector<HTMLButtonElement>('details form button[type="submit"]')!.click());
    expect(leerGastos()[0]).toMatchObject({ id: "c", cadena: "Día", total: 95000, rubro: null });
  });

  it("los gastos de foto no se editan a mano: su total sale del ticket", async () => {
    guardarGastos([{
      id: "f", origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-10", comprobante: "1", total: 30000,
      lineas: [linea("LECHE", 30000, "1")], descuentos: [], creado: 0,
    }]);
    await mostrar();
    await tocar("Por día");
    expect(boton("Editar este gasto")).toBeUndefined();
  });

  it("tus rubros: renombrar, agregar, nombre repetido y sacar con confirmación (gastos-compartidos)", async () => {
    guardarGastos([
      { id: "a", origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha: "2026-11-01", comprobante: null, total: 450000, lineas: [], descuentos: [], creado: 0, rubro: "alquiler", descripcion: null },
      { id: "s", origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha: "2026-11-02", comprobante: null, total: 30000, lineas: [], descuentos: [], creado: 1, rubro: "servicios", descripcion: "Luz" },
    ]);
    await mostrar();
    const tarjeta = () => contenedor.querySelector<HTMLElement>('section[aria-label="Tus rubros"]')!;
    const tocarEn = async (t: string) => {
      const b = [...tarjeta().querySelectorAll("button")].find((x) => x.textContent?.startsWith(t));
      if (!b) throw new Error(`No hay botón "${t}"`);
      await act(async () => b.click());
    };
    // Renombrar Servicios: el gasto de luz pasa a decir "Luz y gas · Luz".
    await tocarEn("Editar Servicios");
    escribir(tarjeta().querySelector<HTMLInputElement>("form input")!, "Luz y gas");
    await tocarEn("Guardar");
    await tocar("Por día");
    expect(texto(contenedor)).toContain("Luz y gas · Luz");
    // Agregar uno con un nombre repetido no deja; con uno nuevo, sí.
    const nuevo = () => [...tarjeta().querySelectorAll<HTMLInputElement>("form input")].at(-1)!;
    escribir(nuevo(), "salud");
    await tocarEn("Agregar");
    expect(texto(tarjeta())).toContain("Ya hay un rubro con ese nombre.");
    escribir(nuevo(), "Gimnasio");
    await tocarEn("Agregar");
    expect(texto(tarjeta())).toContain("Gimnasio");
    // Sacar Alquiler: avisa que su gasto pasa a Otros gastos y el total no cambia.
    await tocarEn("Sacar Alquiler y expensas");
    expect(texto(tarjeta())).toContain("Su gasto pasa a «Otros gastos», con el mismo monto.");
    await tocarEn("Sí, sacar");
    expect(leerGastos().find((g) => g.id === "a")).toMatchObject({ rubro: "otros", total: 450000 });
    expect(texto(contenedor)).toContain("En noviembre gastaste $ 480.000");
    expect(texto(tarjeta())).not.toContain("Alquiler y expensas");
    // La lista queda guardada: la ve el formulario de anotar.
    await tocar("Anotar un monto");
    const opciones = chips().map((b) => b.textContent);
    expect(opciones).toContain("Gimnasio");
    expect(opciones).toContain("Luz y gas");
    expect(opciones.some((o) => o?.includes("Alquiler"))).toBe(false);
  });

  it("un mes con tickets: total, comparación con el anterior y por súper", async () => {
    const g = (cadena: string, fecha: string, total: number): Gasto => ({
      id: `${cadena}${fecha}`, origen: "foto", cadena, cadenas_sepa: [cadena], sucursal: null, fecha, comprobante: null, total,
      lineas: [linea("X", total)], descuentos: [], creado: 0,
    });
    guardarGastos([g("Coto", "2026-11-03", 120000), g("Dia", "2026-11-10", 60000), g("Coto", "2026-10-15", 150000)]);
    await mostrar();
    expect(texto(contenedor)).toContain("En noviembre gastaste $ 180.000");
    expect(texto(contenedor)).toContain("20% más que el mes anterior");
    await act(async () => [...contenedor.querySelectorAll<HTMLButtonElement>('[aria-labelledby="titulo-categorias"] button')].find((b) => b.textContent === "Súper")!.click());
    expect(texto(contenedor)).toContain("Coto1 compra");
  });

  it("al abrir un ticket compara con la cadena más barata de la zona", async () => {
    guardarConstantes({ cobertura_minima_comparacion: 0.6 });
    guardarGastos([{
      id: "t", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-20", comprobante: null, total: 40000,
      lineas: [linea("A", 20000, "a"), linea("B", 16000, "b"), linea("C", 4000)], descuentos: [], creado: 0,
    }]);
    const cot: ResultadoLista = {
      productos: [], no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null,
      zona: { cadenas: [{ cadena: "Día", total: 31000, productos_con_precio: 2, completa: true, faltan: [] }], combinando_cadenas: 0, no_en_zona: [], mas_barato: {} },
    };
    vi.mocked(cotizarLista).mockResolvedValue(cot);
    await mostrar();
    await tocar("Por día");
    const detalle = contenedor.querySelector('[aria-label="Movimientos"] details') as HTMLDetailsElement;
    await act(async () => {
      detalle.open = true;
      detalle.dispatchEvent(new Event("toggle"));
    });
    expect(cotizarLista).toHaveBeenCalledWith([{ id_producto: "a", cantidad: 1 }, { id_producto: "b", cantidad: 1 }], ["Coto", "Dia"]);
    expect(texto(detalle)).toContain("En Día salían $ 31.000");
    expect(texto(detalle)).toContain("A precio de lista, sin promos");
  });

  it("si la más barata con todo cobra más que el ticket, no dice que compró en la más barata", async () => {
    guardarConstantes({ cobertura_minima_comparacion: 0.6 });
    guardarGastos([{
      id: "t", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-20", comprobante: null, total: 6700,
      lineas: [linea("A", 3300, "a"), linea("B", 1900, "b"), linea("C", 1500, "c")], descuentos: [], creado: 0,
    }]);
    vi.mocked(cotizarLista).mockResolvedValue({
      productos: [], no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null,
      zona: { cadenas: [
        { cadena: "Market (Carrefour)", total: 10085, productos_con_precio: 3, completa: true, faltan: [] },
        { cadena: "Coto", total: 8139, productos_con_precio: 2, completa: false, faltan: [] },
      ], combinando_cadenas: 0, no_en_zona: [], mas_barato: {} },
    });
    await mostrar();
    await tocar("Por día");
    const detalle = contenedor.querySelector('[aria-label="Movimientos"] details') as HTMLDetailsElement;
    await act(async () => {
      detalle.open = true;
      detalle.dispatchEvent(new Event("toggle"));
    });
    expect(texto(detalle)).toContain("Ningún súper de tu zona tenía estos productos más baratos");
    expect(texto(detalle)).toContain("Market (Carrefour)");
    expect(texto(detalle)).not.toContain("Compraste en el súper");
  });

  describe("tu mes en los súper de tu zona (promos-navegables-y-mes-en-gastos)", () => {
    const sucursal = (cadena: string, ids: string[], subtotal: number) => ({
      id: cadena, cadena, nombre_sucursal: cadena, direccion: null, localidad: "Lomas", provincia: "AR-B", latitud: 0, longitud: 0,
      distancia_km: 1, subtotal,
      productos: ids.map((id) => ({ id_producto: id, descripcion: id === "a" ? "LECHE" : "PAN", cantidad: 1, precio_unitario: 1, costo: 1 })),
    });
    const conTickets = () => {
      guardarConstantes({ cobertura_minima_comparacion: 0.6 });
      guardarGastos([
        { id: "1", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-03", comprobante: "1", total: 30000,
          lineas: [linea("LECHE", 30000, "a")], descuentos: [], creado: 0 },
        { id: "2", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-20", comprobante: "2", total: 12000,
          lineas: [linea("PAN", 10000, "b"), linea("BOLSA", 2000)], descuentos: [], creado: 0 },
      ]);
    };

    it("la más barata y mezclando dos", async () => {
      conTickets();
      vi.mocked(dondeComprarLista).mockResolvedValue({
        radio_km: 3, productos: 2, sin_precio_cerca: [],
        opciones: [
          { max_sucursales: 1, total: 36000, productos_cubiertos: 2, distancia_suma_km: 1, sucursales: [sucursal("Día", ["a", "b"], 36000)] },
          { max_sucursales: 2, total: 33000, productos_cubiertos: 2, distancia_suma_km: 2,
            sucursales: [sucursal("Día", ["a"], 25000), sucursal("Coto", ["b"], 8000)] },
        ],
      });
      await mostrar();
      expect(dondeComprarLista).toHaveBeenCalledWith([{ id_producto: "a", cantidad: 1 }, { id_producto: "b", cantidad: 1 }], ZONA.latitud, ZONA.longitud, 3);
      const t = texto(contenedor);
      expect(t).toContain("En Día, tus 2 productos del mes salían $ 36.000: $ 4.000 menos que los $ 40.000");
      expect(t).toContain("A precio de lista, sin promos");
      expect(t).toContain("Mezclando Día y Coto$ 33.000$ 3.000 menos que solo en Día");
      await tocar("Qué llevar de cada uno");
      expect(texto(contenedor)).toContain("En Coto · 1 producto");
    });

    it("sin zona invita a elegirla y no pide nada", async () => {
      conTickets();
      await mostrar(null);
      expect(texto(contenedor)).toContain("Elegí tu zona arriba y te decimos en qué súper te salía más barato");
      expect(dondeComprarLista).not.toHaveBeenCalled();
    });

    it("poco reconocido: lo dice y no compara", async () => {
      guardarConstantes({ cobertura_minima_comparacion: 0.6 });
      guardarGastos([{ id: "1", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-11-03", comprobante: "1",
        total: 50000, lineas: [linea("LECHE", 10000, "a"), linea("VARIOS", 40000)], descuentos: [], creado: 0 }]);
      await mostrar();
      expect(texto(contenedor)).toContain("Reconocimos 20% de lo que compraste este mes");
      expect(dondeComprarLista).not.toHaveBeenCalled();
    });

    it("un mes solo con gastos a mano no muestra la comparación", async () => {
      guardarConstantes({ cobertura_minima_comparacion: 0.6 });
      guardarGastos([{ id: "m", origen: "mano", cadena: "Dia", cadenas_sepa: [], sucursal: null, fecha: "2026-11-03", comprobante: null,
        total: 5000, lineas: [], descuentos: [], creado: 0 }]);
      await mostrar();
      expect(contenedor.querySelector('[aria-label="Tu mes en los súper de tu zona"]')).toBeNull();
    });
  });

  describe("para volver (mis-gastos-para-volver)", () => {
    // Tres productos que se repiten en dos tickets de este mes: la compra habitual.
    const conHabitual = () => {
      guardarConstantes({ cobertura_minima_comparacion: 0.6 });
      const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
      const lineas = [linea("YERBA", 5000, "y"), linea("ACEITE", 4000, "a"), linea("PAN", 1000, "p")];
      guardarGastos([
        { id: "1", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: hoy, comprobante: "1", total: 10000, lineas, descuentos: [], creado: 1 },
        { id: "2", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: hoy, comprobante: "2", total: 10000, lineas, descuentos: [], creado: 2 },
      ]);
    };
    const promo = (id: string) => ({
      id_producto: id, descripcion: id, cadena: "Día", nombre_sucursal: "S", calle: "Rivadavia", numero: "1", barrio: null,
      localidad: "Lomas", provincia: "AR-B", latitud: 0, longitud: 0, distancia_km: 1, otras_sucursales_cerca: 0,
      precio_lista: 5000, precio_promo: 4000, descuento_pct: 20, leyenda: null, nivel_evidencia: "leyenda" as const,
      vigente_hasta: null, requiere_compra_multiple: false,
    });

    it("lo que comprás seguido en promo cerca y dónde te conviene la próxima compra", async () => {
      conHabitual();
      vi.mocked(obtenerPromosDeProductos).mockResolvedValue({ y: [promo("y")], a: [promo("a")] });
      vi.mocked(dondeComprarLista).mockResolvedValue({
        radio_km: 3, productos: 3, sin_precio_cerca: [],
        opciones: [{ max_sucursales: 1, total: 9500, productos_cubiertos: 3, distancia_suma_km: 1, sucursales: [{
          id: "d", cadena: "Día", nombre_sucursal: "D", direccion: null, localidad: "Lomas", provincia: "AR-B", latitud: 0, longitud: 0,
          distancia_km: 1, subtotal: 9500, productos: ["y", "a", "p"].map((id) => ({ id_producto: id, descripcion: id, cantidad: 1, precio_unitario: 1, costo: 1 })),
        }] }],
      });
      await mostrar();
      const t = texto(contenedor);
      expect(t).toContain("Para tu próxima compra");
      expect(t).toContain("2 cosas que comprás seguido están en promo cerca");
      expect(t).toContain("Tu compra habitual sale menos en Día: $ 9.500");
      expect(obtenerPromosDeProductos).toHaveBeenCalledWith(["y", "a", "p"], { latitud: ZONA.latitud, longitud: ZONA.longitud });
    });

    it("sin zona invita a elegirla", async () => {
      conHabitual();
      await mostrar(null);
      expect(texto(contenedor)).toContain("Elegí tu zona arriba y te decimos qué de lo que comprás seguido está en promo cerca");
      expect(obtenerPromosDeProductos).not.toHaveBeenCalled();
    });

    it("presupuesto: se pone y avisa cerca del tope", async () => {
      conHabitual();
      await mostrar();
      await tocar("Ponerte un presupuesto para el mes");
      escribir(contenedor.querySelector<HTMLInputElement>("#presupuesto")!, "23.000");
      await tocar("Guardar");
      // Gastó $ 20.000 de $ 23.000: 87 %.
      expect(texto(contenedor)).toContain("87% de tu presupuesto de $ 23.000");
      expect(texto(contenedor)).toContain("Estás cerca del tope: te quedan $ 3.000");
      expect(JSON.parse(window.localStorage.getItem("changuito.presupuesto.v1")!)).toEqual({ monto: 23000 });
    });

    it("compartir el mes", async () => {
      conHabitual();
      await mostrar();
      expect(boton("Compartir el mes")).toBeTruthy();
    });
  });

  describe("mes de ejemplo (ejemplo-para-empezar)", () => {
    const basico = (n: number): Basico => ({
      grupo: n % 2 ? "Almacén" : "Lácteos",
      nombre: `B${n}`,
      producto: {
        id_producto: String(1000 + n), descripcion: `PRODUCTO ${n}`, marca: null, categoria: "Almacen",
        precio_mas_bajo: 1000 + n * 100, precio_mas_alto: 1500 + n * 100,
      } as unknown as ProductoComparado,
    });
    const BASICOS = Array.from({ length: 12 }, (_, i) => basico(i + 1));

    beforeEach(() => {
      vi.mocked(obtenerBasicos).mockResolvedValue(BASICOS);
    });

    it("con cero gastos muestra el ejemplo, sin guardarlo ni ofrecer Excel ni presupuesto", async () => {
      await mostrar();
      expect(texto(contenedor)).toContain("Son datos de ejemplo: 7 tickets por $");
      expect(texto(contenedor)).toContain("Cuando cargues tus tickets, esta página va a mostrar tus compras.");
      expect(texto(contenedor)).toContain("En qué gastaste");
      expect(texto(contenedor)).toContain("Ahorraste");
      expect(texto(contenedor)).toContain("Coto");
      expect(boton("Bajar a Excel")).toBeUndefined();
      expect(boton("Compartir el mes")).toBeUndefined();
      expect(boton("Borrar este gasto")).toBeUndefined();
      expect(leerGastos()).toEqual([]);
      expect(dondeComprarLista).toHaveBeenCalled();
    });

    it("borrar el ejemplo deja la página vacía y no vuelve", async () => {
      await mostrar();
      await tocar("Borrar el ejemplo y empezar");
      expect(texto(contenedor)).not.toContain("Son datos de ejemplo");
      expect(texto(contenedor)).toContain("Cargá cada compra y mirá cuánto gastás");
      act(() => raiz.unmount());
      raiz = createRoot(contenedor);
      await mostrar();
      expect(texto(contenedor)).not.toContain("Son datos de ejemplo");
    });

    it("el primer gasto real reemplaza al ejemplo", async () => {
      await mostrar();
      await tocar("Anotar un monto");
      const [supers, fecha, monto] = camposDe();
      escribir(supers, "Carrefour");
      escribir(fecha, "2026-11-20");
      escribir(monto, "25.000");
      await tocar("Guardar");
      expect(texto(contenedor)).not.toContain("Son datos de ejemplo");
      expect(texto(contenedor)).toContain("En noviembre gastaste $ 25.000");
      expect(leerGastos()).toHaveLength(1);
    });

    it("sin básicos no hay ejemplo", async () => {
      vi.mocked(obtenerBasicos).mockRejectedValue(new Error("x"));
      await mostrar();
      expect(texto(contenedor)).not.toContain("Son datos de ejemplo");
    });
  });

  describe("como app (mis-gastos-como-app)", () => {
    const g = (id: string, cadena: string, fecha: string, total: number): Gasto => ({
      id, origen: "mano", cadena, cadenas_sepa: [cadena], sucursal: null, fecha, comprobante: null, total,
      lineas: [], descuentos: [], creado: Number(id),
    });

    it("tarjeta principal, por súper (en el selector) y movimientos agrupados por día", async () => {
      guardarGastos([g("1", "Coto", "2026-10-03", 30000), g("2", "Coto", "2026-10-20", 30000), g("3", "Dia", "2026-10-20", 30000)]);
      await mostrar();
      const t = texto(contenedor);
      expect(t).toContain("En octubre gastaste $ 90.000");
      // Solo super y sin detalle: una sola lamina con las tres compras.
      expect([...contenedor.querySelectorAll("[data-lamina] > button")].map((b) => texto(b))).toEqual(["Súper100% · 3 compras$ 90.000"]);
      expect(t).toContain("$ 2.903 por día");
      // Sin ahorro no hay indicador de ahorro.
      expect(t).not.toContain("Ahorraste");
      await act(async () => [...contenedor.querySelectorAll<HTMLButtonElement>('[aria-labelledby="titulo-categorias"] button')].find((b) => b.textContent === "Súper")!.click());
      expect(texto(contenedor)).toContain("Coto2 compras");
      await tocar("Por día");
      const encabezados = [...contenedor.querySelectorAll('[aria-label="Movimientos"] h2')].map((h) => h.textContent);
      expect(encabezados).toEqual(["Martes 20 oct", "Sábado 3 oct"]);
    });

    it("con dos meses, se cambia de mes con las flechas", async () => {
      guardarGastos([g("1", "Coto", "2026-10-03", 30000), g("2", "Dia", "2026-09-10", 12000)]);
      await mostrar();
      await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-label="Mes anterior"]')!.click());
      expect(contenedor.querySelector<HTMLButtonElement>('[aria-label="Mes anterior"]')!.disabled).toBe(true);
      expect(texto(contenedor)).toContain("En septiembre gastaste $ 12.000");
    });
  });

  describe("rubros, productos y tu inflación (app-para-el-usuario)", () => {
    const RUBROS = { Yerba: "Infusiones y azúcares", Leche: "Lácteos", Cafe: "Infusiones y azúcares", Fideos: "Almacén" };
    const lin = (id: string, nombre: string, categoria: string, cantidad: number, importe: number): LineaGasto => ({
      descripcion: nombre, cantidad, precio_unitario: importe / cantidad, importe, codigo: id, id_producto: id, nombre, categoria, vinculo: "codigo",
    });
    const foto = (id: string, fecha: string, lineas: LineaGasto[]): Gasto => ({
      id, origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha, comprobante: null,
      total: lineas.reduce((s, l) => s + l.importe, 0), lineas, descuentos: [], creado: Number(id),
    });

    beforeEach(() => {
      vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos: true, rubros: RUBROS });
    });

    it("la dona va por rubro y tocar un rubro muestra sus productos", async () => {
      guardarGastos([
        foto("1", "2026-11-03", [lin("y", "Yerba Playadito 1 kg", "Yerba", 1, 5208), lin("l", "Leche 1 l", "Leche", 3, 4500)]),
        foto("2", "2026-11-10", [lin("y", "Yerba Playadito 1 kg", "Yerba", 2, 10416), lin("c", "Café", "Cafe", 1, 4390)]),
      ]);
      await mostrar();
      expect(texto(contenedor)).toContain("Infusiones y azúcares");
      expect(texto(contenedor)).not.toContain("Yerba Playadito 1 kg×");
      await enQueGastaste("Infusiones y azúcares");
      const t = texto(contenedor);
      expect(t).toMatch(/Yerba playadito 1 kg ×3/i);
      expect(t).toContain("$ 15.624");
    });

    it("la vista Productos suma la misma yerba de dos tickets", async () => {
      guardarGastos([
        foto("1", "2026-11-03", [lin("y", "Yerba Playadito 1 kg", "Yerba", 1, 5208)]),
        foto("2", "2026-11-10", [lin("y", "Yerba Playadito 1 kg", "Yerba", 2, 10416)]),
      ]);
      await mostrar();
      await tocar("Productos");
      expect(texto(contenedor)).toMatch(/Yerba playadito 1 kg ×3 · Coto/i);
    });

    it("con tres productos en los dos meses muestra tu inflación", async () => {
      guardarGastos([
        foto("1", "2026-10-10", [lin("y", "Yerba", "Yerba", 1, 5000), lin("l", "Leche", "Leche", 1, 1500), lin("c", "Café", "Cafe", 1, 4000)]),
        foto("2", "2026-11-10", [lin("y", "Yerba", "Yerba", 1, 5300), lin("l", "Leche", "Leche", 1, 1455), lin("c", "Café", "Cafe", 1, 4000)]),
      ]);
      await mostrar();
      const t = texto(contenedor);
      expect(t).toContain("Tu inflación");
      expect(t).toContain("Sobre 3 productos que compraste los dos meses");
      expect(t).toContain("Lo que más te subió: Yerba");
    });

    it("el botón Ticket de la barra abre la carga a mano si las fotos están apagadas", async () => {
      vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos: false, rubros: RUBROS });
      await act(async () => {
        raiz.render(
          <MemoryRouter initialEntries={["/gastos?cargar=1"]}>
            <ContextoZona.Provider value={estadoZona(ZONA)}>
              <GastosPage />
            </ContextoZona.Provider>
          </MemoryRouter>,
        );
      });
      expect(texto(contenedor)).toContain("Anotar un gasto");
    });
  });

  describe("lo que ahorraste y con qué pagaste (diseno-v2)", () => {
    const aMano = (id: string, fecha: string, total: number, pago?: Gasto["pago"]): Gasto => ({
      id, origen: "mano", cadena: "Carrefour", cadenas_sepa: [], sucursal: null, fecha, comprobante: null, total,
      lineas: [], descuentos: [], creado: Number(id), ...(pago ? { pago } : {}),
    });

    it("muestra el ahorro del banco guardado con cada gasto", async () => {
      guardarGastos([aMano("1", "2026-11-20", 30000, { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 4310 })]);
      await mostrar();
      await tocar("Por día");
      const t = texto(contenedor);
      expect(t).toContain("Lo que ahorraste");
      expect(t).toContain("Promos de tu banco o billetera$ 4.310");
      expect(t).toContain("−$ 4.310 con tu banco (reintegro)");
      expect(t).not.toContain("decí con qué pagaste");
    });

    it("sin gastos con medio de pago, invita a decirlo", async () => {
      guardarGastos([aMano("1", "2026-11-20", 30000)]);
      await mostrar();
      expect(texto(contenedor)).toContain("decí con qué pagaste");
    });

    it("al anotar un gasto con la Cuenta Digital un viernes guarda el ahorro del banco", async () => {
      window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] }));
      guardarGastos([aMano("1", "2026-11-20", 1000)]);
      await mostrar();
      await tocar("Anotar un monto");
      const campos = camposDe();
      const poner = (el: HTMLInputElement | HTMLSelectElement, valor: string) => {
        const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, valor);
        el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
      };
      await act(async () => {
        poner(campos[0], "Carrefour");
        poner(campos[1], "2026-11-27");
        poner(campos[2], "15902");
        poner(contenedor.querySelector<HTMLSelectElement>(`${HOJA} select`)!, "Carrefour Banco (Cuenta Digital)");
      });
      await act(async () => contenedor.querySelector<HTMLButtonElement>(`${HOJA} button[type="submit"]`)!.click());
      const guardado = leerGastos().find((g) => g.total === 15902)!;
      expect(guardado.pago).toMatchObject({ entidad: "Carrefour Banco (Cuenta Digital)", tipo: "descuento", porcentaje: 15, ahorro: 2385, promo_id: "cd" });
    });

    it("al guardar, los gastos de una semana con tope se recalculan en orden (tope-restante-y-reintegro-esperado)", async () => {
      const conTope = (ahorro: number) => ({ entidad: "MODO", tipo: "reintegro" as const, porcentaje: 20, ahorro, promo_id: "modo-semana", tope: 10000, tope_periodo: "semana" as const });
      // El del jueves quedo con mas de lo que el tope dejaba despues del lunes.
      guardarGastos([aMano("1", "2026-11-23", 40000, conTope(8000)), aMano("2", "2026-11-26", 30000, conTope(6000))]);
      await mostrar();
      await tocar("Anotar un monto");
      const campos = camposDe();
      const poner = (el: HTMLInputElement, valor: string) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      await act(async () => {
        poner(campos[0], "Coto");
        poner(campos[1], "2026-11-27");
        poner(campos[2], "5000");
      });
      await act(async () => contenedor.querySelector<HTMLButtonElement>(`${HOJA} button[type="submit"]`)!.click());
      const jueves = leerGastos().find((g) => g.id === "2")!;
      expect(jueves.pago?.ahorro).toBe(2000);
      expect(leerGastos().find((g) => g.id === "1")!.pago?.ahorro).toBe(8000);
    });

    it("al editar el monto de un gasto pagado con el banco, el ahorro se recalcula", async () => {
      window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] }));
      const pago = { entidad: "Carrefour Banco (Cuenta Digital)", tipo: "descuento" as const, porcentaje: 15, ahorro: 150 };
      guardarGastos([{ ...aMano("1", "2026-11-27", 1000), cadena: "Carrefour", pago }]);
      await mostrar();
      await tocar("Por día");
      await tocar("Editar este gasto");
      const monto = camposDe("details form")[2];
      escribir(monto, "2.000");
      await act(async () => contenedor.querySelector<HTMLButtonElement>('details form button[type="submit"]')!.click());
      expect(leerGastos()[0]).toMatchObject({ id: "1", total: 2000, pago: { ...pago, ahorro: 300 } });
    });
  });
});

/* Los paneles (openspec gastos-y-tarjeta-con-otra-cara). */
describe("con otra cara", () => {
  const aMano = (id: string, fecha: string, total: number, extra: Partial<Gasto> = {}): Gasto => ({
    id, origen: "mano", cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha, comprobante: null, total,
    lineas: [], descuentos: [], creado: Number(id), ...extra,
  });
  const conTicket = (id: string, lineas: LineaGasto[]): Gasto =>
    aMano(id, "2026-11-10", lineas.reduce((s, l) => s + l.importe, 0), { origen: "foto", lineas });
  const panel = () => contenedor.querySelector<HTMLElement>('section[aria-label="Resumen del mes"]')!;
  const bloques = () =>
    [...contenedor.querySelectorAll('[aria-labelledby]:not([aria-labelledby="titulo-socios"]), [data-plegado]')].map(
      (s) => (s.hasAttribute("data-plegado") ? "plegado: " : "") + (s.getAttribute("aria-label") ?? s.querySelector("h2")?.firstChild?.textContent),
    );

  it("con presupuesto y reintegros pendientes: el 65 % en la lámina del súper y lo que te tienen que devolver", async () => {
    window.localStorage.setItem("changuito.presupuesto.v1", JSON.stringify({ monto: 400000 }));
    guardarGastos([aMano("1", "2026-11-20", 260000, { pago: { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 12000 } })]);
    await mostrar();
    const t = texto(panel());
    expect(t).toContain("$ 260.000");
    // Con lamina de super, el presupuesto se ve ahi.
    expect(t).not.toContain("De tu presupuesto");
    await tocar("Súper");
    expect(texto(contenedor)).toContain("Te quedan $ 140.000 de tu presupuesto");
    expect(t).toContain("Te tienen que devolver$ 12.000");
    expect(panel().querySelectorAll("[data-etiqueta]").length).toBeLessThanOrEqual(4);
  });

  it("un reintegro que no llegó no cuenta como ahorro, ni en el panel ni en el movimiento", async () => {
    const pago = { entidad: "MODO", tipo: "reintegro" as const, porcentaje: 20, ahorro: 4000, recibido: "no" as const };
    guardarGastos([{ ...aMano("1", "2026-11-20", 20000), pago }]);
    await mostrar();
    await tocar("Por día");
    expect(panel().textContent).not.toContain("Ahorraste");
    expect(contenedor.textContent).toContain("el reintegro no llegó");
    expect(contenedor.textContent).not.toContain("con tu banco (reintegro)");
  });

  it("Desde Mis gastos: el panel lleva a Tu mes, y no hay racha", async () => {
    guardarGastos([aMano("1", "2026-11-20", 25000), aMano("2", "2026-11-13", 1000)]);
    await mostrar();
    expect(panel().querySelector('a[href="/mes"]')!.textContent).toContain("Ver tu mes");
    expect(contenedor.textContent).not.toContain("semanas seguidas");
  });

  it("sin presupuesto ni otros datos no hay indicadores", async () => {
    guardarGastos([aMano("1", "2026-11-20", 260000)]);
    await mostrar();
    expect(panel().querySelectorAll("[data-etiqueta]")).toHaveLength(0);
  });

  it("presupuesto sin lámina de súper: es un indicador, y pasado se avisa sin abrir nada", async () => {
    window.localStorage.setItem("changuito.presupuesto.v1", JSON.stringify({ monto: 2000 }));
    vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos: true, rubros: { A: "Almacén", L: "Lácteos" } });
    guardarGastos([conTicket("1", [linea("LECHE", 3000, "a", "L"), linea("FIDEOS", 1000, "b", "A")])]);
    await mostrar();
    expect(texto(panel())).toContain("De tu presupuesto200%");
    expect(texto(panel())).toContain("Te pasaste del presupuesto por $ 2.000.");
    vi.mocked(obtenerEstadoGastos).mockImplementation(() => Promise.resolve({ fotos: true }));
  });

  it("usuario nuevo con un solo gasto: los movimientos y abajo los bloques vacíos, en una línea", async () => {
    guardarGastos([aMano("1", "2026-11-20", 25000)]);
    await mostrar();
    expect(bloques()).toEqual([
      "plegado: En qué gastaste",
      "plegado: Lo que ahorraste",
      "plegado: Lo que más compraste",
      "plegado: Tu inflación",
    ]);
    // Tocar la línea abre la carga del monto.
    await tocar("Para verlo, decí con qué pagaste");
    expect(texto(contenedor)).toContain("Anotar un gasto");
  });

  it("los bloques con datos van en el orden de la spec, y los reintegros en su hoja", async () => {
    guardarGastos([
      conTicket("1", [linea("LECHE", 3000, "a")]),
      aMano("2", "2026-11-12", 9000, { pago: { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 900 } }),
    ]);
    await mostrar(null);
    expect(bloques().slice(0, 3)).toEqual(["En qué gastaste", "Lo que ahorraste", "Lo que más compraste"]);
    expect(bloques().at(-1)).toBe("plegado: Tu inflación");
    expect(texto(contenedor)).toContain("Faltan tickets de dos meses");
    await tocar("Te tienen que devolver");
    expect(texto(document.querySelector('[role="dialog"]')!)).toContain("MODO");
  });

  it("ningún bloque tiene más de una frase fuera de lo plegado", async () => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos: true, rubros: { Almacen: "Almacén" } });
    vi.mocked(dondeComprarLista).mockResolvedValue({ radio_km: 3, productos: 0, sin_precio_cerca: [], opciones: [] });
    const lineas = [linea("A", 3000, "a"), linea("B", 2000, "b"), linea("C", 1000, "c")];
    guardarGastos([conTicket("1", lineas), { ...conTicket("2", lineas), fecha: "2026-10-10" }]);
    await mostrar();
    const secciones = [...contenedor.querySelectorAll("section[aria-labelledby]")];
    expect(secciones.length).toBeGreaterThan(3);
    for (const s of secciones) {
      const frases = [...s.querySelectorAll("p")].filter((p) => !p.closest("details, li")).filter((p) => p.textContent!.trim().endsWith("."));
      expect(frases.map((f) => f.textContent), s.querySelector("h2")?.textContent ?? "").toHaveLength(Math.min(frases.length, 1));
    }
  });

  it("Otros despliega los 4 rubros que agrupa y siguen siendo 8 barras", async () => {
    const rubros = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`C${i}`, `Rubro ${i}`]));
    vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos: true, rubros });
    guardarGastos([conTicket("1", Array.from({ length: 11 }, (_, i) => linea(`P${i}`, (11 - i) * 1000, String(i), `C${i}`)))]);
    await mostrar();
    const barras = () => contenedor.querySelectorAll('ul[aria-label="Gasto por rubro"] > li');
    expect(barras()).toHaveLength(8);
    expect(barras()[0].textContent).toContain("17%");
    await enQueGastaste("Otros");
    const dentro = [...contenedor.querySelectorAll('ul[aria-label="Rubros que junta Otros"] > li')].map((li) => texto(li));
    expect(dentro).toEqual(["Rubro 7$ 4.000", "Rubro 8$ 3.000", "Rubro 9$ 2.000", "Rubro 10$ 1.000"]);
  });

  it("si la API todavía no tiene los rubros, los espera con un segundo pedido", async () => {
    let llegan = () => {};
    const espera = new Promise<{ fotos: boolean; rubros: Record<string, string> }>((resolver) => {
      llegan = () => resolver({ fotos: false, rubros: { Yerba: "Infusiones" } });
    });
    // Sin esperar contesta que faltan; con esperar, cuando estan.
    vi.mocked(obtenerEstadoGastos).mockImplementation((esperar) =>
      esperar ? espera : Promise.resolve({ fotos: false, rubros: {}, rubros_pendientes: true })
    );
    try {
      guardarGastos([conTicket("1", [linea("YERBA", 3000, "a", "Yerba")])]);
      await mostrar();
      const barras = () => texto(contenedor.querySelector('ul[aria-label="Gasto por rubro"]') as HTMLElement);
      expect(barras()).toContain("Yerba");
      await act(async () => llegan());
      expect(barras()).toContain("Infusiones");
    } finally {
      vi.mocked(obtenerEstadoGastos).mockImplementation(() => Promise.resolve({ fotos: true }));
    }
  });

  it("con la API demorada hay esqueletos y no textos de carga", async () => {
    guardarConstantes({ cobertura_minima_comparacion: 0.6 });
    guardarGastos([conTicket("1", [linea("A", 3000, "a")])]);
    vi.mocked(dondeComprarLista).mockReturnValue(new Promise(() => {}));
    await mostrar();
    expect(contenedor.querySelector('[aria-label="Tu mes en los súper de tu zona"] [role="status"]')).toBeTruthy();
    expect(texto(contenedor)).not.toContain("Comparando tu mes");
  });

  it("mientras llegan los básicos del ejemplo hay un esqueleto", async () => {
    vi.mocked(obtenerBasicos).mockReturnValue(new Promise(() => {}));
    await mostrar();
    expect(contenedor.querySelector('[data-esqueleto] [role="status"]')).toBeTruthy();
  });

  describe("ticket leído", () => {
    const VEINTE = Array.from({ length: 20 }, (_, i) => linea(`PRODUCTO ${i}`, 1000, i < 15 ? String(i + 1) : null));
    async function guardarTicket() {
      window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
      vi.mocked(leerTicket).mockResolvedValue({
        legible: true, tipo: "super", ticket: { ...TICKET, total: 20000, lineas: VEINTE, descuentos: [] },
        constantes: { maximo_fotos: 3, cobertura_minima_comparacion: 0.6 },
      });
      await mostrar();
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
      await tocar("Sacar foto del ticket");
      await elegirFoto();
      await tocar("Está bien, guardar");
    }
    const leido = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="Ticket leído"]')!;
    const enPantalla = async (t: string) =>
      act(async () => [...leido().querySelectorAll("button")].find((b) => b.textContent!.startsWith(t))!.click());

    it("aparecen las 20 líneas, 15 marcadas, y se saltea hasta el resumen", async () => {
      await guardarTicket();
      expect(leido().querySelectorAll("[data-linea]")).toHaveLength(20);
      expect(leido().querySelectorAll("[data-vinculado]")).toHaveLength(15);
      await enPantalla("Saltear");
      expect(texto(leido())).toContain("15 de 20 productos reconocidos");
      expect(leido().querySelectorAll("[data-linea]")).toHaveLength(0);
      await enPantalla("Listo");
      expect(leido()).toBeNull();
    });

    it("sola termina en el resumen", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      await guardarTicket();
      await act(async () => vi.advanceTimersByTime(5000));
      expect(texto(leido())).toContain("15 de 20 productos reconocidos");
      vi.useRealTimers();
    });

    it("con Reducir movimiento va directo al resumen", async () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
      await guardarTicket();
      expect(leido().querySelectorAll("[data-linea]")).toHaveLength(0);
      expect(texto(leido())).toContain("15 de 20 productos reconocidos");
      vi.unstubAllGlobals();
    });

    it("Ver el gasto cierra la pantalla y abre ese movimiento", async () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
      await guardarTicket();
      await enPantalla("Ver el gasto");
      await act(async () => new Promise((r) => setTimeout(r, 10)));
      expect(leido()).toBeNull();
      expect(contenedor.querySelector<HTMLDetailsElement>(`#gasto-${leerGastos()[0].id} details`)!.open).toBe(true);
      vi.unstubAllGlobals();
    });
  });

  describe("los puntos en el resultado (resultado-del-ticket)", () => {
    const NOMBRE = { singular: "punto Changuito", plural: "puntos Changuito" };
    const activo = (si: boolean) => vi.mocked(estadoDePuntos).mockResolvedValue({ activo: si, nombre: NOMBRE } as Awaited<ReturnType<typeof estadoDePuntos>>);
    const SUMA = { activo: true, suma: true, puntos: 7, doble: false } as unknown as Awaited<ReturnType<typeof sumarTicket>>;
    const dialogo = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="Ticket leído"]');
    const listo = () => act(async () => [...dialogo()!.querySelectorAll("button")].find((b) => b.textContent === "Listo")!.click());
    const renglon = () => contenedor.querySelector('#cargar-gasto [role="status"]')?.textContent ?? "";
    const veces = (t: string) => texto(document.body).split(t).length - 1;

    beforeEach(() => {
      vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
      window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
      vi.mocked(leerTicket).mockResolvedValue({
        legible: true, tipo: "super", ticket: { ...TICKET, cuit_comercio: "30-54808315-6", cae: "76123456789012" },
        constantes: { maximo_fotos: 3, cobertura_minima_comparacion: 0.6 },
      });
      activo(true);
      vi.mocked(sumarTicket).mockResolvedValue(SUMA);
    });
    afterEach(() => {
      vi.mocked(estadoDePuntos).mockReset();
      vi.mocked(sumarTicket).mockReset();
      vi.unstubAllGlobals();
    });

    async function guardar(otraVez = false) {
      if (!otraVez) {
        await act(async () => {
          raiz.render(
            <MemoryRouter>
              <ContextoCuenta.Provider value={{ ...CUENTA_APAGADA, activo: true, cuenta: CON_CUENTA }}>
                <ContextoZona.Provider value={estadoZona(null)}>
                  <GastosPage />
                </ContextoZona.Provider>
              </ContextoCuenta.Provider>
            </MemoryRouter>,
          );
        });
      }
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
      await tocar("Sacar foto del ticket");
      await elegirFoto();
      await tocar("Está bien, guardar");
      if (otraVez && boton("Guardar igual")) await tocar("Guardar igual");
    }
    const CON_CUENTA = {
      uid: "ro", nombre: "Ro", espacio: "p_ro", espacio_personal: "p_ro", hogar: null,
      ultima_version: 0, ultima_vez: null, estudios: { acepta: false, version: null, fecha: null, vigente: false }, version_texto_estudios: "2026-12-04",
    };

    it("lo que sumó se ve en el resultado, y no se repite al cerrar", async () => {
      await guardar();
      expect(texto(dialogo()!)).toContain("+7 puntos Changuito");
      expect(veces("+7 puntos Changuito")).toBe(1);
      await listo();
      expect(renglon()).toBe("");
    });

    it("lo que no sumó dice por qué", async () => {
      vi.mocked(sumarTicket).mockResolvedValue({ activo: true, suma: false, mensaje: "Este ticket ya sumó." } as unknown as Awaited<ReturnType<typeof sumarTicket>>);
      await guardar();
      expect(texto(dialogo()!)).toContain("Este ticket ya sumó.");
    });

    it("con los puntos apagados no se lee la palabra puntos", async () => {
      activo(false);
      await guardar();
      expect(texto(dialogo()!)).not.toMatch(/puntos/i);
      expect(sumarTicket).not.toHaveBeenCalled();
    });

    it("si se cierra antes de la respuesta, el mensaje aparece junto al botón de la foto", async () => {
      let responder!: (r: typeof SUMA) => void;
      vi.mocked(sumarTicket).mockReturnValue(new Promise((r) => (responder = r)));
      await guardar();
      await listo();
      await act(async () => responder(SUMA));
      expect(renglon()).toBe("+7 puntos Changuito");
    });

    it("la respuesta del primer ticket no se muestra como del segundo", async () => {
      let responderPrimero!: (r: typeof SUMA) => void;
      vi.mocked(sumarTicket)
        .mockReturnValueOnce(new Promise((r) => (responderPrimero = r)))
        .mockReturnValueOnce(new Promise(() => {}));
      await guardar();
      await listo();
      await guardar(true);
      await act(async () => responderPrimero(SUMA));
      expect(dialogo()).not.toBeNull();
      expect(texto(dialogo()!)).not.toMatch(/puntos/i);
    });
  });
});

/* La cuenta y el hogar en Mis gastos (openspec gastos-compartidos, seccion 4). */
describe("cuenta y hogar", () => {
  async function mostrarConCuenta(cuenta: Partial<EstadoDeLaCuenta>) {
    await act(async () => {
      raiz.render(
        <MemoryRouter>
          <ContextoCuenta.Provider value={{ ...CUENTA_APAGADA, ...cuenta }}>
            <ContextoZona.Provider value={estadoZona(ZONA)}>
              <GastosPage />
            </ContextoZona.Provider>
          </ContextoCuenta.Provider>
        </MemoryRouter>,
      );
    });
  }

  it("con el interruptor apagado no hay cuenta ni hogar, y ningún pedido lleva los gastos", async () => {
    const quiere = vi.fn(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("fetch", quiere);
    guardarGastos([{ id: "a", origen: "mano", cadena: "Día", cadenas_sepa: [], sucursal: null, fecha: "2026-12-01", comprobante: null, total: 1000, lineas: [], descuentos: [], creado: 1 }]);
    await mostrarConCuenta({});
    const t = texto(contenedor);
    expect(t).not.toContain("Tu cuenta");
    expect(t).not.toContain("Compartir con mi hogar");
    expect(t).toContain("Tus gastos quedan solo en este teléfono.");
    await tocar("Por día");
    await tocar("Borrar este gasto");
    await tocar("Sí, borrar");
    // Solo se pregunta si los puntos estan prendidos (sin datos de la persona); nada mas sale.
    expect((quiere.mock.calls as unknown as [string][]).map(([url]) => url).filter((url) => !url.endsWith("/puntos/estado"))).toEqual([]);
    vi.unstubAllGlobals();
  });

  it("en un hogar cada movimiento dice quién pagó, y borrar avisa que es para todo el hogar", async () => {
    const cuenta = {
      uid: "ro", nombre: "Rodrigo", espacio: "h1", espacio_personal: "p_ro",
      hogar: { id: "h1", miembros: [{ uid: "ro", nombre: "Rodrigo" }, { uid: "so", nombre: "Sofía" }] },
      ultima_version: 0, ultima_vez: null, estudios: { acepta: false, version: null, fecha: null, vigente: false }, version_texto_estudios: "2026-12-04",
    };
    localStorage.setItem("changuito.cuenta.v1", JSON.stringify(cuenta));
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("sin red"))));
    guardarGastos([{ id: "a", origen: "mano", cadena: "Día", cadenas_sepa: [], sucursal: null, fecha: "2026-12-01", comprobante: null, total: 30000, lineas: [], descuentos: [], creado: 1, pago_de: "ro", reparto: null }]);
    await mostrarConCuenta({ activo: true, cuenta });
    await tocar("Por día");
    const t = texto(contenedor);
    expect(t).toContain("Pagó Rodrigo · mitad y mitad");
    expect(contenedor.querySelector('[aria-label="Saldo del hogar"]')).toBeTruthy();
    expect(t).toContain("Sofía le debe $ 15.000 a Rodrigo");
    expect(t).toContain("Tus gastos se guardan en tu cuenta y los ve tu hogar.");
    await tocar("Borrar este gasto");
    expect(texto(contenedor)).toContain("Se borra para todo el hogar");
    await tocar("Sí, borrar");
    expect(leerGastos()).toEqual([]);
    expect(JSON.parse(localStorage.getItem("changuito.pendientes.v1") ?? "[]")).toEqual([{ espacio: "h1", id: "a", tipo: "gasto", borrado: true }]);
    vi.unstubAllGlobals();
  });

  it("en un hogar, editar el monto y quién pagó de un alquiler queda pendiente de subir y cambia el saldo (bug 05-12)", async () => {
    const cuenta = {
      uid: "ro", nombre: "Rodrigo", espacio: "h1", espacio_personal: "p_ro",
      hogar: { id: "h1", miembros: [{ uid: "ro", nombre: "Rodrigo" }, { uid: "so", nombre: "Sofía" }] },
      ultima_version: 0, ultima_vez: null, estudios: { acepta: false, version: null, fecha: null, vigente: false }, version_texto_estudios: "2026-12-04",
    };
    localStorage.setItem("changuito.cuenta.v1", JSON.stringify(cuenta));
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("sin red"))));
    guardarGastos([{
      id: "a", origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha: "2026-12-01", comprobante: null, total: 400000,
      lineas: [], descuentos: [], creado: 1, rubro: "alquiler", descripcion: null, pago_de: "ro", reparto: null,
    }]);
    await mostrarConCuenta({ activo: true, cuenta });
    expect(texto(contenedor)).toContain("Sofía le debe $ 200.000 a Rodrigo");
    // Una sola edición: el formulario completo trae quién pagó; no hace falta el botón aparte.
    await tocar("Por día");
    expect(boton("Cambiar quién pagó o el reparto")).toBeUndefined();
    await tocar("Editar este gasto");
    const form = contenedor.querySelector<HTMLFormElement>("details form")!;
    const monto = camposDe("details form")[2];
    escribir(monto, "500.000");
    const quien = [...form.querySelectorAll<HTMLSelectElement>("select")].find((s) => s.closest("label")?.textContent?.includes("¿Quién pagó?"))!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(quien, "so");
      quien.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await act(async () => form.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());
    expect(leerGastos()[0]).toMatchObject({ id: "a", total: 500000, rubro: "alquiler", pago_de: "so" });
    expect(JSON.parse(localStorage.getItem("changuito.pendientes.v1") ?? "[]")).toEqual([{ espacio: "h1", id: "a", tipo: "gasto", borrado: false }]);
    expect(texto(contenedor)).toContain("Rodrigo le debe $ 250.000 a Sofía");
    vi.unstubAllGlobals();
  });
});


/* Carga rapida en Mis gastos (openspec carga-rapida-en-gastos). */
describe("carga rápida", () => {
  const noSuper = (id: string, rubro: string, descripcion: string, fecha: string, total: number, creado: number, extra: Partial<Gasto> = {}): Gasto => ({
    id, origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha, comprobante: null, total, lineas: [], descuentos: [], creado, rubro, descripcion, ...extra,
  });
  const campos = () => camposDe();
  // Otros tests de este archivo reemplazan HTMLInputElement.prototype.click: las casillas se tocan con un evento.
  const marcar = (casilla: HTMLInputElement) => act(async () => casilla.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  const guardarFormulario = () => act(async () => contenedor.querySelector<HTMLButtonElement>(`${HOJA} button[type="submit"]`)!.click());

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T15:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("Edenor vuelve a Servicios con el monto anterior de guía", async () => {
    guardarGastos([noSuper("e", "servicios", "Edenor", "2026-11-05", 18500, 1)]);
    await mostrar();
    await tocar("Anotar un monto");
    const [donde, , monto] = campos();
    escribir(donde, "edenor");
    expect(rubroElegido()).toBe("Servicios");
    expect(monto.placeholder.replace(/\u00a0/g, " ")).toBe("$ 18.500");
    expect(monto.value).toBe("");
    escribir(donde, "Coto");
    expect(rubroElegido()).toBe("Súper");
  });

  it("repetir completa con la fecha de hoy y guarda uno nuevo", async () => {
    guardarGastos([noSuper("d", "delivery", "Pedidos Ya", "2026-12-01", 12000, 1)]);
    await mostrar();
    await tocar("Anotar un monto");
    await tocar("Pedidos Ya");
    const [donde, fecha, monto] = campos();
    expect([donde.value, fecha.value, leerMontoDe(monto), rubroElegido()]).toEqual(["Pedidos Ya", "2026-12-07", 12000, "Delivery y comida"]);
    await guardarFormulario();
    expect(leerGastos().map((g) => [g.fecha, g.total, g.descripcion])).toEqual([
      ["2026-12-01", 12000, "Pedidos Ya"],
      ["2026-12-07", 12000, "Pedidos Ya"],
    ]);
  });

  it("'Repetir hoy' en un gasto abre el formulario completado", async () => {
    guardarGastos([noSuper("d", "salidas", "Cine", "2026-12-01", 8000, 1)]);
    await mostrar();
    await tocar("Por día");
    await tocar("Repetir hoy");
    const [donde, fecha] = campos();
    expect([donde.value, fecha.value]).toEqual(["Cine", "2026-12-07"]);
  });

  it("un gasto fijo se anota solo el mes siguiente, y borrado no vuelve", async () => {
    vi.setSystemTime(new Date("2026-11-10T15:00:00Z"));
    guardarGastos([noSuper("x", "salidas", "Cine", "2026-11-01", 1, 1)]);
    await mostrar();
    await tocar("Anotar un monto");
    elegirRubro("Alquiler y expensas");
    const [donde, , monto] = campos();
    escribir(donde, "Depto");
    escribir(monto, "450.000");
    await marcar(contenedor.querySelector<HTMLInputElement>(`${HOJA} input[type="checkbox"]`)!);
    await guardarFormulario();
    expect(texto(contenedor)).toContain("Tus gastos fijos");
    expect(texto(contenedor)).toContain("el día 10 de cada mes");
    act(() => raiz.unmount());

    // El 10/12 se anota solo, con la marca de fijo.
    vi.setSystemTime(new Date("2026-12-10T15:00:00Z"));
    raiz = createRoot(contenedor);
    await mostrar();
    const diciembre = leerGastos().filter((g) => g.fijo && g.fecha === "2026-12-10");
    expect(diciembre).toHaveLength(1);
    expect(diciembre[0]).toMatchObject({ rubro: "alquiler", descripcion: "Depto", total: 450000 });
    await tocar("Por día");
    expect(texto(contenedor)).toContain("fijo · se anota solo cada mes");

    // Borrarlo no lo vuelve a anotar.
    await tocar("Borrar este gasto");
    await tocar("Sí, borrar");
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await mostrar();
    expect(leerGastos().filter((g) => g.fecha === "2026-12-10")).toEqual([]);
  });

  it("antes del día no se anota, y 'de acá en adelante' cambia el monto del fijo", async () => {
    const fijo = { id: "f1", rubro: "alquiler", descripcion: "Expensas", monto: 90000, dia: 5, desde: "2026-11", saltear: [], actualizado: 1 };
    window.localStorage.setItem("changuito.gastos.fijos.v1", JSON.stringify([{ ...fijo, dia: 8 }]));
    guardarGastos([noSuper("fijo-f1-2026-11", "alquiler", "Expensas", "2026-11-08", 90000, 1, { fijo: "f1" })]);
    await mostrar();
    expect(leerGastos()).toHaveLength(1);
    act(() => raiz.unmount());

    window.localStorage.setItem("changuito.gastos.fijos.v1", JSON.stringify([fijo]));
    raiz = createRoot(contenedor);
    await mostrar();
    expect(leerGastos().map((g) => g.id)).toEqual(["fijo-f1-2026-11", "fijo-f1-2026-12"]);
    await tocar("Por día");
    await tocar("Editar este gasto");
    const monto = camposDe("details form")[2];
    escribir(monto, "98.000");
    await marcar(contenedor.querySelector<HTMLInputElement>('details form input[type="checkbox"]')!);
    await act(async () => contenedor.querySelector<HTMLButtonElement>('details form button[type="submit"]')!.click());
    expect(JSON.parse(window.localStorage.getItem("changuito.gastos.fijos.v1")!)[0].monto).toBe(98000);
  });
});

/* Tickets de otros comercios (openspec tickets-de-otros-comercios). */
describe("ticket de otro comercio", () => {
  const comercio = (cambios: Partial<ComercioLeido> = {}): ComercioLeido => ({
    tipo_comercio: "farmacia", nombre: "Farmacia Sur", fecha: "2026-12-12", total: 12000, comprobante: null, rubro_sugerido: null, ...cambios,
  });
  const kiosco = comercio({ tipo_comercio: "kiosco", nombre: "Kiosco Lalo" });

  async function cargar(leido: ComercioLeido) {
    window.localStorage.setItem("changuito.gastos.aviso.v2", "1");
    vi.mocked(leerTicket).mockResolvedValue({ legible: true, tipo: "comercio", comercio: leido });
    if (!contenedor.querySelector("input[type=file]")) await mostrar();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    await tocar("Sacar foto del ticket");
    await elegirFoto();
  }
  const exacto = (t: string) => [...contenedor.querySelectorAll("button")].find((b) => texto(b).trim() === t) as HTMLButtonElement | undefined;
  const clic = async (t: string) => {
    const b = exacto(t);
    if (!b) throw new Error(`No hay botón "${t}"`);
    await act(async () => b.click());
  };
  const marcado = () => [...contenedor.querySelectorAll('[aria-labelledby="rubro-del-comercio"] [aria-pressed="true"]')].map((b) => texto(b));
  const campo = (etiqueta: string) =>
    [...contenedor.querySelectorAll("label")].find((l) => l.textContent?.trim().startsWith(etiqueta))!.querySelector("input")!;

  it("se guarda con un toque: rubro, nombre, sin líneas", async () => {
    await cargar(comercio());
    expect(texto(contenedor)).toContain("Revisá el gasto");
    expect(marcado()).toEqual(["🩺 Salud"]);
    expect(leerGastos()).toEqual([]);
    await clic("Guardar");
    expect(leerGastos()).toEqual([
      expect.objectContaining({ origen: "foto", rubro: "salud", descripcion: "Farmacia Sur", total: 12000, fecha: "2026-12-12", lineas: [], cadena: "" }),
    ]);
  });

  it("ya guardado, se puede corregir el monto y el rubro", async () => {
    await cargar(comercio({ fecha: hoyEnArgentina() }));
    await clic("Guardar");
    await tocar("Por día");
    await tocar("Editar este gasto");
    const form = contenedor.querySelector<HTMLFormElement>("details form")!;
    escribir(form.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!, "12.500");
    await act(async () => form.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());
    expect(leerGastos()).toEqual([expect.objectContaining({ origen: "foto", rubro: "salud", descripcion: "Farmacia Sur", total: 12500 })]);
  });

  it("se puede cambiar el rubro antes de guardar", async () => {
    await cargar(comercio());
    await clic("🎉 Salidas");
    await clic("Guardar");
    expect(leerGastos()[0].rubro).toBe("salidas");
  });

  it("sin rubro propuesto espera la elección y deja crear uno en el momento", async () => {
    await cargar(kiosco);
    expect(marcado()).toEqual([]);
    expect(texto(contenedor)).toContain("Elegí el rubro");
    expect(exacto("Guardar")!.disabled).toBe(true);
    await clic("+ Rubro nuevo");
    expect(campo("Nombre del rubro").value).toBe("Kiosco");
    await clic("Crear rubro");
    expect(marcado()).toEqual(["📌 Kiosco"]);
    await clic("Guardar");
    const rubro = leerRubros().find((r) => r.nombre === "Kiosco")!;
    expect(leerGastos()[0]).toMatchObject({ rubro: rubro.clave, descripcion: "Kiosco Lalo" });

    // La segunda vez en el mismo comercio, el rubro ya viene puesto.
    await cargar({ ...kiosco, total: 500 });
    expect(marcado()).toEqual(["📌 Kiosco"]);
  });

  it("con 20 rubros dice que llegó al máximo", async () => {
    let lista = leerRubros();
    for (let i = 0; lista.length < MAXIMO_RUBROS; i++) lista = agregarRubro(lista, `Rubro ${i}`, "📌", `x${i}`)!;
    guardarRubros(lista);
    await cargar(kiosco);
    await clic("+ Rubro nuevo");
    expect(texto(contenedor)).toContain("Llegaste a 20 rubros");
    expect(exacto("Crear rubro")).toBeUndefined();
  });

  it("ofrece volver a agregar Carnicería", async () => {
    guardarRubros(leerRubros().filter((r) => r.clave !== "carniceria"));
    await cargar(comercio({ tipo_comercio: "carniceria", nombre: "Don Pepe" }));
    expect(marcado()).toEqual([]);
    await clic("🥩 Agregar Carnicería");
    expect(marcado()).toEqual(["🥩 Carnicería"]);
    expect(leerRubros().some((r) => r.clave === "carniceria")).toBe(true);
  });

  it("la misma captura dos veces avisa antes de duplicar", async () => {
    await cargar(comercio());
    await clic("Guardar");
    await cargar(comercio());
    await clic("Guardar");
    expect(texto(contenedor)).toContain("Este gasto ya está cargado");
    expect(leerGastos()).toHaveLength(1);
    await clic("Guardar igual");
    expect(leerGastos()).toHaveLength(2);
  });

  it("una nota sin nombre pide el comercio", async () => {
    await cargar(comercio({ tipo_comercio: "verduleria", nombre: null, fecha: null, total: 6500 }));
    expect(exacto("Guardar")!.disabled).toBe(true);
    escribir(campo("Comercio"), "El Tano");
    await clic("Guardar");
    expect(leerGastos()[0]).toMatchObject({ rubro: "verduleria", descripcion: "El Tano", fecha: hoyEnArgentina() });
  });

  it("sin total abre Anotar un gasto con el comercio y el rubro puestos", async () => {
    await cargar(comercio({ total: null }));
    expect(texto(contenedor)).toContain("Anotar un gasto");
    expect(campo("¿Dónde o en qué?").value).toBe("Farmacia Sur");
    expect(campo("Monto").value).toBe("");
    expect(rubroElegido()).toBe("Salud");
  });

  it("sin total y sin rubro, Anotar un gasto pide elegirlo en vez de poner Súper", async () => {
    await cargar(comercio({ tipo_comercio: "panaderia", nombre: "Panadería La Espiga", total: null }));
    expect(campo("¿Dónde o en qué?").value).toBe("Panadería La Espiga");
    expect(rubroElegido()).toBe("");
    escribir(campo("Monto"), "3.000");
    expect(exacto("Guardar")!.disabled).toBe(true);
  });
});

describe("la comparación guardada con cada ticket (ahorro-por-ticket)", () => {
  const ticket = (): Gasto => ({
    id: "t", origen: "foto", cadena: "COTO", cadenas_sepa: ["Coto"], sucursal: null, fecha: hoyEnArgentina(), comprobante: null, total: 36000,
    lineas: [linea("LECHE", 20000, "a"), linea("PAN", 16000, "b")], descuentos: [], creado: 1,
  });
  const producto = (id: string, precios: Record<string, number>) => ({ id_producto: id, precios }) as unknown as ResultadoLista["productos"][number];
  const COTIZACION: ResultadoLista = {
    productos: [producto("a", { Coto: 18000, Día: 22000 }), producto("b", { Coto: 15700, Día: 17500 })],
    no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null,
  };

  beforeEach(() => {
    guardarConstantes({ cobertura_minima_comparacion: 0.6 });
    guardarGastos([ticket()]);
    vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
  });

  it("el panel y Lo que ahorraste dicen el mismo total", async () => {
    await mostrar();
    const cuantas = (contenedor.textContent ?? "").replace(/\u00a0/g, " ");
    expect(cuantas).toContain("Frente al súper más caro de tu zona$ 3.500");
    expect(cuantas).toMatch(/Ahorraste\$ 3\.500/);
    expect(cuantas).toMatch(/Lo que ahorrasteeste mes\$ 3\.500/);
  });

  it("con zona queda guardada con el gasto", async () => {
    await mostrar();
    expect(leerGastos()[0].comparacion).toMatchObject({ cara: { cadena: "Día", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000 });
  });

  it("sin zona no se guarda", async () => {
    await mostrar(null);
    expect(leerGastos()[0].comparacion).toBeUndefined();
  });

  it("si la cotización falla se completa en la visita siguiente, y después no se recalcula", async () => {
    vi.mocked(cotizarLista).mockRejectedValue(new Error("sin señal"));
    await mostrar();
    expect(leerGastos()[0].comparacion).toBeUndefined();
    const volver = async () => {
      act(() => raiz.unmount());
      raiz = createRoot(contenedor);
      await mostrar();
    };
    vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
    await volver();
    expect(leerGastos()[0].comparacion?.cara.total).toBe(39500);
    vi.mocked(cotizarLista).mockResolvedValue({ ...COTIZACION, productos: [producto("a", { Coto: 1, Día: 2 }), producto("b", { Coto: 1, Día: 2 })] });
    await volver();
    expect(leerGastos()[0].comparacion?.cara.total).toBe(39500);
  });
});

describe("la pila y el panel (gastos-y-tarjetas-con-estilo-nuevo)", () => {
  const hoy = () => hoyEnArgentina();
  const mesAntes = (cuantos: number) => {
    const [a, m] = hoy().split("-").map(Number);
    return new Date(Date.UTC(a, m - 1 - cuantos, 10)).toISOString().slice(0, 10);
  };
  const aMano = (id: string, rubro: string, total: number, resto: Partial<Gasto> = {}): Gasto => ({
    id, origen: "mano", cadena: "", cadenas_sepa: [], sucursal: null, fecha: hoy(), comprobante: null, total, lineas: [], descuentos: [], creado: 1, rubro, descripcion: `Gasto ${id}`, ...resto,
  });
  const lamina = (clave: string) => contenedor.querySelector<HTMLElement>(`[data-lamina="${clave}"]`);
  const cabeza = (clave: string) => lamina(clave)!.querySelector<HTMLButtonElement>(":scope > button")!;
  const abrir = (clave: string) => act(async () => cabeza(clave).click());
  const abiertas = () => contenedor.querySelectorAll('[data-lamina] > button[aria-expanded="true"]').length;
  const tocarEnLamina = (clave: string, nombre: string) =>
    act(async () => [...lamina(clave)!.querySelectorAll("button")].find((b) => b.textContent === nombre)!.click());
  const dos = () => guardarGastos([aMano("a", "alquiler", 300000), aMano("b", "servicios", 100000)]);

  it("hay una sola abierta, y volver a tocar la cierra", async () => {
    dos();
    await mostrar();
    expect(abiertas()).toBe(0);
    await abrir("rubro:alquiler");
    await abrir("rubro:servicios");
    expect(abiertas()).toBe(1);
    expect(cabeza("rubro:servicios").getAttribute("aria-expanded")).toBe("true");
    await abrir("rubro:servicios");
    expect(abiertas()).toBe(0);
  });

  it("cada lámina se abre con un botón, así anda con el teclado, y lo cerrado no se puede tocar", async () => {
    dos();
    await mostrar();
    const boton = cabeza("rubro:alquiler");
    expect(boton.tagName).toBe("BUTTON");
    const adentro = document.getElementById(boton.getAttribute("aria-controls")!)!;
    expect(adentro.hasAttribute("inert")).toBe(true);
    await abrir("rubro:alquiler");
    expect(adentro.hasAttribute("inert")).toBe(false);
  });

  it("con Reducir movimiento no hay transición", async () => {
    dos();
    await mostrar();
    expect(lamina("rubro:alquiler")!.className).toContain("motion-reduce:transition-none");
  });

  it("borrar el último gasto de un rubro saca su lámina", async () => {
    dos();
    await mostrar();
    await abrir("rubro:servicios");
    await tocarEnLamina("rubro:servicios", "Borrar este gasto");
    await tocarEnLamina("rubro:servicios", "Sí, borrar");
    expect(lamina("rubro:servicios")).toBeNull();
    expect(lamina("rubro:alquiler")).toBeTruthy();
  });

  it("desde la lámina se edita y se repite un gasto", async () => {
    dos();
    await mostrar();
    await abrir("rubro:servicios");
    await tocarEnLamina("rubro:servicios", "Editar este gasto");
    escribir(camposDe("details form")[2], "120.000");
    await act(async () => contenedor.querySelector<HTMLButtonElement>('details form button[type="submit"]')!.click());
    expect(leerGastos().find((g) => g.id === "b")!.total).toBe(120000);
    await tocarEnLamina("rubro:servicios", "Repetir hoy");
    expect(camposDe()[0].value).toBe("Gasto b");
    expect(rubroElegido()).toBe("Servicios");
  });

  it("cambiar de mes deja la pila cerrada y saltea los meses sin gastos", async () => {
    guardarGastos([aMano("a", "alquiler", 300000), aMano("v", "alquiler", 250000, { fecha: mesAntes(3) })]);
    await mostrar();
    await abrir("rubro:alquiler");
    await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-label="Mes anterior"]')!.click());
    expect(abiertas()).toBe(0);
    expect(texto(contenedor)).toContain("gastaste $ 250.000");
    expect(contenedor.querySelector<HTMLButtonElement>('[aria-label="Mes anterior"]')!.disabled).toBe(true);
  });

  it("por día, cada movimiento lleva la raya del color de su lámina", async () => {
    dos();
    await mostrar();
    const tonoDeLamina = (clave: string) => [...lamina(clave)!.classList].find((c) => c.startsWith("tono-"))!;
    const esperados = [tonoDeLamina("rubro:alquiler"), tonoDeLamina("rubro:servicios")];
    await tocar("Por día");
    const rayas = ["a", "b"].map((id) => [...contenedor.querySelector(`#gasto-${id} [data-raya]`)!.classList].find((c) => c.startsWith("tono-")));
    expect(rayas).toEqual(esperados);
  });

  it("la hoja de anotar guarda, se cierra y el gasto aparece en su lámina", async () => {
    dos();
    await mostrar();
    await tocar("Anotar");
    escribir(camposDe()[0], "Edenor");
    escribir(camposDe()[2], "8.000");
    await elegirRubro("Transporte");
    await act(async () => contenedor.querySelector<HTMLButtonElement>(`${HOJA} button[type="submit"]`)!.click());
    expect(contenedor.querySelector(HOJA)).toBeNull();
    expect(lamina("rubro:transporte")).toBeTruthy();
  });

  it("?cargar=1 con las fotos prendidas muestra la carga por foto y no abre la hoja", async () => {
    dos();
    await act(async () => {
      raiz.render(
        <MemoryRouter initialEntries={["/gastos?cargar=1"]}>
          <ContextoZona.Provider value={estadoZona(ZONA)}>
            <GastosPage />
          </ContextoZona.Provider>
        </MemoryRouter>,
      );
    });
    expect(boton("Sacar foto del ticket")).toBeTruthy();
    expect(contenedor.querySelector(HOJA)).toBeNull();
  });
});

describe("anotar desde un día del calendario de Tu mes (tu-mes-con-calendario)", () => {
  let irAtras = () => {};
  function Ruta() {
    const { pathname, search } = useLocation();
    const navegar = useNavigate();
    irAtras = () => navegar(-1);
    return <p data-ruta>{pathname + search}</p>;
  }
  const abrirCon = async (entradas: string[], fotos = false) => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValue({ fotos, rubros: {} });
    await act(async () => {
      raiz.render(
        <MemoryRouter initialEntries={entradas} initialIndex={entradas.length - 1}>
          <ContextoZona.Provider value={estadoZona(ZONA)}>
            <GastosPage />
          </ContextoZona.Provider>
          <Ruta />
        </MemoryRouter>,
      );
    });
  };
  const fechaDeLaHoja = () => document.querySelector<HTMLInputElement>('[role="dialog"] input[type="date"]')!.value;
  const ruta = () => contenedor.querySelector("[data-ruta]")!.textContent;

  it("abre la hoja con esa fecha y 'atrás' vuelve a Tu mes", async () => {
    await abrirCon(["/mes", "/gastos?fecha=2026-10-16"]);
    expect(fechaDeLaHoja()).toBe("2026-10-16");
    expect(ruta()).toBe("/gastos");
    await act(async () => irAtras());
    expect(ruta()).toBe("/mes");
  });

  it.each(["2026-13-45", "2026-02-30", "2999-01-01", "ayer"])("con %s usa hoy", async (fecha) => {
    await abrirCon(["/mes", `/gastos?fecha=${fecha}`]);
    expect(fechaDeLaHoja()).toBe(hoyEnArgentina());
  });

  it("con las fotos prendidas abre la misma hoja, que ofrece la foto", async () => {
    await abrirCon(["/mes", "/gastos?fecha=2026-10-16"], true);
    expect(fechaDeLaHoja()).toBe("2026-10-16");
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("Cargar desde una foto");
  });

  it("por el enlace directo, al volver queda en Mis gastos", async () => {
    await abrirCon(["/gastos?fecha=2026-10-16"]);
    expect(fechaDeLaHoja()).toBe("2026-10-16");
    await act(async () => irAtras());
    expect(ruta()).toBe("/gastos");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
