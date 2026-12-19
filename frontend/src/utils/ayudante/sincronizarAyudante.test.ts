// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { aplicarRegistrosComidas, registroDeComidas } from "../sincronizarComidas";
import { ESTADO_VACIO, guardarAyudante, leerAyudante } from "./almacen";

/* El ayudante viaja a la cuenta como un solo registro "ay" (openspec ayudante-fitness). */

const PENDIENTE = { id: "ay", tipo: "ayudante", borrado: false } as const;

beforeEach(() => window.localStorage.clear());

describe("ayudante en la cuenta", () => {
  it("se sube lo guardado, sin los campos vacios, y vacio se sube como borrado", () => {
    guardarAyudante({ ...ESTADO_VACIO, mascota: "coneja", apodo: "Pocha", silenciados: ["verduras"] });
    expect(registroDeComidas(PENDIENTE)).toEqual({ id: "ay", tipo: "ayudante", datos: { apodo: "Pocha", silenciados: ["verduras"], vistos: {}, mascota: "coneja" } });
    guardarAyudante(ESTADO_VACIO);
    expect(registroDeComidas(PENDIENTE)).toEqual({ id: "ay", tipo: "ayudante", borrado: true });
  });

  it("lo que llega de otro telefono se valida y se guarda", () => {
    aplicarRegistrosComidas([{ id: "ay", tipo: "ayudante", borrado: false, version: 1, datos: { mascota: "gorila", apodo: "<b>Rey</b>", silenciados: ["a", 7], foco: { semana: "2026-12-14", habito: "verduras" } } }]);
    expect(leerAyudante()).toMatchObject({ mascota: "gorila", apodo: "bRey/b", silenciados: ["a"], foco: { semana: "2026-12-14", habito: "verduras" } });
    aplicarRegistrosComidas([{ id: "ay", tipo: "ayudante", borrado: true, version: 2, datos: null }]);
    expect(leerAyudante()).toEqual(ESTADO_VACIO);
  });
});
