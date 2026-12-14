// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CartelSocios from "../components/historial/CartelSocios";
import BotonMas from "../components/MenuMas";
import { gastoAMano, guardarGastos, hoyEnArgentina } from "../utils/gastos";
import { guardarPresupuesto } from "../utils/presupuesto";
import { sumarDias } from "../utils/topes";
import TuMesPage from "./TuMesPage";

/* openspec socios-fundadores. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../api/client", () => ({
  obtenerPromosBancarias: () => Promise.resolve({ promos: [], revisadas_hasta: null }),
  obtenerEstadoGastos: () => Promise.resolve({ fotos: false, rubros: {} }),
  cotizarLista: () => Promise.resolve({ productos: [] }),
  obtenerEstadoSenales: () => Promise.resolve({ activas: false }),
}));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: null }) }));

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

const pintar = (nodo: React.ReactNode) => act(async () => raiz.render(<MemoryRouter>{nodo}</MemoryRouter>));
const texto = () => (contenedor.textContent ?? "").replace(/\u00a0/g, " ");
const hoy = hoyEnArgentina();
/** Dos compras por semana en las seis anteriores y una hoy, con un pago en promo. */
const unMesConDatos = () => {
  const gasto = (fecha: string, i: number) => gastoAMano("Coto", fecha, 10000, Date.parse("2026-12-01T15:00:00Z") + i);
  const viejos = Array.from({ length: 12 }, (_, i) => gasto(sumarDias(hoy, -7 * (Math.floor(i / 2) + 2)), i));
  const pago = { entidad: "Galicia", tipo: "reintegro" as const, porcentaje: 20, ahorro: 2000 };
  guardarGastos([...viejos, { ...gasto(hoy, 20), pago }]);
};

describe("Tu mes", () => {
  it("con un mes de datos: lo que queda, agenda, calendario, ahorro y distintivo", async () => {
    unMesConDatos();
    guardarPresupuesto(400000);
    window.localStorage.setItem("changuito.historial-visto.v1", "{}");
    await pintar(<TuMesPage />);
    expect(texto()).toContain("Te quedan");
    expect(texto()).toContain("por día hasta fin de mes");
    // Cuánto queda se dice una sola vez.
    expect(texto().match(/quedan/g)).toHaveLength(1);
    expect(texto()).toContain("Cambiar el presupuesto");
    expect(contenedor.querySelectorAll("li[data-fecha]")).toHaveLength(7);
    expect(contenedor.querySelector('[data-compra="true"]')).not.toBeNull();
    // La semana pasada no tiene compras y la habitual son dos.
    expect(texto()).toContain("¿te falta alguna?");
    expect(texto()).toContain("Changuito te ayudó a ahorrar$ 2.000 desde");
    expect(texto()).toContain("$ 2.000 todavía te los tienen que devolver");
    expect(texto()).toContain("Socio fundador desde diciembre 2026");
    expect(texto()).not.toMatch(/nivel|insignia|racha/i);
    expect(window.localStorage.getItem("changuito.historial-visto.v1")).toBeNull();

    const completa = [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "No, está completa")!;
    act(() => completa.click());
    expect(texto()).not.toContain("¿te falta alguna?");
  });

  it("sin presupuesto: lo gastado y la acción para cargar uno", async () => {
    unMesConDatos();
    await pintar(<TuMesPage />);
    expect(texto()).toContain("Cargá un presupuesto para saber cuánto te queda por día");
    expect(texto()).toContain("Ponerte un presupuesto para el mes");
    expect(texto()).not.toContain("Te quedan");
  });

  it("solo el ejemplo: la acción para anotar y ningún cálculo", async () => {
    await pintar(<TuMesPage />);
    expect(texto()).toContain("Anotar mi primer gasto");
    expect(texto()).toContain("Marcá tus bancos");
    expect(texto()).not.toContain("gastaste");
    expect(texto()).not.toContain("Changuito te ayudó");
    expect(contenedor.querySelector("[data-compra]")).toBeNull();
    expect(texto()).not.toContain("Socio fundador desde");
  });

  it("el cartel no promete puntos, niveles, montos ni fechas, y aclara que no se canjea", async () => {
    await pintar(<CartelSocios gastos={[]} />);
    expect(texto()).not.toMatch(/punto|nivel|\$|\d/i);
    expect(texto()).toContain("meses con su mes completo");
    expect(texto()).toContain("no es dinero ni se canjea");
    expect(texto()).toContain("sin tu permiso");
    expect(contenedor.querySelector('a[href="/mes"]')).not.toBeNull();
  });

  it("el menú Más lo pone primero, sin nivel", async () => {
    await pintar(<BotonMas />);
    act(() => contenedor.querySelector<HTMLButtonElement>("button[aria-controls='hoja-mas']")!.click());
    const primero = contenedor.querySelector("#hoja-mas a")!;
    expect(primero.getAttribute("href")).toBe("/mes");
    expect(primero.textContent).toBe("🗓️Tu mes");
  });
});
