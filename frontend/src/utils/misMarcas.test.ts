// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mandarPedido } from "../api/marcas";
import { MAXIMO_SEGUIDAS, alternarPedido, alternarSeguida, estaPedida, leerMarcas, marcarVistas } from "./misMarcas";
import { PAUSA_MS, programarPedidos } from "./pedidosDeMarca";

vi.mock("../api/marcas", () => ({ mandarPedido: vi.fn() }));
const mandar = vi.mocked(mandarPedido);
const marca = (id: string) => ({ id, nombre: id });
const pedidos = () => leerMarcas().pedidos;
const pasar = (veces = 1) => vi.advanceTimersByTimeAsync(PAUSA_MS * veces + 10);
function tocar(id: string) {
  const queda = alternarPedido(id);
  programarPedidos();
  return queda;
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  mandar.mockReset().mockResolvedValue("ok");
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("seguidas", () => {
  it("quedan para otra visita, se sacan y tienen tope", () => {
    expect(alternarSeguida(marca("skip"), "2026-12-24")).toBe("agregado");
    expect(leerMarcas().seguidas).toEqual([{ id: "skip", nombre: "skip", desde: "2026-12-24", silenciada: false }]);
    expect(alternarSeguida(marca("skip"), "2026-12-24")).toBe("sacado");
    for (let i = 0; i < MAXIMO_SEGUIDAS; i++) alternarSeguida(marca(`m${i}x`), "2026-12-24");
    expect(alternarSeguida(marca("otra"), "2026-12-24")).toBe("tope");
    expect(leerMarcas().seguidas).toHaveLength(MAXIMO_SEGUIDAS);
  });
  it("sin poder guardar lo dice", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(alternarSeguida(marca("skip"), "2026-12-24")).toBe("sin-guardar");
    expect(alternarPedido("skip")).toBeNull();
  });
  it("con datos rotos empieza de nuevo", () => {
    localStorage.setItem("changuito.marcas.v1", "{roto");
    expect(leerMarcas().seguidas).toEqual([]);
    localStorage.setItem("changuito.marcas.v1", '{"seguidas":[{"id":"../x"},null],"pedidos":7,"vistas":[1,"a"]}');
    expect(leerMarcas()).toEqual({ seguidas: [], pedidos: [], vistas: ["a"] });
  });
  it("las ofertas vistas no se repiten", () => {
    marcarVistas(["a", "b"]);
    marcarVistas(["b", "c"]);
    expect(leerMarcas().vistas).toEqual(["a", "b", "c"]);
  });
});

describe("la cola de pedidos", () => {
  it("pedir manda una vez, con un numero distinto por marca, de a una", async () => {
    tocar("playadito");
    tocar("skip");
    await pasar();
    expect(mandar).toHaveBeenCalledTimes(1);
    await pasar();
    expect(mandar).toHaveBeenCalledTimes(2);
    expect(mandar.mock.calls[0][1]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/);
    expect(mandar.mock.calls[0][1]).not.toBe(mandar.mock.calls[1][1]);
    await pasar(3);
    expect(mandar).toHaveBeenCalledTimes(2);
    expect(pedidos().every((p) => p.estado === "mandado")).toBe(true);
  });
  it("arrepentirse antes de mandar no manda nada", async () => {
    tocar("playadito");
    expect(tocar("playadito")).toBe(false);
    await pasar(3);
    expect(mandar).not.toHaveBeenCalled();
    expect(pedidos()).toEqual([]);
  });
  it("arrepentirse despues manda que lo saquen, con el mismo numero", async () => {
    tocar("playadito");
    await pasar();
    expect(tocar("playadito")).toBe(false);
    expect(estaPedida(leerMarcas(), "playadito")).toBe(false);
    await pasar();
    expect(mandar.mock.calls[1]).toEqual(["playadito", mandar.mock.calls[0][1], true]);
    expect(pedidos()).toEqual([]);
  });
  it("sin conexion (o con el tope lleno) queda marcada y se manda despues, una vez", async () => {
    mandar.mockResolvedValue("despues");
    tocar("playadito");
    await pasar(5);
    expect(mandar).toHaveBeenCalledTimes(1);
    expect(estaPedida(leerMarcas(), "playadito")).toBe(true);
    mandar.mockResolvedValue("ok");
    window.dispatchEvent(new Event("online"));
    await pasar(3);
    expect(mandar).toHaveBeenCalledTimes(2);
    expect(mandar.mock.calls[1][1]).toBe(mandar.mock.calls[0][1]);
  });
  it("si se intento mandar y se arrepiente, avisa por las dudas", async () => {
    mandar.mockResolvedValueOnce("despues");
    tocar("playadito");
    await pasar();
    tocar("playadito");
    await pasar();
    expect(mandar.mock.calls[1][2]).toBe(true);
  });
  it("una marca rechazada se olvida", async () => {
    mandar.mockResolvedValue("rechazado");
    tocar("nada");
    await pasar();
    expect(pedidos()).toEqual([]);
  });
});
