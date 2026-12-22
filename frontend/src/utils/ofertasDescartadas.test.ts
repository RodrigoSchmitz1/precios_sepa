// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { descartarMes, mesesDescartados } from "./ofertasDescartadas";

describe("ofertas descartadas", () => {
  beforeEach(() => window.localStorage.clear());

  it("recuerda un mes", () => {
    descartarMes("2026-11");
    expect(mesesDescartados()).toEqual(["2026-11"]);
  });

  it("guarda solo los ultimos 12", () => {
    for (let i = 1; i <= 15; i++) descartarMes(`mes-${i}`);
    expect(mesesDescartados()).toHaveLength(12);
    expect(mesesDescartados()).not.toContain("mes-3");
    expect(mesesDescartados()).toContain("mes-15");
  });

  it("no rompe si el almacenamiento falla", () => {
    const espia = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(() => descartarMes("2026-11")).not.toThrow();
    espia.mockRestore();
  });
});
