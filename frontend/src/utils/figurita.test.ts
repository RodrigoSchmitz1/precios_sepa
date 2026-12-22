import { describe, expect, it, vi } from "vitest";
import { pedirFigurita } from "./figurita";

describe("sin poder recortar (openspec inicio-con-promos-destacadas)", () => {
  it("un navegador sin OffscreenCanvas recibe la foto mediana entera", () => {
    const ver = vi.fn();
    pedirFigurita("7790000000001", ver);
    expect(ver).toHaveBeenCalledWith({ src: expect.stringContaining("/fotos/7790000000001?lado=480"), recortada: false });
  });
});
