// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../api/marcas";
import { olvidarBusqueda } from "../components/marcas/orden";
import { MAXIMO_PRODUCTOS } from "../utils/lista";
import { alternarPedido, alternarSilencio, leerMarcas, MAXIMO_SEGUIDAS, seguirVarias } from "../utils/misMarcas";
import { mirarNovedades } from "../utils/novedades";
import { ponerPunto } from "../utils/punto";
import ComunidadPage from "./ComunidadPage";

const estado = vi.hoisted(() => ({
  zona: null as null | { nombre: string; provincia: string; latitud: number; longitud: number; cadenas?: string[] },
  lista: [] as { id_producto: string; nombre: string; cantidad: number }[],
}));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: estado.zona }) }));
vi.mock("../contexto/lista", () => ({
  useLista: () => ({
    lista: estado.lista,
    agregar: (i: (typeof estado.lista)[number]) => void estado.lista.push(i),
    quitar: (id: string) => void (estado.lista = estado.lista.filter((i) => i.id_producto !== id)),
  }),
}));
vi.mock("../utils/figurita", () => ({ useFigurita: () => undefined, pedirFigurita: () => () => {} }));
vi.mock("../api/marcas", () => ({
  listadoYa: vi.fn(() => null),
  obtenerMarcas: vi.fn(),
  obtenerMarca: vi.fn(),
  ofertasDeMarcas: vi.fn(),
  marcasDeProductos: vi.fn(async () => ({})),
  mandarPedido: vi.fn(async () => "ok"),
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const marca = (id: string, nombre: string, rubro: string | null, pedible = true) => ({ id, nombre, rubro, producto: `p-${id}`, pedible });
const MARCAS = [
  marca("laserenisima", "La Serenísima", "Lácteos"),
  marca("playadito", "Playadito", "Desayuno"),
  marca("topline", "Topline", "Golosinas", false),
  marca("rara", "Rara", null, false),
];
const LISTADO = { rubros: ["Desayuno", "Lácteos", "Golosinas"], marcas: MARCAS, pared: ["playadito"], porId: new Map(MARCAS.map((m) => [m.id, m])) };
const OFERTA = { id_producto: "p-laserenisima", nombre: "Leche", descripcion: "Leche", cadena: "Día", precio_lista: 1500, precio_promo: 1000, distancia_km: 0.4, requiere_compra_multiple: false } as never;
const ZONA = { nombre: "Almagro", provincia: "AR-C", latitud: -34.6, longitud: -58.4, cadenas: [] as string[] };

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  localStorage.clear();
  olvidarBusqueda();
  ponerPunto(false);
  estado.zona = ZONA;
  estado.lista = [];
  vi.mocked(api.obtenerMarcas).mockResolvedValue(LISTADO);
  vi.mocked(api.obtenerMarca).mockImplementation(async (id) =>
    LISTADO.porId.has(id) ? { ...LISTADO.porId.get(id)!, total: 45, productos: [{ id_producto: "p-crema", nombre: "Crema", precios: [["Coto", 900]] }] } : null,
  );
  vi.mocked(api.ofertasDeMarcas).mockImplementation(async (_z, ids): Promise<api.Ofertas> =>
    !ids
      ? { radio_km: 3, cuantas: { laserenisima: 4 } }
      : { radio_km: 3, marcas: ids.includes("laserenisima") ? { laserenisima: { ofertas: 4, mejor: OFERTA } } : ({} as Record<string, api.OfertasDeMarca>), lista: ids[0] === "laserenisima" ? [OFERTA] : [] },
  );
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.scrollTo = () => {};
  contenedor = document.createElement("div");
  contenedor.id = "root";
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mostrar(ruta = "/comunidad") {
  const router = createMemoryRouter(
    [
      { path: "/comunidad/*", element: <ComunidadPage /> },
      { path: "*", element: <p>otra</p> },
    ],
    { initialEntries: [ruta] },
  );
  await act(async () => raiz.render(<RouterProvider router={router} />));
  await act(async () => {});
  return router;
}

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const texto = (el: Element = document.body) => el.textContent ?? "";
const boton = (nombre: string | RegExp, dentro: ParentNode = document) =>
  [...dentro.querySelectorAll<HTMLElement>("button,a")].find((b) => {
    const n = b.getAttribute("aria-label") ?? b.textContent ?? "";
    return typeof nombre === "string" ? n === nombre : nombre.test(n);
  })!;
const tocar = async (el: HTMLElement) => act(async () => el.click());
const capa = () => $('[role="dialog"]');
const grilla = () => $$(".grilla .entra").map((e) => e.textContent);

function escribir(valor: string) {
  act(() => {
    const input = $<HTMLInputElement>(".busca input");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Marcas", () => {
  it("sin WebGL quedan la grilla y la lista de la pared; no muestra las marcas sin rubro", async () => {
    await mostrar();
    expect(grilla()).toEqual(["La Serenísima", "Playadito", "Topline"]);
    expect(texto()).toContain("4 en oferta");
    expect(texto($(".mar-pared"))).toContain("Playadito");
  });

  it("busca sin tildes, tambien las que no tienen rubro, y dice cuando no esta", async () => {
    await mostrar();
    escribir("serenisima");
    expect(grilla()).toEqual(["La Serenísima"]);
    escribir("rar");
    expect(grilla()).toEqual(["Rara"]);
    escribir("zzz");
    expect(texto()).toContain("No encontramos esa marca");
  });

  it("filtra por rubro y lo recuerda al volver de una marca", async () => {
    await mostrar();
    await tocar(boton("Lácteos", $(".rubros")));
    expect(grilla()).toEqual(["La Serenísima"]);
    const tarjeta = $(".grilla .entra");
    await tocar(tarjeta);
    expect(capa().getAttribute("aria-label") ?? texto(capa())).toContain("La Serenísima");
    expect(contenedor.hasAttribute("inert")).toBe(true);
    await tocar(boton("Volver", capa()));
    expect($('[role="dialog"]')).toBeNull();
    expect(grilla()).toEqual(["La Serenísima"]);
    expect(document.activeElement).toBe(tarjeta);
  });

  it("seguir guarda en el telefono y el tope avisa", async () => {
    await mostrar();
    await tocar(boton("Seguir a Playadito"));
    expect(leerMarcas().seguidas.map((s) => s.id)).toEqual(["playadito"]);
    seguirVarias(Array.from({ length: MAXIMO_SEGUIDAS }, (_, i) => ({ id: `m${i}x`, nombre: "x" })), "2026-12-24");
    await tocar(boton("Seguir a Topline"));
    expect(texto()).toContain("tope");
  });

  it("si no llegan las marcas ofrece reintentar", async () => {
    vi.mocked(api.obtenerMarcas).mockRejectedValueOnce(new Error("sin red"));
    await mostrar();
    await tocar(boton("Reintentar"));
    expect(grilla()).toContain("Playadito");
  });
});

describe("la pagina de una marca", () => {
  it("entra directo, muestra ofertas y productos, y Volver lleva a Comunidad", async () => {
    const router = await mostrar("/comunidad/marca/laserenisima");
    expect(texto(capa())).toContain("En oferta cerca");
    expect(texto(capa())).toContain("Más de la marca");
    expect(texto(capa())).toContain("Ver más en Mi compra");
    expect(texto(capa())).toContain("No es una página oficial de La Serenísima");
    await tocar(boton("Volver", capa()));
    expect(router.state.location.pathname).toBe("/comunidad");
  });

  it("sin zona no pide ofertas", async () => {
    estado.zona = null;
    await mostrar("/comunidad/marca/laserenisima");
    expect(texto(capa())).toContain("Sus productos");
    expect(api.ofertasDeMarcas).not.toHaveBeenCalled();
  });

  it("suma y saca de Mi compra", async () => {
    await mostrar("/comunidad/marca/laserenisima");
    const sumar = boton(/^Sumar .*Crema.* a Mi compra$/i, capa());
    await tocar(sumar);
    expect(estado.lista.map((i) => i.id_producto)).toEqual(["p-crema"]);
    expect(texto()).toContain("Sumado a Mi compra");
  });

  it("una marca que no esta, o una direccion cualquiera, lleva a Marcas", async () => {
    const router = await mostrar("/comunidad/marca/noexiste");
    expect(router.state.location.pathname).toBe("/comunidad");
  });

  it("la que no se puede pedir no ofrece el desafio", async () => {
    await mostrar("/comunidad/marca/topline");
    expect(boton("Pedir desafío", capa())).toBeUndefined();
    expect(boton("Seguir", capa())).toBeTruthy();
  });
});

describe("Desafíos", () => {
  it("pedir y arrepentirse, sin premios inventados", async () => {
    await mostrar("/comunidad?v=desafios");
    expect(texto($(".escalon"))).toContain("Todavía no hay desafíos");
    const playadito = boton("Playadito", $(".pedir"));
    expect(boton("Topline", $(".pedir"))).toBeUndefined();
    await tocar(playadito);
    expect(texto($(".escalon"))).toContain("Anotamos tu pedido a Playadito");
    expect(leerMarcas().pedidos).toMatchObject([{ id: "playadito", estado: "por-mandar" }]);
    await tocar(playadito);
    expect(leerMarcas().pedidos).toEqual([]);
    expect(texto($("#mar-panel"))).not.toMatch(/\$|participantes|ya lo pidieron/);
  });

  it("manda el pedido despues de la pausa", async () => {
    vi.useFakeTimers();
    try {
      await mostrar("/comunidad?v=desafios");
      await tocar(boton("Playadito", $(".pedir")));
      expect(api.mandarPedido).not.toHaveBeenCalled();
      await act(async () => vi.advanceTimersByTimeAsync(5000));
      expect(api.mandarPedido).toHaveBeenCalledWith("playadito", expect.any(String), false);
      expect(leerMarcas().pedidos[0].estado).toBe("mandado");
      alternarPedido("playadito");
      expect(leerMarcas().pedidos[0].estado).toBe("por-sacar");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Siguiendo", () => {
  it("sin marcas invita a elegir", async () => {
    const router = await mostrar("/comunidad?v=siguiendo");
    await tocar(boton("Elegir marcas"));
    expect(router.state.location.search).toBe("");
  });

  it("primero las que tienen oferta, y la que ya no esta se puede sacar", async () => {
    seguirVarias([{ id: "playadito", nombre: "Playadito" }, { id: "laserenisima", nombre: "La Serenísima" }, { id: "perdida", nombre: "Perdida" }], "2026-12-01");
    await mostrar("/comunidad?v=siguiendo");
    expect($$(".sigue b").map((b) => b.textContent)).toEqual(["La Serenísima", "Playadito", "Perdida"]);
    expect(texto($(".dice"))).toBe("Una de tus marcas tiene ofertas cerca");
    expect(texto()).toContain("Hoy no está en los precios");
    await tocar(boton("Avisos de Playadito"));
    expect(leerMarcas().seguidas[0].silenciada).toBe(true);
    await tocar(boton("Dejar de seguir a Perdida"));
    expect(leerMarcas().seguidas).toHaveLength(2);
  });

  it("sin zona pide elegirla", async () => {
    estado.zona = null;
    seguirVarias([{ id: "playadito", nombre: "Playadito" }], "2026-12-01");
    await mostrar("/comunidad?v=siguiendo");
    expect(boton("Elegir mi zona")).toBeTruthy();
    expect(api.ofertasDeMarcas).not.toHaveBeenCalled();
  });
});

describe("el punto de novedades", () => {
  const punto = () => $('[role="tab"] em');

  it("aparece con una oferta sin ver y se va al mirar Siguiendo", async () => {
    seguirVarias([{ id: "laserenisima", nombre: "La Serenísima" }], "2026-12-01");
    await mostrar();
    await act(async () => mirarNovedades(ZONA));
    expect(punto()).toBeTruthy();
    await tocar($$('[role="tab"]')[2]);
    await act(async () => {});
    expect(punto()).toBeNull();
    // La misma oferta ya vista no lo vuelve a prender.
    await act(async () => mirarNovedades(ZONA));
    expect(punto()).toBeNull();
  });

  it("sin marcas seguidas no pide nada", async () => {
    await mirarNovedades(ZONA);
    expect(api.ofertasDeMarcas).not.toHaveBeenCalled();
  });
});

describe("los casos que faltaban", () => {
  it("la marca sin ofertas cerca muestra sus productos", async () => {
    await mostrar("/comunidad/marca/playadito");
    expect(texto(capa())).toContain("Sus productos");
    expect(texto(capa())).not.toContain("En oferta cerca");
  });

  it("dice cuando hay que llevar mas de uno", async () => {
    vi.mocked(api.ofertasDeMarcas).mockResolvedValue({ radio_km: 3, lista: [{ ...(OFERTA as object), requiere_compra_multiple: true } as never] });
    await mostrar("/comunidad/marca/laserenisima");
    expect(texto(capa())).toContain("Llevando más de uno");
  });

  it("tocar uno que ya esta lo saca de Mi compra", async () => {
    estado.lista = [{ id_producto: "p-crema", nombre: "Crema", cantidad: 1 }];
    await mostrar("/comunidad/marca/laserenisima");
    await tocar(boton(/^Sumar .*Crema.* a Mi compra$/i, capa()));
    expect(estado.lista).toEqual([]);
  });

  it("con la lista llena avisa y no suma", async () => {
    estado.lista = Array.from({ length: MAXIMO_PRODUCTOS }, (_, i) => ({ id_producto: `x${i}`, nombre: "x", cantidad: 1 }));
    await mostrar("/comunidad/marca/laserenisima");
    await tocar(boton(/^Sumar .*Crema.* a Mi compra$/i, capa()));
    expect(estado.lista).toHaveLength(MAXIMO_PRODUCTOS);
    expect(texto()).toContain("Mi compra está llena");
  });

  it("se pueden pedir varias marcas seguidas, con un numero cada una", async () => {
    await mostrar("/comunidad?v=desafios");
    await tocar(boton("Playadito", $(".pedir")));
    await tocar(boton("La Serenísima", $(".pedir")));
    expect(texto($(".escalon"))).toContain("Anotamos tu pedido a La Serenísima");
    expect(new Set(leerMarcas().pedidos.map((p) => p.numero)).size).toBe(2);
  });

  it("Siguiendo dice que ninguna tiene ofertas", async () => {
    seguirVarias([{ id: "playadito", nombre: "Playadito" }], "2026-12-01");
    await mostrar("/comunidad?v=siguiendo");
    expect(texto($(".dice"))).toBe("Hoy tus marcas no tienen ofertas cerca");
  });

  it("Siguiendo sin red ofrece reintentar", async () => {
    seguirVarias([{ id: "laserenisima", nombre: "La Serenísima" }], "2026-12-01");
    vi.mocked(api.ofertasDeMarcas).mockRejectedValue(new Error("sin red"));
    await mostrar("/comunidad?v=siguiendo");
    expect(texto($(".dice"))).toBe("No pudimos ver las ofertas");
    vi.mocked(api.ofertasDeMarcas).mockResolvedValue({ radio_km: 3, marcas: { laserenisima: { ofertas: 1, mejor: OFERTA } } });
    await tocar(boton("Reintentar"));
    expect(texto($(".dice"))).toBe("Una de tus marcas tiene ofertas cerca");
  });

  it("una marca sin avisos no prende el punto", async () => {
    seguirVarias([{ id: "laserenisima", nombre: "La Serenísima" }], "2026-12-01");
    alternarSilencio("laserenisima");
    await mirarNovedades(ZONA);
    expect(api.ofertasDeMarcas).not.toHaveBeenCalled();
  });
});
