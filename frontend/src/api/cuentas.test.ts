// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cuentasActivas } from "./cuentas";

/* La prueba con uids permitidos (openspec gastos-compartidos, tarea 5.2). */
const responde = (cuerpo: object) => (async () => new Response(JSON.stringify(cuerpo), { status: 200 })) as typeof fetch;

afterEach(() => {
  window.localStorage.clear();
  window.location.hash = "";
});

describe("cuentasActivas", () => {
  it("abiertas: se ofrece a todos", async () => {
    expect((await cuentasActivas(responde({ activo: true, prueba: false }))).activo).toBe(true);
  });

  it("en la prueba no se ofrece a quien no pidió probarla", async () => {
    expect((await cuentasActivas(responde({ activo: false, prueba: true }))).activo).toBe(false);
  });

  it("en la prueba se ofrece con #probar-cuentas y queda recordado en el teléfono", async () => {
    window.location.hash = "#probar-cuentas";
    expect((await cuentasActivas(responde({ activo: false, prueba: true }))).activo).toBe(true);
    window.location.hash = "";
    expect((await cuentasActivas(responde({ activo: false, prueba: true }))).activo).toBe(true);
  });

  it("apagadas: ni con el pedido de prueba", async () => {
    window.location.hash = "#probar-cuentas";
    expect((await cuentasActivas(responde({ activo: false, prueba: false }))).activo).toBe(false);
  });

  it("sin red cuenta como apagado", async () => {
    const falla = (async () => {
      throw new TypeError("sin red");
    }) as typeof fetch;
    expect((await cuentasActivas(falla)).activo).toBe(false);
  });
});
