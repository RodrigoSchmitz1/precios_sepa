/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TONOS } from "../../utils/laminas";
import { COLORES_DE_TARJETA } from "../tarjeta/colores";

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
  it.each(COLORES_DE_TARJETA)("el blanco sobre la tarjeta %s llega a AA", (color) => {
    expect(contraste([255, 255, 255], hex(color))).toBeGreaterThanOrEqual(4.5);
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

describe("colores del estilo nuevo (estilo-nuevo-e-inicio)", () => {
  // El valor del modo oscuro es la segunda definicion; si no hay, vale la primera.
  const enModo = (nombre: string, oscuro: boolean): RGB => {
    const todos = [...css.matchAll(new RegExp(`--color-${nombre}: (#[0-9a-f]{6});`, "g"))].map((m) => m[1]);
    if (todos.length === 0) throw new Error(`falta --color-${nombre}`);
    return hex(todos[oscuro ? todos.length - 1 : 0]);
  };

  it.each([false, true])("lima y sobre-lima llegan a AA (oscuro: %s)", (oscuro) => {
    const lima = enModo("lima", oscuro);
    expect(contraste(lima, enModo("campo", oscuro))).toBeGreaterThanOrEqual(4.5);
    expect(contraste(lima, enModo("panel", oscuro))).toBeGreaterThanOrEqual(4.5);
    expect(contraste(enModo("sobre-lima", oscuro), lima)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([false, true])("el blanco sobre la marca plena y el campo llega a AA (oscuro: %s)", (oscuro) => {
    for (const fondo of ["marca", "campo"]) expect(contraste([255, 255, 255], enModo(fondo, oscuro))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("láminas de Mis gastos (gastos-y-tarjetas-con-estilo-nuevo)", () => {
  it.each(TONOS)("el texto sobre %s llega a AA", (tono) => {
    expect(contraste(token(`sobre-lamina-${tono}`), token(`lamina-${tono}`))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("resultado del ticket (ticket-con-estilo-nuevo)", () => {
  it.each([
    ["blanco sobre la barra más cara", [255, 255, 255] as RGB, "barra-cara"],
    ["la letra del súper sobre la barra blanca", token("sobre-lima"), "boleta"],
    ["la letra sobre la barra más barata", token("sobre-lima"), "lima"],
    ["el texto gris sobre el papel", token("boleta-suave"), "boleta"],
    ["el tilde de reconocido sobre el papel", token("boleta-si"), "boleta"],
    ["la cifra lima sobre el fondo", token("lima"), "panel"],
  ])("%s llega a AA", (_, color, fondo) => {
    expect(contraste(color, token(fondo))).toBeGreaterThanOrEqual(4.5);
  });
});
