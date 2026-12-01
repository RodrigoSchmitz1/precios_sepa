import { afterEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosDeProductos } from "./client";

/* La lista y la zona no viajan en la URL (openspec arreglos-del-consejo). */

afterEach(() => vi.unstubAllGlobals());

describe("obtenerPromosDeProductos", () => {
  it("pide con POST y manda los productos y la zona en el cuerpo", async () => {
    const fetchFalso = vi.fn(async () => new Response(JSON.stringify({ promos: { "1": [] }, radio_km: 3 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchFalso);
    const promos = await obtenerPromosDeProductos(["1", "2"], { latitud: -34.58, longitud: -58.42 });
    expect(promos).toEqual({ "1": [] });
    const [url, opciones] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/promos\/productos$/);
    expect(url).not.toContain("?");
    expect(opciones.method).toBe("POST");
    expect(JSON.parse(String(opciones.body))).toEqual({ ids: ["1", "2"], latitud: -34.58, longitud: -58.42 });
  });
});
