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

/* El resultado para compartir desde Mi compra (openspec resultado-para-compartir). */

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

async function mostrar(estado: EstadoZona = zona) {
  const lista = [{ id_producto: "1", nombre: "Compra", cantidad: 1 }];
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={estado}>
          <ProveedorLista>
            <TuLista lista={lista} onCambiarCantidad={nada} onQuitar={nada} onVaciar={nada} onVer={nada} />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
  await act(async () => new Promise((r) => setTimeout(r, 400)));
  return (contenedor.textContent ?? "").split(String.fromCharCode(160)).join(" ");
}

const boton = (texto: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.includes(texto));

async function compartirCon(etiqueta: string): Promise<string> {
  const share = vi.fn<(datos: ShareData) => Promise<void>>(() => Promise.resolve());
  Object.defineProperty(navigator, "share", { value: share, configurable: true });
  await act(async () => boton(etiqueta)!.click());
  expect(share).toHaveBeenCalledTimes(1);
  const datos = share.mock.calls[0][0];
  expect(datos.url).toContain("/lista?l=");
  // formatearPesos separa el signo con un espacio que no corta: en WhatsApp se ve igual.
  return (datos.text ?? "").split(String.fromCharCode(160)).join(" ");
}

describe("Mandar el resultado", () => {
  it("los dos botones mandan el resultado de la zona con la fecha del dato", async () => {
    await mostrar();
    const desdeLaCifra = await compartirCon("Mandar el resultado");
    expect(desdeLaCifra.split("\n").slice(0, 4)).toEqual([
      "🛒 Mi compra de 1 producto en Palermo, CABA:",
      "• Día $ 54.619 (la más barata)",
      "• Market (Carrefour) $ 56.767 (+$ 2.148)",
      "Precios oficiales (SEPA) del jueves 26 de noviembre.",
    ]);
    expect(await compartirCon("Compartir lista")).toBe(desdeLaCifra);
  });

  it("con tu tarjeta en pantalla, el mensaje sigue con los totales de góndola", async () => {
    window.localStorage.setItem("changuito.tarjetas.v1", JSON.stringify({ entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] }));
    await mostrar();
    const texto = await compartirCon("Mandar el resultado");
    expect(texto).toContain("• Día $ 54.619 (la más barata)");
    expect(texto).not.toContain("48.252");
  });

  it("sin zona no hay botón en la cifra y el mensaje no nombra cadenas ni precios", async () => {
    await mostrar({ ...zona, zona: null });
    expect(boton("Mandar el resultado")).toBeUndefined();
    const texto = await compartirCon("Compartir lista");
    expect(texto).toBe("Mi lista del súper · 1 producto\n• 1 × Compra\nArmala y comparala en tu zona:");
  });
});
