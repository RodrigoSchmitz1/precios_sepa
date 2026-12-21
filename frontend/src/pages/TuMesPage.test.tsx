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
import { compartirAhorro, compartirAhorroDelMes } from "../utils/ahorroImagen";
import TuMesPage from "./TuMesPage";

/* openspec socios-fundadores. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Lo que responde la API y la zona elegida, para cada prueba.
const api = vi.hoisted(() => ({ productos: [] as unknown[], zona: null as null | { cadenas: string[] } }));

vi.mock("../api/client", () => ({
  obtenerPromosBancarias: () => Promise.resolve({ promos: [], revisadas_hasta: null }),
  obtenerEstadoGastos: () => Promise.resolve({ fotos: false, rubros: {} }),
  cotizarLista: () => Promise.resolve({ productos: api.productos }),
  obtenerEstadoSenales: () => Promise.resolve({ activas: false }),
}));
vi.mock("../utils/ahorroImagen", () => ({
  compartirAhorro: vi.fn(() => Promise.resolve("compartida")),
  compartirAhorroDelMes: vi.fn(() => Promise.resolve("compartida")),
}));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: api.zona }) }));

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  api.productos = [];
  api.zona = null;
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

  it("pañales más baratos en otra cadena", async () => {
    window.localStorage.setItem("changuito.gastos.constantes.v1", JSON.stringify({ cobertura_minima_comparacion: 0.6 }));
    const ticket = (id_producto: string, importe: number, i: number) => ({
      ...gastoAMano("Carrefour", hoy, importe, i),
      origen: "foto" as const,
      cadenas_sepa: ["Carrefour"],
      lineas: [{ descripcion: id_producto, cantidad: 1, precio_unitario: importe, importe, codigo: id_producto, id_producto, nombre: id_producto, categoria: "Panales", vinculo: "codigo" as const }],
    });
    guardarGastos([ticket("p1", 20000, 1), ticket("p2", 18000, 2)]);
    api.zona = { cadenas: ["Carrefour", "Coto"] };
    api.productos = [
      { id_producto: "p1", grupos: ["panales"], precios: { Carrefour: 20000, Coto: 16500 } },
      { id_producto: "p2", grupos: ["panales"], precios: { Carrefour: 18000, Coto: 15000 } },
    ];
    await pintar(<TuMesPage />);
    expect(texto()).toContain("Lo que comprás seguido");
    expect(texto()).toContain("Pañales este mes: $ 38.000");
    expect(texto()).toContain("En Coto te salían $ 31.500");
  });

  it("sin tickets: no hay bloque de lo que comprás seguido", async () => {
    unMesConDatos();
    await pintar(<TuMesPage />);
    expect(texto()).not.toContain("Lo que comprás seguido");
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

describe("el ahorro con los tickets (ahorro-por-ticket)", () => {
  it("suma las tres partes arriba, y la imagen dice el mismo total", async () => {
    const comparacion = { cara: { cadena: "Vea", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000, productos: 2, productos_del_ticket: 2 };
    const pago = { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro: 2000 };
    guardarGastos([
      { ...gastoAMano("Coto", hoy, 36000, 1), origen: "foto", descuentos: [{ descripcion: "PROMO", importe: 1500 }], comparacion, pago },
    ]);
    await pintar(<TuMesPage />);
    const seccion = contenedor.querySelector('[aria-labelledby="titulo-ahorro"]')!.textContent!.replace(/\u00a0/g, " ");
    expect(seccion).toContain("$ 7.000");
    expect(seccion).toContain("Frente al súper más caro de tu zona$ 3.500");
    expect(seccion).toContain("Promos de góndola$ 1.500");
    expect(seccion).toContain("Tu banco o billetera$ 2.000");
    // Arriba: antes de la agenda.
    expect(texto().indexOf("Changuito te ayudó")).toBeLessThan(texto().indexOf("Los próximos 7 días"));
    const boton = [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Compartir")!;
    await act(async () => boton.click());
    expect(vi.mocked(compartirAhorro)).toHaveBeenCalledWith(7000, hoy.slice(0, 7));
  });
});

describe("compartir mi ahorro al cerrar el mes (compartir-mi-ahorro)", () => {
  const conAhorro = () =>
    guardarGastos([{ ...gastoAMano("Coto", "2026-11-10", 100000, 1), pago: { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro: 38400 } }]);
  afterEach(() => vi.useRealTimers());

  it("del 1 al 5 ofrece compartir el mes que cerró, y 'Ahora no' lo saca", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
    conAhorro();
    await pintar(<TuMesPage />);
    expect(texto()).toContain("Cerraste noviembre ahorrando $ 38.400");
    const boton = [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Compartir" && b.closest('[aria-label="Cierre del mes"]'))!;
    await act(async () => boton.click());
    expect(vi.mocked(compartirAhorroDelMes)).toHaveBeenCalledWith(38400, "2026-11");
    const ahoraNo = [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Ahora no")!;
    await act(async () => ahoraNo.click());
    expect(texto()).not.toContain("Cerraste noviembre");
  });

  it("el día 9 no ofrece nada", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-09T15:00:00Z"));
    conAhorro();
    await pintar(<TuMesPage />);
    expect(texto()).not.toContain("Cerraste noviembre");
  });
});
