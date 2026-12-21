import { describe, expect, it } from "vitest";
import { fundadoresAbiertos } from "./tuMes";

describe("fundadoresAbiertos", () => {
  it("sin fecha de cierre siempre esta abierto", () => {
    expect(fundadoresAbiertos("2030-01-01", null)).toBe(true);
  });
  it("el dia del cierre ya esta cerrado, igual que en la API (es_fundador_a_la_fecha)", () => {
    expect(fundadoresAbiertos("2026-12-20", "2026-12-21")).toBe(true);
    expect(fundadoresAbiertos("2026-12-21", "2026-12-21")).toBe(false);
    expect(fundadoresAbiertos("2026-12-22", "2026-12-21")).toBe(false);
  });
});
