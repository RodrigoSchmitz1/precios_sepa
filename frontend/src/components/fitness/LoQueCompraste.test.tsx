// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nutricionDeProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos } from "../../api/client";
import type { Gasto, InfoDeProducto, LineaGasto } from "../../types";
import { correrDia, fechaLocal, leerDias } from "../../utils/comidasGuardadas";
import { guardarGastos } from "../../utils/gastos";
import { ContextoCuenta, CUENTA_APAGADA } from "../../contexto/cuenta";
import TicketRecienLeido from "../gastos/TicketRecienLeido";
import Hoy from "./Hoy";

/* Lo que compraste (openspec del-ticket-al-plato): de las pantallas. */

vi.mock("../../api/cuentas", () => ({ pedir: vi.fn() }));
vi.mock("../../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  obtenerPlatos: vi.fn(),
  obtenerPreciosDeReferencia: vi.fn(),
  nutricionDeProductos: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerTablaDeUsuarios: vi.fn(),
  obtenerProducto: vi.fn(),
}));
// Con "reducir movimiento" el ticket muestra el resumen directo.
vi.mock("../../contexto/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TABLA = { kcal: 350, proteinas: 12, hidratos: 72, grasas: 1.5 };
const INFO: Record<string, InfoDeProducto> = {
  "1": { tabla: TABLA, tamano: 500, unidad_normalizada: "g", nombre: "Fideos Matarazzo 500 g" },
  "2": { tabla: null, tamano: 340, unidad_normalizada: "g", nombre: "Salsa lista" },
};
const linea = (id: string | null, descripcion: string): LineaGasto => ({
  descripcion, cantidad: 1, precio_unitario: 1500, importe: 1500, codigo: null,
  id_producto: id, nombre: descripcion, categoria: "Fideos", vinculo: id ? "codigo" : "ninguno",
});
const AYER = () => correrDia(fechaLocal(), -1);
const ticket = (lineas: LineaGasto[]): Gasto => ({
  id: "g1", origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha: AYER(), comprobante: null,
  total: 1500, lineas, descuentos: [], creado: 1,
});

let raiz: Root;
let contenedor: HTMLDivElement;
const texto = () => contenedor.textContent ?? "";
const boton = (t: string) =>
  [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === t || b.getAttribute("aria-label") === t) as HTMLButtonElement;
const seccion = () => contenedor.querySelector('section[aria-label="Lo que compraste"]');

async function tocar(el: Element) {
  await act(async () => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function montar(que: React.ReactNode, ruta = "/fitness") {
  await act(async () => {
    raiz.render(
      <ContextoCuenta.Provider value={CUENTA_APAGADA}>
        <MemoryRouter initialEntries={[ruta]}>{que}</MemoryRouter>
      </ContextoCuenta.Provider>,
    );
  });
}

/** Abre "Anotar" desde el disco de la cena. */
const abrirCena = () => tocar([...contenedor.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Sumar a la cena"))!);
const abrirDelSuper = async () => {
  await montar(<Hoy />);
  await abrirCena();
};

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  vi.mocked(obtenerCortes).mockResolvedValue({ fecha: "2026-12-15", fuente: "", licencia: "", umbrales: { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 }, tablas_compartidas: false, cortes: [] });
  vi.mocked(obtenerFrutasYVerduras).mockRejectedValue(new Error("sin frescos"));
  vi.mocked(obtenerPlatos).mockRejectedValue(new Error("sin platos"));
  vi.mocked(nutricionDeProductos).mockImplementation(async (ids) => ({ fecha: "2026-12-15", productos: Object.fromEntries(ids.flatMap((id) => (INFO[id] ? [[id, INFO[id]]] : []))) }));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

describe("Del súper en Hoy", () => {
  it("sin tickets no hay acción ni sección", async () => {
    await abrirDelSuper();
    expect(boton("Del súper")).toBeUndefined();
    expect(seccion()).toBeNull();
    expect(nutricionDeProductos).not.toHaveBeenCalled();
  });

  it("con un ticket: abre Anotar con los fideos, el súper, la fecha y el envase", async () => {
    guardarGastos([ticket([linea("1", "Fideos"), linea(null, "Misterio"), linea("9", "Lavandina")])]);
    await abrirDelSuper();
    const lo = seccion()!.textContent!;
    expect(lo).toContain("Fideos Matarazzo 500 g");
    expect(lo).toContain("500 g · Coto · ayer");
    expect(lo).toContain("1.750 kcal y 60 g de proteína");
    expect(lo).not.toContain("Misterio");
    expect(lo).not.toContain("Lavandina");
  });

  it("½ del paquete se anota con un toque, con el precio del ticket, y queda la mitad", async () => {
    guardarGastos([ticket([linea("1", "Fideos")])]);
    await abrirDelSuper();
    await tocar([...seccion()!.querySelectorAll("button")].find((b) => b.textContent!.includes("Fideos"))!);
    await tocar(boton("½"));
    expect(texto()).toMatch(/\$\s750 · precio de tu ticket, Coto, ayer/);
    await tocar(boton("Anotar"));
    const [a] = leerDias()[fechaLocal()];
    expect(a).toMatchObject({ gramos: 250, desde: "ticket", del_ticket: { gasto: "g1", renglon: 0 } });
    expect(a.momento).toBeTruthy();
    await tocar(boton("Ver todo"));
    expect(texto()).toContain("precio de tu ticket, Coto, ayer");
    await abrirCena();
    expect(boton("Del súper")).toBeDefined();
    expect(seccion()!.textContent).toContain("te queda la mitad");
  });

  it("sin tabla: lo dice y ofrece cargarla desde el envase, sin poder anotar", async () => {
    guardarGastos([ticket([linea("2", "Salsa"), linea("1", "Fideos")])]);
    await abrirDelSuper();
    expect(seccion()!.textContent).toContain("No tenemos su tabla.");
    expect([...seccion()!.querySelectorAll("button")].some((b) => b.textContent!.includes("Salsa lista") && !b.textContent!.includes("Ya no"))).toBe(false);
    await tocar(boton("Cargarla desde el envase"));
    expect(texto()).not.toContain("Lo que compraste");
    expect(contenedor.querySelector("form")).not.toBeNull();
  });

  it("Ya no tengo lo saca de la lista", async () => {
    guardarGastos([ticket([linea("1", "Fideos")])]);
    await abrirDelSuper();
    await tocar(boton("Ya no tengo Fideos Matarazzo 500 g"));
    expect(seccion()).toBeNull();
    expect(boton("Del súper")).toBeUndefined();
  });

  it("?anotar=super abre la sección", async () => {
    guardarGastos([ticket([linea("1", "Fideos")])]);
    await montar(<Hoy />, "/fitness?anotar=super");
    expect(seccion()).not.toBeNull();
  });
});

describe("al guardar un ticket", () => {
  const resultado = () => document.querySelector('[role="dialog"][aria-label="Ticket leído"]')!;
  beforeEach(() => void vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} })));
  afterEach(() => void vi.unstubAllGlobals());
  it("dice cuántos quedaron listos y ofrece ir", async () => {
    await montar(<TicketRecienLeido gasto={ticket([linea("1", "Fideos"), linea("2", "Salsa"), linea(null, "Otro")])} onCerrar={() => {}} />);
    expect(resultado().textContent).toContain("Anotar 1 producto en Fitness");
    expect(resultado().querySelector("a")?.getAttribute("href")).toBe("/fitness?anotar=super");
  });

  it("un ticket de ferretería no dice nada de Fitness", async () => {
    await montar(<TicketRecienLeido gasto={ticket([linea(null, "Tornillos"), linea("9", "Cinta")])} onCerrar={() => {}} />);
    expect(resultado().textContent).toContain("Con esta foto quedó cargado tu gasto");
    expect(resultado().textContent).not.toContain("Fitness");
  });
});
