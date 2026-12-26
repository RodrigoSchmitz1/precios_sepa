// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerEstadoGastos, obtenerEstadoSenales } from "../api/client";
import { reiniciarFotosParaTests } from "../contexto/useFotosActivas";
import { reiniciarSenalesParaTests } from "../utils/senales";
import ProveedorLista from "./ProveedorLista";
import { ContextoAnotador } from "../contexto/anotador";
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
vi.mock("../utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false, COMUNIDAD_DEMO: false }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

function Ruta() {
  const l = useLocation();
  return <p data-testid="ruta">{l.pathname + l.search}</p>;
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

function mostrar(ruta: string, dictar = () => {}) {
  act(() => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <ProveedorLista>
          <ContextoAnotador.Provider value={{ dictar, anotar: () => Promise.resolve(true), anotando: false, avisar: () => {}, corregir: () => {} }}>
          <BotonMas />
          <BarraCelular />
          <Routes>
            <Route path="*" element={<Ruta />} />
          </Routes>
          </ContextoAnotador.Provider>
        </ProveedorLista>
      </MemoryRouter>
    );
  });
}

const etiquetas = () =>
  [...contenedor.querySelectorAll('nav[aria-label="Secciones"] li')].map((li) => li.textContent?.replace(/, .*| sin productos|\d+/g, "").trim());

describe("BarraCelular", () => {
  const central = () => contenedor.querySelectorAll<HTMLElement>('nav[aria-label="Secciones"] li')[2].firstElementChild as HTMLElement;

  it("sin lectura de fotos el último lugar es Tarjetas", async () => {
    mostrar("/");
    await act(async () => {});
    expect(etiquetas()).toEqual(["Inicio", "Gastos", "Mi compra", "Fitness", "Tarjetas"]);
  });

  it("con la lectura de fotos prendida el último es Escanear y el centro, Mi compra", async () => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValueOnce({ fotos: true });
    mostrar("/");
    await act(async () => {});
    expect(etiquetas()).toEqual(["Inicio", "Gastos", "Mi compra", "Fitness", "Escanear"]);
    const boton = [...contenedor.querySelectorAll<HTMLAnchorElement>("nav a")].find((a) => a.textContent === "Escanear")!;
    expect(boton.getAttribute("href")).toBe("/gastos?cargar=1");
    expect(central().getAttribute("href")).toBe("/lista");
  });

  it("en /tarjeta, con Tarjetas en la barra, se marca ese lugar y no Gastos", () => {
    mostrar("/tarjeta");
    expect(contenedor.querySelector('nav a[href="/tarjeta"]')!.className).toContain("text-marca");
    expect(contenedor.querySelector('nav a[href="/gastos"]')!.className).not.toContain("text-marca");
  });

  it("en Mi compra sin dictado el centro dice Anotar y abre el campo", async () => {
    window.localStorage.setItem(CLAVE_LISTA, JSON.stringify([{ id_producto: "1", nombre: "a", cantidad: 1 }]));
    mostrar("/lista");
    expect(central().textContent).toBe("Anotar");
    expect(central().getAttribute("aria-label")).toContain("Anotar");
    expect(central().getAttribute("aria-label")).toBe("Anotar lo que falta, 1 producto en tu lista");
    await act(async () => central().click());
    expect(contenedor.querySelector("[data-testid=ruta]")?.textContent).toBe("/lista?buscar=");
  });

  it("en Mi compra con dictado dice Dictar y empieza a escuchar", async () => {
    vi.stubGlobal("SpeechRecognition", class {});
    const dictar = vi.fn();
    mostrar("/lista", dictar);
    expect(central().textContent).toBe("Dictar");
    await act(async () => central().click());
    expect(dictar).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("mantener apretado dicta desde cualquier pantalla y no navega", () => {
    vi.useFakeTimers();
    vi.stubGlobal("SpeechRecognition", class {});
    const dictar = vi.fn();
    mostrar("/gastos", dictar);
    const boton = central();
    act(() => {
      boton.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      vi.advanceTimersByTime(500);
      boton.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      boton.click();
    });
    expect(dictar).toHaveBeenCalledOnce();
    expect(contenedor.querySelector("[data-testid=ruta]")?.textContent).toBe("/gastos");
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    act(() => void boton.dispatchEvent(menu));
    expect(menu.defaultPrevented).toBe(true);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("sin dictado, mantenerlo apretado abre Mi compra", () => {
    vi.useFakeTimers();
    mostrar("/gastos");
    act(() => {
      central().dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      vi.advanceTimersByTime(500);
    });
    expect(contenedor.querySelector("[data-testid=ruta]")?.textContent).toBe("/lista");
    vi.useRealTimers();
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
    expect(central().textContent).toContain("2");
    expect(central().textContent).toBe("Mi compra, 2 productos");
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

  it("con Escanear en la barra, /tarjeta marca Gastos y no Más", async () => {
    vi.mocked(obtenerEstadoGastos).mockResolvedValueOnce({ fotos: true });
    mostrar("/tarjeta");
    await act(async () => {});
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBeNull();
    expect(contenedor.querySelector('nav[aria-label="Secciones"] a[href="/gastos"]')!.className).toContain("text-marca");
  });

  it("con el detalle de un producto queda marcado Mi compra, no Más", () => {
    mostrar("/mismo-producto");
    expect(central().className).toContain("text-marca");
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBeNull();
  });

  it("la hoja tiene las secciones en orden", () => {
    mostrar("/gastos");
    act(() => contenedor.querySelector<HTMLButtonElement>("button[aria-controls='hoja-mas']")!.click());
    const items = [...contenedor.querySelectorAll("#hoja-mas a")].map((a) => a.getAttribute("href"));
    expect(items).toEqual(["/mes", "/tarjeta", "/quien-gana", "/inflacion", "/como-se-calcula", "/privacidad"]);
  });

  it.each([["/gastos", "Gastos"], ["/fitness", "Fitness"], ["/ofertas", "Inicio"]])("en %s marca %s y no Más", (ruta, nombre) => {
    mostrar(ruta);
    const link = [...contenedor.querySelectorAll("nav a")].find((a) => a.textContent === nombre)!;
    expect(link.className).toContain("text-marca");
    expect(contenedor.querySelector("button[aria-controls='hoja-mas']")?.getAttribute("aria-current")).toBeNull();
  });

  it("con Comunidad visible, Comunidad va al final y escanear queda en Gastos", () => {
    expect(barraCelular(true, true).map((x) => x.corto)).toEqual(["Inicio", "Gastos", "Mi compra", "Fitness", "Comunidad"]);
    expect(menuMas().map((x) => x.ruta)).toEqual(["/mes", "/tarjeta", "/quien-gana", "/inflacion", "/como-se-calcula", "/privacidad"]);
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
