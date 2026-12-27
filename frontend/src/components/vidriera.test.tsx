// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  enviarSenales,
  obtenerEstadoSenales,
  obtenerPromosDeProductos,
  obtenerPromosDeUnSuper,
  obtenerPromosMapa,
  obtenerVidriera,
  SuperNoEncontrado,
} from "../api/client";
import { apagarSenales, reiniciarSenalesParaTests, vaciarCola } from "../utils/senales";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { PromoCerca, PromoMapa, PromoVidriera, Vidriera } from "../types";
import { alternarAviso } from "../utils/avisos";
import type { Zona } from "../utils/zona";
import PromosPage from "../pages/PromosPage";
import PromosRubroPage from "../pages/PromosRubroPage";
import PromosSuperPage from "../pages/PromosSuperPage";
import BotonAvisame from "./BotonAvisame";

/* La vidriera de Promos, los avisos y la pagina de una categoria (openspec promos-navegables-y-mes-en-gastos). */

vi.mock("../api/client", () => ({
  obtenerVidriera: vi.fn(),
  obtenerPromosBancarias: vi.fn(() => Promise.resolve({ promos: [], revisadas_hasta: null })),
  obtenerPromosMapa: vi.fn(),
  obtenerPromosDeUnSuper: vi.fn(),
  SuperNoEncontrado: class SuperNoEncontrado extends Error {},
  obtenerPromosDeProductos: vi.fn(),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  enviarSenales: vi.fn(),
}));
// La presentacion de la portada tiene sus propios pedidos y tests.
vi.mock("./Presentacion", () => ({
  default: ({ ofertas, enMedio, despues }: { ofertas?: React.ReactNode; enMedio?: React.ReactNode; despues?: React.ReactNode }) => (
    <>
      {ofertas}
      {enMedio}
      {despues}
    </>
  ),
}));
vi.mock("./VistaMapaPromos", () => ({ default: () => <p>MAPA ABIERTO</p> }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ZONA: Zona = { nombre: "Caballito", provincia: "AR-C", latitud: -34.62, longitud: -58.44, cadenas: ["Dia", "Carrefour", "Coto"] };

function estadoZona(zona: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

const promo = (id: string, extra: Partial<PromoVidriera> = {}): PromoVidriera => ({
  id_producto: id, descripcion: `PRODUCTO ${id}`, marca: "MARCA", categoria: "Lavandina", rubro: "Limpieza", cadena: "Día",
  nombre_sucursal: "Suc 1", calle: "Rivadavia", numero: "5000", localidad: "Caballito", provincia: "AR-C", latitud: 0, longitud: 0,
  precio_lista: 1000, precio_promo: 700, descuento_pct: 30, leyenda: "30% off", nivel_evidencia: "leyenda", sucursales: [1],
  total_sucursales: 8, requiere_compra_multiple: false, vigente_hasta: "2026-11-30", ...extra,
});

const VIDRIERA: Vidriera = {
  con_zona: true, radio_km: 3, total: 120,
  fuertes: [promo("aceite", { descripcion: "ACEITE GIRASOL 1,5 L", descuento_pct: 35 })],
  categorias: [
    ...["Almacen", "Bebidas", "Higiene", "Lacteos", "Panaderia", "Carnes"].map((r, i) => ({ rubro: r, slug: r.toLowerCase(), cantidad: 50 - i, promos: [promo(`${r}1`)] })),
    { rubro: "Limpieza", slug: "limpieza", cantidad: 12, promos: [promo("lavandina")] },
  ],
  cadenas: [{ cadena: "Día", cantidad: 80, promos: [promo("d1")] }],
  poco_informan: ["Coto"],
  sucursales: {},
};

const texto = (el: Element) => (el.textContent ?? "").replace(/\u00a0/g, " ");

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  reiniciarSenalesParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerVidriera).mockResolvedValue(structuredClone(VIDRIERA));
  vi.mocked(obtenerPromosDeProductos).mockResolvedValue({});
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(ruta: string, zona: Zona | null = ZONA) {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ContextoZona.Provider value={estadoZona(zona)}>
          <Routes>
            <Route path="/" element={<PromosPage />} />
            <Route path="/promos/:rubro" element={<PromosRubroPage />} />
            <Route path="/promos/super/:cadena" element={<PromosSuperPage />} />
          </Routes>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
}

const boton = (t: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(t));
const enlace = (t: string) => [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.includes(t));

describe("Promos como vidriera", () => {
  it("abre con las promos del día y filas por categoría y por súper, sin el mapa", async () => {
    await mostrar("/");
    expect(obtenerVidriera).toHaveBeenCalledWith({ latitud: ZONA.latitud, longitud: ZONA.longitud });
    expect(obtenerPromosMapa).not.toHaveBeenCalled();
    const t = texto(contenedor);
    expect(t).toContain("Las promos del día");
    expect(t).toContain("Cerca de Caballito");
    expect(t).toContain("Aceite girasol 1,5 l");
    expect(t).toContain("Almacén · 50 promos");
    expect(t).toContain("Lo mejor de Día hoy");
    // Las promos del dia van antes que las filas por categoria.
    expect(t.indexOf("Las promos del día")).toBeLessThan(t.indexOf("Promos por categoría"));
    expect(t).toContain("Coto casi no informa promos en SEPA");
    expect(t).not.toContain("MAPA ABIERTO");
    expect(enlace("Ver todas")?.getAttribute("href")).toBe("/promos/almacen");
  });

  it("la fila de cada súper lleva a todas sus promos, no al mapa (promos-de-un-super)", async () => {
    await mostrar("/");
    const fila = contenedor.querySelector('[aria-labelledby="titulo-cadenas"]')!;
    // Las tarjetas tambien son links (al producto); el de la fila es "Ver todas".
    const enlaces = [...fila.querySelectorAll("a")].filter((a) => !a.getAttribute("href")?.startsWith("/mismo-producto"));
    expect(enlaces.map((a) => [texto(a), a.getAttribute("href")])).toEqual([["Ver todas →", "/promos/super/dia"]]);
  });

  it("las categorías que no entran van detrás de un botón", async () => {
    await mostrar("/");
    expect(texto(contenedor)).not.toContain("Limpieza");
    await act(async () => boton("Ver todas las categorías")!.click());
    expect(texto(contenedor)).toContain("Limpieza · 12 promos");
  });

  it("sin zona: todo el país y la invitación a elegirla", async () => {
    await mostrar("/", null);
    expect(obtenerVidriera).toHaveBeenCalledWith(null);
    // arreglos-del-consejo: sin el conteo del pais. La pregunta de la zona pasó a la cifra de arriba.
    expect(texto(contenedor)).not.toContain("promos vigentes");
  });

  it("el mapa se abre con ?mapa=1", async () => {
    await mostrar("/?mapa=1");
    // React.lazy resuelve en una vuelta mas.
    await act(async () => {});
    expect(texto(contenedor)).toContain("MAPA ABIERTO");
    expect(obtenerVidriera).not.toHaveBeenCalled();
    expect(enlace("Volver a las promos")).toBeTruthy();
  });
});

describe("Avisos de oferta", () => {
  const promoCerca: PromoCerca = {
    id_producto: "aceite", descripcion: "ACEITE GIRASOL", cadena: "Día", nombre_sucursal: "Suc", calle: "Rivadavia", numero: "5000",
    barrio: null, localidad: "Caballito", provincia: "AR-C", latitud: 0, longitud: 0, distancia_km: 0.5, otras_sucursales_cerca: 2,
    precio_lista: 3000, precio_promo: 2000, descuento_pct: 33, leyenda: null, nivel_evidencia: "leyenda", vigente_hasta: "2026-11-30",
    requiere_compra_multiple: false,
  };

  it("al volver, dice cuáles están de oferta cerca", async () => {
    alternarAviso({ id_producto: "aceite", descripcion: "ACEITE GIRASOL" }, "2026-11-20");
    alternarAviso({ id_producto: "yerba", descripcion: "YERBA" }, "2026-11-20");
    vi.mocked(obtenerPromosDeProductos).mockResolvedValue({ aceite: [promoCerca] });
    await mostrar("/");
    expect(obtenerPromosDeProductos).toHaveBeenCalledWith(["aceite", "yerba"], ZONA);
    const t = texto(contenedor);
    expect(t).toContain("1 de tus avisos está de oferta cerca");
    expect(t).toContain("$ 2.000");
  });

  it("ninguno en promo: una línea chica, sin bloque", async () => {
    alternarAviso({ id_producto: "yerba", descripcion: "YERBA" }, "2026-11-20");
    await mostrar("/");
    expect(texto(contenedor)).toContain("Tenés 1 aviso: todavía no está de oferta cerca");
    expect(contenedor.querySelector("#titulo-avisos")).toBeNull();
  });

  it("sin zona: invita a elegirla y no busca", async () => {
    alternarAviso({ id_producto: "yerba", descripcion: "YERBA" }, "2026-11-20");
    await mostrar("/", null);
    expect(texto(contenedor)).toContain("Elegí tu zona arriba y te decimos cuáles están de oferta cerca");
    expect(obtenerPromosDeProductos).not.toHaveBeenCalled();
  });

  it("se pueden ver y sacar", async () => {
    alternarAviso({ id_producto: "a", descripcion: "A" }, "2026-11-20");
    alternarAviso({ id_producto: "b", descripcion: "B" }, "2026-11-20");
    await mostrar("/");
    await act(async () => boton("Ver tus 2 avisos")!.click());
    await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-label="Dejar de avisar A"]')!.click());
    expect(texto(contenedor)).toContain("Tenés 1 aviso");
  });

  it("el botón alterna Avisame / Te avisamos", async () => {
    await act(async () => {
      raiz.render(
        <ContextoZona.Provider value={estadoZona(ZONA)}>
          <BotonAvisame producto={{ id_producto: "x", descripcion: "X" }} />
        </ContextoZona.Provider>,
      );
    });
    expect(boton("Avisame")!.getAttribute("aria-label")).toBe("Avisame cuando esté de oferta");
    await act(async () => boton("Avisame")!.click());
    expect(texto(contenedor)).toContain("Te avisamos");
    expect(boton("Te avisamos")!.getAttribute("aria-pressed")).toBe("true");
    await act(async () => boton("Te avisamos")!.click());
    expect(texto(contenedor)).toContain("Avisame");
  });
});

describe("Página de una categoría", () => {
  const filas: PromoMapa[] = [
    promo("l1", { categoria: "Lavandina" }),
    promo("l2", { categoria: "Detergente", descripcion: "DETERGENTE LIMON" }),
  ];

  it("trae solo ese rubro cerca de la zona, con filtro de subcategoría y Avisame", async () => {
    vi.mocked(obtenerPromosMapa).mockResolvedValue({ promos: filas, hay_mas: false, sucursales: {} });
    await mostrar("/promos/limpieza");
    // El pedido sale en un setTimeout (con busqueda espera 300 ms; sin busqueda, 0).
    await act(async () => new Promise((listo) => setTimeout(listo, 10)));
    expect(obtenerPromosMapa).toHaveBeenCalledWith(
      expect.objectContaining({ rubro: "limpieza", cerca: { latitud: ZONA.latitud, longitud: ZONA.longitud } }),
    );
    expect(texto(contenedor)).toContain("Promos de Limpieza");
    expect(texto(contenedor)).toContain("Todas las promos · 2 promos");
    expect([...contenedor.querySelectorAll("button")].filter((b) => b.textContent?.includes("Avisame"))).toHaveLength(2);
    await act(async () => boton("Detergente")!.click());
    expect(texto(contenedor)).toContain("Detergente · 1 promo");
    expect(texto(contenedor)).not.toContain("Producto l1");
  });

  it("sin promos cerca: lo dice y ofrece volver", async () => {
    vi.mocked(obtenerPromosMapa).mockResolvedValue({ promos: [], hay_mas: false, sucursales: {} });
    await mostrar("/promos/bebes");
    // El pedido sale en un setTimeout (con busqueda espera 300 ms; sin busqueda, 0).
    await act(async () => new Promise((listo) => setTimeout(listo, 10)));
    expect(texto(contenedor)).toContain("No hay promos de Bebés cerca de Caballito");
    expect(enlace("Volver a la vidriera")?.getAttribute("href")).toBe("/");
  });
});

describe("Página de un súper (promos-de-un-super)", () => {
  const esperarPedido = () => act(async () => new Promise((listo) => setTimeout(listo, 10)));
  const respuesta = (promos: PromoMapa[]) => ({ cadena: "Día", con_zona: true, radio_km: 3, promos, hay_mas: false, sucursales: {} });

  it("trae todas las de la cadena cerca de la zona, con filtro por rubro", async () => {
    vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue(
      respuesta([
        promo("l1"),
        promo("a1", { rubro: "Almacen", categoria: "Aceites" }),
        promo("a2", { rubro: "Almacen", categoria: "Fideos" }),
      ]),
    );
    await mostrar("/promos/super/dia");
    await esperarPedido();
    expect(obtenerPromosDeUnSuper).toHaveBeenCalledWith(
      "dia",
      expect.objectContaining({ cerca: { latitud: ZONA.latitud, longitud: ZONA.longitud } }),
    );
    // El nombre sale de la API, con su tilde, y no del slug.
    expect(texto(contenedor)).toContain("Promos de Día");
    expect(texto(contenedor)).toContain("Las de hoy cerca de Caballito");
    expect(texto(contenedor)).toContain("Todas las promos · 3 promos");
    await act(async () => boton("Almacén · 2")!.click());
    expect(texto(contenedor)).toContain("Almacén · 2 promos");
    expect(texto(contenedor)).not.toContain("Producto l1");
    expect(enlace("Todas las promos")?.getAttribute("href")).toBe("/");
  });

  it("sin zona: todo el país", async () => {
    vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue({ ...respuesta([promo("l1")]), con_zona: false });
    await mostrar("/promos/super/dia", null);
    await esperarPedido();
    expect(obtenerPromosDeUnSuper).toHaveBeenCalledWith("dia", expect.objectContaining({ cerca: undefined }));
    expect(texto(contenedor)).toContain("Las de hoy en todo el país");
  });

  it("un súper que no existe: lo dice y ofrece volver", async () => {
    vi.mocked(obtenerPromosDeUnSuper).mockRejectedValue(new SuperNoEncontrado());
    await mostrar("/promos/super/jumbito");
    await esperarPedido();
    expect(texto(contenedor)).toContain("No encontramos el súper “Jumbito”");
    expect(enlace("Volver a la vidriera")?.getAttribute("href")).toBe("/");
  });

  it("sin promos hoy: lo dice", async () => {
    vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue(respuesta([]));
    await mostrar("/promos/super/dia");
    await esperarPedido();
    expect(texto(contenedor)).toContain("No hay promos de Día cerca de Caballito, CABA hoy");
  });

  describe("en el celular, en tarjetas (inicio-con-promos-destacadas)", () => {
    beforeEach(() => {
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));
    });
    afterEach(() => vi.unstubAllGlobals());

    const PROMOS = [
      promo("l1", { condicion: "solo por la tarde", requiere_compra_multiple: true } as Partial<PromoVidriera>),
      promo("a1", { rubro: "Almacen", categoria: "Aceites", total_sucursales: 1, descuento_pct: 50 } as Partial<PromoVidriera>),
    ];

    it("foto, precios, dónde, hasta cuándo, respaldo y lo que cambia la compra", async () => {
      vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue(respuesta(PROMOS));
      await mostrar("/promos/super/dia");
      await esperarPedido();
      const tarjetas = [...contenedor.querySelectorAll("ul.grid-cols-2 > li")];
      expect(tarjetas).toHaveLength(2);
      expect(tarjetas[0].querySelector("img")?.getAttribute("src")).toContain("/fotos/l1");
      expect(tarjetas[0].querySelector('a[href="/mismo-producto?p=l1"]')).not.toBeNull();
      const t = texto(tarjetas[0]);
      expect(t).toContain("$ 700$ 1.000");
      expect(t).toContain("solo por la tarde · llevando varios");
      expect(t).toContain("en 8 sucursales · hasta el 30/11");
      expect(texto(tarjetas[1])).toContain("Rivadavia 5000 · Caballito");
    });

    it("los filtros y los órdenes siguen, y Avisame no abre el producto", async () => {
      vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue(respuesta(PROMOS));
      await mostrar("/promos/super/dia");
      await esperarPedido();
      const nombres = () => [...contenedor.querySelectorAll("ul.grid-cols-2 > li")].map((li) => li.querySelector("img")!.getAttribute("src")!.split("/").pop());
      await act(async () => boton("Mayor descuento")!.click());
      expect(nombres()).toEqual(["l1", "a1"]);
      await act(async () => boton("En más sucursales")!.click());
      await act(async () => boton("Almacén · 1")!.click());
      expect(nombres()).toEqual(["a1"]);
      const avisame = boton("Avisame")!;
      expect(avisame.closest("a")).toBeNull();
      await act(async () => avisame.click());
      expect(boton("Te avisamos")).toBeTruthy();
      expect(texto(contenedor)).toContain("Promos de Día");
    });
  });

  describe("al bajar, la lista sigue sola", () => {
    let avisar: ((entradas: { isIntersecting: boolean }[]) => void) | null = null;
    beforeEach(() => {
      avisar = null;
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(cb: (entradas: { isIntersecting: boolean }[]) => void) {
            avisar = cb;
          }
          observe() {}
          disconnect() {}
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    it("de a 60, sin pedir nada nuevo a la API, hasta la última", async () => {
      const muchas = Array.from({ length: 150 }, (_, i) => promo(`p${i}`, { descripcion: `PROMO NUMERO ${i}` }));
      vi.mocked(obtenerPromosDeUnSuper).mockResolvedValue(respuesta(muchas));
      await mostrar("/promos/super/dia");
      await esperarPedido();
      const tarjetas = () => texto(contenedor).match(/Promo numero \d+/g)?.length ?? 0;
      expect(tarjetas()).toBe(60);
      await act(async () => avisar!([{ isIntersecting: true }]));
      expect(tarjetas()).toBe(120);
      await act(async () => avisar!([{ isIntersecting: true }]));
      expect(tarjetas()).toBe(150);
      expect(boton("promos más")).toBeUndefined();
      expect(obtenerPromosDeUnSuper).toHaveBeenCalledTimes(1);
    });
  });
});

describe("Señales anónimas (senales-anonimas)", () => {
  const eventos = () =>
    vi.mocked(enviarSenales).mock.calls.flatMap((c) => (c[0] as { eventos: { tipo: string }[] }).eventos);

  beforeEach(() => {
    vi.mocked(obtenerEstadoSenales).mockResolvedValue({ activas: true });
    vi.mocked(obtenerPromosMapa).mockResolvedValue({ promos: [promo("l1")], hay_mas: false, sucursales: {} });
  });

  it("abrir una categoría manda vista_rubro con la zona", async () => {
    await mostrar("/promos/limpieza");
    await act(async () => new Promise((listo) => setTimeout(listo, 10)));
    vaciarCola();
    expect(eventos()).toEqual([{ tipo: "vista_rubro", rubro: "limpieza" }]);
    const cuerpo = vi.mocked(enviarSenales).mock.calls[0][0] as { zona: { nombre: string } };
    expect(cuerpo.zona.nombre).toBe("Caballito");
  });

  it("pedir y quitar un aviso manda aviso_pedido y aviso_quitado", async () => {
    await mostrar("/promos/limpieza");
    await act(async () => new Promise((listo) => setTimeout(listo, 10)));
    const avisame = () => [...contenedor.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Avisame"))!;
    await act(async () => avisame().click());
    await act(async () => avisame().click());
    vaciarCola();
    expect(eventos().map((e) => e.tipo)).toEqual(["vista_rubro", "aviso_pedido", "aviso_quitado"]);
  });

  it("apagadas no manda nada", async () => {
    apagarSenales();
    await mostrar("/promos/limpieza");
    await act(async () => new Promise((listo) => setTimeout(listo, 10)));
    vaciarCola();
    expect(enviarSenales).not.toHaveBeenCalled();
  });

  it("buscar una promo manda la búsqueda", async () => {
    await mostrar("/");
    const campo = contenedor.querySelector<HTMLInputElement>('input[aria-label="Buscar una promo"]')!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      setter.call(campo, "lavandina");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => campo.form!.requestSubmit());
    vaciarCola();
    expect(eventos()).toContainEqual({ tipo: "busqueda", texto: "lavandina" });
  });

  it("el aviso de una línea aparece debajo de las promos del día", async () => {
    await mostrar("/");
    expect(texto(contenedor)).toContain("Changuito cuenta de forma anónima");
  });
});

