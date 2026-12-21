// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { descartarMes, descartarTicket, mesesDescartados, ticketDescartado } from "./ofertasDescartadas";

describe("ofertas descartadas", () => {
  beforeEach(() => window.localStorage.clear());

  it("recuerda un mes y un ticket", () => {
    descartarMes("2026-11");
    descartarTicket("t1");
    expect(mesesDescartados()).toEqual(["2026-11"]);
    expect(ticketDescartado("t1")).toBe(true);
    expect(ticketDescartado("t2")).toBe(false);
  });

  it("guarda solo los ultimos 12", () => {
    for (let i = 0; i < 15; i++) descartarTicket(`t${i}`);
    expect(ticketDescartado("t0")).toBe(false);
    expect(ticketDescartado("t14")).toBe(true);
  });

  it("no rompe si el almacenamiento falla", () => {
    const espia = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(() => descartarMes("2026-11")).not.toThrow();
    espia.mockRestore();
  });
});
