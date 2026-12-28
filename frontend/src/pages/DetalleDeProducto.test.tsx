// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerNutricionDelProducto, obtenerProducto, obtenerPromosDeProductos } from "../api/client";
import ProveedorLista from "../components/ProveedorLista";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { PrecioEnCadena, ProductoDetalle, PromoCerca } from "../types";
import type { Zona } from "../utils/zona";
import { EVENTO_ELEGIR_ZONA } from "../utils/eventoZona";
import MismoProductoPage from "./MismoProductoPage";

/* La pantalla del detalle de un producto (openspec detalle-de-producto). */

vi.mock("../api/client", () => ({
  obtenerProducto: vi.fn(),
  obtenerPromosDeProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerCadenasDeOtroDia: vi.fn(() => Promise.resolve({ fecha_datos: null, cadenas: [] })),
  obtenerOrigenCadenas: vi.fn(() => Promise.resolve({ tienda_online: [] })),
  enviarSenales: vi.fn(() => Promise.resolve()),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const HOY = "2026-12-23";
const ID = "7790000000001";
const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Vea", "Disco"] };

const precio = (cadena: string, precio_mediano: number, extra: Partial<PrecioEnCadena> = {}): PrecioEnCadena => ({
  cadena,
  precio_mediano,
  precio_minimo: precio_mediano,
  precio_maximo: precio_mediano,
  sucursales: 80,
  precio_creible: true,
  fecha_precio: HOY,
  cambio: null,
  ...extra,
});

const PRODUCTO: ProductoDetalle = {
  id_producto: ID,
  descripcion: "YERBA PLAYADITO 1 KG",
  marca: "Playadito",
  categoria: "Yerba",
  cadenas: 4,
  empresas: 4,
  precio_mas_bajo: 4102,
  precio_mas_alto: 6000,
  diferencia_pct: 46.3,
  cantidad_normalizada: 1000,
  unidad_normalizada: "g",
  cadenas_descartadas: 0,
  extremos_respaldados: true,
  fecha_datos: HOY,
  precios: [precio("Unicoop", 4102), precio("Día", 4775), precio("Vea", 5200), precio("Disco", 6000)],
};

const PROMO = {
  cadena: "Día",
  nombre_sucursal: "Día 1",
  calle: "Av. Santa Fe",
  numero: "3253",
  barrio: "Palermo",
  localidad: "CABA",
  id_producto: ID,
  descripcion: "YERBA",
  distancia_km: 0.4,
  otras_sucursales_cerca: 0,
  precio_lista: 4775,
  precio_promo: 3100,
  descuento_pct: 35,
  leyenda: null,
  nivel_evidencia: "leyenda",
  vigente_hasta: "2026-12-30",
  requiere_compra_multiple: false,
} as unknown as PromoCerca;

const nada = () => {};
const estadoZona = (zona: Zona | null): EstadoZona => ({ zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada });

let contenedor: HTMLDivElement;
let raiz: Root;
let ubicacion = "";
let volverAtras: () => void;

function Direccion() {
  const l = useLocation();
  const navegar = useNavigate();
  useEffect(() => {
    ubicacion = l.pathname + l.search;
    volverAtras = () => void navegar(-1);
  });
  return null;
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "");
  window.scrollTo = () => {};
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerProducto).mockResolvedValue(PRODUCTO);
  vi.mocked(obtenerPromosDeProductos).mockResolvedValue({});
  vi.mocked(obtenerNutricionDelProducto).mockRejectedValue(new Error("sin tabla"));
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function abrir(zona: Zona | null = PALERMO, rutas: string[] = [`/mismo-producto?p=${ID}`]) {
  await act(async () =>
    raiz.render(
      <MemoryRouter initialEntries={rutas} initialIndex={rutas.length - 1}>
        <ContextoZona.Provider value={estadoZona(zona)}>
          <ProveedorLista>
            <Routes>
              <Route path="/mismo-producto" element={<MismoProductoPage />} />
              <Route path="*" element={null} />
            </Routes>
            <Direccion />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );
  await act(async () => {});
}

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
const boton = (nombre: string) =>
  [...contenedor.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim() === nombre);
const tocar = (nombre: string) => act(async () => boton(nombre)!.click());
const grande = () => (contenedor.querySelector(".respuesta .grande")?.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");

describe("arriba: el producto, el precio y dónde", () => {
  it("dice el nombre sin repetir la marca, el precio más bajo cerca y dónde", async () => {
    await abrir();
    expect(contenedor.querySelector("h1")?.textContent).toBe("Yerba Playadito 1 kg");
    expect(grande()).toBe("$ 4.775");
    expect(texto()).toContain("En Día, el más bajo cerca tuyo");
    expect(texto()).toContain("En Disco pagás $ 1.225 más");
    expect(texto()).toContain("En Palermo, CABA");
    expect(texto()).toContain("Precios de lista del 23 de diciembre");
  });

  it("con foto, con la foto que no llega y con un nombre largo y un precio de seis cifras", async () => {
    vi.mocked(obtenerProducto).mockResolvedValue({
      ...PRODUCTO,
      descripcion: "TELEVISOR SMART LED ULTRA HD DE CINCUENTA PULGADAS CON CONTROL REMOTO",
      marca: null,
      precios: [precio("Día", 123456)],
      precio_mas_bajo: 123456,
      precio_mas_alto: 123456,
    });
    await abrir();
    const h1 = contenedor.querySelector("h1")!;
    expect(h1.textContent).toContain("control remoto");
    expect(h1.className).not.toBe("");
    expect(grande()).toBe("$ 123.456");
    const foto = contenedor.querySelector<HTMLImageElement>(".marco img")!;
    expect(foto.className).toContain("entera");
    await act(async () => void foto.dispatchEvent(new Event("error")));
    expect(contenedor.querySelector(".sin-foto")).not.toBeNull();
  });

  it("la oferta que gana es el precio grande, con la sucursal y hasta cuándo", async () => {
    vi.mocked(obtenerPromosDeProductos).mockResolvedValue({ [ID]: [PROMO] });
    await abrir();
    expect(grande()).toBe("$ 3.100");
    expect(texto()).toContain("Oferta en Día");
    expect(texto()).toContain("Av. Santa Fe 3253 · Palermo · a 400 m · hasta el 30/12");
    expect(contenedor.querySelector("s")?.getAttribute("aria-label")?.replace(/\u00a0/g, " ")).toBe("Precio de lista $ 4.775");
    expect(texto()).toContain("Cuánto más pagás en otro súper");
  });

  it("si fallan las promos se ve el precio de lista, sin errores", async () => {
    vi.mocked(obtenerPromosDeProductos).mockRejectedValue(new Error("x"));
    await abrir();
    expect(grande()).toBe("$ 4.775");
    expect(contenedor.querySelector("[role=alert]")).toBeNull();
  });

  it("mientras llegan las ofertas no muestra un precio que después cambie", async () => {
    vi.mocked(obtenerPromosDeProductos).mockReturnValue(new Promise(() => {}));
    await abrir();
    expect(contenedor.querySelector(".respuesta.cargando")).not.toBeNull();
    expect(contenedor.querySelector(".respuesta .grande")).toBeNull();
    expect(boton("Sumar a mi compra")).toBeDefined();
  });
});

describe("sumar a la compra", () => {
  it("suma, cambia la cantidad y sacarlo devuelve el botón con el foco", async () => {
    await abrir();
    await tocar("Sumar a mi compra");
    expect(texto()).toContain("1 en tu compra");
    expect(document.activeElement).toBe(boton("Uno más"));
    await tocar("Uno más");
    expect(texto()).toContain("2 en tu compra");
    await tocar("Uno menos");
    await tocar("Sacar de Mi compra");
    expect(document.activeElement).toBe(boton("Sumar a mi compra"));
  });

  it("si ya estaba en la lista muestra la cantidad y no el botón", async () => {
    localStorage.clear();
    await abrir();
    await tocar("Sumar a mi compra");
    await tocar("Uno más");
    await tocar("Uno más");
    await act(async () => raiz.unmount());
    raiz = createRoot(contenedor);
    await abrir();
    expect(texto()).toContain("3 en tu compra");
    expect(boton("Sumar a mi compra")).toBeUndefined();
  });

  it("la foto vuela al changuito, salvo con Reducir movimiento", async () => {
    const changuito = document.createElement("span");
    changuito.setAttribute("data-changuito", "");
    document.body.appendChild(changuito);
    const animar = vi.fn(() => ({}) as Animation);
    const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ x: 0, y: 0, width: 50, height: 50 } as DOMRect);
    HTMLElement.prototype.animate = animar;
    const reducir = (matches: boolean) => {
      window.matchMedia = vi.fn(() => ({ matches, addEventListener: nada, removeEventListener: nada })) as unknown as typeof window.matchMedia;
    };

    reducir(true);
    await abrir();
    await tocar("Sumar a mi compra");
    expect(animar).not.toHaveBeenCalled();

    reducir(false);
    await tocar("Sacar de Mi compra");
    await tocar("Sumar a mi compra");
    expect(animar).toHaveBeenCalledTimes(1);

    rect.mockRestore();
    changuito.remove();
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
    delete (window as { matchMedia?: unknown }).matchMedia;
  });
});

describe("la lista y lo plegado", () => {
  const resumenes = () => [...contenedor.querySelectorAll("summary")].map((s) => (s.textContent ?? "").replace(/[\u00a0\u202f]/g, " "));

  it("el resto del país va plegado con su precio más bajo", async () => {
    await abrir();
    expect(resumenes()).toContain("En el resto del paísDesde $ 4.102 en Unicoop");
    expect(resumenes()).toContain("Sobre este precio");
    expect([...contenedor.querySelectorAll(".super")].map((li) => li.querySelector("b")?.textContent)).toEqual(["Día", "Vea", "Disco"]);
  });

  it("sin zona invita a elegirla", async () => {
    const elegir = vi.fn();
    window.addEventListener(EVENTO_ELEGIR_ZONA, elegir);
    await abrir(null);
    await tocar("Elegir mi zona");
    expect(elegir).toHaveBeenCalled();
    expect(texto()).toContain("El más bajo del país, en Unicoop");
    window.removeEventListener(EVENTO_ELEGIR_ZONA, elegir);
  });

  it("sin nada cerca lo dice y deja abierto el resto del país", async () => {
    await abrir({ ...PALERMO, cadenas: ["Coto"] });
    expect(texto()).toContain("Cerca tuyo ningún súper informa su precio");
    expect(contenedor.querySelector("details[open]")?.textContent).toContain("En el resto del país");
    expect(boton("Cambiar de zona")).toBeDefined();
  });

  it("un mayorista cerca va plegado y comparado con el súper de la zona", async () => {
    vi.mocked(obtenerProducto).mockResolvedValue({
      ...PRODUCTO,
      mayoristas: [{ cadena: "Makro", precio_mediano: 4000, precio_minimo: 4000, precio_maximo: 4000, sucursales: 3, precio_creible: true, unidades_bulto: 6, precio_bulto: 24000 }],
    });
    await abrir({ ...PALERMO, mayoristas: ["Makro"] });
    expect(resumenes()).toContain("En mayoristas, comprando el bultoDesde $ 4.000 cada uno");
    expect(texto()).toContain("Makro · mayorista cerca");
    expect(texto()).toContain("el súper más barato de tu zona");
  });
});

describe("lo que salió la última vez", () => {
  const guardar = (importe: number) =>
    localStorage.setItem(
      "changuito.gastos.v1",
      JSON.stringify([
        {
          id: "g1", origen: "foto", cadena: "Disco", cadenas_sepa: [], sucursal: null, fecha: new Date().toISOString().slice(0, 10), comprobante: null,
          total: importe, descuentos: [], creado: 1,
          lineas: [{ descripcion: "YERBA", cantidad: 1, precio_unitario: importe, importe, codigo: ID, id_producto: ID, nombre: null, categoria: "Yerba", vinculo: "codigo" }],
        },
      ]),
    );

  it("cuánto, dónde y cuánto menos sale hoy", async () => {
    guardar(6000);
    await abrir();
    expect(texto()).toContain("La última vez salió $ 6.000 en Disco");
    expect(texto()).toContain("Hoy sale $ 1.225 menos");
  });

  it("si nunca lo compró no dice nada", async () => {
    await abrir();
    expect(texto()).not.toContain("La última vez");
  });
});

describe("volver", () => {
  it("desde una pantalla de la app vuelve a ella", async () => {
    window.history.replaceState({ idx: 1 }, "");
    await abrir(PALERMO, ["/ofertas", `/mismo-producto?p=${ID}`]);
    await tocar("Volver");
    expect(ubicacion).toBe("/ofertas");
  });

  it("desde un enlace lleva a Mi compra", async () => {
    await abrir();
    const volver = [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.trim() === "Mi compra")!;
    expect(volver.getAttribute("href")).toBe("/lista");
  });

  it("pasar a una alternativa conserva el historial para volver", async () => {
    const otro = "7790000000002";
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({
      id_producto: ID, unidad_normalizada: "g", tabla: { kcal: 62 }, por_nutriente: null, cadena: null, precio_por_kilo: 5000, fecha: null,
      alternativas: [{ tipo: "proteina", id_producto: otro, descripcion: "OTRA", marca: null, categoria: "Yerba", cantidad_normalizada: 500, unidad_normalizada: "g", cadena: "Vea", precio: 2000, precio_por_kilo: 4000, valor: 6, valor_actual: 3 }],
    } as never);
    await abrir();
    await act(async () => contenedor.querySelector<HTMLButtonElement>("button.otra")!.click());
    expect(ubicacion).toBe(`/mismo-producto?p=${otro}`);
    await act(async () => volverAtras());
    expect(ubicacion).toBe(`/mismo-producto?p=${ID}`);
  });
});

describe("cuando no se puede traer", () => {
  it("sin conexión: probar de nuevo y volver", async () => {
    vi.mocked(obtenerProducto).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await abrir();
    expect(texto()).toContain("No pudimos traer este producto.");
    expect(texto()).toContain("Mi compra");
    await tocar("Probar de nuevo");
    await act(async () => {});
    expect(grande()).toBe("$ 4.775");
  });

  it("un código que no existe ofrece buscarlo por nombre", async () => {
    vi.mocked(obtenerProducto).mockRejectedValueOnce(Object.assign(new Error("no"), { name: "ProductoNoEncontrado" }));
    await abrir();
    expect(texto()).toContain("No encontramos este producto.");
    expect(contenedor.querySelector('a[href="/lista?buscar="]:not(.volver)')).not.toBeNull();
  });
});

describe("Avisame en el detalle", () => {
  it("con 50 avisos dice que llegó al tope", async () => {
    const avisos = Array.from({ length: 50 }, (_, i) => ({ id_producto: `p${i}`, descripcion: "X", desde: HOY }));
    localStorage.setItem("changuito.avisos.v1", JSON.stringify(avisos));
    await abrir();
    expect(texto()).toContain("Llegaste al tope de 50 avisos");
  });

  it("si el navegador no deja guardar, lo dice", async () => {
    await abrir();
    const falla = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    await tocar("Avisame cuando esté de oferta");
    expect(texto()).toContain("no deja guardar el aviso");
    falla.mockRestore();
  });
});
