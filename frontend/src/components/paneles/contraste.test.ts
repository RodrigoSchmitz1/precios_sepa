/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONDOS_DE_TARJETA } from "../tarjeta/colores";

/* Contraste AA del texto sobre panel-oscuro (tarea 1.3), con los colores de index.css. */

const css = readFileSync("src/index.css", "utf8");

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const token = (nombre: string): RGB => {
  const m = css.match(new RegExp(`--color-${nombre}: (#[0-9a-f]{6});`));
  if (!m) throw new Error(`falta --color-${nombre}`);
  return hex(m[1]);
};
const mezclar = (encima: RGB, fondo: RGB, alfa: number) => encima.map((c, i) => c * alfa + fondo[i] * (1 - alfa)) as RGB;
const luminancia = (c: RGB) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: RGB, b: RGB) => {
  const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (alto + 0.05) / (bajo + 0.05);
};

// El fondo mas claro posible: el centro del brillo y, encima, la baldosa de un indicador (blanco al 8 %).
const brillo = mezclar([91, 61, 245], token("panel"), 0.45);
const baldosa = mezclar([255, 255, 255], brillo, 0.08);

describe("tarjetas dibujadas", () => {
  it.each(FONDOS_DE_TARJETA)("el blanco al 85 %% sobre %s llega a AA", (de, a) => {
    for (const fondo of [hex(de), hex(a)]) expect(contraste(mezclar([255, 255, 255], fondo, 0.85), fondo)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("panel-oscuro", () => {
  it.each([
    ["blanco", [255, 255, 255] as RGB],
    ["panel-suave", token("panel-suave")],
    ["sobre-oscuro-barato", token("sobre-oscuro-barato")],
    ["sobre-oscuro-caro", token("sobre-oscuro-caro")],
    ["sobre-oscuro-aviso", token("sobre-oscuro-aviso")],
  ])("%s llega a AA (4,5:1) en la parte más clara del panel", (_, color) => {
    expect(contraste(color, brillo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(color, baldosa)).toBeGreaterThanOrEqual(4.5);
  });
});
