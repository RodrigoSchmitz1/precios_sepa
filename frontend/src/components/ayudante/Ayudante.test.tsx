// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos, obtenerPreciosDeReferencia } from "../../api/client";
import type { CortesRespuesta, FrescosRespuesta } from "../../types";
import { leerAyudante } from "../../utils/ayudante/almacen";
import { BASES, comida } from "../../utils/ayudante/pruebas";
import { borrarTodo, guardarDias, guardarMetas, leerDias } from "../../utils/comidasGuardadas";
import AyudanteDeFitness from "./AyudanteDeFitness";
import FocoDeLaSemana from "./FocoDeLaSemana";
import GloboDeHoy from "./GloboDeHoy";

/* El ayudante en pantalla (openspec ayudante-fitness): elegir mascota, silenciar, foco y "¿Qué ceno?". */

vi.mock("../../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  obtenerPlatos: vi.fn(),
  obtenerPreciosDeReferencia: vi.fn(),
}));

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 16, 19, 0)); // miercoles 16-12, 19 h
  window.localStorage.clear();
  borrarTodo();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerCortes).mockResolvedValue({ cortes: BASES.cortes, umbrales: {} } as unknown as CortesRespuesta);
  vi.mocked(obtenerFrutasYVerduras).mockResolvedValue({ alimentos: BASES.frescos.filter((f) => f.grupo !== "Platos") } as unknown as FrescosRespuesta);
  vi.mocked(obtenerPlatos).mockResolvedValue(BASES.frescos.filter((f) => f.grupo === "Platos"));
  vi.mocked(obtenerPreciosDeReferencia).mockResolvedValue(null);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
});

const texto = () => (contenedor.textContent ?? "").normalize("NFKC");
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre || b.getAttribute("aria-label") === nombre)!;
const tocar = (el: HTMLElement) => act(async () => el.click());
const escribir = (el: HTMLInputElement, valor: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

async function montar(hijo: React.ReactNode) {
  await act(async () => {
    raiz.render(<MemoryRouter>{hijo}</MemoryRouter>);
  });
  await act(async () => {});
}

describe("elegir el ayudante", () => {
  it("la primera vez ofrece elegir; pregunta cómo decirle al usuario y lo usa en los consejos", async () => {
    await montar(<AyudanteDeFitness />);
    expect(texto()).toContain("Elegí tu ayudante");
    await tocar(contenedor.querySelector<HTMLElement>('[role="radio"]:nth-child(2)')!);
    const apodo = contenedor.querySelector<HTMLInputElement>('input[placeholder="Tu apodo"]')!;
    await escribir(apodo, "Rodri");
    await tocar(boton("Listo"));
    expect(leerAyudante()).toMatchObject({ mascota: "coneja", apodo: "Rodri" });
    expect(boton("Preguntale a tu ayudante")).toBeDefined();
    const dibujo = contenedor.querySelector('[data-mascota="coneja"]');
    expect(dibujo?.getAttribute("aria-label")).toMatch(/sonriendo/);
    expect(dibujo?.querySelector("img")?.getAttribute("src")).toMatch(/ayudante\/coneja-contenta\.webp$/);
  });

  it("sin mascota los consejos se ven igual, sin dibujo", async () => {
    guardarDias({ "2026-12-16": [comida("almuerzo", 40, 600)] });
    window.localStorage.setItem("changuito.ayudante.v1", JSON.stringify({ mascota: "ninguna" }));
    await montar(<GloboDeHoy dias={{ "2026-12-16": [comida("almuerzo", 40, 600)] }} metas={{}} onPreguntar={() => {}} />);
    expect(contenedor.querySelector('section[aria-label="Consejo del ayudante"]')).not.toBeNull();
    expect(contenedor.querySelector("svg")).toBeNull();
  });
});

describe("consejos", () => {
  const dias = { "2026-12-16": [comida("almuerzo", 40, 600)] };
  const globo = () => <GloboDeHoy dias={dias} metas={{}} onPreguntar={() => {}} />;

  it("No me interesa silencia el consejo y aparece el siguiente", async () => {
    window.localStorage.setItem("changuito.ayudante.v1", JSON.stringify({ mascota: "gorila" }));
    await montar(globo());
    expect(texto()).toContain("verduras");
    await tocar(boton("No me interesa"));
    expect(leerAyudante().silenciados).toEqual(["verduras"]);
    expect(texto()).not.toContain("verduras");
  });
});

describe("foco de la semana", () => {
  it("propone el habito, lo acepta y Progreso cuenta los dias", async () => {
    const pasada = Object.fromEntries(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"].map((f) => [f, [comida("desayuno", 8, 300), comida("almuerzo", 35, 600)]]));
    guardarDias({ ...pasada, "2026-12-14": [comida("desayuno", 26, 400)], "2026-12-15": [comida("desayuno", 5, 300)] });
    await montar(<FocoDeLaSemana />);
    expect(texto()).toContain("Esta semana: 25 g de proteína en el desayuno");
    expect(texto()).toContain("La semana pasada: 5 días anotados");
    await tocar(boton("Me sumo"));
    expect(leerAyudante().foco).toEqual({ semana: "2026-12-14", habito: "proteina-desayuno" });
    expect(texto()).toContain("Tu foco: 25 g de proteína en el desayuno");
    expect(contenedor.querySelector('[data-testid="cumplimiento"]')?.textContent).toBe("1 de 7 días");
  });

  it("se puede quedar sin foco", async () => {
    await montar(<FocoDeLaSemana />);
    await tocar(boton("Sin foco"));
    expect(leerAyudante().foco).toEqual({ semana: "2026-12-14", habito: null });
  });
});

describe("¿Qué ceno?", () => {
  it("ofrece cenas que entran y 'Anotar' las suma a la cena de hoy", async () => {
    guardarMetas({ kcal: 2000, proteinas: 140 });
    guardarDias({ "2026-12-16": [comida("almuerzo", 100, 1400)] });
    window.localStorage.setItem("changuito.ayudante.v1", JSON.stringify({ mascota: "coneja", apodo: "Rodri" }));
    await montar(<AyudanteDeFitness />);
    await tocar(boton("Preguntale a tu ayudante"));
    await tocar(boton("¿Qué ceno?"));
    expect(texto()).toContain("Ideas para la cena:");
    expect(texto()).not.toMatch(/te quedan/i);
    const anotar = [...contenedor.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith("Anotar "))!;
    expect(anotar).toBeDefined();
    await tocar(anotar);
    const cena = (leerDias()["2026-12-16"] ?? []).filter((a) => a.momento === "cena");
    expect(cena.length).toBeGreaterThan(0);
    expect(anotar.textContent).toBe("Anotada");
  });

  it("el texto libre se lleva a la pregunta mas parecida, y lo que no entiende ofrece los botones", async () => {
    window.localStorage.setItem("changuito.ayudante.v1", JSON.stringify({ mascota: "gorila" }));
    await montar(<AyudanteDeFitness />);
    await tocar(boton("Preguntale a tu ayudante"));
    const campo = contenedor.querySelector<HTMLInputElement>('input[aria-label="Escribí tu pregunta"]')!;
    await escribir(campo, "que como a la noche");
    await tocar(boton("Preguntar"));
    expect(texto()).toContain("Ideas para la cena");
    await escribir(campo, "<script>alert(1)</script>");
    await tocar(boton("Preguntar"));
    expect(texto()).toContain("No sé responder eso todavía");
    expect(contenedor.querySelector("script")).toBeNull();
  });
});
