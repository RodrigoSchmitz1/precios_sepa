// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerVidriera, obtenerZonas } from "../api/client";
import PreguntaZona from "../components/PreguntaZona";
import ProveedorZona from "../components/ProveedorZona";
import type { Vidriera } from "../types";
import { guardarZona, type Zona } from "../utils/zona";
import { useVidriera } from "./useVidriera";

/* El orden de los pedidos de la portada (openspec arranque-en-frio-rapido). */

vi.mock("../api/client", () => ({ obtenerVidriera: vi.fn(), obtenerZonas: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PALERMO: Zona = { nombre: "Palermo", provincia: "AR-C", latitud: -34.58, longitud: -58.42, cadenas: ["Dia"] };
const PUNTO = { latitud: PALERMO.latitud, longitud: PALERMO.longitud };

let contenedor: HTMLDivElement;
let raiz: Root;
let llegaLaLista: (zonas: Zona[]) => Promise<void>;

beforeEach(() => {
  window.localStorage.clear();
  contenedor = document.createElement("div");
  raiz = createRoot(contenedor);
  vi.mocked(obtenerVidriera).mockResolvedValue({ total: 0 } as Vidriera);
  let resolver: (zonas: Zona[]) => void;
  vi.mocked(obtenerZonas).mockReturnValue(new Promise((r) => (resolver = r)));
  llegaLaLista = async (zonas) => act(async () => resolver(zonas));
});

afterEach(() => {
  act(() => raiz.unmount());
  vi.clearAllMocks();
});

function Portada() {
  useVidriera(true);
  return <PreguntaZona texto="Elegí tu zona" />;
}

async function abrir(ruta = "/") {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ProveedorZona>
          <Portada />
        </ProveedorZona>
      </MemoryRouter>,
    );
  });
}

describe("la vidriera no espera a la lista de zonas", () => {
  it("sin zona, se pide junto con la lista y la pregunta ya ocupa su lugar", async () => {
    await abrir();
    expect(obtenerVidriera).toHaveBeenCalledWith(null);
    expect(contenedor.textContent).toContain("¿Dónde comprás?");
    await llegaLaLista([PALERMO]);
    expect(obtenerVidriera).toHaveBeenCalledTimes(1);
  });

  it("con zona guardada, se pide con sus coordenadas y no se repite", async () => {
    guardarZona(PALERMO);
    await abrir("/?zona=AR-C:Palermo");
    expect(obtenerVidriera).toHaveBeenCalledWith(PUNTO);
    expect(contenedor.textContent).toBe("");
    await llegaLaLista([PALERMO]);
    expect(obtenerVidriera).toHaveBeenCalledTimes(1);
  });

  it("con un link a otra zona, espera la lista", async () => {
    guardarZona(PALERMO);
    await abrir("/?zona=AR-B:Quilmes");
    expect(obtenerVidriera).not.toHaveBeenCalled();
    const quilmes = { ...PALERMO, nombre: "Quilmes", provincia: "AR-B", latitud: -34.72, longitud: -58.26 };
    await llegaLaLista([PALERMO, quilmes]);
    expect(obtenerVidriera).toHaveBeenCalledWith({ latitud: -34.72, longitud: -58.26 });
    expect(obtenerVidriera).toHaveBeenCalledTimes(1);
  });

  it("con una zona guardada sin coordenadas (de antes), espera la lista", async () => {
    window.localStorage.setItem("changuito.zona", JSON.stringify("AR-C:Palermo"));
    await abrir();
    expect(obtenerVidriera).not.toHaveBeenCalled();
    await llegaLaLista([PALERMO]);
    expect(obtenerVidriera).toHaveBeenCalledWith(PUNTO);
    expect(obtenerVidriera).toHaveBeenCalledTimes(1);
  });
});
