// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, cotizarLista, obtenerSugeridos } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { useLista } from "../contexto/lista";
import type { ItemLista, ProductoComparado, ResultadoLista } from "../types";
import type { Zona } from "../utils/zona";
import CambiarProducto from "./CambiarProducto";
import ProveedorLista from "./ProveedorLista";

/* Cambiar un producto (openspec dictar-la-lista). */

vi.mock("../api/client", () => ({
  obtenerSugeridos: vi.fn(),
  cotizarLista: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerBasicos: vi.fn().mockResolvedValue([]),
}));
vi.mock("./FotoProducto", () => ({ default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const producto = (id: string, descripcion: string, categoria = "Fideos secos"): ProductoComparado => ({
  id_producto: id,
  descripcion,
  marca: null,
  categoria,
  cadenas: 10,
  empresas: 8,
  precio_mas_bajo: 1000,
  precio_mas_alto: 1500,
  diferencia_pct: 50,
  cantidad_normalizada: null,
  unidad_normalizada: null,
  cadenas_descartadas: 0,
  extremos_respaldados: true,
});

const ZONA: Zona = { nombre: "Caballito", provincia: "CABA", latitud: -34.6, longitud: -58.4, cadenas: ["Dia", "Coto"], mayoristas: [] } as unknown as Zona;

function estadoZona(zona: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

function VerLista() {
  const { lista } = useLista();
  return <output data-lista={JSON.stringify(lista.map((i) => [i.id_producto, i.cantidad, i.pedido ?? null]))} />;
}

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
});

async function mostrar(hijo: React.ReactNode, zona: Zona | null = null) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={estadoZona(zona)}>
          <ProveedorLista>
            {hijo}
            <VerLista />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>
    );
  });
}

const listaGuardada = () => JSON.parse(contenedor.querySelector("output")?.getAttribute("data-lista") ?? "[]");
const ESPACIOS_FINOS = new RegExp("[\\u00a0\\u202f]", "g");
const texto = () => (contenedor.textContent ?? "").replace(ESPACIOS_FINOS, " ");
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(nombre) || b.getAttribute("aria-label") === nombre)!;


describe("cambiar un producto", () => {
  const ITEM: ItemLista = { id_producto: "20", nombre: "Lucchetti spaghetti 500 g", cantidad: 2, categoria: "Fideos secos", pedido: "Fideos" };
  const fila = (id: string, descripcion: string, precios: Record<string, number>) => {
    const [cadena, precio] = Object.entries(precios).sort((a, b) => a[1] - b[1])[0];
    return { ...producto(id, descripcion), cantidad: 1, precios, mas_barato: { cadena, precio } };
  };
  const COTIZACION: ResultadoLista = {
    productos: [
      fila("20", "FIDEOS SPAGHETTI LUCCHETTI 500G", { "Día": 1480, Coto: 1600, Jumbo: 1700 }),
      fila("21", "FIDEOS MATARAZZO 500G", { "Día": 1690, Coto: 1750 }),
      fila("22", "FIDEOS DIA 500G", { "Día": 790 }),
    ],
    no_encontrados: [],
    cadenas: [],
    combinando_cadenas: 0,
    fecha_datos: "2026-12-05",
    zona: {
      cadenas: [],
      combinando_cadenas: 0,
      no_en_zona: [],
      mas_barato: { "20": { cadena: "Día", precio: 1480 }, "21": { cadena: "Día", precio: 1690 }, "22": { cadena: "Día", precio: 790 } },
    },
  };

  it("muestra las comunes con el precio de la zona, ordena por baratos y cambia con la misma cantidad", async () => {
    window.localStorage.setItem("changuito.lista.v1", JSON.stringify([ITEM]));
    vi.mocked(obtenerSugeridos).mockResolvedValue({ "Fideos secos": [{ ...producto("21", "X"), sucursales: 9 }, { ...producto("22", "Y"), sucursales: 3 }] });
    vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
    const elegido: ItemLista[] = [];
    const cerrar = vi.fn();
    function ConLista() {
      const { cambiarProducto } = useLista();
      return (
        <CambiarProducto
          item={ITEM}
          onElegir={(nuevo) => {
            elegido.push(nuevo);
            cambiarProducto(ITEM.id_producto, nuevo);
          }}
          onCerrar={cerrar}
        />
      );
    }
    await mostrar(<ConLista />, ZONA);
    expect(cotizarLista).toHaveBeenCalledWith(
      [
        { id_producto: "20", cantidad: 1 },
        { id_producto: "21", cantidad: 1 },
        { id_producto: "22", cantidad: 1 },
      ],
      ["Dia", "Coto"]
    );
    expect(texto()).toContain("Pediste “Fideos”");
    expect(texto()).toContain("Solo en Día");
    expect(texto()).toContain("En Día y Coto");
    await act(async () => boton("Más baratos").click());
    const primera = contenedor.querySelectorAll("ul li button")[0];
    expect(primera.textContent?.replace(ESPACIOS_FINOS, " ")).toContain("desde $ 790");
    await act(async () => (primera as HTMLButtonElement).click());
    expect(elegido[0]).toMatchObject({ id_producto: "22", cantidad: 2 });
    expect(listaGuardada()).toEqual([["22", 2, "Fideos"]]);
    expect(cerrar).toHaveBeenCalled();
  });

  it("sin categoría, abre buscando lo pedido", async () => {
    vi.mocked(buscarProductos).mockResolvedValue([producto("30", "YERBA PLAYADITO 1KG")]);
    vi.mocked(cotizarLista).mockResolvedValue({ ...COTIZACION, productos: [], zona: undefined });
    await mostrar(<CambiarProducto item={{ id_producto: "5", nombre: "Yerba Playadito 1 kg", cantidad: 1, pedido: "Yerba" }} onElegir={() => {}} onCerrar={() => {}} />);
    expect(buscarProductos).toHaveBeenCalledWith("Yerba");
    expect(obtenerSugeridos).not.toHaveBeenCalled();
  });
});
