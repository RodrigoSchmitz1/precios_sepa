// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista, obtenerPromosBancarias } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { reiniciarPromosBancariasParaTests } from "../contexto/usePromosBancarias";
import { reiniciarCotizacionesParaTests } from "../contexto/useCotizacionLista";
import type { PromoBancaria, ResultadoLista } from "../types";
import type { Zona } from "../utils/zona";
import PromosBancariasHoy from "./PromosBancariasHoy";
import ProveedorLista from "./ProveedorLista";
import CifraDeAhorro from "./CifraDeAhorro";

/* Tu mejor opción en la portada, con la cotización compartida (openspec diseno-v2). */

vi.mock("../api/client", () => ({ cotizarLista: vi.fn(), obtenerPromosBancarias: vi.fn(), obtenerBasicos: vi.fn() }));
vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2026-11-27" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia", "Market (Carrefour)"] };
const fila = (cadena: string, total: number) => ({ cadena, total, productos_con_precio: 1, completa: true, faltan: [] });
const COTIZACION = {
  productos: [{ id_producto: "1" }], no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null,
  zona: { cadenas: [fila("Día", 54619), fila("Market (Carrefour)", 56767)], combinando_cadenas: 54619, no_en_zona: [], mas_barato: {} },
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
  reiniciarCotizacionesParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(cotizarLista).mockResolvedValue(COTIZACION);
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [CUENTA_DIGITAL], revisadas_hasta: "2026-11-27" });
  window.localStorage.setItem("changuito.lista.v1", JSON.stringify([{ id_producto: "1", nombre: "Compra", cantidad: 1 }]));
  window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] }));
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

describe("Tu mejor opción hoy", () => {
  it("el viernes con Cuenta Digital: tu compra en Market a $ 48.252, con un solo pedido para toda la portada", async () => {
    await act(async () => {
      raiz.render(
        <MemoryRouter>
          <ContextoZona.Provider value={zona}>
            <ProveedorLista>
              <CifraDeAhorro canasta={null} />
              <PromosBancariasHoy />
            </ProveedorLista>
          </ContextoZona.Provider>
        </MemoryRouter>,
      );
    });
    const t = (contenedor.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain("Tu mejor opción hoy");
    expect(t).toContain("Tu compra en Market (Carrefour) con Carrefour Banco (Cuenta Digital): $ 48.252");
    expect(t).toContain("Ahorrás $ 8.515 contra pagar sin promo");
    expect(cotizarLista).toHaveBeenCalledTimes(1);
  });
});
