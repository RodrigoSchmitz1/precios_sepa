// @vitest-environment jsdom
import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  enviarSenales,
  obtenerEstadoSenales,
  obtenerOfertasDeSucursales,
  obtenerPromosBancarias,
  obtenerVidriera,
  type PedidoDeOfertas,
} from "../../api/client";
import { ContextoLista, type EstadoLista } from "../../contexto/lista";
import { reiniciarPromosBancariasParaTests } from "../../contexto/usePromosBancarias";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import PromosPage from "../../pages/PromosPage";
// La pantalla se descarga aparte en la app: aca ya esta bajada.
import "./OfertasCelular";
import PromosRubroPage from "../../pages/PromosRubroPage";
import PromosSuperPage from "../../pages/PromosSuperPage";
import type { ItemLista, Oferta, OfertasDeSucursales, PromoBancaria } from "../../types";
import { guardarGastos, hoyEnArgentina } from "../../utils/gastos";
import { bancoDeHoy } from "../../utils/ofertas";
import { reiniciarSenalesParaTests, vaciarCola } from "../../utils/senales";
import { cambiarTarjetas } from "../../utils/tarjetas";
import type { Zona } from "../../utils/zona";

/* Ofertas en una sola pantalla, en el celular (openspec ofertas-en-una-pantalla). */

vi.mock("../../api/client", () => ({
  obtenerOfertasDeSucursales: vi.fn(),
  obtenerVidriera: vi.fn(),
  obtenerPromosBancarias: vi.fn(),
  obtenerOrigenCadenas: vi.fn(() => Promise.resolve({ tienda_online: [] })),
  obtenerEstadoSenales: vi.fn(),
  enviarSenales: vi.fn(),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  SuperNoEncontrado: class extends Error {},
}));
const mapaCargado = vi.fn();
vi.mock("./MapaDeSucursales", () => {
  mapaCargado();
  return {
    default: ({ sucursales, alElegir }: { sucursales: { sucursal: string }[]; alElegir: (s: unknown) => void }) => (
      <div>
        MAPA
        <button type="button" onClick={() => alElegir(sucursales.find((s) => s.sucursal === "15-2"))}>
          elegir la otra
        </button>
      </div>
    ),
  };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ZONA: Zona = { nombre: "Almagro", provincia: "AR-C", latitud: -34.609, longitud: -58.421, cadenas: ["Dia", "Market (Carrefour)"] };

const oferta = (id: string, extra: Partial<Oferta> = {}): Oferta => ({
  id_producto: id, descripcion: `PRODUCTO ${id}`, nombre: `producto ${id}`, marca: "MARCA", categoria: "Leche", rubro: "Lacteos",
  cadena: "Día", sucursal: "15-1", precio_lista: 2000, precio_promo: 1500, descuento_pct: 25, leyenda: null,
  nivel_evidencia: "leyenda", vigente_hasta: null, requiere_compra_multiple: false, ...extra,
});

const sucursal = (codigo: string, cadena: string, calle: string, km: number, cantidad: number) => ({
  sucursal: codigo, cadena, nombre_sucursal: calle, calle, numero: "100", barrio: null, localidad: "Almagro", provincia: "AR-C",
  latitud: -34.6, longitud: -58.4, distancia_km: km, cantidad,
});

const LECHES = ["l1", "l2", "l3", "l4", "l5", "l6"].map((id) => oferta(id));

/* La API, en chico: responde segun lo pedido, como la de verdad. */
function responder(p: PedidoDeOfertas): OfertasDeSucursales {
  const cadena = p.cadena === "dia" ? "Día" : p.cadena === "market-carrefour" ? "Market (Carrefour)" : null;
  const elegida = p.elegidas?.[0] ?? (cadena === "Market (Carrefour)" ? "10-1" : "15-1");
  const base: OfertasDeSucursales = {
    radio_km: 3,
    cadena,
    elegidas: cadena ? [elegida] : ["15-1", "10-1"],
    total: cadena ? 8 : 9,
    supers: [
      { cadena: "Día", sucursal: "15-1" },
      { cadena: "Market (Carrefour)", sucursal: "10-1" },
    ],
    sucursales: [sucursal("15-1", "Día", "Bulnes", 0.2, 8), sucursal("15-2", "Día", "Medrano", 0.9, 3), sucursal("10-1", "Market (Carrefour)", "Rivadavia", 1.5, 4)],
    poco_informan: ["Coto"],
  };
  if (p.busqueda) {
    const hay = p.busqueda.toLowerCase().startsWith("yerba") && cadena !== "Market (Carrefour)";
    return { ...base, resultados: hay ? [oferta("yerba", { nombre: "yerba suave" })] : [] };
  }
  return {
    ...base,
    gondola: p.gondola ?? null,
    habituales: (p.productos ?? []).includes("l6") ? [LECHES[5]] : [],
    gondolas: [
      { gondola: "almacen", nombre: "Almacén", cantidad: 2, ofertas: [
        oferta("", { id_producto: null, nombre: "papa por kilo", descripcion: "PAPA" }),
        oferta("doble", { requiere_compra_multiple: true, condicion: "solo por la tarde" }),
      ] },
      { gondola: "lacteos", nombre: "Lácteos", cantidad: 6, ofertas: p.gondola === "lacteos" ? LECHES : LECHES.slice(0, 4) },
    ],
  };
}

const pedidos = () => vi.mocked(obtenerOfertasDeSucursales).mock.calls.map((c) => c[0]);

let contenedor: HTMLDivElement;
let raiz: Root;
let router: ReturnType<typeof createMemoryRouter>;
let anotados: ItemLista[];

function ConLista({ children }: { children: React.ReactNode }) {
  const [lista, setLista] = useState<ItemLista[]>([]);
  useEffect(() => {
    anotados = lista;
  }, [lista]);
  const nada = () => {};
  const estado: EstadoLista = {
    lista,
    agregar: (i) => setLista((l) => [...l, i]),
    quitar: (id) => setLista((l) => l.filter((i) => i.id_producto !== id)),
    enLista: (id) => lista.some((i) => i.id_producto === id),
    cambiarCantidad: nada, vaciar: nada, sumar: nada, reemplazar: nada, cambiarProducto: nada, tachar: nada,
    terminarCompra: nada, deshacer: null, textoDeshacer: "",
  };
  return <ContextoLista.Provider value={estado}>{children}</ContextoLista.Provider>;
}

/** Deja correr los pedidos, las cargas diferidas y los cuadros de las gondolas. */
async function esperar(ms = 40) {
  for (let i = 0; i < 4; i++) await act(async () => new Promise((r) => setTimeout(r, ms / 4)));
}

async function abrir(direccion: string, zona: Zona | null = ZONA) {
  const nada = () => {};
  const estado: EstadoZona = { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
  router = createMemoryRouter(
    [
      { path: "/", element: <p>INICIO</p> },
      { path: "/ofertas", element: <PromosPage completa /> },
      { path: "/portada", element: <PromosPage /> },
      { path: "/promos/:rubro", element: <PromosRubroPage /> },
      { path: "/promos/super/:cadena", element: <PromosSuperPage /> },
    ],
    { initialEntries: [direccion] },
  );
  await act(async () => {
    raiz.render(
      <ContextoZona.Provider value={estado}>
        <ConLista>
          <RouterProvider router={router} />
        </ConLista>
      </ContextoZona.Provider>,
    );
  });
  await esperar(120);
}

const texto = () => document.body.textContent ?? "";
const boton = (nombre: string | RegExp) => {
  const hallado = [...document.querySelectorAll<HTMLElement>("button, a")].find((b) => {
    const dice = b.getAttribute("aria-label") ?? b.textContent ?? "";
    return typeof nombre === "string" ? dice === nombre : nombre.test(dice);
  });
  if (!hallado) throw new Error(`No hay boton ${nombre}`);
  return hallado;
};
const tocar = async (nombre: string | RegExp) => {
  await act(async () => boton(nombre).click());
  await esperar();
};
async function escribir(valor: string) {
  const campo = document.querySelector<HTMLInputElement>('input[type="search"]')!;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    set.call(campo, valor);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const gondolas = () => [...document.querySelectorAll("[data-gondola] h2")].map((h) => h.textContent);

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  reiniciarSenalesParaTests();
  reiniciarPromosBancariasParaTests();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));
  window.scrollTo = () => {};
  vi.mocked(obtenerOfertasDeSucursales).mockReset().mockImplementation(async (p) => structuredClone(responder(p)));
  vi.mocked(obtenerPromosBancarias).mockReset().mockResolvedValue({ promos: [], revisadas_hasta: null });
  vi.mocked(obtenerEstadoSenales).mockReset().mockResolvedValue({ activas: true });
  vi.mocked(enviarSenales).mockReset();
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("la cabecera", () => {
  it("muestra los súper, las góndolas y la cantidad de Todos", async () => {
    await abrir("/ofertas");
    expect(boton("Todos").getAttribute("aria-pressed")).toBe("true");
    expect(texto()).toContain("2 súper cerca");
    expect(gondolas()).toEqual(["Almacén", "Lácteos"]);
    expect(texto()).toContain("Día, a 200 m");
  });

  it("al elegir un súper muestra su sucursal, su dirección y su cantidad", async () => {
    await abrir("/ofertas");
    await tocar("Market");
    expect(texto()).toContain("Rivadavia 100");
    expect(texto()).toContain("A 1,5 km. Cambiar de sucursal");
    expect(texto()).toContain("Antes $");
  });

  it("con un solo súper no ofrece Todos y muestra su sucursal", async () => {
    vi.mocked(obtenerOfertasDeSucursales).mockImplementation(async (p) => ({
      ...responder(p), elegidas: ["15-1"], supers: [{ cadena: "Día", sucursal: "15-1" }],
    }));
    await abrir("/ofertas");
    expect(() => boton("Todos")).toThrow();
    expect(texto()).toContain("Bulnes 100");
  });

  it("sin súper cerca lo dice", async () => {
    vi.mocked(obtenerOfertasDeSucursales).mockImplementation(async (p) => ({
      ...responder(p), supers: [], sucursales: [], gondolas: [], total: 0, elegidas: [],
    }));
    await abrir("/ofertas");
    expect(texto()).toContain("Hoy no hay ofertas de súper a menos de 3 km de Almagro");
  });

  it("sin zona la pide y muestra las del país, sin nombrar una sucursal", async () => {
    vi.mocked(obtenerVidriera).mockResolvedValue({ fuertes: [{ ...oferta("pais"), sucursales: [1], total_sucursales: 3 }] } as never);
    await abrir("/ofertas", null);
    expect(texto()).toContain("¿Dónde comprás?");
    expect(texto()).toContain("En todo el país");
    expect(texto()).not.toContain("Bulnes");
    expect(obtenerOfertasDeSucursales).not.toHaveBeenCalled();
  });

  it("mientras no contesta dice que está cargando", async () => {
    vi.mocked(obtenerOfertasDeSucursales).mockReturnValueOnce(new Promise(() => {}));
    await abrir("/ofertas");
    expect(texto()).toContain("Cargando ofertas…");
    expect(gondolas()).toEqual([]);
  });

  it("cargando, y con error se puede reintentar", async () => {
    vi.mocked(obtenerOfertasDeSucursales).mockRejectedValueOnce(new Error("sin red"));
    await abrir("/ofertas");
    expect(texto()).toContain("No se pudieron cargar las ofertas: sin red");
    await tocar("Reintentar");
    expect(gondolas()).toEqual(["Almacén", "Lácteos"]);
  });
});

describe("los estantes y la ficha", () => {
  it("sin foto va el nombre, y la etiqueta dice lo que cambia la compra", async () => {
    await abrir("/ofertas");
    expect(document.querySelector("[data-sin-foto]")?.textContent).toContain("Papa por kilo");
    expect(texto()).toContain("solo por la tarde · llevando varios");
    // Sin codigo no hay "+".
    expect(() => boton(/Mi compra: Papa/)).toThrow();
  });

  it("la ficha dice la sucursal, la evidencia y ofrece Avisame; sin vigencia no la inventa", async () => {
    await abrir("/promos/super/dia");
    await act(async () => [...document.querySelectorAll<HTMLElement>("[data-oferta]")].find((b) => b.textContent!.includes("l1"))!.click());
    await esperar();
    const ficha = document.querySelector('[role="dialog"]')!;
    expect(ficha.textContent).toContain("Día, Bulnes 100");
    expect(ficha.textContent).toContain("lo declara la cadena");
    expect(ficha.textContent).not.toContain("hasta el");
    expect(ficha.textContent).toContain("Avisame");
    // El aviso se guarda con el nombre que se ve, no con la descripción de SEPA.
    await act(async () => [...ficha.querySelectorAll("button")].find((b) => b.textContent!.includes("Avisame"))!.click());
    expect(JSON.parse(window.localStorage.getItem("changuito.avisos.v1")!)).toMatchObject([{ descripcion: "producto l1" }]);
    await tocar("Cerrar");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("la ficha de una sin código no ofrece sumar ni Avisame", async () => {
    await abrir("/ofertas");
    await act(async () => document.querySelector<HTMLElement>("[data-oferta]")!.click());
    await esperar();
    const ficha = document.querySelector('[role="dialog"]')!;
    expect(ficha.textContent).not.toContain("Avisame");
    expect(ficha.textContent).not.toContain("Mi compra");
  });

  it("Ver las N despliega en el lugar y el foco va a la primera nueva", async () => {
    await abrir("/ofertas");
    expect(document.querySelectorAll("#g-lacteos [data-oferta]")).toHaveLength(4);
    await tocar("Ver las 6");
    expect(document.querySelectorAll("#g-lacteos [data-oferta]")).toHaveLength(6);
    expect(document.activeElement).toBe(document.querySelectorAll("#g-lacteos [data-oferta]")[4]);
    expect(() => boton("Ver las 6")).toThrow();
  });
});

describe("Mi compra", () => {
  it("suma dos seguidas y las saca tocando de nuevo", async () => {
    await abrir("/ofertas");
    await tocar(/Sumar a Mi compra: Producto l1/i);
    await tocar(/Sumar a Mi compra: Producto l2/i);
    expect(anotados.map((i) => i.id_producto)).toEqual(["l1", "l2"]);
    await tocar(/Sacar de Mi compra: Producto l1/i);
    expect(anotados.map((i) => i.id_producto)).toEqual(["l2"]);
  });
});

describe("lo que comprás", () => {
  const ticket = (id: string) => ({
    id, origen: "foto", cadena: "Dia", fecha: hoyEnArgentina(), total: 3000, comprobante: id, descuentos: [],
    lineas: ["l6", "a", "b"].map((p) => ({ id_producto: p, descripcion: p, importe: 100, cantidad: 1 })),
  });

  it("con tickets va primero, y los productos no viajan en la dirección", async () => {
    guardarGastos([ticket("1"), ticket("2")] as never);
    await abrir("/ofertas");
    expect(pedidos()[0].productos).toContain("l6");
    expect(gondolas()[0]).toBe("Lo que comprás");
    await tocar("Market");
    expect(router.state.location.pathname + router.state.location.search).toBe("/ofertas");
  });

  it("recién llegado, la primera góndola es Almacén", async () => {
    await abrir("/ofertas");
    expect(gondolas()[0]).toBe("Almacén");
    expect(pedidos()[0].productos).toBeUndefined();
  });
});

describe("buscar", () => {
  it("filtra en el lugar, sin tildes lo resuelve la API, y borrar vuelve a las góndolas", async () => {
    await abrir("/ofertas");
    await escribir("Yerba");
    await esperar(400);
    expect(pedidos().at(-1)?.busqueda).toBe("Yerba");
    expect(texto()).toContain("Yerba suave");
    expect(gondolas()).toEqual([]);
    await tocar("Borrar");
    expect(gondolas()).toEqual(["Almacén", "Lácteos"]);
  });

  it("sin resultados ofrece buscar en todos los súper y en Mi compra", async () => {
    await abrir("/promos/super/market-carrefour");
    await escribir("yerba");
    await esperar(400);
    expect(texto()).toContain("Hoy no hay ofertas de “yerba” en Market");
    expect(boton("Buscar en Mi compra").getAttribute("href")).toBe("/lista?buscar=yerba");
    await tocar("Buscar en todos los súper");
    await esperar(400);
    expect(texto()).toContain("Yerba suave");
  });

  it("una respuesta que llega tarde no pisa a la nueva", async () => {
    await abrir("/ofertas");
    let soltar = () => {};
    vi.mocked(obtenerOfertasDeSucursales).mockImplementation((p) =>
      p.busqueda === "yerba"
        ? new Promise((r) => (soltar = () => r({ ...responder(p), resultados: [oferta("vieja", { nombre: "respuesta vieja" })] })))
        : Promise.resolve(responder(p)),
    );
    await escribir("yerba");
    await esperar(400);
    await escribir("leche");
    await esperar(400);
    await act(async () => soltar());
    await esperar();
    expect(texto()).not.toContain("Respuesta vieja");
    expect(texto()).toContain("Hoy no hay ofertas de “leche”");
  });
});

describe("el banco de hoy", () => {
  const banco = (extra: Partial<PromoBancaria>): PromoBancaria =>
    ({
      id: "x", entidad: "MODO", porcentaje: 20, cadenas: ["Dia"], tope: 20000,
      dias: ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"], ...extra,
    }) as PromoBancaria;

  it("con su tope, solo de las tarjetas marcadas, y sin promo no se muestra", async () => {
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({
      promos: [banco({}), banco({ id: "y", entidad: "Banco Otro", porcentaje: 30, tope: null })], revisadas_hasta: null,
    });
    await abrir("/promos/super/dia");
    expect(texto()).toContain("Hoy 30% con Banco Otro");
    await act(async () => void cambiarTarjetas({ entidades: ["MODO"], segmentos: [] }));
    expect(texto()).toContain("Hoy 20% con MODO, hasta $");
    expect(texto()).toContain("20.000");
    await tocar("Market");
    expect(texto()).not.toContain("Hoy 20%");
    await act(async () => void cambiarTarjetas({ entidades: [], segmentos: [] }));
  });
});

describe("qué promo del banco se elige", () => {
  const LUNES = "2026-12-28";
  const base = {
    id: "x", entidad: "Cuenta DNI", porcentaje: 10, cadenas: ["Dia"], tope: null, dias: ["lunes"],
    canal: "sucursal", rubros: null, segmento: null, compra_minima: null, nota: null,
  } as unknown as PromoBancaria;
  const sin = { entidades: [], segmentos: [] };

  it("dice lo que hace falta para que el porcentaje sea cierto", () => {
    const visa = { ...base, porcentaje: 20, nota: "con Visa crédito vinculada" };
    expect(bancoDeHoy([base, visa], LUNES, "Dia", sin)).toEqual({ principal: "Hoy 20% con Cuenta DNI", resto: "", detalle: "Con Visa crédito vinculada" });
  });

  it("antes la que sirve para toda la compra en la sucursal; si no hay, la online o de rubros, dicha", () => {
    const online = { ...base, porcentaje: 30, canal: "online" as const };
    const rubros = { ...base, porcentaje: 39, rubros: ["Galletitas", "Cervezas"] };
    expect(bancoDeHoy([online, rubros, base], LUNES, "Dia", sin)?.principal).toBe("Hoy 10% con Cuenta DNI");
    expect(bancoDeHoy([online], LUNES, "Dia", sin)?.detalle).toBe("Solo online");
    expect(bancoDeHoy([rubros], LUNES, "Dia", sin)?.detalle).toBe("En Galletitas, Cervezas");
  });

  it("no ofrece la de un grupo que la persona no marcó, ni otro día", () => {
    expect(bancoDeHoy([{ ...base, segmento: "jubilados" }], LUNES, "Dia", sin)).toBeNull();
    expect(bancoDeHoy([base], "2026-12-29", "Dia", sin)).toBeNull();
  });
});

describe("el mapa", () => {
  it("no se descarga antes de abrirlo, y elegir otra sucursal no cambia la zona", async () => {
    await abrir("/promos/super/dia");
    expect(mapaCargado).not.toHaveBeenCalled();
    await tocar("Mapa");
    expect(texto()).toContain("MAPA");
    await tocar("elegir la otra");
    await esperar();
    expect(pedidos().at(-1)).toMatchObject({ cadena: "dia", elegidas: ["15-2"], latitud: ZONA.latitud });
    expect(texto()).toContain("Medrano 100");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("las direcciones de antes", () => {
  it("?mapa=1 abre la pantalla con el mapa, y atrás lo cierra", async () => {
    await abrir("/portada?mapa=1");
    expect(router.state.location.pathname).toBe("/ofertas");
    expect(texto()).toContain("MAPA");
    await act(async () => void router.navigate(-1));
    await esperar();
    expect(texto()).not.toContain("MAPA");
    expect(gondolas()).toEqual(["Almacén", "Lácteos"]);
  });

  it("/promos/lacteos abre en Lácteos, entera, y atrás vuelve adonde estaba", async () => {
    await abrir("/");
    await act(async () => void router.navigate("/promos/lacteos"));
    await esperar(120);
    expect(pedidos()[0].gondola).toBe("lacteos");
    expect(document.activeElement?.textContent).toBe("Lácteos");
    await tocar("Volver");
    expect(texto()).toContain("INICIO");
  });

  it("un súper que no existe lo dice y muestra los demás", async () => {
    await abrir("/promos/super/no-existe");
    expect(texto()).toContain("No encontramos ofertas de No existe cerca");
    expect(gondolas()).toEqual(["Almacén", "Lácteos"]);
  });

  it("entrando derecho, Volver va a Inicio", async () => {
    await abrir("/ofertas");
    await tocar("Volver");
    expect(texto()).toContain("INICIO");
  });
});

describe("la señal de categoría", () => {
  const senales = async () => {
    await act(async () => void vaciarCola());
    return vi.mocked(enviarSenales).mock.calls.flatMap((c) => JSON.stringify(c)).join("");
  };

  it("se manda al elegir una góndola, y bajar no manda ninguna", async () => {
    await abrir("/ofertas");
    await act(async () => void window.dispatchEvent(new Event("scroll")));
    expect(await senales()).not.toContain("vista_rubro");
    await tocar("Lácteos");
    expect(await senales()).toContain("lacteos");
  });
});
