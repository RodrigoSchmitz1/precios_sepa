// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buscarProductos,
  cotizarLista,
  interpretarLista,
  obtenerBasicos, obtenerProducto,
  obtenerPromosBancarias,
  obtenerPromosDeLista,
  obtenerPromosDeProductos,
} from "../api/client";
import AvisoDeshacer from "../components/AvisoDeshacer";
import ProveedorLista from "../components/ProveedorLista";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { reiniciarPromosBancariasParaTests } from "../contexto/usePromosBancarias";
import type { ItemLista, ProductoComparado, PromoBancaria, PromoCerca, RenglonInterpretado, ResultadoLista } from "../types";
import { leerGastos } from "../utils/gastos";
import { leerLista } from "../utils/lista";
import type { Zona } from "../utils/zona";
import { ContextoCuenta, CUENTA_APAGADA } from "../contexto/cuenta";
import { guardarCuenta, leerPendientes, type EstadoCuenta } from "../utils/sincronizar";
import ListaPage from "./ListaPage";

/* Mi compra (openspec mi-compra-con-buscar). Sin testing-library: react-dom y jsdom alcanzan. */

vi.mock("../api/client", () => ({
  buscarProductos: vi.fn(),
  cotizarLista: vi.fn(),
  interpretarLista: vi.fn(),
  obtenerBasicos: vi.fn(),
  obtenerProducto: vi.fn(),
  obtenerSugeridos: vi.fn(() => Promise.resolve({})),
  obtenerPromosBancarias: vi.fn(),
  obtenerPromosDeLista: vi.fn(),
  obtenerPromosDeProductos: vi.fn(),
  llevarAlSuper: vi.fn(),
  obtenerEstadoGastos: vi.fn(() => Promise.reject(new Error("apagado"))),
}));
vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2026-11-27" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Carrefour"] };

type Precios = Record<string, number>;
const YERBA = { id_producto: "1", nombre: "Yerba Playadito 1 kg", cantidad: 1, categoria: "Yerba mate" };
const LECHE = { id_producto: "2", nombre: "Leche La Serenísima 1 L", cantidad: 2, categoria: "Leche fluida" };
const AZUCAR = { id_producto: "3", nombre: "Azúcar Ledesma 1 kg", cantidad: 1, categoria: "Azucar" };
const PRECIOS: Record<string, Precios> = { "1": { Día: 3600, Carrefour: 4000 }, "2": { Día: 1500, Carrefour: 1800 }, "3": { Día: 1200, Carrefour: 1100 } };

/** La cotizacion que daria la API para esos items con esos precios. */
function cotizar(items: { id_producto: string; cantidad: number }[], precios = PRECIOS, enZona = true): ResultadoLista {
  const productos = items.map((i) => ({ id_producto: i.id_producto, cantidad: i.cantidad, descripcion: `PRODUCTO ${i.id_producto}`, precios: precios[i.id_producto] ?? {}, precio_mas_bajo: 1000 }));
  const cadenas = ["Día", "Carrefour"].map((cadena) => {
    const faltan = productos.filter((p) => p.precios[cadena] === undefined).map((p) => p.id_producto);
    const total = productos.reduce((s, p) => s + (p.precios[cadena] ?? 0) * p.cantidad, 0);
    return { cadena, total, productos_con_precio: productos.length - faltan.length, completa: faltan.length === 0, faltan };
  });
  const mas_barato = Object.fromEntries(
    productos.map((p) => {
      const [cadena, precio] = Object.entries(p.precios).sort((a, b) => a[1] - b[1])[0] ?? ["", 0];
      return [p.id_producto, { cadena, precio }];
    }),
  );
  return {
    productos,
    no_encontrados: [],
    cadenas,
    combinando_cadenas: 0,
    fecha_datos: "2026-11-26",
    ...(enZona ? { zona: { cadenas, combinando_cadenas: 0, no_en_zona: [], mas_barato } } : {}),
  } as unknown as ResultadoLista;
}

function estadoZona(zona: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

const producto = (id: string, descripcion: string, categoria = "Yerba mate") =>
  ({ id_producto: id, descripcion, marca: null, categoria, precio_mas_bajo: 3000, cantidad_normalizada: null, unidad_normalizada: null }) as ProductoComparado;

let contenedor: HTMLDivElement;
let raiz: Root;
let ubicacion = "";
let ir: ReturnType<typeof useNavigate>;

function Direccion() {
  const l = useLocation();
  const navegar = useNavigate();
  useEffect(() => {
    ubicacion = l.pathname + decodeURIComponent(l.search);
    ir = navegar;
  });
  return null;
}

beforeEach(() => {
  window.localStorage.clear();
  reiniciarPromosBancariasParaTests();
  contenedor = document.createElement("div");
  contenedor.id = "root";
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  // Como en los navegadores nuevos, devuelve una promesa.
  window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo;
  vi.mocked(cotizarLista).mockImplementation(async (items) => cotizar(items));
  vi.mocked(obtenerPromosDeProductos).mockResolvedValue({});
  vi.mocked(obtenerPromosDeLista).mockResolvedValue({ cadenas: [], poco_informan: [], radio_km: 3 });
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [], revisadas_hasta: "2026-11-27" });
  vi.mocked(obtenerBasicos).mockResolvedValue([]);
});
afterEach(() => {
  act(() => raiz.unmount());
  document.body.innerHTML = "";
  vi.clearAllMocks();
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
});

const esperar = (ms = 450) => act(async () => new Promise((r) => setTimeout(r, ms)));
/** Todo lo que se ve, hojas incluidas, con los espacios de Intl como comunes. */
const texto = () => (document.body.textContent ?? "").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ");
const botones = () => [...document.querySelectorAll<HTMLButtonElement>("button")];
const boton = (nombre: string) =>
  botones().find((b) => b.getAttribute("aria-label") === nombre) ?? botones().find((b) => (b.textContent ?? "").replace(/\s+/g, " ").includes(nombre));
const tocar = (nombre: string) => act(async () => boton(nombre)!.click());
const campo = (nombre: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${nombre}"]`)!;
const escribir = (input: HTMLInputElement, valor: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
const filas = () => [...document.querySelectorAll<HTMLElement>("li.ren")].map((li) => (li.textContent ?? "").replace(/[\u00a0\u202f]/g, " "));
const guardar = (lista: ItemLista[]) => window.localStorage.setItem("changuito.lista.v1", JSON.stringify(lista));

async function mostrar(ruta = "/lista", zona: Zona | null = PALERMO, cuenta: EstadoCuenta | null = null) {
  await act(async () =>
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ContextoCuenta.Provider value={cuenta ? { ...CUENTA_APAGADA, activo: true, cuenta } : CUENTA_APAGADA}>
          <ContextoZona.Provider value={estadoZona(zona)}>
            <ProveedorLista>
              <ListaPage />
              <AvisoDeshacer />
              <Direccion />
            </ProveedorLista>
          </ContextoZona.Provider>
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    ),
  );
  await esperar();
}

describe("la respuesta", () => {
  it("nombra un súper, su total y contra cuál; cada fila, su precio ahí", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    await mostrar();
    expect(texto()).toContain("Te conviene Día");
    expect(texto()).toContain("$ 7.800");
    expect(texto()).toContain("$ 900 menos que en Carrefour");
    const azucar = filas().find((f) => f.includes("Azúcar"))!;
    expect(azucar).toContain("$ 1.200");
    expect(azucar).toContain("En Carrefour, $ 1.100");
  });

  it("menos del 5 %: casi lo mismo, sin «menos»", async () => {
    guardar([AZUCAR]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, { "3": { Día: 1200, Carrefour: 1220 } }));
    await mostrar();
    expect(texto()).toContain("Casi lo mismo que en Carrefour");
    expect(texto()).not.toContain("menos que en");
  });

  it("si a la que conviene le falta algo, lo dice", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, { ...PRECIOS, "1": { Día: 3600, Carrefour: 9000 }, "3": { Carrefour: 1100 } }));
    await mostrar();
    expect(texto()).toContain("Te conviene Día");
    expect(texto()).toMatch(/menos que en Carrefour, pero sin azúcar/);
    expect(filas().find((f) => f.includes("Azúcar"))).toContain("No está en Día");
  });

  it("con tu tarjeta un viernes: la cifra, con qué pagar y el total sin la promo", async () => {
    const promo: PromoBancaria = {
      id: "cd", cadenas: ["Carrefour"], entidad: "Cuenta Digital", medio: "debito", segmento: null, dias: ["viernes"],
      porcentaje: 20, tipo: "descuento", canal: "sucursal", tope: null, tope_periodo: null, compra_minima: null, rubros: null, acumula: "si",
      vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://example.com", revisada: "2026-11-27",
    };
    vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [promo], revisadas_hasta: "2026-11-27" });
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Cuenta Digital"], segmentos: [] }));
    guardar([YERBA]);
    await mostrar();
    expect(texto()).toContain("Te conviene Carrefour");
    expect(texto()).toContain("$ 3.200");
    expect(texto()).toContain("Con Cuenta Digital; sin promo $ 3.600 en Día");
  });

  it("sin zona no nombra ganador, invita a elegirla y muestra los totales del país", async () => {
    guardar([YERBA]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, PRECIOS, false));
    await mostrar("/lista", null);
    expect(texto()).not.toContain("Te conviene");
    expect(texto()).toContain("las promos cerca");
    expect(texto()).toContain("Todas las cadenas");
    expect(texto()).toContain("$ 4.000");
    expect(obtenerPromosDeProductos).not.toHaveBeenCalled();
  });

  it("si la zona no tiene nada de la lista, lo dice", async () => {
    guardar([YERBA]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => ({ ...cotizar(i), zona: { cadenas: [], combinando_cadenas: 0, no_en_zona: ["1"], mas_barato: {} } }));
    await mostrar();
    expect(texto()).toContain("Tu zona no tiene precios de esta lista");
  });

  it("cargando y con error, con Reintentar", async () => {
    guardar([YERBA]);
    vi.mocked(cotizarLista).mockRejectedValueOnce(new Error("caida"));
    await mostrar();
    expect(texto()).toContain("No pudimos traer los precios");
    await tocar("Reintentar");
    expect(texto()).toContain("Buscando dónde conviene");
    await esperar();
    expect(texto()).toContain("Te conviene Día");
  });

  it("vacía: la pregunta, el campo y lo que más se lleva", async () => {
    vi.mocked(obtenerBasicos).mockResolvedValue([{ grupo: "a", nombre: "Yerba", producto: producto("1", "YERBA PLAYADITO 1KG") }]);
    await mostrar();
    expect(texto()).toContain("¿Qué falta en casa?");
    expect(texto()).toContain("Lo que más se lleva");
    expect(texto()).not.toContain("Lo de siempre");
    expect(boton("Estoy en el súper")).toBeUndefined();
    await tocar("Sumar Yerba playadito 1kg");
    expect(leerLista()).toHaveLength(1);
  });
});

describe("lo de siempre, quitar y vaciar", () => {
  const conCompraHabitual = () => {
    const lineas = [YERBA, LECHE, AZUCAR].map((p) => ({ id_producto: p.id_producto, nombre: p.nombre, descripcion: p.nombre, cantidad: p.cantidad, importe: 100, precio_unitario: 100 }));
    const gasto = (id: string, fecha: string) => ({ id, origen: "online", cadena: "Día", fecha, total: 300, lineas, descuentos: [], creado: 1, cadenas_sepa: [] });
    window.localStorage.setItem("changuito.gastos.v1", JSON.stringify([gasto("a", "2026-11-10"), gasto("b", "2026-11-20")]));
  };

  it("ofrece lo habitual que no está y lo suma junto, con Deshacer", async () => {
    conCompraHabitual();
    guardar([YERBA]);
    await mostrar();
    expect(texto()).toContain("Lo de siempre");
    await tocar("Sumar los 2");
    expect(leerLista().map((i) => [i.id_producto, i.cantidad]).sort()).toEqual([["1", 1], ["2", 2], ["3", 1]]);
    expect(texto()).not.toContain("Lo de siempre");
    await tocar("Deshacer");
    expect(leerLista()).toHaveLength(1);
  });

  it("quitar ofrece Deshacer", async () => {
    guardar([YERBA, AZUCAR]);
    await mostrar();
    await tocar("Quitar Yerba Playadito 1 kg");
    expect(leerLista()).toHaveLength(1);
    await tocar("Deshacer");
    expect(leerLista().map((i) => i.id_producto)).toEqual(["1", "3"]);
  });

  it("vaciar ofrece Deshacer", async () => {
    guardar([YERBA, AZUCAR]);
    await mostrar();
    await tocar("Vaciar la lista");
    expect(leerLista()).toHaveLength(0);
    await tocar("Deshacer");
    expect(leerLista()).toHaveLength(2);
  });

  it("la compra de ejemplo y la canasta viejas se borran; la lista propia queda", async () => {
    guardar([YERBA]);
    window.localStorage.setItem("precios_sepa.canasta.v1", "{}");
    await mostrar();
    expect(leerLista()).toHaveLength(1);
    expect(window.localStorage.getItem("precios_sepa.canasta.v1")).toBeNull();
  });

  it("una lista que era el ejemplo se descarta", async () => {
    guardar([YERBA]);
    window.localStorage.setItem("changuito.lista.ejemplo.v1", "activo");
    await mostrar();
    expect(leerLista()).toHaveLength(0);
  });
});

describe("¿Dónde la comprás?", () => {
  it("elegir otro súper cambia la cifra y los precios, y vaciar lo olvida", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    await mostrar();
    await tocar("Te conviene Día");
    expect(texto()).toContain("$ 900 más");
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>("button.tira")].find((b) => b.textContent!.startsWith("Carrefour"))!.click());
    expect(texto()).toContain("Comprás en Carrefour");
    expect(texto()).toContain("Día sale $ 900 menos");
    expect(filas().find((f) => f.includes("Yerba"))).toContain("$ 4.000");
    expect(window.localStorage.getItem("changuito.compra.donde.v1")).toContain("Carrefour");
    await tocar("Vaciar la lista");
    expect(window.localStorage.getItem("changuito.compra.donde.v1")).toBeNull();
  });

  it("«En dos»: cada parte con sus productos y cuánto menos", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    await mostrar();
    await tocar("Te conviene Día");
    await tocar("En dos");
    expect(texto()).toContain("$ 100menos que comprar todo en Día");
    await tocar("Comprar en los dos");
    expect(texto()).toContain("Comprás en Día y Carrefour");
    expect(texto()).toContain("$ 7.700");
  });

  it("con una sola cadena no hay solapas", async () => {
    guardar([YERBA]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => {
      const r = cotizar(i);
      r.zona!.cadenas = r.zona!.cadenas.slice(0, 1);
      return r;
    });
    await mostrar();
    await tocar("Te conviene Día");
    expect(boton("En dos")).toBeUndefined();
  });

  it("trae el total con promos cerca, lo online y con qué precios se hizo", async () => {
    guardar([YERBA]);
    await mostrar();
    await tocar("Te conviene Día");
    expect(texto()).toContain("Llevá tu compra a Día");
    expect(texto()).toContain("Precio de lista de cada cadena");
  });
});

describe("promos y cambios de precio", () => {
  const promo: PromoCerca = {
    id_producto: "1", descripcion: "YERBA", cadena: "Día", nombre_sucursal: "Día 1", calle: "Av. Santa Fe", numero: "3253", barrio: "Palermo",
    localidad: "CABA", provincia: "AR-C", latitud: 0, longitud: 0, distancia_km: 0.4, otras_sucursales_cerca: 0, precio_lista: 3600,
    precio_promo: 2470, descuento_pct: 31, leyenda: null, nivel_evidencia: "leyenda", vigente_hasta: "2026-11-30", requiere_compra_multiple: false,
  };

  it("la promo cerca va debajo del producto y entera en la ficha", async () => {
    vi.mocked(obtenerPromosDeProductos).mockResolvedValue({ "1": [promo] });
    guardar([YERBA]);
    await mostrar();
    expect(filas()[0]).toContain("En Día, $ 2.470 hasta el 30/11");
    await tocar("Yerba Playadito 1 kg");
    await esperar(50);
    expect(texto()).toContain("lo declara la cadena");
    expect(texto()).toContain("Av. Santa Fe 3253");
  });

  it("llevando dos: la ficha lo dice y la fila no la muestra", async () => {
    vi.mocked(obtenerPromosDeProductos).mockResolvedValue({ "1": [{ ...promo, requiere_compra_multiple: true }] });
    guardar([YERBA]);
    await mostrar();
    expect(filas()[0]).not.toContain("2.470");
    await tocar("Yerba Playadito 1 kg");
    await esperar(50);
    expect(texto()).toContain("no entra en el total");
  });

  it("si las promos fallan, la lista se ve igual", async () => {
    vi.mocked(obtenerPromosDeProductos).mockRejectedValue(new Error("caida"));
    guardar([YERBA]);
    await mostrar();
    expect(texto()).toContain("$ 3.600");
    expect(texto()).not.toContain("caida");
  });

  it("la ficha dice el cambio de precio; la fila no", async () => {
    vi.mocked(cotizarLista).mockImplementation(async (i) => {
      const r = cotizar(i);
      r.zona!.mas_barato["1"].cambio = { precio_anterior: 3830, fecha: "2026-11-25", pct: -6 };
      return r;
    });
    guardar([YERBA]);
    await mostrar();
    expect(texto()).not.toContain("Bajó");
    await tocar("Yerba Playadito 1 kg");
    await esperar(50);
    expect(texto()).toContain("Bajó 6% en Día el 25/11");
  });
});

describe("compartir", () => {
  async function compartir() {
    const share = vi.fn<(datos: ShareData) => Promise<void>>(() => Promise.resolve());
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    await tocar("Compartir");
    expect(share.mock.calls[0][0].url).toContain("/lista?l=");
    return (share.mock.calls[0][0].text ?? "").replace(/\u00a0/g, " ").split("\n");
  }

  it("nombra el mismo súper y total que la pantalla, con la fecha del dato", async () => {
    guardar([YERBA]);
    await mostrar();
    expect((await compartir()).slice(0, 4)).toEqual([
      "🛒 Mi compra de 1 producto en Palermo, CABA:",
      "• Día $ 3.600 (la más barata)",
      "• Carrefour $ 4.000 (+$ 400)",
      "Precios oficiales (SEPA) del jueves 26 de noviembre.",
    ]);
  });

  it("si falta un producto, lo dice", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, { ...PRECIOS, "1": { Día: 3600, Carrefour: 9000 }, "3": { Carrefour: 1100 } }));
    await mostrar();
    expect((await compartir())[1]).toBe("• Día $ 6.600 (conviene, sin azúcar)");
  });

  it("sin zona no nombra cadenas ni precios", async () => {
    guardar([YERBA]);
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, PRECIOS, false));
    await mostrar("/lista", null);
    expect((await compartir())[0]).toBe("Mi lista del súper · 1 producto");
  });
});

describe("buscar", () => {
  it("lo de atrás queda fuera del teclado y del lector, y vuelve al cerrar", async () => {
    await mostrar("/lista?buscar=");
    const app = document.getElementById("root")!;
    expect(app.hasAttribute("inert")).toBe(true);
    expect(app.contains(document.querySelector(".pantalla-buscar"))).toBe(false);
    await tocar("Listo");
    expect(app.hasAttribute("inert")).toBe(false);
  });

  it("el campo abre la búsqueda con su dirección y «atrás» vuelve", async () => {
    await mostrar();
    await tocar("Yerba, leche, jabón");
    expect(ubicacion).toBe("/lista?buscar=");
    await act(async () => void ir(-1));
    expect(ubicacion).toBe("/lista");
    expect(campo("Buscar un producto")).toBeNull();
  });

  it("muestra el precio más bajo de la zona, suma y cuenta, sin mostrar la lista", async () => {
    vi.mocked(buscarProductos).mockResolvedValue([producto("1", "YERBA PLAYADITO 1KG")]);
    guardar([AZUCAR]);
    await mostrar("/lista?buscar=yerba");
    await esperar(350);
    const buscador = () => document.querySelector(".pantalla-buscar")!.textContent!.replace(/[\u00a0\u202f]/g, " ");
    expect(buscador()).toContain("$ 3.600 en Día");
    expect(buscador()).toContain("1 producto, en Carrefour");
    expect(buscador()).not.toContain("Azúcar Ledesma");
    await tocar("Sumar Yerba playadito 1kg");
    await tocar("Sumar Yerba playadito 1kg, llevás 1");
    expect(leerLista().find((i) => i.id_producto === "1")?.cantidad).toBe(2);
    await tocar("Listo");
    expect(ubicacion).toBe("/lista");
  });

  it("sin resultados", async () => {
    vi.mocked(buscarProductos).mockResolvedValue([]);
    await mostrar("/lista?buscar=xzqw");
    await esperar(350);
    expect(texto()).toContain("No encontramos eso");
  });

  it("sin red: lo dice, reintenta y conserva lo escrito", async () => {
    vi.mocked(buscarProductos).mockRejectedValueOnce(new Error("red")).mockResolvedValue([producto("1", "YERBA PLAYADITO 1KG")]);
    await mostrar("/lista?buscar=yerba");
    await esperar(350);
    expect(texto()).toContain("No se pudo buscar");
    await tocar("Reintentar");
    await esperar(350);
    expect(campo("Buscar un producto").value).toBe("yerba");
    expect(texto()).toContain("Yerba playadito 1kg");
  });

  it("una lista pegada ofrece anotar todo junto", async () => {
    const renglon = (id: string, t: string, cantidad: number): RenglonInterpretado => ({ texto: t, busqueda: t, cantidad, candidatos: [producto(id, t.toUpperCase())] });
    vi.mocked(interpretarLista).mockResolvedValue([renglon("2", "leches", 2), renglon("1", "yerba", 1), renglon("9", "fideos", 1)]);
    await mostrar("/lista?buscar=");
    await escribir(campo("Buscar un producto"), "2 leches, yerba, fideos");
    await tocar("Anotar los 3 productos");
    await esperar(50);
    expect(leerLista()).toHaveLength(3);
    expect(texto()).toContain("Anotamos 3 cosas");
    expect(ubicacion).toBe("/lista");
    await tocar("Deshacer");
    expect(leerLista()).toHaveLength(0);
  });
});

describe("dictar", () => {
  it("sin reconocimiento de voz no hay micrófono", async () => {
    await mostrar();
    expect(boton("Dictar lo que falta")).toBeUndefined();
  });

  it("muestra lo que entiende y al terminar lo anota", async () => {
    const voz: { actual: { onresult: ((e: unknown) => void) | null } | null } = { actual: null };
    class VozFalsa {
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      constructor() {
        voz.actual = this;
      }
      start() {}
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = VozFalsa;
    vi.mocked(interpretarLista).mockResolvedValue([{ texto: "dos leches", busqueda: "leches", cantidad: 2, candidatos: [producto("2", "LECHE 1L", "Leche")] }]);
    await mostrar();
    await tocar("Dictar lo que falta");
    await act(async () => voz.actual!.onresult?.({ results: [{ isFinal: true, 0: { transcript: "dos leches" }, length: 1 }] }));
    expect(texto()).toContain("dos leches");
    await tocar("Listo");
    await esperar(50);
    expect(interpretarLista).toHaveBeenCalledWith("dos leches", { dictado: true });
    expect(leerLista()).toMatchObject([{ id_producto: "2", cantidad: 2 }]);
  });
});

describe("en el súper", () => {
  const casillas = () => [...document.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')];
  const casilla = (n: string) => casillas().find((c) => c.getAttribute("aria-label")!.startsWith(n))!;

  it("por góndola con lo frío al final; tachar suma y atrás no pierde lo tachado", async () => {
    guardar([LECHE, YERBA, AZUCAR]);
    await mostrar();
    await tocar("Estoy en el súper");
    expect(ubicacion).toBe("/lista?super=1");
    expect([...document.querySelectorAll("h2.gondola")].map((h) => h.textContent)).toEqual(["Almacén", "Heladera"]);
    await act(async () => casilla("Leche").click());
    expect(casilla("Leche").getAttribute("aria-checked")).toBe("true");
    expect(texto()).toContain("Llevás $ 3.000");
    expect(texto()).toContain("1 de 3");
    await tocar("Atrás");
    expect(ubicacion).toBe("/lista");
    expect(texto()).toContain("Seguir en el súper · 1 de 3");
  });

  it("lo que no está en ese súper lo dice y se puede tachar", async () => {
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, { ...PRECIOS, "1": { Día: 3600, Carrefour: 9000 }, "3": { Carrefour: 1100 } }));
    guardar([YERBA, LECHE, AZUCAR]);
    await mostrar("/lista?super=1");
    expect(casilla("Azúcar").textContent).toContain("No está en Día");
    await act(async () => casilla("Azúcar").click());
    expect(leerLista().find((i) => i.id_producto === "3")?.tachado).toBe(true);
  });

  it("sin zona anda sin precios", async () => {
    vi.mocked(cotizarLista).mockImplementation(async (i) => cotizar(i, PRECIOS, false));
    guardar([YERBA]);
    await mostrar("/lista?super=1", null);
    expect(casillas()).toHaveLength(1);
    expect(texto()).toContain("En el súper");
  });

  async function terminar() {
    // Con teclado o lector de pantalla el control se aprieta (detail 0).
    await tocar("Terminar la compra");
  }

  it("guarda en Gastos lo pagado, deja lo no tachado y Deshacer vuelve todo", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    await mostrar("/lista?super=1");
    await act(async () => casilla("Yerba").click());
    await act(async () => casilla("Leche").click());
    await terminar();
    expect(campo("Cuánto pagaste").value).toBe("6600");
    await escribir(campo("Cuánto pagaste"), "6000");
    await tocar("Guardar en Gastos");
    expect(leerGastos()).toMatchObject([{ total: 6000, cadena: "Día" }]);
    expect(leerGastos()[0].lineas.map((l) => l.id_producto).sort()).toEqual(["1", "2"]);
    expect(leerLista().map((i) => i.id_producto)).toEqual(["3"]);
    await tocar("Deshacer");
    expect(leerGastos()).toEqual([]);
    expect(leerLista().filter((i) => i.tachado)).toHaveLength(2);
  });

  it("en dos súper, un gasto por cada uno", async () => {
    guardar([YERBA, LECHE, AZUCAR]);
    window.localStorage.setItem("changuito.compra.donde.v1", JSON.stringify({ zona: "Palermo, CABA", cadenas: ["Día", "Carrefour"] }));
    await mostrar("/lista?super=1");
    for (const n of ["Yerba", "Leche", "Azúcar"]) await act(async () => casilla(n).click());
    await terminar();
    await tocar("Guardar en Gastos");
    expect(leerGastos().map((g) => [g.cadena, g.total]).sort()).toEqual([["Carrefour", 1100], ["Día", 6600]]);
    expect(leerLista()).toHaveLength(0);
  });

  it("en un hogar, paga quien termina, se reparte y queda para subir", async () => {
    const cuenta = { uid: "ro", nombre: "Ro", espacio: "h1", espacio_personal: "p_ro", hogar: { id: "h1", nombre: "Casa", miembros: [{ uid: "ro", nombre: "Ro" }, { uid: "sofi", nombre: "Sofi" }] }, ultima_version: 0, ultima_vez: null };
    guardar([YERBA]);
    guardarCuenta(cuenta as never);
    await mostrar("/lista?super=1", PALERMO, cuenta as never);
    await act(async () => casilla("Yerba").click());
    await terminar();
    await tocar("Guardar en Gastos");
    expect(leerGastos()[0]).toMatchObject({ pago_de: "ro" });
    expect(leerGastos()[0].reparto).toBeTruthy();
    expect(leerPendientes()).toContainEqual(expect.objectContaining({ tipo: "gasto", espacio: "h1", borrado: false }));
  });

  it("sin tachar nada, el monto va vacío y la lista queda igual", async () => {
    guardar([YERBA]);
    await mostrar("/lista?super=1");
    await terminar();
    expect(campo("Cuánto pagaste").value).toBe("");
    await tocar("Guardar en Gastos");
    expect(texto()).toContain("Escribí cuánto pagaste");
    await tocar("Terminar sin guardar");
    expect(leerLista()).toHaveLength(1);
    expect(leerGastos()).toEqual([]);
  });

  it("al volver más tarde dice que siga, y lo tachado está", async () => {
    guardar([YERBA, LECHE]);
    await mostrar("/lista?super=1");
    await act(async () => casilla("Yerba").click());
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await mostrar();
    expect(texto()).toContain("Seguir en el súper · 1 de 2");
    await tocar("Seguir en el súper");
    expect(casilla("Yerba").getAttribute("aria-checked")).toBe("true");
  });

  it("sin lectura de tickets no ofrece escanear", async () => {
    guardar([YERBA]);
    await mostrar("/lista?super=1");
    await terminar();
    expect(boton("Escanear el ticket")).toBeUndefined();
  });
});

describe("escanear", () => {
  it("sin cámara deja escribir el código, y uno conocido abre su ficha", async () => {
    vi.mocked(obtenerProducto).mockResolvedValue(producto("7790000000001", "YERBA MATE 1 KG") as never);
    guardar([LECHE]);
    await mostrar();
    await tocar("Escanear un código");
    await esperar(100);
    await escribir(campo("Código de barras"), "7790000000001");
    await act(async () => void campo("Código de barras").form!.requestSubmit());
    await esperar(100);
    expect(ubicacion).toBe("/lista");
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("Sumar");
    expect(texto()).not.toContain("O escribí el código");
  });
});

describe("una lista que llega por link", () => {
  it("sin lista propia se guarda directo y se saca de la dirección", async () => {
    await mostrar("/lista?l=7790000000001x2");
    await esperar(100);
    expect(ubicacion).toBe("/lista");
    expect(leerLista()).toMatchObject([{ id_producto: "7790000000001", cantidad: 2 }]);
  });
});
