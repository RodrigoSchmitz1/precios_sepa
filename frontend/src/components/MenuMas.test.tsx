// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextoCuenta, CUENTA_APAGADA, type EstadoDeLaCuenta } from "../contexto/cuenta";
import TarjetaPage from "../pages/TarjetaPage";
import TuMesPage from "../pages/TuMesPage";
import { gastoAMano, guardarGastos } from "../utils/gastos";
import { CLAVE_TARJETA } from "../utils/tarjetaCredito";
import BotonMas from "./MenuMas";

/* El menu "Mas" (openspec tu-mes-con-calendario). Hoy es viernes 25 de diciembre de 2026. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const api = vi.hoisted(() => ({ senales: false }));
vi.mock("../api/client", () => ({
  obtenerPromosBancarias: () => Promise.resolve({ promos: [], revisadas_hasta: null }),
  obtenerEstadoGastos: () => Promise.resolve({ fotos: true, rubros: {} }),
  cotizarLista: () => Promise.resolve({ productos: [] }),
  obtenerEstadoSenales: () => Promise.resolve({ activas: api.senales }),
}));
vi.mock("../utils/senales", async (original) => ({
  ...(await original<typeof import("../utils/senales")>()),
  useSenales: () => ({ activas: api.senales, apagadas: false, avisoVisto: true, hojaAbierta: false }),
}));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: null }) }));

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  api.senales = false;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-25T15:00:00Z"));
  // Un celular: el menu es la hoja de abajo.
  vi.stubGlobal("matchMedia", (consulta: string) => ({ matches: consulta.includes("max-width"), addEventListener: () => {}, removeEventListener: () => {} }));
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

const CON_CUENTAS: EstadoDeLaCuenta = {
  ...CUENTA_APAGADA,
  activo: true,
  cuenta: {
    uid: "yo",
    nombre: "Ana",
    hogar: { id: "h", miembros: [{ uid: "yo", nombre: "Ana" }, { uid: "s", nombre: "Sofía Paz" }, { uid: "m", nombre: "Martín" }, { uid: "x", nombre: "Viejo", ex: true }] },
  } as unknown as EstadoDeLaCuenta["cuenta"],
};

function Ruta() {
  const { pathname } = useLocation();
  return <p data-ruta>{pathname}</p>;
}
const montar = (nodo: React.ReactNode, cuenta = CUENTA_APAGADA) =>
  act(async () =>
    raiz.render(
      <MemoryRouter initialEntries={["/gastos"]}>
        <ContextoCuenta.Provider value={cuenta}>
          {nodo}
          <Ruta />
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    ),
  );
const limpio = (s: string | null | undefined) => (s ?? "").replace(/\u00a0/g, " ");
const hoja = () => document.querySelector<HTMLElement>("#hoja-mas");
const mas = () => contenedor.querySelector<HTMLButtonElement>("button[aria-controls='hoja-mas']")!;
/** Abre el menu y espera a que bajen los bloques. */
const abrir = async () => {
  await act(async () => mas().click());
  await act(async () => void (await import("./mas/Bloques")));
  return limpio(hoja()!.textContent);
};
const bloqueHogar = () => [...hoja()!.querySelectorAll("a")].find((a) => a.textContent?.startsWith("Tu hogar"))!;
const todoCargado = () => {
  guardarGastos([
    { ...gastoAMano("Coto", "2026-12-18", 100000, 1), pago: { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro: 41850 } },
  ]);
  window.localStorage.setItem(
    CLAVE_TARJETA,
    JSON.stringify({
      tarjetas: [{ id: "v", nombre: "Visa", cierre: 28 }],
      consumos: [{ id: "c", tarjeta: "v", fecha: "2026-12-10", comercio: "Tienda", moneda: "ARS", total: 148000, cuotas: 1, primera_cuota: "2027-01", creado: 1, actualizado: 1 }],
    }),
  );
};

describe("el menú Más", () => {
  it("con todo: cada bloque dice su dato sin entrar", async () => {
    todoCargado();
    api.senales = true;
    await montar(<BotonMas />, CON_CUENTAS);
    const texto = await abrir();
    expect(texto).toContain("Tu mesAhorraste$ 41.850");
    expect(texto).toContain("TarjetasVisa cierra el lunes$ 148.000");
    expect(texto).toContain("Tu hogarSMCon Sofía y Martín");
    expect(bloqueHogar().getAttribute("href")).toBe("/gastos/hogar");
    expect(texto).toContain("Más baratoLa marca que menos sale de cada cosa");
    expect(texto).toContain("InflaciónCuánto subió el súper");
    expect(texto).toContain("Datos anónimos");
    expect(texto).toContain("Tu cuenta · Ana");
    expect(texto).not.toContain("Buscar");
  });

  it("Tu hogar lleva a su pantalla, también si todavía estás solo", async () => {
    const solo = { ...CON_CUENTAS, cuenta: { ...CON_CUENTAS.cuenta!, hogar: { ...CON_CUENTAS.cuenta!.hogar!, miembros: [{ uid: "yo", nombre: "Ana" }] } } };
    await montar(<BotonMas />, solo as EstadoDeLaCuenta);
    expect(await abrir()).toContain("Tu hogarInvitá a alguien");
    expect(bloqueHogar().getAttribute("href")).toBe("/gastos/hogar");
  });

  it("sin hogar, Tu hogar lleva a Mis gastos, donde se arma", async () => {
    await montar(<BotonMas />, { ...CON_CUENTAS, cuenta: null });
    await abrir();
    expect(bloqueHogar().getAttribute("href")).toBe("/gastos#cuenta");
  });

  it("recién llegado y sin hogar: frases, sin '$ 0'", async () => {
    await montar(<BotonMas />, { ...CON_CUENTAS, cuenta: null });
    const texto = await abrir();
    expect(texto).toContain("Mirá cuánto ahorrás con cada ticket");
    expect(texto).toContain("Sumá la tuya");
    expect(texto).toContain("Compartí la compra y los gastos");
    expect(texto).not.toContain("$ 0");
  });

  it("con las cuentas apagadas no hay Tu hogar ni Tu cuenta, y sin señales no hay interruptor", async () => {
    await montar(<BotonMas />);
    const texto = await abrir();
    expect(texto).not.toContain("Tu hogar");
    expect(texto).not.toContain("Tu cuenta");
    expect(hoja()!.querySelector('[role="switch"]')).toBeNull();
    expect(texto).toContain("Cómo se calcula");
    expect(texto).toContain("Privacidad");
  });

  it("Tu cuenta lleva a la cuenta, en Mis gastos", async () => {
    await montar(<BotonMas />, CON_CUENTAS);
    await abrir();
    const cuenta = [...hoja()!.querySelectorAll("a")].find((a) => a.textContent?.startsWith("Tu cuenta"))!;
    expect(cuenta.getAttribute("href")).toBe("/gastos#cuenta");
  });

  it("dice lo mismo que Tu mes y que Tarjetas", async () => {
    todoCargado();
    await montar(<BotonMas />);
    await abrir();
    const [ahorro, monto] = ["$ 41.850", "$ 148.000"];
    expect(limpio(hoja()!.textContent)).toContain(ahorro);
    expect(limpio(hoja()!.textContent)).toContain(monto);
    await montar(<TuMesPage />);
    expect(limpio(document.querySelector('[aria-label="Lo que ahorraste"]')!.textContent)).toContain(ahorro);
    await montar(<TarjetaPage />);
    expect(limpio(contenedor.textContent)).toContain(monto);
  });

  it.each([
    ["la cruz", () => document.querySelector<HTMLButtonElement>('button[aria-label="Cerrar"]')!.click()],
    ["Escape", () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))],
    ["tocando afuera", () => document.querySelector<HTMLElement>("[data-afuera]")!.click()],
  ])("se cierra con %s, sin moverse de la página y con el foco de vuelta", async (_, cerrar) => {
    await montar(<BotonMas />);
    await abrir();
    await act(async () => cerrar());
    expect(hoja()).toBeNull();
    expect(contenedor.querySelector("[data-ruta]")!.textContent).toBe("/gastos");
    expect(document.activeElement).toBe(mas());
  });

  it("en la computadora es un panel, con lo mismo adentro", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    todoCargado();
    await montar(<BotonMas />);
    expect(await abrir()).toContain("$ 41.850");
    expect(contenedor.querySelector('[role="dialog"][aria-label="Más"]')).not.toBeNull();
    await act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(hoja()).toBeNull();
    expect(document.activeElement).toBe(mas());
  });
});
