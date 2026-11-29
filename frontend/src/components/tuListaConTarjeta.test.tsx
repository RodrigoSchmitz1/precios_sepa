// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista, obtenerPromosBancarias } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { reiniciarPromosBancariasParaTests } from "../contexto/usePromosBancarias";
import type { PromoBancaria, ResultadoLista } from "../types";
import type { Zona } from "../utils/zona";
import ProveedorLista from "./ProveedorLista";
import TuLista from "./TuLista";

/* Mi compra con tu tarjeta (openspec diseno-v2). */

vi.mock("../api/client", () => ({
  cotizarLista: vi.fn(),
  obtenerPromosDeProductos: vi.fn(() => Promise.resolve({})),
  obtenerPromosDeLista: vi.fn(() => Promise.resolve(null)),
  obtenerPromosBancarias: vi.fn(),
  obtenerBasicos: vi.fn(),
}));
vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2026-11-27" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Market (Carrefour)"] };
const fila = (cadena: string, total: number) => ({ cadena, total, productos_con_precio: 1, completa: true, faltan: [] });
const COTIZACION = {
  productos: [{ id_producto: "1", precios: { Día: 54619, "Market (Carrefour)": 56767 }, mas_barato: { cadena: "Día", precio: 54619 } }],
  no_encontrados: [],
  cadenas: [fila("Día", 54619), fila("Market (Carrefour)", 56767)],
  combinando_cadenas: 54619,
  fecha_datos: "2026-11-26",
  zona: { cadenas: [fila("Día", 54619), fila("Market (Carrefour)", 56767)], combinando_cadenas: 54619, no_en_zona: [], mas_barato: { "1": { cadena: "Día", precio: 54619 } } },
} as unknown as ResultadoLista;
const CUENTA_DIGITAL: PromoBancaria = {
  id: "cd", cadenas: ["Market (Carrefour)"], entidad: "Carrefour Banco (Cuenta Digital)", medio: "debito", segmento: null, dias: ["viernes"],
  porcentaje: 15, tipo: "descuento", canal: "sucursal", tope: null, tope_periodo: null, compra_minima: null, rubros: null, acumula: "si",
  vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://www.carrefour.com.ar/descuentos-bancarios", revisada: "2026-11-27",
};

const nada = () => {};
const zona: EstadoZona = { zona: PALERMO, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  reiniciarPromosBancariasParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [CUENTA_DIGITAL], revisadas_hasta: "2026-11-27" });
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar() {
  const lista = [{ id_producto: "1", nombre: "Compra", cantidad: 1 }];
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={zona}>
          <ProveedorLista>
            <TuLista lista={lista} onCambiarCantidad={nada} onQuitar={nada} onVaciar={nada} onVer={nada} />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  await act(async () => new Promise((r) => setTimeout(r, 400)));
  return (contenedor.textContent ?? "").replace(/\s+/g, " ");
}

describe("Mi compra con tu tarjeta", () => {
  it("un viernes con la Cuenta Digital: $ 48.252 en Market, y al lado Día sin promo", async () => {
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] }));
    const t = await mostrar();
    expect(t).toContain("$ 48.252 en Market (Carrefour)");
    expect(t).toContain("pagando con Carrefour Banco (Cuenta Digital) (15%)");
    expect(t).toContain("$ 54.619Día, sin promo bancaria");
    expect(t).toContain("Calculado con tus tarjetas");
    // Cada producto muestra su precio en la cadena de la cifra.
    expect(t).toContain("$ 56.767");
  });

  it("sin tarjetas, la cifra es la más barata e invita a marcarlas", async () => {
    const t = await mostrar();
    expect(t).toContain("$ 54.619 en Día");
    expect(t).not.toContain("pagando con");
    expect(t).toContain("Marcá tus tarjetas y te decimos con qué pagar");
  });
});
