// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosBancarias } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { reiniciarPromosBancariasParaTests } from "../contexto/usePromosBancarias";
import type { Gasto, PromoBancaria, TotalCadenaLista } from "../types";
import type { Zona } from "../utils/zona";
import OtrasOpcionesHoy from "./OtrasOpcionesHoy";
import { conCadenasDePantalla, opcionesDelDia } from "../utils/promosBancarias";
import PromosBancariasHoy from "./PromosBancariasHoy";

/* Promos bancarias en la portada y en Mi compra (openspec promos-bancarias). */

vi.mock("../api/client", () => ({ obtenerPromosBancarias: vi.fn() }));
// Hoy es jueves 26 de noviembre de 2026 para estos tests.
// Los gastos guardados, para el tope que queda (tope-restante-y-reintegro-esperado).
const guardados = vi.hoisted(() => ({ gastos: [] as Gasto[] }));
vi.mock("../utils/gastos", () => ({ hoyEnArgentina: () => "2026-11-26", leerGastos: () => guardados.gastos }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Coto"] };

const promo = (cambios: Partial<PromoBancaria>): PromoBancaria => ({
  id: "x", cadenas: ["Dia"], entidad: "MODO", medio: "qr", segmento: null, dias: ["jueves"], porcentaje: 20, tipo: "reintegro",
  canal: "ambos", tope: 10000, tope_periodo: "mes", compra_minima: null, rubros: null, acumula: "no_se_sabe",
  vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://www.carrefour.com.ar/descuentos-bancarios", revisada: "2026-11-27",
  ...cambios,
});

const PROMOS = [
  promo({ id: "dia-modo" }),
  promo({ id: "coto-ciudad", cadenas: ["Coto"], entidad: "Banco Ciudad", porcentaje: 25, tipo: "descuento", tope: null, tope_periodo: null }),
  promo({ id: "jumbo-galicia", cadenas: ["Jumbo"], entidad: "Galicia", porcentaje: 30 }),
  promo({ id: "dia-nacion-viernes", entidad: "Banco Nación", porcentaje: 15, dias: ["viernes"] }),
];

function zona(z: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona: z, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  guardados.gastos = [];
  reiniciarPromosBancariasParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: PROMOS, revisadas_hasta: "2026-11-27" });
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(nodo: React.ReactNode, z: Zona | null = PALERMO) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={zona(z)}>{nodo}</ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  return texto();
}
const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");
const boton = (t: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(t))!;

describe("Tope que queda (tope-restante-y-reintegro-esperado)", () => {
  const gastoDia = (ahorro: number): Gasto => ({
    id: "g1", origen: "mano", cadena: "Dia", cadenas_sepa: ["Dia"], sucursal: null, fecha: "2026-11-12", comprobante: null, total: 30000,
    lineas: [], descuentos: [], creado: 1,
    pago: { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro, promo_id: "dia-modo", tope: 10000, tope_periodo: "mes" },
  });

  it("con MODO marcado, la promo dice cuánto tope queda este mes", async () => {
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["MODO"], segmentos: [] }));
    guardados.gastos = [gastoDia(6000)];
    const t = await mostrar(<PromosBancariasHoy />);
    expect(t).toContain("Te quedan $ 4.000 de $ 10.000 este mes");
    expect(t).toContain("según los gastos que anotaste en Changuito");
  });

  it("sin gastos anotados, el tope entero", async () => {
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["MODO"], segmentos: [] }));
    expect(await mostrar(<PromosBancariasHoy />)).toContain("Te quedan $ 10.000 de $ 10.000 este mes");
  });

  it("con el tope usado, Otras opciones hoy lo dice y la promo no cuenta", () => {
    const opciones = opcionesDelDia([{ cadena: "Día", total: 50000 } as TotalCadenaLista], conCadenasDePantalla([PROMOS[0]]), null, () => 0);
    expect(opciones[0].pago).toBeNull();
    expect(opciones[0].topeUsado?.periodo).toBe("mes");
  });
});

describe("Promos bancarias de hoy", () => {
  it("un jueves en Palermo: las de las cadenas de la zona, con su fuente", async () => {
    const t = await mostrar(<PromosBancariasHoy />);
    expect(t).toContain("Con qué pagar esta semana");
    expect(t).toContain("Banco Ciudad");
    expect(t).toContain("MODO");
    expect(t).not.toContain("Galicia");
    expect(t).toContain("Fuente: página de Carrefour · revisada el 27/11");
  });

  it("Mañana muestra las del viernes", async () => {
    await mostrar(<PromosBancariasHoy />);
    await act(async () => boton("Mañana").click());
    expect(texto()).toContain("Banco Nación");
    expect(texto()).not.toContain("Banco Ciudad");
  });

  it("con MODO marcado, solo las de MODO y la opción de ver todas", async () => {
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["MODO"], segmentos: [] }));
    const t = await mostrar(<PromosBancariasHoy />);
    expect(t).toContain("MODO");
    expect(t).not.toContain("Banco Ciudad");
    await act(async () => boton("Ver todas").click());
    expect(texto()).toContain("Banco Ciudad");
  });

  it("sin tarjetas marcadas invita a marcarlas, y marcar filtra", async () => {
    await mostrar(<PromosBancariasHoy />);
    await act(async () => boton("Marcá tus tarjetas").click());
    await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-label="Mis tarjetas"] button[aria-pressed="false"]')!.click());
    expect(JSON.parse(window.localStorage.getItem("changuito.tarjetas.v1")!).entidades).toHaveLength(1);
  });

  it("sin promos cargadas no muestra nada", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [], revisadas_hasta: null });
    expect(await mostrar(<PromosBancariasHoy />)).toBe("");
  });
});

describe("Revisión vieja a la vista (vigilar-promos-bancarias)", () => {
  it("con doce días sin revisar lo dice en la línea de fuente", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({
      promos: PROMOS, revisadas_hasta: "2026-11-14", dias_desde_revision: 12, revision_vieja: true,
    });
    expect(await mostrar(<PromosBancariasHoy />)).toContain("Promos revisadas hace 12 días");
  });

  it("con la revisión al día, solo la fecha", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({
      promos: PROMOS, revisadas_hasta: "2026-11-21", dias_desde_revision: 5, revision_vieja: false,
    });
    const t = await mostrar(<PromosBancariasHoy />);
    expect(t).toContain("revisada el 27/11");
    expect(t).not.toContain("revisadas hace");
  });
});

describe("Con qué pagar esta semana (diseno-v2)", () => {
  it("chips por día: el lunes muestra las promos de ese día", async () => {
    await mostrar(<PromosBancariasHoy />);
    expect([...contenedor.querySelectorAll('[aria-label="Día"] button')].map((b) => b.textContent)).toEqual([
      "Jue · hoy", "Mañana", "Sáb", "Dom", "Lun", "Mar", "Mié",
    ]);
    await act(async () => boton("Mañana").click());
    expect(texto()).toContain("Promos de mañana");
  });

  it("una promo de un segmento que no marcaste se ve atenuada", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({
      promos: [promo({ id: "seg", entidad: "Banco Patagonia", segmento: "Plan Sueldo" })],
      revisadas_hasta: "2026-11-27",
    });
    await mostrar(<PromosBancariasHoy />);
    expect(contenedor.querySelector("li.opacity-60")?.textContent).toContain("solo Plan Sueldo");
  });
});

describe("Otras opciones hoy (diseno-v2)", () => {
  const fila = (cadena: string, total: number): TotalCadenaLista => ({ cadena, total, productos_con_precio: 12, completa: true, faltan: [] });
  const pantalla = conCadenasDePantalla(PROMOS);

  it("la promo de hoy de cada cadena, con el reintegro aparte", async () => {
    const tarjetas = { entidades: ["MODO", "Banco Ciudad"], segmentos: [] };
    const deHoy = pantalla.filter((p) => p.dias.includes("jueves"));
    const opciones = opcionesDelDia([fila("Día", 54619), fila("Coto", 57212)], deHoy, tarjetas);
    const t = await mostrar(<OtrasOpcionesHoy opciones={opciones} promosDeLaZona={pantalla} tarjetas={tarjetas} />);
    expect(t).toContain("Hoy 25% con Banco Ciudad");
    expect(t).toContain("$ 42.909");
    expect(t).toContain("Hoy 20% con MODO");
    expect(t).toContain("te devuelven $ 10.000");
  });

  it("sin promo hoy, el día que más conviene con tus tarjetas", async () => {
    const tarjetas = { entidades: ["Banco Nación"], segmentos: [] };
    const opciones = opcionesDelDia([fila("Día", 54619)], [], tarjetas);
    const t = await mostrar(<OtrasOpcionesHoy opciones={opciones} promosDeLaZona={pantalla} tarjetas={tarjetas} />);
    expect(t).toContain("Los viernes con Banco Nación: $ 54.619 y te devuelven $ 8.193");
  });
});
