// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import CaminatasYCorridas from "./CaminatasYCorridas";
import { anotarPeso, guardarMetas, leerDias, leerMetas } from "../../utils/comidasGuardadas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre)!;
const tocar = (el: HTMLElement) => act(async () => el.click());
const escribir = (nombre: string, valor: string) =>
  act(async () => {
    const el = contenedor.querySelector<HTMLInputElement>(`[name="${nombre}"]`)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

async function correr(minutos: string) {
  await act(async () => raiz.render(<CaminatasYCorridas fecha="2026-12-22" />));
  await tocar(boton("Anotar caminata o corrida"));
  await tocar(boton("Corrí"));
  await escribir("minutos", minutos);
  await tocar(boton("Anotar"));
}

describe("Caminatas y corridas en Hoy", () => {
  it("anota una corrida con su estimación sin tocar la meta ni las comidas", async () => {
    anotarPeso("2026-12-22", 80);
    guardarMetas({ kcal: 2200 });
    await correr("30");
    expect(texto()).toContain("Corriste 30 min a 6:00 por km");
    expect(texto()).toContain("5 km · unas 400 kcal (estimación)");
    expect(contenedor.querySelector("[role=status]")?.textContent).toMatch(/^¡/);
    expect(leerMetas()).toEqual({ kcal: 2200 });
    expect(leerDias()).toEqual({});
    expect(texto()).not.toMatch(/quedan|sobran|faltan/i);
  });

  it("sin peso muestra tiempo y distancia", async () => {
    await correr("30");
    expect(texto()).toContain("5 km");
    expect(texto()).not.toContain("kcal");
    expect(texto()).toContain("Anotá tu peso para ver las calorías.");
  });
});
