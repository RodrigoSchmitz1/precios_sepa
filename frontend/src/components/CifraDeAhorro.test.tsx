// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import type { ResultadoLista } from "../types";
import type { Zona } from "../utils/zona";
import ProveedorLista from "./ProveedorLista";
import { reiniciarCotizacionesParaTests } from "../contexto/useCotizacionLista";
import type { CanastaPorCadena } from "../types";
import { hoyEnArgentina } from "../utils/gastos";
import CifraDeAhorro from "./CifraDeAhorro";
import { cifraDeLista } from "../utils/listaEnZona";

/* La cifra con la que abre la portada (openspec portada-del-ahorro). */

vi.mock("../api/client", () => ({ cotizarLista: vi.fn(), obtenerBasicos: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TRES_ARROYOS: Zona = { nombre: "Tres Arroyos", provincia: "AR-B", latitud: -38.37, longitud: -60.27, cadenas: ["Vea", "Dia"] };
const fila = (cadena: string, total: number) => ({ cadena, total, productos_con_precio: 2, completa: true, faltan: [] });
const COTIZACION: ResultadoLista = {
  productos: [{ id_producto: "1" }, { id_producto: "2" }] as ResultadoLista["productos"],
  no_encontrados: [],
  cadenas: [fila("Maxi (Carrefour)", 12000), fila("Vea", 13465)],
  combinando_cadenas: 12000,
  fecha_datos: "2026-11-18",
  zona: { cadenas: [fila("Vea", 13465), fila("Día", 14000)], combinando_cadenas: 13465, no_en_zona: [], mas_barato: {} },
};

function estadoZona(zona: Zona | null): EstadoZona {
  const nada = () => {};
  return { zona, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
}

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  reiniciarCotizacionesParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(zona: Zona | null, canasta: CanastaPorCadena | null = null) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={estadoZona(zona)}>
          <ProveedorLista>
            <CifraDeAhorro canasta={canasta} />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  return (contenedor.textContent ?? "").replace(/\s+/g, " ");
}

describe("CifraDeAhorro", () => {
  const dosProductos = (grupo?: string) =>
    window.localStorage.setItem("changuito.lista.v1", JSON.stringify([
      { id_producto: "1", nombre: "Yerba", cantidad: 1, grupo },
      { id_producto: "2", nombre: "Aceite", cantidad: 1, grupo },
    ]));
  const enlaces = () => [...contenedor.querySelectorAll("a")].map((a) => a.getAttribute("href"));

  it("con lista: la más cara contra la más barata de la zona, y lleva a la lista", async () => {
    dosProductos();
    const texto = await mostrar(TRES_ARROYOS);
    expect(texto).toContain("Esta semana podés ahorrar $ 535 en tu zona");
    expect(texto).toContain("Tus 2 productos salen $ 13.465 en Vea y $ 14.000 en Día.");
    expect(enlaces()).toContain("/lista");
  });

  it("a la que le falta el azúcar y conviene igual: nombra el mismo súper que Mi compra", async () => {
    dosProductos();
    const productos = [
      { id_producto: "1", cantidad: 1, precios: { Vea: 9000, "Día": 9500 } },
      { id_producto: "2", cantidad: 1, precios: { "Día": 1200 } },
    ] as unknown as ResultadoLista["productos"];
    const cadenas = [
      { cadena: "Vea", total: 9000, productos_con_precio: 1, completa: false, faltan: ["2"] },
      { cadena: "Día", total: 10700, productos_con_precio: 2, completa: true, faltan: [] },
    ];
    vi.mocked(cotizarLista).mockResolvedValue({ ...COTIZACION, productos, zona: { cadenas, combinando_cadenas: 0, no_en_zona: [], mas_barato: {} } });
    const texto = await mostrar(TRES_ARROYOS);
    expect(cifraDeLista(cadenas, { productos, noEnZona: [] })!.barata.cadena).toBe("Vea");
    expect(texto).toContain("en Vea");
  });

  it("sin lista: la canasta de una semana, sin ofrecer un ejemplo ni cotizar", async () => {
    const canasta = { ambito: "zona", categorias_comparadas: ["Pan"], total_categorias: 1, cadenas: [fila("Vea", 200000), fila("Día", 236120)] } as unknown as CanastaPorCadena;
    const texto = await mostrar(TRES_ARROYOS, canasta);
    expect(texto).toContain("Esta semana podés ahorrar $ 8.400 en tu zona");
    expect(texto).toContain("La canasta básica de un adulto por semana");
    expect(texto).not.toContain("Ver un ejemplo");
    expect(texto).toContain("Armar mi compra");
    expect(cotizarLista).not.toHaveBeenCalled();
  });

  it("con ahorro anotado en el mes: dice cuánto ahorraste", async () => {
    window.localStorage.setItem("changuito.gastos.v1", JSON.stringify([
      { id: "g1", fecha: hoyEnArgentina(), total: 100000, cadena: "Día", origen: "mano", descuentos: [], lineas: [],
        pago: { entidad: "MODO", tipo: "descuento", porcentaje: 23, ahorro: 23000 } },
    ]));
    const texto = await mostrar(TRES_ARROYOS);
    expect(texto).toContain("Este mes ahorraste $ 23.000");
    expect(enlaces()).toContain("/mes");
  });

  it("la semana siguiente dice cuánto cambió, con la misma lista", async () => {
    const lista = [
      { id_producto: "1", nombre: "Yerba", cantidad: 1 },
      { id_producto: "2", nombre: "Aceite", cantidad: 1 },
    ];
    window.localStorage.setItem("changuito.lista.v1", JSON.stringify(lista));
    // La semana pasada salia $ 14.000 en Vea, con la misma lista y zona.
    window.localStorage.setItem("changuito.lista.semana.v1", JSON.stringify({
      semana: "2000-01-03", huella: "1x1,2x1|Dia,Vea", cadena: "Vea", total: 14000, anterior: null,
    }));
    const texto = await mostrar(TRES_ARROYOS);
    expect(texto).toContain("Esta semana tu compra sale $ 535 menos que la semana pasada.");
  });
});
