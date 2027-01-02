// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosBancarias } from "../../api/client";
import { reiniciarPromosBancariasParaTests } from "../../contexto/usePromosBancarias";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { PromoBancaria, PromoVidriera, Vidriera } from "../../types";
import { aperturaVista } from "../../utils/apertura";
import Apertura from "./Apertura";
import PortadaCelular from "./PortadaCelular";
import ProveedorLista from "../ProveedorLista";
import { mesEnPalabras } from "../../utils/formato";
import { gastoAMano, guardarGastos, hoyEnArgentina } from "../../utils/gastos";

vi.mock("../../api/client", () => ({
  obtenerPromosDeProductos: vi.fn(),
  obtenerPromosBancarias: vi.fn(() => Promise.resolve({ promos: [], revisadas_hasta: null })),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  enviarSenales: vi.fn(),
}));
vi.mock("../BloqueAvisos", () => ({ default: () => null }));
vi.mock("../AvisoCadenasDeOtroDia", () => ({ default: () => null }));
vi.mock("../../contexto/useCadenasTiendaOnline", () => ({ useCadenasTiendaOnline: () => new Set<string>() }));
vi.mock("../../api/puntos", () => ({ estadoDePuntos: vi.fn(() => Promise.resolve({ activo: false })), misPuntos: vi.fn() }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let estadoDeBienvenida = "no";
vi.mock("../../utils/bienvenida", () => ({ marcarBienvenida: (e: string) => (estadoDeBienvenida = e) }));
let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === nombre)!;

const promo = (cadena: string, descripcion: string) =>
  ({ id_producto: descripcion, descripcion, marca: "", cadena, precio_lista: 1000, precio_promo: 700, descuento_pct: 30, nivel_evidencia: "leyenda", requiere_compra_multiple: false }) as unknown as PromoVidriera;

const vidriera = {
  cadenas: [
    { cadena: "Coto", cantidad: 1, promos: [promo("Coto", "Yerba de prueba")] },
    { cadena: "Dia", cantidad: 1, promos: [promo("Dia", "Aceite de prueba")] },
  ],
} as unknown as Vidriera;

let ubicacion = "";
function Ubicacion() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    ubicacion = pathname + search;
  }, [pathname, search]);
  return null;
}

function pintar({ v = vidriera, error = null, zona = {} }: { v?: Vidriera | null; error?: string | null; zona?: Partial<EstadoZona> } = {}) {
  act(() =>
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={{ zona: null, lista: true, ...zona } as unknown as EstadoZona}>
          <ProveedorLista>
            <PortadaCelular vidriera={v} error={error} />
            <Ubicacion />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );
}
const texto = () => (contenedor.textContent ?? "").replace(/\s/g, " ");
const ZONA = { nombre: "Colegiales" } as EstadoZona["zona"];

describe("Inicio: la frase del ahorro", () => {
  it("con ahorro en el mes, la cifra y de cuántos tickets sale", () => {
    const hoy = hoyEnArgentina();
    const pago = { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro: 11700 };
    guardarGastos([1, 2].map((n) => ({ ...gastoAMano("Coto", hoy, 60000, n), pago })));
    pintar();
    expect(texto()).toContain(`En ${mesEnPalabras(hoy)} ahorrasteen 2 tickets$ 23.400`);
    expect(texto()).not.toContain("puntos");
  });

  it("con zona y sin ahorro pregunta, sin cifra, y lleva a Ofertas", () => {
    pintar({ zona: { zona: ZONA } });
    const link = [...contenedor.querySelectorAll("a")].find((a) => a.textContent === "¿Cuánto podés ahorrar esta semana?")!;
    expect(link.getAttribute("href")).toBe("/ofertas");
    expect(texto()).not.toContain("ahorraste");
  });

  it("sin zona invita a decir el barrio y usa la ubicación", () => {
    const usarUbicacion = vi.fn();
    pintar({ zona: { usarUbicacion } });
    expect(texto()).toContain("Decinos tu barrio y te mostramos dónde sale menos.");
    act(() => boton("Usar mi ubicación").click());
    expect(usarUbicacion).toHaveBeenCalled();
    expect(texto()).not.toContain("puntos");
  });
});

const arriba = () => contenedor.querySelector('[role="group"][aria-roledescription="carrusel"]')!;
const tarjetas = () => [...contenedor.querySelectorAll("li")];
const visible = () => (contenedor.querySelector('section[aria-label="Promos por supermercado"]')?.textContent ?? "").replace(/\s/g, " ");
const seis = (cadena: string, desde: number) => Array.from({ length: 6 }, (_, i) => promo(cadena, `77${desde + i}000000`));
const conDestacadas = (destacadas: PromoVidriera[], promos: PromoVidriera[]) =>
  ({ cadenas: [{ cadena: "Coto", cantidad: promos.length, promos, destacadas }] }) as unknown as Vidriera;

describe("Inicio: con qué pagar hoy", () => {
  const TODOS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
  const banco = {
    id: "b", entidad: "Cuenta DNI", porcentaje: 20, cadenas: ["Dia"], dias: TODOS, tope: null, tope_periodo: null, tipo: "reintegro",
    canal: "sucursal", rubros: null, segmento: null, compra_minima: null, nota: "con Visa crédito vinculada", vigente_desde: "2020-01-01",
    vigente_hasta: "2099-12-31", fuente: "https://diaonline.supermercadosdia.com.ar/x", revisada: "2026-12-28",
  } as unknown as PromoBancaria;

  it("sigue al súper elegido, y tocarla muestra las de ese súper", async () => {
    reiniciarPromosBancariasParaTests();
    vi.mocked(obtenerPromosBancarias).mockResolvedValueOnce({ promos: [banco, { ...banco, id: "c", entidad: "Otro Banco", cadenas: ["Jumbo"] }], revisadas_hasta: null });
    pintar({ zona: { zona: { ...ZONA, cadenas: ["Coto", "Dia"] } as unknown as EstadoZona["zona"] } });
    await act(async () => {});
    expect(texto()).not.toContain("Cuenta DNI");
    await act(async () => boton("Dia").click());
    expect(texto()).toContain("Hoy 20% con Cuenta DNICon Visa crédito vinculada");
    await act(async () => [...contenedor.querySelectorAll("button")].find((b) => b.textContent!.includes("Cuenta DNI"))!.click());
    const hoja = document.querySelector('[role="dialog"]')!;
    expect(hoja.textContent).toContain("Con qué pagar en Dia");
    expect(hoja.textContent).toContain("Cuenta DNI");
    expect(hoja.textContent).not.toContain("Otro Banco");
  });
});

describe("Inicio: las destacadas", () => {
  it("la primera en grande, con su foto, precios y enlace a la ficha; las otras esperan al costado", () => {
    pintar({ v: conDestacadas(seis("Coto", 0), []) });
    expect(visible()).toContain("30% de descuento. Antes $ 1.000");
    expect(visible()).toContain("$ 700");
    const enlaces = [...arriba().querySelectorAll("a")];
    expect(enlaces).toHaveLength(6);
    expect(enlaces.filter((a) => a.tabIndex === 0).map((a) => a.getAttribute("href"))).toEqual(["/?ver=770000000"]);
    expect(enlaces[0].querySelector("img")?.getAttribute("src")).toContain("/fotos/770000000?lado=480");
  });

  it("se pasa con los botones y con las flechas, no sale de la primera ni de la última, y lo anuncia", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001"), { ...promo("Coto", "77002"), precio_promo: 500 }], []) });
    const actual = () => [...arriba().querySelectorAll("a")].find((a) => a.tabIndex === 0)!.getAttribute("href");
    const anuncio = () => contenedor.querySelector('[aria-live="polite"]')!.textContent!.replace(/\s/g, " ");
    const tecla = (key: string) => act(() => void arriba().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
    expect(anuncio()).toBe("");
    act(() => boton("Anterior").click());
    expect(actual()).toBe("/?ver=77001");
    act(() => boton("Siguiente").click());
    expect(actual()).toBe("/?ver=77002");
    expect(anuncio()).toContain("30% de descuento, $ 500. 2 de 2.");
    tecla("ArrowRight");
    expect(actual()).toBe("/?ver=77002");
    tecla("ArrowLeft");
    expect(actual()).toBe("/?ver=77001");
  });

  it("agrega a la compra y, al volver a tocar, saca", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001")], []) });
    const lista = () => localStorage.getItem("changuito.lista") ?? Object.values({ ...localStorage }).join("");
    act(() => boton("Agregar").click());
    expect(lista()).toContain("77001");
    act(() => boton("Agregada").click());
    expect(lista()).not.toContain("77001");
  });

  it("dice mayorista, llevando varios, la condición y hasta cuándo sin abrirla", () => {
    const p = { ...promo("Coto", "77001"), mayorista: true, unidades_bulto: 6, requiere_compra_multiple: true, condicion: "solo por la tarde", vigente_hasta: "2026-12-31" };
    pintar({ v: conDestacadas([p], []) });
    expect(visible()).toContain("hasta el 31/12 · mayorista · bulto de 6 · solo por la tarde · llevando varios");
  });

  it("si la foto falla va un ícono y se puede agregar igual", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001")], []) });
    act(() => arriba().querySelector("img")!.dispatchEvent(new Event("error")));
    expect(arriba().querySelector("img")).toBeNull();
    expect(arriba().querySelector("[data-figurita] svg")).not.toBeNull();
    expect(boton("Agregar")).toBeTruthy();
  });

  it("si ninguna puede tener foto, sube la primera con el ícono y las demás van en tarjetas", () => {
    const pesadas = [promo("Coto", "2000000000017"), promo("Coto", "2000000000024")];
    pintar({ v: conDestacadas(pesadas, []) });
    expect(arriba().querySelector("img")).toBeNull();
    expect(arriba().querySelector("[data-figurita] svg")).not.toBeNull();
    expect(tarjetas()).toHaveLength(1);
  });

  it("sin código no se presenta como algo que se abre", () => {
    pintar({ v: conDestacadas([{ ...promo("Coto", "Pan suelto"), id_producto: null }], []) });
    expect(visible()).toContain("Pan suelto");
    expect(arriba().querySelector("a")).toBeNull();
    expect(boton("Agregar")).toBeUndefined();
  });
});

describe("Inicio: las tarjetas de abajo", () => {
  it("hasta 6 más, sin repetir las de arriba, con foto, descuento, precios y enlace", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001")], [promo("Coto", "77001"), ...seis("Coto", 1), promo("Coto", "77900")]) });
    expect(tarjetas()).toHaveLength(6);
    expect(texto()).toContain("Más promos de Coto");
    expect(tarjetas()[0].querySelector("img")?.getAttribute("src")).toMatch(/\/fotos\/771000000\?v=\d+$/);
    expect(tarjetas()[0].textContent!.replace(/\s/g, " ")).toContain("−30%");
    expect(tarjetas()[0].querySelector('a[href="/?ver=771000000"]')).not.toBeNull();
  });

  it("sin foto va un ícono en el mismo recuadro", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001")], [promo("Coto", "77002")]) });
    act(() => tarjetas()[0].querySelector("img")!.dispatchEvent(new Event("error")));
    expect(tarjetas()[0].querySelector("img")).toBeNull();
    expect(tarjetas()[0].querySelector("[data-plato] svg")).not.toBeNull();
  });

  it("sin más promos no hay fila, pero sí los enlaces", () => {
    pintar({ v: conDestacadas([promo("Coto", "77001")], [promo("Coto", "77001")]) });
    expect(texto()).not.toContain("Más promos");
    expect(contenedor.querySelector('a[href="/promos/super/coto"]')).not.toBeNull();
  });
});

describe("Inicio: el buscador", () => {
  it("un toque abre la búsqueda de Mi compra, sin tener que escribir ni confirmar antes", () => {
    pintar();
    expect(contenedor.querySelector('input[type="search"]')).toBeNull();
    act(() => contenedor.querySelector<HTMLButtonElement>('[role="search"] button')!.click());
    expect(ubicacion).toBe("/lista?buscar=");
  });
});

describe("Inicio: carga, error y sin promos", () => {
  it("cargando muestra la forma de lo que viene, con el buscador", () => {
    pintar({ v: null });
    expect(contenedor.querySelector('[role="status"]')?.textContent).toBe("Cargando promos…");
    expect(contenedor.querySelector('[role="search"]')).not.toBeNull();
  });

  it("con error lo dice y deja ir a Ofertas", () => {
    pintar({ v: null, error: "sin red" });
    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain("sin red");
    expect(contenedor.querySelector('a[href="/ofertas"]')).not.toBeNull();
  });

  it("sin promos lo dice", () => {
    pintar({ v: { cadenas: [] } as unknown as Vidriera });
    expect(texto()).toContain("No encontramos promos vigentes");
  });
});

describe("Inicio: el súper elegido", () => {
  it("muestra las de un solo súper y cambia al tocar otro", () => {
    pintar();
    expect(texto()).toContain("Yerba de prueba");
    expect(texto()).not.toContain("Aceite de prueba");
    act(() => boton("Dia").click());
    expect(texto()).toContain("Aceite de prueba");
    expect(texto()).not.toContain("Yerba de prueba");
    expect(contenedor.querySelector('a[href="/promos/super/dia"]')).not.toBeNull();
  });

  it("al salir y volver sigue el súper elegido", () => {
    pintar();
    act(() => boton("Dia").click());
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    pintar();
    expect(boton("Dia").getAttribute("aria-pressed")).toBe("true");
    expect(texto()).toContain("Aceite de prueba");
  });
});

describe("La bienvenida", () => {
  const montar = (alLlegar = vi.fn(), alTerminar = vi.fn()) => {
    window.scrollTo = vi.fn();
    act(() => raiz.render(<Apertura inicio={{ current: null }} alLlegar={alLlegar} alTerminar={alTerminar} />));
    return { alLlegar, alTerminar };
  };

  it("oculta la navegación mientras se ve y la devuelve al irse", () => {
    montar();
    expect(estadoDeBienvenida).toBe("tapa");
    act(() => raiz.render(null));
    expect(estadoDeBienvenida).toBe("no");
  });

  it("saltar avisa que se llegó y, cuando el desplazamiento termina, se retira", () => {
    vi.useFakeTimers();
    const { alLlegar, alTerminar } = montar();
    act(() => boton("Saltar").click());
    expect(alLlegar).toHaveBeenCalled();
    expect(alTerminar).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(200));
    expect(alTerminar).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("irse antes de terminar no la da por vista", () => {
    const { alLlegar, alTerminar } = montar();
    act(() => raiz.render(null));
    expect(alLlegar).not.toHaveBeenCalled();
    expect(alTerminar).not.toHaveBeenCalled();
    expect(aperturaVista()).toBe(false);
  });
});
