// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProveedorLista from "../components/ProveedorLista";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import MismoProductoPage from "./MismoProductoPage";

/* Las direcciones viejas de Mismo producto (openspec mi-compra-con-buscar). */

vi.mock("../api/client", () => new Proxy({}, { get: (_, n) => (n === "then" ? undefined : vi.fn(() => new Promise(() => {}))), has: () => true }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nada = () => {};
const SIN_ZONA: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };

let contenedor: HTMLDivElement;
let raiz: Root;
let ubicacion = "";

function Direccion() {
  const l = useLocation();
  useEffect(() => {
    ubicacion = l.pathname + l.search;
  });
  return null;
}

beforeEach(() => {
  contenedor = document.createElement("div");
  raiz = createRoot(contenedor);
});
afterEach(() => act(() => raiz.unmount()));

const ir = (ruta: string) =>
  act(async () =>
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ContextoZona.Provider value={SIN_ZONA}>
          <ProveedorLista>
            <Routes>
              <Route path="/mismo-producto" element={<MismoProductoPage />} />
              <Route path="*" element={null} />
            </Routes>
            <Direccion />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );

describe("/mismo-producto sin producto", () => {
  it("con una búsqueda lleva a buscar en Mi compra", async () => {
    await ir("/mismo-producto?q=yerba");
    expect(ubicacion).toBe("/lista?buscar=yerba");
  });

  it("sin nada abre la búsqueda vacía", async () => {
    await ir("/mismo-producto");
    expect(ubicacion).toBe("/lista?buscar=");
  });

  it("con un producto se queda en el detalle", async () => {
    await ir("/mismo-producto?p=7790000000001");
    expect(ubicacion).toBe("/mismo-producto?p=7790000000001");
    expect(contenedor.textContent).toContain("Cargando");
  });
});
