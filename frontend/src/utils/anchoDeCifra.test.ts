import { describe, expect, it } from "vitest";
import { anchoDeCifra } from "./anchoDeCifra";
import { formatearPesos } from "./formato";

/** Los anchos medidos en el navegador, en em. */
const MEDIDO: Record<string, number> = { $: 0.443, ".": 0.222, ",": 0.238, "\u00a0": 0.126, " ": 0.126 };
const medido = (texto: string) => [...texto].reduce((s, c) => s + (MEDIDO[c] ?? 0.46), 0);

describe("la cifra entra en un renglón", () => {
  // 360 px de teléfono menos 20 px de cada lado.
  it.each([0, 999, 1000, 20000, 184250, 1184250, 12345678, 99999999])("$ %i entra en 320 px", (n) => {
    const texto = formatearPesos(n);
    const cuerpo = Math.min(104, 320 / anchoDeCifra(texto));
    expect(medido(texto) * cuerpo).toBeLessThanOrEqual(320);
    expect(cuerpo).toBeGreaterThanOrEqual(56);
  });
});
