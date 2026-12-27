// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerOrigenCadenas } from "../api/client";
import { reiniciarCadenasTiendaOnlineParaTests } from "../contexto/useCadenasTiendaOnline";
import OtrasOpcionesHoy from "../components/OtrasOpcionesHoy";
import { Lista } from "../components/producto/Supers";
import { useCadenasTiendaOnline } from "../contexto/useCadenasTiendaOnline";
import type { PrecioEnCadena, ProductoDetalle } from "../types";
import { detalleDeProducto } from "./detalleDeProducto";
import type { OpcionCadena } from "./promosBancarias";
import { esDeTiendaOnline, TEXTO_TIENDA_ONLINE } from "./origenPrecio";

/* "Precio de su tienda online" (openspec sumar-monarca). */

vi.mock("../api/client", async (original) => ({ ...(await original<object>()), obtenerOrigenCadenas: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("esDeTiendaOnline", () => {
  const tiendas = new Set(["Monarca"]);
  it("una cadena de tienda online", () => {
    expect(esDeTiendaOnline("Monarca", tiendas)).toBe(true);
    expect(esDeTiendaOnline("Dia", tiendas)).toBe(false);
  });
  it("una fila con varios formatos cuenta si alguno es de tienda online", () => {
    expect(esDeTiendaOnline(["Carrefour", "Monarca"], tiendas)).toBe(true);
  });
  it("sin la lista (pedido fallido) no marca nada", () => {
    expect(esDeTiendaOnline("Monarca", new Set())).toBe(false);
  });
});

function precio(cadena: string, precio_mediano: number): PrecioEnCadena {
  return {
    cadena,
    precio_mediano,
    precio_minimo: precio_mediano,
    precio_maximo: precio_mediano,
    sucursales: 4,
    precio_creible: true,
  } as PrecioEnCadena;
}

/** La lista del detalle con las cadenas de tienda online que informa la API. */
function ListaDe({ precios }: { precios: PrecioEnCadena[] }) {
  const tiendaOnline = new Set(useCadenasTiendaOnline());
  const producto = { precios, precio_mas_bajo: 2699, precio_mas_alto: 2750, diferencia_pct: 1.9, cadenas: precios.length, extremos_respaldados: true };
  return <Lista d={detalleDeProducto(producto as ProductoDetalle, { cadenasZona: null, tiendaOnline })} zona={null} />;
}

describe("Detalle de un producto", () => {
  let contenedor: HTMLDivElement;
  let raiz: Root;
  beforeEach(() => {
    reiniciarCadenasTiendaOnlineParaTests();
    contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.clearAllMocks();
  });

  const filas = () => [...contenedor.querySelectorAll("li")].map((li) => (li.textContent ?? "").replace(/\s+/g, " "));

  it("junto al precio de Monarca dice que sale de su tienda online", async () => {
    vi.mocked(obtenerOrigenCadenas).mockResolvedValue({ tienda_online: ["Monarca"] });
    await act(async () => raiz.render(<ListaDe precios={[precio("Monarca", 2699), precio("Dia", 2750)]} />));
    const [monarca, dia] = filas();
    expect(monarca).toContain(`Monarca${TEXTO_TIENDA_ONLINE}`);
    expect(dia).not.toContain(TEXTO_TIENDA_ONLINE);
  });

  it("si la API no responde, la fila se ve igual sin la aclaración", async () => {
    vi.mocked(obtenerOrigenCadenas).mockRejectedValue(new Error("sin red"));
    await act(async () => raiz.render(<ListaDe precios={[precio("Monarca", 2699)]} />));
    expect(filas()[0]).toContain("Monarca");
    expect(filas()[0]).not.toContain(TEXTO_TIENDA_ONLINE);
  });

  it("en Otras opciones hoy, la fila de Monarca lo aclara", async () => {
    vi.mocked(obtenerOrigenCadenas).mockResolvedValue({ tienda_online: ["Monarca"] });
    const opcion = (cadena: string, total: number) =>
      ({ cadena: { cadena, total }, promo: null, pago: null, final: total }) as unknown as OpcionCadena;
    await act(async () =>
      raiz.render(
        <OtrasOpcionesHoy opciones={[opcion("Monarca", 50000), opcion("Dia", 51000)]} promosDeLaZona={[]} tarjetas={{ entidades: [], segmentos: [] }} />,
      ),
    );
    const [monarca, dia] = filas();
    expect(monarca).toContain(`Precio de lista · ${TEXTO_TIENDA_ONLINE}`);
    expect(dia).not.toContain(TEXTO_TIENDA_ONLINE);
  });
});
