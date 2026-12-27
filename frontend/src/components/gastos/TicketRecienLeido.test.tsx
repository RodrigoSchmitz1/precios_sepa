// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComparacionGuardada, Gasto, LineaGasto } from "../../types";
import TicketRecienLeido, { type PuntosDelTicket } from "./TicketRecienLeido";
import { EVENTO_ELEGIR_ZONA } from "../../utils/eventoZona";

/* El resultado despues de cada ticket (openspec ahorro-por-ticket). */

const productos = vi.hoisted(() => ({ listos: [] as { tabla: boolean }[] }));
vi.mock("../../utils/nutricionDeProductos", () => ({ useNutricionDeProductos: () => ({}) }));
const vibrar = vi.hoisted(() => vi.fn());
vi.mock("../../utils/app/vibrar", () => ({ vibrar }));
vi.mock("../../utils/loQueCompraste", () => ({ idsComprados: () => [], loQueCompraste: () => productos.listos }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const linea: LineaGasto = {
  descripcion: "LECHE", cantidad: 1, precio_unitario: 36000, importe: 36000, codigo: "1", id_producto: "1", nombre: "Leche", categoria: "Lacteos",
  vinculo: "codigo",
};
const comparacion: ComparacionGuardada = {
  cara: { cadena: "Vea", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000, productos: 12, productos_del_ticket: 15,
};
const gasto = (extra: Partial<Gasto> = {}): Gasto => ({
  id: "g", origen: "foto", cadena: "CARREFOUR", cadenas_sepa: ["Carrefour"], sucursal: null, fecha: "2026-12-19", comprobante: null, total: 34500,
  lineas: [linea], descuentos: [{ descripcion: "PROMO", importe: 1500 }], creado: 1, comparacion, ...extra,
});

let contenedor: HTMLDivElement;
let raiz: Root;

function movimiento(reducido: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: reducido, addEventListener() {}, removeEventListener() {} }));
}

beforeEach(() => {
  productos.listos = [];
  vibrar.mockClear();
  movimiento(true);
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

type Props = { sinZona?: boolean; comparando?: boolean; puntos?: PuntosDelTicket | null; onPuntosVistos?: () => void; onCerrar?: () => void };

const capa = () => document.querySelector<HTMLElement>('[aria-label="Ticket leído"]')!;
const leido = () => (capa().textContent ?? "").replace(/\u00a0/g, " ");
const cifra = () => capa().querySelector("[data-ahorro]")?.textContent?.replace(/\u00a0/g, " ");
const boton = (t: string) => [...capa().querySelectorAll("button")].find((b) => b.textContent === t)!;
const pasar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

async function ver(g: Gasto, { onCerrar = () => {}, ...props }: Props = {}) {
  await act(async () =>
    raiz.render(
      <MemoryRouter>
        <TicketRecienLeido gasto={g} {...props} onCerrar={onCerrar} />
      </MemoryRouter>,
    ),
  );
  return leido();
}

describe("resultado después del ticket", () => {
  it("dice el ahorro con sus partes y cuánto menos salía en la más barata", async () => {
    const t = await ver(gasto());
    expect(t).toContain("Ahorraste$ 5.000");
    expect(t).toContain("Frente a Vea, la más cara de tu zona$ 3.500");
    expect(t).toContain("Promos de góndola$ 1.500");
    expect(t).toContain("En Coto este ticket te salía $ 2.300 menos");
    expect(t).toContain("12 de 15 productos del ticket");
    expect(t).toContain("A precio de lista, sin promos");
    expect(capa().querySelectorAll("[data-barra]")).toHaveLength(3);
    expect(t).not.toMatch(/nivel|insignia|racha|felicit|compartir/i);
  });

  it("si compró en la más barata lo dice", async () => {
    const t = await ver(gasto({ cadena: "COTO", cadenas_sepa: ["Coto"] }));
    expect(t).toContain("Compraste en la más barata de tu zona");
    expect(t).not.toContain("te salía");
    expect(capa().querySelectorAll("[data-barra]")).toHaveLength(2);
  });

  it("sin ahorro muestra el total guardado, sin 'Ahorraste $ 0' ni festejo", async () => {
    const sin = { ...comparacion, cara: { cadena: "Carrefour", total: 36000 } };
    const t = await ver(gasto({ descuentos: [], comparacion: sin }));
    expect(t).toContain("Ticket guardado$ 34.500");
    expect(t).not.toContain("Ahorraste");
    expect(t).toContain("te salía");
    expect(vibrar).not.toHaveBeenCalled();
  });

  it("sin zona deja elegirla sin cerrar la pantalla", async () => {
    const pedido = vi.fn();
    const onCerrar = vi.fn();
    window.addEventListener(EVENTO_ELEGIR_ZONA, pedido);
    const t = await ver(gasto({ comparacion: undefined }), { sinZona: true, onCerrar });
    expect(t).toContain("Ahorraste$ 1.500");
    await act(async () => boton("Elegir mi zona").click());
    expect(pedido).toHaveBeenCalledTimes(1);
    expect(onCerrar).not.toHaveBeenCalled();
    window.removeEventListener(EVENTO_ELEGIR_ZONA, pedido);
  });

  it("con comida dice que quedaron los gastos y las comidas; sin comida, solo el gasto", async () => {
    productos.listos = Array.from({ length: 9 }, () => ({ tabla: true }));
    const con = await ver(gasto());
    expect(con).toContain("Con esta foto también quedaron tus gastos y tus comidas");
    expect(con).toContain("Anotar 9 productos en Fitness");
    productos.listos = [];
    const sin = await ver(gasto({ id: "otro" }));
    expect(sin).toContain("Con esta foto quedó cargado tu gasto");
    expect(sin).not.toMatch(/Fitness|comidas/);
  });

  it("sin puntos no dice nada de puntos; con puntos los dice y avisa que se vieron", async () => {
    expect(await ver(gasto())).not.toMatch(/puntos/i);
    const vistos = vi.fn();
    const t = await ver(gasto(), { puntos: { texto: "+7 puntos Changuito", suma: true }, onPuntosVistos: vistos });
    expect(t).toContain("+7 puntos Changuito");
    expect(vistos).toHaveBeenCalled();
  });

  it("en el papel: sin puntos la primera fila es la del gasto, con súper, total y reconocidos", async () => {
    productos.listos = [{ tabla: true }];
    await ver(gasto());
    const filas = [...capa().querySelectorAll<HTMLElement>("[data-fila]")];
    expect(filas.map((f) => f.dataset.fila)).toEqual(["gasto", "fitness"]);
    expect(filas[0].textContent?.replace(/\u00a0/g, " ")).toContain("CARREFOUR, $ 34.500 · 1 de 1 productos reconocidos");
    expect(filas[1].getAttribute("href")).toBe("/fitness?anotar=super");
  });

  it("el gasto del papel lleva al movimiento", async () => {
    const onVerGasto = vi.fn();
    await act(async () => raiz.render(<MemoryRouter><TicketRecienLeido gasto={gasto()} onVerGasto={onVerGasto} onCerrar={() => {}} /></MemoryRouter>));
    await act(async () => capa().querySelector<HTMLElement>('[data-fila="gasto"]')!.click());
    expect(onVerGasto).toHaveBeenCalledTimes(1);
  });

  it("cierra con Listo y con Escape, pero Escape es del selector de zona si está abierto", async () => {
    const onCerrar = vi.fn();
    await ver(gasto(), { onCerrar });
    const escape = () => act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    const selector = document.body.appendChild(document.createElement("div"));
    selector.setAttribute("role", "dialog");
    await escape();
    expect(onCerrar).not.toHaveBeenCalled();
    selector.remove();
    await escape();
    await act(async () => boton("Listo").click());
    expect(onCerrar).toHaveBeenCalledTimes(2);
  });

  it("Escape cierra aunque atrás haya un cuadro tapado en la página", async () => {
    const onCerrar = vi.fn();
    const app = document.body.appendChild(document.createElement("div"));
    app.id = "root";
    app.appendChild(document.createElement("section")).setAttribute("role", "dialog");
    await ver(gasto(), { onCerrar });
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(onCerrar).toHaveBeenCalledTimes(1);
    app.remove();
  });

  it("toma el foco, deja el fondo quieto y lo devuelve todo al cerrarse", async () => {
    const antes = document.body.appendChild(document.createElement("button"));
    antes.focus();
    await ver(gasto());
    expect(document.activeElement?.textContent).toBe("Ahorraste");
    expect(document.documentElement.style.overflow).toBe("hidden");
    await act(async () => raiz.render(null));
    expect(document.activeElement).toBe(antes);
    expect(document.documentElement.style.overflow).toBe("");
    antes.remove();
  });
});

describe("las etapas del resultado", () => {
  const largo = () => gasto({ lineas: Array.from({ length: 60 }, () => linea) });

  beforeEach(() => {
    movimiento(false);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  it("un ticket de 60 líneas llega al resultado a los 2 segundos", async () => {
    await ver(largo());
    expect(leido()).toContain("Leyendo tu ticket");
    await pasar(2000);
    expect(leido()).toContain("Ahorraste");
  });

  it("se saltea con un toque", async () => {
    await ver(largo());
    await act(async () => boton("Saltear").click());
    expect(leido()).toContain("Ahorraste");
  });

  it("si la comparación llega a tiempo, el ahorro aparece completo y vibra una vez", async () => {
    await ver(gasto({ comparacion: undefined }), { comparando: true });
    await pasar(2000);
    expect(leido()).toContain("Comparando con los súper de tu zona…");
    // El gasto ya está en el papel mientras se compara.
    expect(capa().querySelector('[data-fila="gasto"]')).not.toBeNull();
    expect(cifra()).toBeUndefined();
    await ver(gasto());
    expect(cifra()).toBeDefined();
    expect(vibrar).toHaveBeenCalledTimes(1);
  });

  it("si tarda, a los 3 segundos muestra lo que hay y después actualiza sin festejar de nuevo", async () => {
    await ver(gasto({ comparacion: undefined }), { comparando: true });
    await pasar(2000);
    await pasar(3000);
    expect(leido()).toContain("Ahorraste");
    expect(leido()).toContain("Comparando con los súper de tu zona…");
    const primera = capa().querySelector("[data-ahorro]");
    await ver(gasto());
    // La misma cifra en pantalla: su brillo no vuelve a arrancar.
    expect(capa().querySelector("[data-ahorro]")).toBe(primera);
    expect(vibrar).toHaveBeenCalledTimes(1);
  });

  it("con Reducir movimiento no hay lectura y la cifra ya está en su valor", async () => {
    movimiento(true);
    await ver(gasto());
    expect(leido()).not.toContain("Leyendo tu ticket");
    expect(cifra()).toBe("$ 5.000");
  });
});
