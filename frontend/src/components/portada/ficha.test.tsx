// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerProducto } from "../../api/client";
import { ContextoZona, type EstadoZona } from "../../contexto/zona";
import type { PromoVidriera, Vidriera } from "../../types";
import BarraCelular from "../BarraCelular";
import ProveedorLista from "../ProveedorLista";
import PortadaCelular from "./PortadaCelular";

/* La ficha de la promo (openspec estilo-nuevo-e-inicio). */

vi.mock("../../api/client", () => ({
  obtenerProducto: vi.fn(),
  obtenerPromosDeProductos: vi.fn(),
  obtenerLugares: vi.fn(() => Promise.resolve([])),
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  obtenerEstadoGastos: vi.fn(() => Promise.resolve({ fotos: false })),
  enviarSenales: vi.fn(),
}));
vi.mock("../BloqueAvisos", () => ({ default: () => null }));
vi.mock("../AvisoCadenasDeOtroDia", () => ({ default: () => null }));
vi.mock("../../contexto/useCadenasTiendaOnline", () => ({ useCadenasTiendaOnline: () => new Set<string>() }));
vi.mock("../../api/puntos", () => ({ estadoDePuntos: vi.fn(() => Promise.resolve({ activo: false })), misPuntos: vi.fn() }));
vi.mock("../../utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false, COMUNIDAD_DEMO: false }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const promo = (cadena: string, id: string) =>
  ({ id_producto: id, descripcion: "Leche entera 1 l", marca: "", categoria: "Leche", cadena, precio_lista: 2500, precio_promo: 1970, descuento_pct: 21, nivel_evidencia: "leyenda", requiere_compra_multiple: false, vigente_hasta: null }) as unknown as PromoVidriera;
const vidriera = { cadenas: [{ cadena: "Market", cantidad: 1, promos: [promo("Market", "77")] }] } as unknown as Vidriera;
const precio = (cadena: string, precio_mediano: number, mas = {}) => ({ cadena, precio_mediano, precio_creible: true, ...mas });
const PRECIOS = { precios: [precio("Vea", 2300), precio("Market", 2500), precio("Coto", 2100), precio("Farmacity", 2000, { farmacia: true }), precio("Jumbo", 10, { precio_creible: false }), precio("Disco", 2600)] };

let contenedor: HTMLDivElement;
let raiz: Root;
const navegacion: { ir?: NavigateFunction } = {};

function Espia() {
  const navegar = useNavigate();
  useEffect(() => {
    navegacion.ir = navegar;
  });
  const { pathname, search } = useLocation();
  return <p data-testid="ruta">{pathname + search}</p>;
}

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(obtenerProducto).mockReset().mockResolvedValue(PRECIOS as never);
  await import("./FichaDePromo");
  contenedor = document.createElement("div");
  contenedor.id = "root";
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

const esperar = () => act(async () => new Promise((r) => setTimeout(r, 30)));

async function pintar(inicial = "/", zona: EstadoZona["zona"] = null, v: Vidriera | null = vidriera) {
  act(() =>
    raiz.render(
      <MemoryRouter initialEntries={[inicial]}>
        <ContextoZona.Provider value={{ zona, lista: true } as unknown as EstadoZona}>
          <ProveedorLista>
            <PortadaCelular vidriera={v} error={null} />
            <BarraCelular />
            <Espia />
          </ProveedorLista>
        </ContextoZona.Provider>
      </MemoryRouter>,
    ),
  );
  await esperar();
}

const ficha = () => document.querySelector<HTMLElement>('[role="dialog"]');
const ruta = () => contenedor.querySelector('[data-testid="ruta"]')!.textContent;
const tarjeta = () => contenedor.querySelector<HTMLAnchorElement>('a[href="/?ver=77"]')!;
const texto = () => (ficha()?.textContent ?? "").replace(/\s/g, " ");
const boton = (nombre: string) => [...ficha()!.querySelectorAll("button")].find((b) => b.textContent === nombre || b.getAttribute("aria-label") === nombre)!;

async function abrir() {
  await act(async () => tarjeta().click());
  await esperar();
}

describe("Ficha de la promo: abrir y cerrar", () => {
  it("tocar la promo la abre, con foco en la flecha y lo de atrás quieto", async () => {
    await pintar();
    await abrir();
    expect(ruta()).toBe("/?ver=77");
    expect(texto()).toContain("Leche entera 1 l");
    expect(texto()).toContain("$ 1.970$ 2.500");
    expect(texto()).toContain("Promo de Market");
    expect(ficha()!.querySelector('a[href="/mismo-producto?p=77"]')).not.toBeNull();
    expect(document.activeElement).toBe(boton("Volver a Inicio"));
    expect(contenedor.hasAttribute("inert")).toBe(true);
  });

  it.each([
    ["la flecha", () => boton("Volver a Inicio").click()],
    ["Escape", () => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))],
    ["atrás", () => void navegacion.ir!(-1)],
  ])("se cierra con %s y el foco vuelve a la tarjeta", async (_, cerrar) => {
    await pintar();
    await abrir();
    await act(async () => cerrar());
    await esperar();
    expect(ruta()).toBe("/");
    expect(ficha()).toBeNull();
    expect(document.activeElement).toBe(tarjeta());
    expect(contenedor.hasAttribute("inert")).toBe(false);
  });

  it("un link directo la abre y la flecha lleva a Inicio", async () => {
    await pintar("/?ver=77");
    expect(ficha()).not.toBeNull();
    await act(async () => boton("Volver a Inicio").click());
    await esperar();
    expect(ruta()).toBe("/");
    expect(ficha()).toBeNull();
  });

  it("un link directo a una promo que ya no está va al producto", async () => {
    await pintar("/?ver=999");
    expect(ruta()).toBe("/mismo-producto?p=999");
  });

  it("mientras cargan las promos, el link directo espera", async () => {
    await pintar("/?ver=77", null, null);
    expect(ruta()).toBe("/?ver=77");
    expect(ficha()).toBeNull();
  });
});

describe("Ficha de la promo: en otros súper", () => {
  it("las otras cadenas de menor a mayor, sin farmacias ni precios dudosos, con la aclaración", async () => {
    await pintar("/?ver=77");
    expect([...ficha()!.querySelectorAll("section li")].map((li) => li.textContent?.replace(/\s/g, " "))).toEqual(["Coto$ 2.100", "Vea$ 2.300", "Disco$ 2.600"]);
    expect(texto()).toContain("Precio de lista, sin promos: por cadena para todo el país");
  });

  it("con zona, solo las cadenas de la zona", async () => {
    await pintar("/?ver=77", { nombre: "Colegiales", latitud: 0, longitud: 0, cadenas: ["Coto"] } as unknown as EstadoZona["zona"]);
    expect([...ficha()!.querySelectorAll("section li")]).toHaveLength(1);
    expect(texto()).toContain("Coto");
  });

  it("cargando lo dice, y la promo ya se ve", async () => {
    vi.mocked(obtenerProducto).mockReturnValue(new Promise(() => {}));
    await pintar("/?ver=77");
    expect(texto()).toContain("Buscando en otros súper…");
    expect(texto()).toContain("$ 1.970");
  });

  it.each([
    ["con error", () => Promise.reject(new Error("sin red"))],
    ["sin otras cadenas", () => Promise.resolve({ precios: [precio("Market", 2500)] } as never)],
  ])("%s no muestra la comparación ni un error", async (_, respuesta) => {
    vi.mocked(obtenerProducto).mockImplementation(respuesta);
    await pintar("/?ver=77");
    expect(texto()).not.toContain("En otros súper");
    expect(texto()).not.toContain("sin red");
    expect(boton("Agregar a mi compra")).toBeTruthy();
  });
});

describe("Ficha de la promo: agregar", () => {
  it("dice En tu compra y el contador de la barra sube", async () => {
    await pintar("/?ver=77");
    const miCompra = () => contenedor.querySelector('nav a[href="/lista"]')!.textContent;
    expect(miCompra()).toBe("Mi compra, sin productos");
    await act(async () => boton("Agregar a mi compra").click());
    expect(boton("En tu compra")).toBeTruthy();
    expect(miCompra()).toBe("Mi compra, 1 producto");
    await act(async () => boton("En tu compra").click());
    expect(miCompra()).toBe("Mi compra, 1 producto");
  });
});
