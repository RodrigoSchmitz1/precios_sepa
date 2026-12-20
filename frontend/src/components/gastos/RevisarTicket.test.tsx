// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextoCuenta, CUENTA_APAGADA, type EstadoDeLaCuenta } from "../../contexto/cuenta";
import type { Gasto, LineaGasto, TicketLeido } from "../../types";
import RevisarTicket from "./RevisarTicket";

/* La revision del ticket (openspec confirmar-lectura-del-ticket). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const linea = (descripcion: string, importe: number, nombre: string | null = null): LineaGasto => ({
  descripcion, cantidad: 1, precio_unitario: importe, importe, codigo: nombre ? "779" : null,
  id_producto: nombre ? "779" : null, nombre, categoria: "Almacen", vinculo: nombre ? "codigo" : "ninguno",
});

const TICKET: TicketLeido = {
  cadena: "DIA", cadenas_sepa: ["Dia"], sucursal: null, fecha: "2026-11-30", comprobante: "724-1", total: 8500,
  lineas: [linea("PAN INTEGRAL", 3000, "Pan integral Fargo 500 g"), linea("25% CREMA", 1500), linea("LECHE", 4000, "Leche La Serenísima 1 l")],
  descuentos: [],
};

const texto = () => (document.body.textContent ?? "").replace(/\u00a0/g, " ");
let contenedor: HTMLDivElement;
let raiz: Root;
const guardar = vi.fn<(gasto: Gasto, entidad?: string) => void>();

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

function mostrar(ticket: TicketLeido = TICKET, { fotos = [] as string[], gastos = [] as Gasto[], cuenta = CUENTA_APAGADA as EstadoDeLaCuenta } = {}) {
  act(() =>
    raiz.render(
      <ContextoCuenta.Provider value={cuenta}>
        <RevisarTicket ticket={ticket} fotos={fotos} gastos={gastos} onGuardar={guardar} onOtraFoto={vi.fn()} onCancelar={vi.fn()} />
      </ContextoCuenta.Provider>,
    ),
  );
}

const boton = (t: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent?.includes(t) || b.getAttribute("aria-label") === t)!;
const tocar = (t: string) => {
  const b = boton(t);
  if (!b) throw new Error(`No hay botón "${t}"`);
  act(() => b.click());
};
const renglon = (i: number) => act(() => contenedor.querySelectorAll<HTMLButtonElement>("[data-renglon] > button")[i].click());
const campo = (rotulo: string) =>
  [...contenedor.querySelectorAll("label")].find((l) => l.textContent?.startsWith(rotulo))!.querySelector("input")!;
function escribir(rotulo: string, valor: string) {
  const input = campo(rotulo);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const guardado = () => guardar.mock.calls[0][0];

describe("Revisar el ticket", () => {
  it("muestra el texto leído con el producto debajo y guarda en un toque", () => {
    mostrar();
    expect(texto()).toContain("PAN INTEGRAL");
    expect(texto()).toContain("Pan integral Fargo 500 g");
    expect(texto()).toContain("30/11/2026");
    expect(contenedor.querySelectorAll("input")).toHaveLength(0);
    tocar("Está bien, guardar");
    expect(guardado()).toMatchObject({ cadena: "DIA", total: 8500, fecha: "2026-11-30" });
    expect(guardado().lineas).toEqual(TICKET.lineas);
  });

  it("avisa que no leyó la fecha", () => {
    mostrar({ ...TICKET, fecha: null });
    expect(texto()).toContain("No pudimos leer la fecha: pusimos la de hoy.");
  });

  it("sin súper abre los datos y no deja guardar", () => {
    mostrar({ ...TICKET, cadena: null });
    expect(campo("Súper")).toBeTruthy();
    expect(texto()).toContain("Completá súper, fecha y total.");
    expect(boton("Está bien, guardar").disabled).toBe(true);
  });

  it("dice cuando la suma no cierra y deja guardar igual", () => {
    mostrar({ ...TICKET, total: 11200 });
    expect(texto()).toContain("Faltan $ 2.700 de líneas");
    expect(boton("Está bien, guardar").disabled).toBe(false);
  });

  it("un ticket repetido pide confirmación", () => {
    mostrar(TICKET, { gastos: [{ id: "a", origen: "foto", cadena: "DIA", cadenas_sepa: [], sucursal: null, fecha: "2026-11-30", comprobante: "724-1", total: 8500, lineas: [], descuentos: [], creado: 0 }] });
    tocar("Está bien, guardar");
    expect(texto()).toContain("Este ticket ya está cargado (del 30/11/2026)");
    expect(guardar).not.toHaveBeenCalled();
    tocar("Guardar igual");
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it("con el reparto del hogar mal no deja guardar y la barra lo dice", () => {
    const cuenta = {
      ...CUENTA_APAGADA,
      cuenta: { uid: "u1", hogar: { miembros: [{ uid: "u1", nombre: "Ana" }, { uid: "u2", nombre: "Beto" }] } },
    } as unknown as EstadoDeLaCuenta;
    mostrar(TICKET, { cuenta });
    tocar("Porcentajes");
    escribir("Ana (%)", "10");
    expect(boton("Está bien, guardar").disabled).toBe(true);
    expect(contenedor.querySelector("[data-barra-guardar]")!.textContent).toMatch(/100/);
  });

  it("corrige nombre e importe y lo guarda", () => {
    mostrar();
    renglon(0);
    escribir("Nombre", "PAN LACTAL");
    escribir("Importe", "3.100");
    tocar("Está bien, guardar");
    expect(guardado().lineas[0]).toMatchObject({ descripcion: "PAN LACTAL", importe: 3100, id_producto: null, vinculo: "ninguno" });
  });

  it("volver al nombre leído recupera el producto", () => {
    mostrar();
    renglon(0);
    escribir("Nombre", "PAN");
    escribir("Nombre", "PAN INTEGRAL");
    tocar("Está bien, guardar");
    expect(guardado().lineas[0]).toEqual(TICKET.lineas[0]);
  });

  it("pasa un renglón a descuento, recalcula la diferencia y se puede deshacer", () => {
    mostrar();
    renglon(1);
    tocar("Es un descuento");
    expect(texto()).toContain("−$ 1.500");
    expect(texto()).toContain("Faltan $ 3.000 de líneas");
    tocar("Deshacer");
    expect(texto()).not.toContain("−$ 1.500");
    renglon(1);
    tocar("Es un descuento");
    tocar("Está bien, guardar");
    expect(guardado().lineas).toHaveLength(2);
    expect(guardado().descuentos).toEqual([{ descripcion: "25% CREMA", importe: 1500 }]);
  });

  it("corre los nombres sin mover importes y no guarda con un nombre vacío", () => {
    mostrar();
    renglon(1);
    tocar("Subir los nombres");
    expect(texto()).toContain("Falta el nombre de 1 renglón.");
    expect(boton("Está bien, guardar").disabled).toBe(true);
    renglon(2);
    escribir("Nombre", "PAN HAMBURGUESA");
    tocar("Está bien, guardar");
    expect(guardado().lineas.map((l) => [l.descripcion, l.importe])).toEqual([["PAN INTEGRAL", 3000], ["LECHE", 1500], ["PAN HAMBURGUESA", 4000]]);
  });

  it("agrega un renglón, y saca un descuento", () => {
    mostrar({ ...TICKET, descuentos: [{ descripcion: "PROMO", importe: 300 }] });
    tocar("+ Agregar un renglón");
    escribir("Nombre", "BOLSA");
    escribir("Importe", "200");
    tocar("PROMO");
    escribir("Importe", "200");
    expect(texto()).toContain("−$ 200");
    tocar("Sacar");
    tocar("Está bien, guardar");
    expect(guardado().lineas.at(-1)).toMatchObject({ descripcion: "BOLSA", importe: 200, vinculo: "ninguno" });
    expect(guardado().descuentos).toEqual([]);
  });

  it("muestra las fotos, conserva las correcciones y no las guarda", () => {
    mostrar(TICKET, { fotos: ["Zm90bzE=", "Zm90bzI="] });
    renglon(0);
    escribir("Nombre", "PAN LACTAL");
    tocar("Ver las fotos");
    expect(document.querySelectorAll('[role="dialog"] img')).toHaveLength(2);
    tocar("Agrandar la foto 1");
    expect(boton("Achicar la foto 1")).toBeTruthy();
    tocar("Cerrar");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    tocar("Está bien, guardar");
    expect(guardado().lineas[0].descripcion).toBe("PAN LACTAL");
    expect(JSON.stringify(guardado())).not.toContain("Zm90bz");
  });
});
