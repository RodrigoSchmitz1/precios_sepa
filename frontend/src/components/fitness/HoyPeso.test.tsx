// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerNutricionDelProducto, obtenerPlatos, obtenerTablaDeUsuarios } from "../../api/client";
import type { CortesRespuesta, FrescosRespuesta, NutricionProducto } from "../../types";
import { ContextoCuenta, CUENTA_APAGADA } from "../../contexto/cuenta";
import { borrarTodo, fechaLocal, guardarPerfil, leerMetas, leerPerfil, leerPesos } from "../../utils/comidasGuardadas";
import Hoy from "./Hoy";

/* Peso y objetivo desde Hoy (openspec objetivo-y-progreso). */

vi.mock("../../api/cuentas", () => ({ pedir: vi.fn() }));
vi.mock("../../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  obtenerPlatos: vi.fn(),
  obtenerPreciosDeReferencia: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerTablaDeUsuarios: vi.fn(),
  obtenerProducto: vi.fn(),
}));
vi.mock("../Escaner", () => ({ default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CORTES = {
  fecha: "2026-12-15",
  fuente: "USDA",
  licencia: "Dominio público",
  umbrales: { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 },
  tablas_compartidas: false,
  cortes: [],
} as unknown as CortesRespuesta;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  borrarTodo();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerCortes).mockResolvedValue(CORTES);
  vi.mocked(obtenerFrutasYVerduras).mockResolvedValue({ fuente: "USDA", licencia: "x", alimentos: [] } as unknown as FrescosRespuesta);
  vi.mocked(obtenerPlatos).mockResolvedValue([]);
  vi.mocked(buscarProductos).mockResolvedValue([]);
  vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ tabla: null } as NutricionProducto);
  vi.mocked(obtenerTablaDeUsuarios).mockResolvedValue({ tabla: null, fuente: null, personas: 0 });
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre)!;
const tocar = (el: HTMLElement) => act(async () => el.click());
const escribir = (nombre: string, valor: string) =>
  act(async () => {
    const el = contenedor.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${nombre}"]`)!;
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoCuenta.Provider value={CUENTA_APAGADA}>
          <Hoy />
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

describe("Hoy: peso y objetivo", () => {
  it("anota el peso de hoy, y un segundo peso lo reemplaza", async () => {
    await mostrar();
    expect(contenedor.querySelector('input[name="peso"]')).toBeNull();
    await tocar(boton("Anotar mi peso"));
    await escribir("peso", "80,2");
    await tocar(boton("Anotar peso"));
    expect(texto()).toContain("Hoy: 80,2 kg");
    await tocar(boton("Cambiar"));
    await escribir("peso", "79,9");
    await tocar(boton("Anotar peso"));
    expect(leerPesos()).toEqual({ [fechaLocal()]: 79.9 });
  });

  it("Sugerime metas abre el formulario y aceptar pone las metas en el día", async () => {
    await mostrar();
    await tocar(boton("Sugerime metas según mi objetivo"));
    await escribir("sexo", "hombre");
    await escribir("nacimiento", String(new Date().getFullYear() - 30));
    await escribir("altura", "180");
    await escribir("peso-perfil", "80");
    await escribir("actividad", "2");
    await escribir("objetivo", "bajar");
    await tocar(boton("Ver mis metas sugeridas"));
    await tocar(boton("Aceptar"));
    expect(leerMetas()).toMatchObject({ kcal: 2207, proteinas: 128 });
    expect(leerPerfil()).not.toBeNull();
    // Ya hay meta: la oferta de ponerla se va.
    expect(texto()).not.toContain("Poner una meta diaria");
    expect(texto()).toContain("Hoy: 80 kg");
  });

  it("Borrar todo borra también el peso y el perfil", async () => {
    guardarPerfil({ sexo: "hombre", nacimiento: 1996, altura: 180, actividad: 2, objetivo: "bajar" });
    await mostrar();
    await tocar(boton("Anotar mi peso"));
    await escribir("peso", "80");
    await tocar(boton("Anotar peso"));
    await tocar(boton("Borrar todo lo de Mis comidas"));
    expect(texto()).toContain("peso y objetivo");
    await tocar(boton("Sí, borrar todo"));
    expect(leerPesos()).toEqual({});
    expect(leerPerfil()).toBeNull();
    expect(texto()).not.toContain("Hoy: 80 kg");
  });
});
