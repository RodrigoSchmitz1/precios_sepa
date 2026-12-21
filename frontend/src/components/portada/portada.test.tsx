// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { PromoVidriera, Vidriera } from "../../types";
import { aperturaVista, recordarApertura } from "../../utils/apertura";
import Apertura from "./Apertura";
import PortadaCelular from "./PortadaCelular";

vi.mock("../../api/client", () => ({ obtenerPromosDeProductos: vi.fn(), obtenerLugares: vi.fn(() => Promise.resolve([])) }));
vi.mock("../BloqueAvisos", () => ({ default: () => null }));
vi.mock("../../contexto/useCadenasTiendaOnline", () => ({ useCadenasTiendaOnline: () => new Set<string>() }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

const promo = (cadena: string, descripcion: string) =>
  ({ id_producto: descripcion, descripcion, marca: "", cadena, precio_lista: 1000, precio_promo: 700, descuento_pct: 30, nivel_evidencia: "leyenda", requiere_compra_multiple: false }) as unknown as PromoVidriera;

const vidriera = {
  cadenas: [
    { cadena: "Coto", cantidad: 1, promos: [promo("Coto", "Yerba de prueba")] },
    { cadena: "Dia", cantidad: 1, promos: [promo("Dia", "Aceite de prueba")] },
  ],
} as unknown as Vidriera;

describe("Portada del celular", () => {
  it("muestra las promos de un solo súper y cambia al tocar otro", () => {
    act(() =>
      raiz.render(
        <MemoryRouter>
          <ContextoZona.Provider value={{ zona: null, lista: true } as unknown as EstadoZona}>
            <PortadaCelular vidriera={vidriera} error={null} />
          </ContextoZona.Provider>
        </MemoryRouter>,
      ),
    );
    expect(contenedor.textContent).toContain("Yerba de prueba");
    expect(contenedor.textContent).not.toContain("Aceite de prueba");
    act(() => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Dia")!.click());
    expect(contenedor.textContent).toContain("Aceite de prueba");
    expect(contenedor.querySelector('a[href="/promos/super/dia"]')).not.toBeNull();
  });

  it("la apertura se puede saltar y se recuerda", () => {
    const cerrar = vi.fn(recordarApertura);
    expect(aperturaVista()).toBe(false);
    act(() => raiz.render(<Apertura alCerrar={cerrar} />));
    act(() => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Saltar")!.click());
    expect(cerrar).toHaveBeenCalled();
    expect(aperturaVista()).toBe(true);
  });
});
