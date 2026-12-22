// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerEstadoGastos, obtenerEstadoSenales } from "../api/client";
import { reiniciarFotosParaTests } from "../contexto/useFotosActivas";
import { reiniciarSenalesParaTests } from "../utils/senales";
import ProveedorLista from "./ProveedorLista";
import BarraCelular from "./BarraCelular";
import BotonMas from "./MenuMas";
import { CLAVE_LISTA } from "../utils/lista";
import { barraCelular, menuMas } from "../utils/secciones";

/* La barra del celular y el menu Mas (openspec app-para-el-usuario). */

vi.mock("../api/client", () => ({
  obtenerEstadoSenales: vi.fn(() => Promise.resolve({ activas: false })),
  obtenerEstadoGastos: vi.fn(() => Promise.resolve({ fotos: false })),
  enviarSenales: vi.fn(),
}));

// Como en produccion: sin Comunidad, Mi compra va en la barra. Con Comunidad se prueba con las funciones.
vi.mock("../utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

function Ruta() {
  return <p data-testid="ruta">{useLocation().pathname}</p>;
}

beforeEach(() => {
  window.localStorage.clear();
  reiniciarSenalesParaTests();
  reiniciarFotosParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

function mostrar(ruta: string) {
  act(() => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ProveedorLista>
          <BotonMas />
          <BarraCelular />
          <Routes>
            <Route path="*" element={<Ruta />} />
          </Routes>
        </ProveedorLista>
      </MemoryRouter>
    );
  });
}

const etiquetas = () =>
  [...contenedor.querySelectorAll('nav[aria-label="Secciones"] li')].map((li) => li.textContent?.replace(/\d+/g, "").trim());

describe("BarraCelular", () => {
  it("sin lectura de fotos son cuatro lugares, sin botón del medio", async () => {
    mostrar("/");
    await act(async () => {});
    expect(etiquetas()).toEqual(["Inicio", "Gastos", "Fitness", "Mi compra"]);
  });

  it("con la lectura de fotos prendida son cinco, y el del medio es Escanear", async () => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValueOnce({ fotos: true });
    mostrar("/");
    await act(async () => {});
    expect(etiquetas()).toEqual(["Inicio", "Gastos", "Escanear", "Fitness", "Mi compra"]);
    const boton = [...contenedor.querySelectorAll<HTMLAnchorElement>("nav a")].find((a) => a.textContent?.includes("Escanear"))!;
    expect(boton.getAttribute("href")).toBe("/gastos?cargar=1");
  });

  it("Más no está en la barra: está arriba, fuera de la barra", () => {
    mostrar("/");
    expect(contenedor.querySelector('nav[aria-label="Secciones"] [aria-controls="hoja-mas"]')).toBeNull();
    expect(contenedor.querySelector('[aria-controls="hoja-mas"]')).not.toBeNull();
  });

  it("Mi compra sigue mostrando cuántos productos tiene", () => {
    window.localStorage.setItem(CLAVE_LISTA, JSON.stringify([
      { id_producto: "1", nombre: "a", cantidad: 1 },
      { id_producto: "2", nombre: "b", cantidad: 1 },
    ]));
    mostrar("/");
    const miLista = [...contenedor.querySelectorAll("nav a")].find((a) => a.textContent?.includes("Mi compra"));
    expect(miLista?.textContent).toContain("2");
  });

  it("Más abre la hoja y Más barato navega y deja Más marcado", () => {
    mostrar("/");
    const mas = contenedor.querySelector<HTMLButtonElement>("button[aria-controls='hoja-mas']")!;
    act(() => mas.click());
    expect(mas.getAttribute("aria-expanded")).toBe("true");
    const barato = [...contenedor.querySelectorAll<HTMLAnchorElement>("#hoja-mas a")].find((a) => a.textContent?.includes("Más barato"))!;
    act(() => barato.click());
    expect(contenedor.querySelector("[data-testid=ruta]")?.textContent).toBe("/quien-gana");
    expect(contenedor.querySelector("#hoja-mas")).toBeNull();
    expect(mas.getAttribute("aria-current")).toBe("page");
  });

  it("en /tarjeta queda marcado Gastos y no Más", () => {
    mostrar("/tarjeta");
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBeNull();
    expect(contenedor.querySelector('nav[aria-label="Secciones"] a[href="/gastos"]')!.className).toContain("text-marca");
  });

  it.each(["/mismo-producto"])("en %s queda marcado Más, y la sección no está en la barra", (ruta) => {
    mostrar(ruta);
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBe("page");
    expect([...contenedor.querySelectorAll('nav[aria-label="Secciones"] a')].some((a) => a.getAttribute("href") === ruta)).toBe(false);
  });

  it("la hoja tiene las secciones en orden", () => {
    mostrar("/gastos");
    act(() => contenedor.querySelector<HTMLButtonElement>("button[aria-controls='hoja-mas']")!.click());
    const items = [...contenedor.querySelectorAll("#hoja-mas a")].map((a) => a.getAttribute("href"));
    expect(items).toEqual(["/mes", "/tarjeta", "/mismo-producto", "/quien-gana", "/inflacion", "/como-se-calcula", "/privacidad"]);
  });

  it.each([["/gastos", "Gastos"], ["/fitness", "Fitness"], ["/ofertas", "Inicio"]])("en %s marca %s y no Más", (ruta, nombre) => {
    mostrar(ruta);
    const link = [...contenedor.querySelectorAll("nav a")].find((a) => a.textContent === nombre)!;
    expect(link.className).toContain("text-marca");
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBeNull();
  });

  it("con Comunidad visible, Comunidad ocupa el lugar de Mi compra, que pasa a Más", () => {
    expect(barraCelular(true).map((x) => x.corto)).toEqual(["Inicio", "Gastos", "Fitness", "Comunidad"]);
    expect(menuMas(true).map((x) => x.ruta)).toEqual(["/mes", "/tarjeta", "/mismo-producto", "/lista", "/quien-gana", "/inflacion", "/como-se-calcula", "/privacidad"]);
  });
});

describe("datos anónimos en el menú Más (senales-anonimas)", () => {
  it("con el servicio apagado no aparece el interruptor", async () => {
    mostrar("/");
    await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-controls="hoja-mas"]')!.click());
    expect(contenedor.querySelector('[role="switch"]')).toBeNull();
  });

  it("con el servicio activo se apaga en un toque", async () => {
    vi.mocked(obtenerEstadoSenales).mockResolvedValue({ activas: true });
    mostrar("/");
    await act(async () => contenedor.querySelector<HTMLButtonElement>('[aria-controls="hoja-mas"]')!.click());
    const interruptor = contenedor.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    await act(async () => interruptor.click());
    expect(interruptor.getAttribute("aria-checked")).toBe("false");
    expect(JSON.parse(window.localStorage.getItem("changuito.senales.v1")!).apagadas).toBe(true);
  });
});
