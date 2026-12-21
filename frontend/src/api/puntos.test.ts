import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { estadoDePuntos, reiniciarEstadoDePuntos } from "./puntos";

describe("estadoDePuntos", () => {
  beforeEach(() => reiniciarEstadoDePuntos());
  afterEach(() => vi.unstubAllGlobals());

  it("un fallo de red no queda guardado como apagado para toda la sesion", async () => {
    const quiere = vi.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce({ ok: true, json: async () => ({ activo: true, nombre: { singular: "a", plural: "b" } }) });
    vi.stubGlobal("fetch", quiere);
    expect(await estadoDePuntos()).toEqual({ activo: false });
    expect((await estadoDePuntos()).activo).toBe(true);
    expect(quiere).toHaveBeenCalledTimes(2);
  });

  it("una respuesta buena se guarda: se pregunta una sola vez", async () => {
    const quiere = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ activo: false }) });
    vi.stubGlobal("fetch", quiere);
    await estadoDePuntos();
    await estadoDePuntos();
    expect(quiere).toHaveBeenCalledTimes(1);
  });
});
