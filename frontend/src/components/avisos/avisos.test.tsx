// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosBancarias } from "../../api/client";
import { reiniciarAvisosParaTests, useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { reiniciarPromosBancariasParaTests } from "../../contexto/usePromosBancarias";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { PromoBancaria, PromoVidriera, Vidriera } from "../../types";
import { activarAviso, apagarAviso, guardarCambios, reiniciarRevisionParaTests, revisarAlAbrir } from "../../utils/avisoAcciones";
import { CLAVE_AVISO, leerAviso, type AvisoGuardado } from "../../utils/avisoGuardado";
import { cambiarTarjetas } from "../../utils/tarjetas";
import { gastoAMano, guardarGastos } from "../../utils/gastos";
import MisTarjetas from "../MisTarjetas";
import PortadaCelular from "../portada/PortadaCelular";
import ProveedorLista from "../ProveedorLista";
import AvisoDePromoEnLaApp from "./AvisoDePromoEnLaApp";
import LineaDeAviso from "./LineaDeAviso";
import PromoDelAviso from "./PromoDelAviso";

/* El aviso de promo bancaria (openspec aviso-de-promo-bancaria). */

vi.mock("../../api/client", () => ({
  obtenerPromosDeProductos: vi.fn(),
  obtenerPromosBancarias: vi.fn(),
  // Se pide una sola vez por carga del sitio: Jumbo es el super sin precios de estas pruebas.
  obtenerCadenasDeOtroDia: vi.fn(() => Promise.resolve({ fecha_datos: null, cadenas: [], ausentes: [{ cadena: "Jumbo", ultimo_precio: "2026-12-20" }] })),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  enviarSenales: vi.fn(),
}));
vi.mock("../BloqueAvisos", () => ({ default: () => null }));
vi.mock("../AvisoCadenasDeOtroDia", () => ({ default: () => null }));
vi.mock("../../contexto/useCadenasTiendaOnline", () => ({ useCadenasTiendaOnline: () => new Set<string>() }));
vi.mock("../../api/puntos", () => ({ estadoDePuntos: vi.fn(() => Promise.resolve({ activo: false })), misPuntos: vi.fn() }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Lunes 4 de enero de 2027, 8 de la mañana en la Argentina.
const LUNES = new Date("2027-01-04T11:00:00Z");
const DIRECCION = "https://web.push.apple.com/abc";

const promo = (id: string, dias: string[], porcentaje: number, cambios: Partial<PromoBancaria> = {}) =>
  ({
    id, entidad: "MODO", cadenas: ["Coto"], dias, porcentaje, tipo: "reintegro", medio: "qr", canal: "sucursal", segmento: null, rubros: null,
    tope: null, tope_periodo: null, compra_minima: null, acumula: "si", vigente_desde: "2027-01-01", vigente_hasta: "2027-01-31",
    fuente: "https://www.coto.com.ar/descuentos", revisada: "2027-01-02", ...cambios,
  }) as PromoBancaria;
const PROMOS = [promo("coto-martes", ["martes"], 25), promo("dia-jueves", ["jueves"], 15, { cadenas: ["Dia"] })];

const ZONA = { nombre: "Palermo", provincia: "AR-C", cadenas: ["Coto", "Dia"], latitud: 0, longitud: 0 } as unknown as EstadoZona["zona"];

/* ---------- el telefono y el servidor simulados ---------- */
type Pedido = { ruta: string; cuerpo: Record<string, unknown> | null };
let pedidos: Pedido[];
let servidor: { estado: unknown; mio: unknown; guardar: unknown; sinRed: boolean };
let suscripcion: { endpoint: string; toJSON: () => unknown; unsubscribe: () => Promise<boolean> } | null;
let pedirPermiso: ReturnType<typeof vi.fn>;
let direccionNueva: string;
/** Lo que quedo guardado en el servidor, y el freno para dejar un pedido a medias. */
let enElServidor: Set<string>;
let freno: { ruta: string; espera: Promise<void> } | null;
function frenar(ruta: string): () => void {
  let soltar = () => {};
  freno = { ruta, espera: new Promise<void>((r) => (soltar = r)) };
  return () => soltar();
}

function telefono({ permiso = "default", ua = "Mozilla/5.0 (Linux; Android 14)", iconoIOS = false, sinPush = false } = {}) {
  const Aviso = { permission: permiso, requestPermission: pedirPermiso };
  pedirPermiso.mockImplementation(async () => (Aviso.permission = Aviso.permission === "default" ? "granted" : Aviso.permission));
  vi.stubGlobal("Notification", Aviso);
  if (!sinPush) vi.stubGlobal("PushManager", class {});
  Object.defineProperty(navigator, "userAgent", { configurable: true, value: ua });
  Object.defineProperty(navigator, "standalone", { configurable: true, value: iconoIOS });
  const registro = {
    pushManager: {
      getSubscription: async () => suscripcion,
      subscribe: async () =>
        (suscripcion = {
          endpoint: direccionNueva,
          toJSON: () => ({ keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }),
          unsubscribe: async () => ((suscripcion = null), true),
        }),
    },
  };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { register: async () => registro, getRegistration: async () => registro, ready: Promise.resolve(registro), addEventListener: vi.fn(), removeEventListener: vi.fn() },
  });
}

let contenedor: HTMLDivElement;
let raiz: Root;
let direccionDeLaApp = "";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(LUNES);
  localStorage.clear();
  sessionStorage.clear();
  reiniciarPromosBancariasParaTests();
  reiniciarAvisosParaTests();
  reiniciarRevisionParaTests();
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: PROMOS, revisadas_hasta: null });
  pedidos = [];
  servidor = { estado: { activo: true, prueba: false, clave_publica: "AAAA" }, mio: { existe: true, ultimo_aviso: null }, guardar: { ultimo_aviso: null }, sinRed: false };
  suscripcion = null;
  direccionNueva = DIRECCION;
  enElServidor = new Set([DIRECCION]);
  freno = null;
  pedirPermiso = vi.fn();
  vi.stubGlobal("fetch", async (url: string, opciones?: { body?: string }) => {
    const ruta = url.replace(/^.*\/api/, "");
    if (servidor.sinRed) throw new TypeError("sin red");
    const enviado = opciones?.body ? JSON.parse(opciones.body) : null;
    pedidos.push({ ruta, cuerpo: enviado });
    if (freno?.ruta === ruta) await freno.espera;
    if (ruta === "/avisos/guardar") enElServidor.add(enviado.direccion);
    if (ruta === "/avisos/borrar") enElServidor.delete(enviado.direccion);
    const cuerpo = ruta === "/avisos/estado" ? servidor.estado : ruta === "/avisos/mio" ? servidor.mio : ruta === "/avisos/guardar" ? servidor.guardar : { borrado: true };
    return { ok: true, status: 200, json: async () => cuerpo };
  });
  telefono();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  delete (globalThis as { Capacitor?: unknown }).Capacitor;
});

function Direccion() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    direccionDeLaApp = pathname + search;
  });
  return null;
}
function Linea() {
  return <LineaDeAviso datos={useAvisoDePromo()} />;
}
const esperar = async () => {
  for (let i = 0; i < 4; i++) await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
};

async function pintar(hijo: React.ReactNode = <Linea />, { zona = ZONA, ruta = "/" }: { zona?: EstadoZona["zona"]; ruta?: string } = {}) {
  act(() =>
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ContextoZona.Provider value={{ zona, lista: true } as unknown as EstadoZona}>
          <ProveedorLista>
            {hijo}
            <Direccion />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );
  await esperar();
}

const limpio = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ");
const linea = () => limpio(contenedor.querySelector("[data-linea-de-aviso]")?.textContent);
const hoja = () => document.querySelector<HTMLElement>('[role="dialog"]');
const botones = () => [...document.querySelectorAll("button")];
const boton = (nombre: string | RegExp) =>
  botones().find((b) => {
    const t = limpio(b.getAttribute("aria-label") ?? b.textContent).trim();
    return typeof nombre === "string" ? t === nombre : nombre.test(t);
  })!;
const tocar = async (nombre: string | RegExp) => {
  expect(boton(nombre), `botón ${nombre}`).toBeTruthy();
  await act(async () => boton(nombre).click());
  await esperar();
};
const guardados = () => pedidos.filter((p) => p.ruta === "/avisos/guardar");
const marcar = (entidades: string[] = ["MODO"], segmentos: string[] = []) => cambiarTarjetas({ entidades, segmentos });
function prendido(cambios: Partial<AvisoGuardado> = {}) {
  telefono({ permiso: "granted" });
  suscripcion = { endpoint: DIRECCION, toJSON: () => ({ keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }), unsubscribe: async () => ((suscripcion = null), true) };
  const aviso = { activo: true, direccion: DIRECCION, dia: null, sacados: [], ultimoAviso: null, enviado: { bancos: ["MODO"], segmentos: [], cadenas: ["Coto", "Dia"], dia: null }, porBorrar: [] };
  localStorage.setItem(CLAVE_AVISO, JSON.stringify({ ...aviso, ...cambios }));
}

describe("la línea en Inicio", () => {
  it("un lunes en Palermo dice el día, el porcentaje, el súper y el banco, con Avisame", async () => {
    marcar();
    await pintar();
    expect(linea()).toBe("martes25%En Coto con MODOReintegroAvisame");
  });

  it("con la función apagada no se dibuja nada", async () => {
    marcar();
    servidor.estado = { activo: false, prueba: false, clave_publica: null };
    await pintar();
    expect(contenedor.textContent).toBe("");
  });

  it("en prueba solo se ofrece al teléfono que prueba las cuentas", async () => {
    marcar();
    servidor.estado = { activo: false, prueba: true, clave_publica: "AAAA" };
    await pintar();
    expect(contenedor.textContent).toBe("");
    localStorage.setItem("changuito.probar-cuentas.v1", "1");
    reiniciarAvisosParaTests();
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await pintar();
    expect(linea()).toContain("Avisame");
  });

  it("sin zona no dice nada", async () => {
    marcar();
    await pintar(<Linea />, { zona: null });
    expect(linea()).toBe("");
  });

  it("sin bancos marcados pregunta, y Elegir abre la lista", async () => {
    await pintar();
    expect(linea()).toBe("%¿Con qué pagás?Te avisamos qué día te convieneElegir");
    await tocar("Elegir");
    expect(hoja()!.textContent).toContain("¿Con qué pagás?");
    expect(boton("Listo").disabled).toBe(true);
    await tocar("MODO");
    await tocar("Seguir");
    expect(hoja()!.textContent).toContain("Un aviso por semana, el martes");
  });

  it("sin promos de lo elegido lo dice, sin porcentaje", async () => {
    marcar(["Cuenta DNI"]);
    await pintar();
    expect(linea()).toContain("Con lo que elegiste no hay promos esta semana");
    expect(linea()).not.toContain("%");
  });

  it("prendido: cuándo avisa, con la campana", async () => {
    marcar();
    prendido();
    await pintar();
    expect(linea()).toBe("martes25%En Coto con MODOTe avisamos el martes a las 9");
    expect(boton("Aviso prendido. Cambiarlo")).toBeTruthy();
  });

  it("el día del aviso, antes y después de que salga", async () => {
    vi.setSystemTime(new Date("2027-01-05T11:00:00Z"));
    marcar();
    prendido();
    await pintar();
    expect(linea()).toContain("hoy25%En Coto con MODOTe avisamos hoy a las 9");
    await act(async () => void localStorage.setItem(CLAVE_AVISO, JSON.stringify({ ...leerAviso(), ultimoAviso: "2027-01-05" })));
    await act(async () => void window.dispatchEvent(new Event("storage")));
    expect(linea()).toContain("Ya te avisamos");
  });

  it("apagada la función con un aviso prendido, deja borrarlo", async () => {
    marcar();
    prendido();
    servidor.estado = { activo: false, prueba: false, clave_publica: null };
    await pintar();
    expect(linea()).toContain("Los avisos están en pausa");
    await tocar("Cambiar o apagar el aviso");
    await tocar("Apagar el aviso y borrar lo guardado");
    expect(pedidos.find((p) => p.ruta === "/avisos/borrar")!.cuerpo).toEqual({ direccion: DIRECCION });
  });

  it("si es la promo de hoy se ve una sola línea", async () => {
    vi.setSystemTime(new Date("2027-01-05T11:00:00Z"));
    marcar();
    const vidriera = {
      cadenas: [{ cadena: "Coto", cantidad: 1, promos: [{ id_producto: "y", descripcion: "Yerba", marca: "", cadena: "Coto", precio_lista: 1000, precio_promo: 700, descuento_pct: 30, nivel_evidencia: "leyenda" } as unknown as PromoVidriera] }],
    } as unknown as Vidriera;
    await pintar(<PortadaCelular vidriera={vidriera} error={null} />);
    expect(linea()).toContain("En Coto con MODO");
    expect(limpio(contenedor.textContent)).not.toContain("Hoy 25% con MODO");
    // Con la función apagada vuelve la de siempre.
    servidor.estado = { activo: false, prueba: false, clave_publica: null };
    reiniciarAvisosParaTests();
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await pintar(<PortadaCelular vidriera={vidriera} error={null} />);
    expect(linea()).toBe("");
    expect(limpio(contenedor.textContent)).toContain("Hoy 25% con MODO");
  });
});

describe("activar", () => {
  it("el permiso se pide recién con Activar el aviso, y queda prendido sin cuenta", async () => {
    marcar();
    await pintar();
    await tocar("Avisame");
    expect(limpio(hoja()!.textContent)).toContain("Es el día que más te devuelven: 25 % en Coto con MODO");
    expect(limpio(hoja()!.textContent)).toContain("Para avisarte guardamos tus bancos y los súper de tu zona.");
    expect(pedirPermiso).not.toHaveBeenCalled();
    expect(guardados()).toEqual([]);
    await tocar("Activar el aviso");
    expect(pedirPermiso).toHaveBeenCalledTimes(1);
    expect(guardados()[0].cuerpo).toEqual({
      direccion: DIRECCION, claves: { p256dh: "B".repeat(87), auth: "a".repeat(22) }, bancos: ["MODO"], segmentos: [], cadenas: ["Coto", "Dia"], dia: null, reemplaza: null,
    });
    expect(linea()).toContain("Te avisamos el martes a las 9");
  });

  it("un segmento marcado se nombra antes del permiso", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [...PROMOS, promo("jub", ["viernes"], 10, { segmento: "jubilados" })], revisadas_hasta: null });
    marcar(["MODO"], ["jubilados"]);
    await pintar();
    await tocar("Avisame");
    expect(limpio(hoja()!.textContent)).toContain("tus bancos, lo que marcaste (jubilados) y los súper");
    expect(pedirPermiso).not.toHaveBeenCalled();
  });

  it("sin conexión no queda prendido, y Reintentar anda", async () => {
    marcar();
    await pintar();
    await tocar("Avisame");
    servidor.sinRed = true;
    await tocar("Activar el aviso");
    expect(linea()).toContain("No se pudo activar el aviso");
    expect(leerAviso().activo).toBe(false);
    servidor.sinRed = false;
    await tocar("Reintentar");
    expect(linea()).toContain("Te avisamos el martes a las 9");
  });
});

describe("cuando el teléfono no puede avisar", () => {
  const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)";

  it("iPhone en Safari: los pasos para agregarla, sin pedir permiso", async () => {
    telefono({ ua: IPHONE, sinPush: true });
    marcar();
    await pintar();
    await tocar("Avisame");
    expect(hoja()!.textContent).toContain("Primero poné Changuito en tu inicio");
    expect(hoja()!.textContent).toContain("Agregar a inicio");
    expect(pedirPermiso).not.toHaveBeenCalled();
  });

  it("iPhone desde el ícono: la hoja de siempre", async () => {
    telefono({ ua: IPHONE, iconoIOS: true });
    marcar();
    await pintar();
    await tocar("Avisame");
    expect(hoja()!.textContent).toContain("Activar el aviso");
  });

  it("iOS anterior a 16.4: la línea sin botón", async () => {
    telefono({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_3 like Mac OS X)", iconoIOS: true });
    marcar();
    await pintar();
    expect(linea()).toBe("martes25%En Coto con MODOReintegro");
  });

  it("navegador sin avisos: la línea sin botón", async () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => servidor.estado }));
    marcar();
    await pintar();
    expect(linea()).toBe("martes25%En Coto con MODOReintegro");
  });

  it("la app de Android: la línea sin botón", async () => {
    (globalThis as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true };
    marcar();
    await pintar();
    expect(linea()).toBe("martes25%En Coto con MODOReintegro");
    expect(pedirPermiso).not.toHaveBeenCalled();
  });

  it("permiso negado: lo dice y Prender muestra los pasos, sin volver a pedirlo", async () => {
    telefono({ permiso: "denied" });
    marcar();
    await pintar();
    expect(linea()).toContain("Los avisos están apagados en tu teléfono");
    await tocar("Prender");
    expect(hoja()!.textContent).toContain("Prendelos en tu teléfono");
    expect(pedirPermiso).not.toHaveBeenCalled();
  });
});

describe("cambiarlo y apagarlo", () => {
  const conLaApp = (
    <>
      <Linea />
      <AvisoDePromoEnLaApp />
    </>
  );

  it("el día se recalcula al tocar y los súper sacados no vuelven", async () => {
    marcar();
    prendido();
    await pintar(conLaApp);
    await tocar("Aviso prendido. Cambiarlo");
    await tocar("jue");
    expect(linea()).toContain("En Día con MODOTe avisamos el jueves a las 9");
    await tocar("El que más devuelve");
    await tocar("Coto");
    expect(linea()).toContain("En Día con MODO");
    expect(leerAviso().sacados).toEqual(["Coto"]);
    // Varios toques son un pedido, un rato despues.
    await act(async () => void (await new Promise((r) => setTimeout(r, 1600))));
    await esperar();
    expect(guardados().at(-1)!.cuerpo).toMatchObject({ cadenas: ["Dia"], dia: null });
  });

  it("apagar sin conexión corta los avisos y borra al volver la señal", async () => {
    marcar();
    prendido();
    await pintar(conLaApp);
    await tocar("Aviso prendido. Cambiarlo");
    servidor.sinRed = true;
    await tocar("Apagar el aviso y borrar lo guardado");
    expect(suscripcion).toBeNull();
    expect(leerAviso()).toMatchObject({ activo: false, porBorrar: [DIRECCION] });
    expect(linea()).toContain("Avisame");
    servidor.sinRed = false;
    await act(async () => void window.dispatchEvent(new Event("online")));
    await esperar();
    expect(pedidos.filter((p) => p.ruta === "/avisos/borrar")).toHaveLength(1);
    expect(leerAviso().porBorrar).toEqual([]);
  });
});

describe("apagar gana a un pedido en vuelo", () => {
  const OTRA = "https://web.push.apple.com/nueva";
  const DATOS = { bancos: ["Cuenta DNI"], segmentos: [], cadenas: ["Coto"], dia: null };
  const nadaQuedo = () => {
    expect(leerAviso()).toMatchObject({ activo: false, direccion: null, enviado: null, porBorrar: [] });
    expect([...enElServidor]).toEqual([]);
    expect(suscripcion).toBeNull();
  };
  /** Apaga con el pedido frenado, lo suelta y espera a que termine todo. */
  async function apagarEnElMedio(enVuelo: () => Promise<unknown>, ruta: string) {
    const soltar = frenar(ruta);
    const tarea = enVuelo();
    await esperar();
    expect(pedidos.at(-1)?.ruta).toBe(ruta);
    const apagado = apagarAviso();
    // La pantalla lo da por apagado al toque.
    expect(leerAviso().activo).toBe(false);
    await esperar();
    soltar();
    await Promise.all([tarea, apagado]);
  }

  it("mientras se guarda un cambio", async () => {
    prendido();
    await apagarEnElMedio(() => guardarCambios(DATOS), "/avisos/guardar");
    nadaQuedo();
  });

  it("mientras al abrir se pregunta al servidor", async () => {
    prendido();
    servidor.mio = { existe: false, ultimo_aviso: null };
    await apagarEnElMedio(() => revisarAlAbrir("AAAA", DATOS), "/avisos/mio");
    expect(guardados()).toEqual([]);
    nadaQuedo();
  });

  it("mientras al abrir se guarda una anotación nueva", async () => {
    prendido();
    suscripcion = null;
    direccionNueva = OTRA;
    await apagarEnElMedio(() => revisarAlAbrir("AAAA", DATOS), "/avisos/guardar");
    enElServidor.delete(DIRECCION); // la reemplaza el servidor de verdad
    nadaQuedo();
  });

  it("al volver a activar, la dirección sale de lo que hay que borrar", async () => {
    prendido({ activo: false, direccion: null, enviado: null, porBorrar: [DIRECCION] });
    await activarAviso("AAAA", DATOS);
    expect(leerAviso()).toMatchObject({ activo: true, direccion: DIRECCION, porBorrar: [] });
    expect([...enElServidor]).toEqual([DIRECCION]);
  });
});

describe("al abrir la app", () => {
  it("sin el aviso prendido no sale ningún pedido con los bancos", async () => {
    marcar();
    await pintar(<AvisoDePromoEnLaApp />);
    await act(async () => marcar(["MODO", "Cuenta DNI"]));
    await esperar();
    expect(pedidos).toEqual([]);
  });

  it("renueva y trae la fecha del último aviso", async () => {
    marcar();
    prendido();
    servidor.mio = { existe: true, ultimo_aviso: "2026-12-29" };
    await pintar(<AvisoDePromoEnLaApp />);
    expect(pedidos.map((p) => p.ruta)).toEqual(["/avisos/estado", "/avisos/mio"]);
    expect(leerAviso().ultimoAviso).toBe("2026-12-29");
  });

  it("si el teléfono perdió la anotación y el permiso sigue, se anota de nuevo", async () => {
    marcar();
    prendido();
    suscripcion = null;
    direccionNueva = "https://web.push.apple.com/nueva";
    await pintar(<AvisoDePromoEnLaApp />);
    expect(guardados()[0].cuerpo).toMatchObject({ direccion: direccionNueva, reemplaza: DIRECCION });
    expect(pedirPermiso).not.toHaveBeenCalled();
  });

  it("manda los cambios de bancos y de zona", async () => {
    marcar(["MODO"]);
    prendido();
    await pintar(<AvisoDePromoEnLaApp />, { zona: { ...ZONA!, cadenas: ["Dia"] } });
    expect(guardados()[0].cuerpo).toMatchObject({ bancos: ["MODO"], cadenas: ["Dia"] });
  });

  it("si el servidor ya no lo tiene, lo vuelve a guardar", async () => {
    marcar();
    prendido();
    servidor.mio = { existe: false, ultimo_aviso: null };
    await pintar(<AvisoDePromoEnLaApp />);
    expect(guardados()).toHaveLength(1);
  });
});

describe("la promo que abre el aviso", () => {
  const abrir = (ruta: string) => pintar(<PromoDelAviso />, { ruta });
  const texto = () => limpio(hoja()?.textContent);

  it("hoy: porcentaje, súper, banco, cómo, tope, fuente y revisión", async () => {
    vi.setSystemTime(new Date("2027-01-05T12:00:00Z"));
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({
      promos: [promo("coto-martes", ["martes"], 25, { tope: 5000, tope_periodo: "semana", compra_minima: 20000, nota: "en productos sin oferta" })],
      revisadas_hasta: null,
    });
    marcar();
    await abrir("/?aviso=coto-martes&dia=2027-01-05");
    for (const parte of ["La promo de hoy", "25%en Cotocon MODO", "Te lo devuelven después", "5.000 por semana", "Compra mínima", "en productos sin oferta", "Según coto.com.ar, revisada el 2/1"])
      expect(texto()).toContain(parte);
    await tocar("Armar la compra en Coto");
    expect(direccionDeLaApp).toBe("/lista?cadena=Coto");
  });

  it("sin el monto del tope no afirma que no tenga", async () => {
    vi.setSystemTime(new Date("2027-01-05T12:00:00Z"));
    marcar();
    await abrir("/?aviso=coto-martes&dia=2027-01-05");
    expect(texto()).toContain("TopeNo lo informa");
    expect(texto()).not.toContain("Sin tope");
  });

  it("con gastos anotados dice cuánto queda del tope", async () => {
    vi.setSystemTime(new Date("2027-01-05T12:00:00Z"));
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [promo("coto-martes", ["martes"], 25, { tope: 5000, tope_periodo: "semana" })], revisadas_hasta: null });
    const pago = { entidad: "MODO", tipo: "reintegro" as const, porcentaje: 25, ahorro: 2000 };
    guardarGastos([{ ...gastoAMano("Coto", "2027-01-05", 8000, 1), pago }]);
    marcar();
    await abrir("/?aviso=coto-martes&dia=2027-01-05");
    expect(texto()).toMatch(/Te quedan \$\s?3\.000 de \$\s?5\.000/);
  });

  it("otro día dice de qué día era", async () => {
    vi.setSystemTime(new Date("2027-01-06T12:00:00Z"));
    await abrir("/?aviso=coto-martes&dia=2027-01-05");
    expect(texto()).toContain("La promo del martes");
    expect(texto()).toContain("Esta promo era del martes 5/1.");
  });

  it("una promo que ya no está", async () => {
    await abrir("/?aviso=vieja&dia=2026-12-29");
    expect(texto()).toContain("Esa promo ya no está cargada.");
    await tocar("Entendido");
    expect(direccionDeLaApp).toBe("/");
    expect(hoja()).toBeNull();
  });

  it("un súper sin precios lo dice, sin el botón de armar la compra", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [promo("jumbo-lunes", ["lunes"], 20, { cadenas: ["Jumbo"] })], revisadas_hasta: null });
    await abrir("/?aviso=jumbo-lunes&dia=2027-01-04");
    expect(texto()).toContain("Hoy no hay precios de Jumbo.");
    expect(boton(/^Armar la compra/)).toBeUndefined();
  });

  it("No compro en Coto lo saca y muestra el día nuevo", async () => {
    marcar();
    prendido();
    await abrir("/?aviso=coto-martes&dia=2027-01-05");
    await tocar("No compro en Coto");
    expect(texto()).toContain("El próximo: el jueves, 15 % en Día con MODO.");
    expect(leerAviso().sacados).toEqual(["Coto"]);
  });
});

describe("Mis tarjetas", () => {
  it("sin el aviso: solo en este teléfono; prendido: también en Changuito", async () => {
    await pintar(<MisTarjetas promos={PROMOS} onListo={() => {}} />);
    expect(contenedor.textContent).toContain("Queda guardado solo en este teléfono.");
    prendido();
    await act(async () => void window.dispatchEvent(new Event("storage")));
    expect(contenedor.textContent).toContain("para avisarte, en Changuito");
    expect(contenedor.textContent).not.toContain("solo en este teléfono");
  });
});
