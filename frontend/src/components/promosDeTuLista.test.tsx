// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosDeProductos } from "../api/client";
import type { PromoCerca } from "../types";
import type { Zona } from "../utils/zona";
import PromosCercaDelProducto from "./PromosCercaDelProducto";

/*
  El detalle con las promos cerca de la zona (openspec promos-de-tu-lista). Las
  de Mi compra estan en pages/ListaPage.test.tsx. Sin testing-library: react-dom y jsdom alcanzan.
*/

vi.mock("../api/client", () => ({
  obtenerPromosDeProductos: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Carrefour"] };

function promo(id_producto: string, cadena: string, precio_promo: number, extra: Partial<PromoCerca> = {}): PromoCerca {
  return {
    id_producto,
    descripcion: id_producto.toUpperCase(),
    cadena,
    nombre_sucursal: `${cadena} 1`,
    calle: "Av. Santa Fe",
    numero: "3253",
    barrio: "Palermo",
    localidad: "CABA",
    provincia: "AR-C",
    latitud: -34.58,
    longitud: -58.42,
    distancia_km: 0.4,
    otras_sucursales_cerca: 0,
    precio_lista: 3800,
    precio_promo,
    descuento_pct: 35,
    leyenda: null,
    nivel_evidencia: "leyenda",
    vigente_hasta: "2026-11-23",
    requiere_compra_multiple: false,
    ...extra,
  };
}

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

/** El texto de la pantalla, con los espacios duros de Intl como espacios comunes. */
function textoVisible() {
  return (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
}

describe("Promos cerca en el detalle", () => {
  async function mostrarDetalle(precioZona: number | undefined) {
    await act(async () => {
      raiz.render(<PromosCercaDelProducto idProducto="aceite" zona={PALERMO} precioZona={precioZona} />);
    });
    return textoVisible();
  }

  beforeEach(() => {
    vi.mocked(obtenerPromosDeProductos).mockResolvedValue({
      aceite: [promo("aceite", "Día", 5490), promo("aceite", "Carrefour", 5800), promo("aceite", "Coto", 7000)],
    });
  });

  it("las que bajan del precio de la zona, la más barata primero", async () => {
    const texto = await mostrarDetalle(6649);
    expect(texto).toContain("En promo cerca tuyo");
    expect(texto.indexOf("en Día")).toBeLessThan(texto.indexOf("en Carrefour"));
    expect(texto).not.toContain("en Coto");
  });

  it("sin ninguna que convenga, no hay bloque", async () => {
    expect(await mostrarDetalle(5000)).toBe("");
  });
});
