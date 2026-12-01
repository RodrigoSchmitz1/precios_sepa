// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista } from "../api/client";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import { reiniciarCotizacionesParaTests } from "../contexto/useCotizacionLista";
import { EVENTO_ELEGIR_ZONA } from "../utils/eventoZona";
import PreguntaZona from "./PreguntaZona";
import ProveedorLista from "./ProveedorLista";
import TarjetaTuLista from "./TarjetaTuLista";

/* Sin zona no se nombra una cadena ganadora del pais (openspec arreglos-del-consejo). */

vi.mock("../api/client", () => ({ cotizarLista: vi.fn(), obtenerBasicos: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nada = () => {};
const usarUbicacion = vi.fn();
const sinZona: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  reiniciarCotizacionesParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

function boton(texto: string): HTMLButtonElement {
  return [...contenedor.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes(texto))!;
}

describe("Sin zona", () => {
  it("la tarjeta de tu compra no nombra cadenas, no cotiza e invita a elegir la zona", async () => {
    window.localStorage.setItem("changuito.lista.v1", JSON.stringify([{ id_producto: "1", nombre: "Arroz", cantidad: 1 }, { id_producto: "2", nombre: "Yerba", cantidad: 1 }]));
    await act(async () => {
      raiz.render(
        <MemoryRouter>
          <ContextoZona.Provider value={sinZona}>
            <ProveedorLista>
              <TarjetaTuLista />
            </ProveedorLista>
          </ContextoZona.Provider>
        </MemoryRouter>,
      );
    });
    const t = (contenedor.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain("Tus 2 productos");
    expect(t).toContain("Elegí tu zona y te decimos en qué súper cerca te conviene");
    expect(t).not.toContain("Maxi");
    expect(cotizarLista).not.toHaveBeenCalled();
    const pedido = vi.fn();
    window.addEventListener(EVENTO_ELEGIR_ZONA, pedido);
    act(() => boton("Elegir mi zona").click());
    window.removeEventListener(EVENTO_ELEGIR_ZONA, pedido);
    expect(pedido).toHaveBeenCalledTimes(1);
  });

  it("la pregunta usa la ubicación o abre el selector, y desaparece con zona", async () => {
    await act(async () => {
      raiz.render(
        <ContextoZona.Provider value={sinZona}>
          <PreguntaZona texto="Elegí tu zona." />
        </ContextoZona.Provider>,
      );
    });
    expect(contenedor.textContent).toContain("¿Dónde comprás?");
    act(() => boton("Usar mi ubicación").click());
    expect(usarUbicacion).toHaveBeenCalledTimes(1);
    const pedido = vi.fn();
    window.addEventListener(EVENTO_ELEGIR_ZONA, pedido);
    act(() => boton("Elegir barrio o localidad").click());
    window.removeEventListener(EVENTO_ELEGIR_ZONA, pedido);
    expect(pedido).toHaveBeenCalledTimes(1);

    const conZona = { ...sinZona, zona: { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia"] } };
    await act(async () => {
      raiz.render(
        <ContextoZona.Provider value={conZona}>
          <PreguntaZona texto="Elegí tu zona." />
        </ContextoZona.Provider>,
      );
    });
    expect(contenedor.textContent).toBe("");
  });

  it("mientras no se sabe si hay zona guardada, no pregunta", async () => {
    await act(async () => {
      raiz.render(
        <ContextoZona.Provider value={{ ...sinZona, lista: false }}>
          <PreguntaZona texto="Elegí tu zona." />
        </ContextoZona.Provider>,
      );
    });
    expect(contenedor.textContent).toBe("");
  });
});
