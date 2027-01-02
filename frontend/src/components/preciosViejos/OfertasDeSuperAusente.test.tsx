// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerSuperAusente } from "../../api/client";
import { ContextoLista, type EstadoLista } from "../../contexto/lista";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import PromosSuperPage from "../../pages/PromosSuperPage";
import "../ofertas/OfertasCelular";
import type { Zona } from "../../utils/zona";

vi.mock("../../api/client", () => ({
  obtenerOfertasDeSucursales: vi.fn(() =>
    Promise.resolve({ radio_km: 3, cadena: null, elegidas: [], total: 0, supers: [], sucursales: [], poco_informan: [], gondolas: [], habituales: [] }),
  ),
  obtenerSuperAusente: vi.fn(),
  obtenerCadenasDeOtroDia: vi.fn(() =>
    Promise.resolve({ fecha_datos: "2026-12-30", cadenas: [], ausentes: [{ cadena: "Coto", ultimo_precio: "2026-12-19", con_precios: true }] }),
  ),
  obtenerVidriera: vi.fn(() => Promise.resolve({ fuertes: [] })),
  obtenerPromosBancarias: vi.fn(() => Promise.resolve({ promos: [], revisadas_hasta: null })),
  obtenerOrigenCadenas: vi.fn(() => Promise.resolve({ tienda_online: [] })),
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  enviarSenales: vi.fn(),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  SuperNoEncontrado: class extends Error {},
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ZONA: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Coto"] };

const sucursal = (codigo: string, calle: string, km: number, cantidad: number) => ({
  sucursal: codigo, cadena: "Coto", nombre_sucursal: calle, calle, numero: "100", barrio: null, localidad: "Palermo", provincia: "AR-C",
  latitud: -34.58, longitud: -58.42, distancia_km: km, cantidad,
});

/** La mas cercana no informo ofertas; `enLaOtra` son las de la segunda. */
function responder(enLaOtra: number) {
  vi.mocked(obtenerSuperAusente).mockImplementation(async (p) => {
    const elegida = p.elegidas?.[0] ?? "12-1";
    return {
      radio_km: 3,
      cadena: "Coto",
      fecha_precio: "2026-12-19",
      elegidas: [elegida],
      total: elegida === "12-2" ? enLaOtra : 0,
      sucursales: [sucursal("12-1", "Santa Fe", 0.8, 0), sucursal("12-2", "Honduras", 1.6, enLaOtra)],
      ofertas: [],
      a_precio_de_lista: [],
    };
  });
}

let contenedor: HTMLDivElement;
let raiz: Root;

async function esperar() {
  for (let i = 0; i < 6; i++) await act(async () => new Promise((r) => setTimeout(r, 20)));
}

async function abrir() {
  const nada = () => {};
  const zona: EstadoZona = { zona: ZONA, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
  const lista: EstadoLista = {
    lista: [], agregar: nada, quitar: nada, enLista: () => false, cambiarCantidad: nada, vaciar: nada, sumar: nada,
    reemplazar: nada, cambiarProducto: nada, tachar: nada, terminarCompra: nada, deshacer: null, textoDeshacer: "",
  };
  const router = createMemoryRouter([{ path: "/promos/super/:cadena", element: <PromosSuperPage /> }], {
    initialEntries: ["/promos/super/coto"],
  });
  await act(async () => {
    raiz.render(
      <ContextoZona.Provider value={zona}>
        <ContextoLista.Provider value={lista}>
          <RouterProvider router={router} />
        </ContextoLista.Provider>
      </ContextoZona.Provider>,
    );
  });
  await esperar();
}

const texto = () => document.body.textContent ?? "";
const sugerida = () => [...document.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Ver 130 en"));

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("max-width"), addEventListener() {}, removeEventListener() {} }));
  window.scrollTo = () => {};
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(async () => {
  await act(async () => raiz.unmount());
  contenedor.remove();
  vi.mocked(obtenerSuperAusente).mockReset();
});

describe("Ofertas de un súper que falta, en una sucursal sin ofertas", () => {
  it("abre la más cercana, lo dice y ofrece la que sí tiene", async () => {
    responder(130);
    await abrir();
    expect(texto()).toContain("Santa Fe 100");
    expect(texto()).toContain("Este Coto no informó ofertas");
    expect(texto()).not.toContain("0ofertas");
    expect(sugerida()?.textContent).toBe("Ver 130 en Honduras 100, a 1,6 km");
  });

  it("al tocar la sugerida pasa a esa sucursal", async () => {
    responder(130);
    await abrir();
    await act(async () => sugerida()!.click());
    await esperar();
    expect(vi.mocked(obtenerSuperAusente).mock.calls.at(-1)![0].elegidas).toEqual(["12-2"]);
    expect(texto()).toContain("130ofertas");
    expect(texto()).not.toContain("no informó ofertas");
  });

  it("si ninguna tiene, queda la frase sin botón", async () => {
    responder(0);
    await abrir();
    expect(texto()).toContain("Este Coto no informó ofertas");
    expect([...document.querySelectorAll("button")].some((b) => /^Ver .* en /.test(b.textContent ?? ""))).toBe(false);
  });
});
