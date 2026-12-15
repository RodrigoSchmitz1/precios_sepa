// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usarSesion, type Sesion } from "./sesion";
import { aplicarResumen, olvidarCuenta } from "./sincronizar";
import {
  borrarTodo,
  guardarComidasGuardadas,
  guardarDias,
  guardarMetas,
  guardarPorciones,
  guardarPropios,
  leerComidasGuardadas,
  leerDias,
  leerMetas,
  leerPorciones,
  leerPropios,
  type Anotacion,
} from "./comidasGuardadas";
import { leerPendientesComidas } from "./comidasPendientes";
import { olvidarSubidos, sincronizarComidas } from "./sincronizarComidas";
import type { ResumenCuenta } from "../api/cuentas";

/*
  Mis comidas en la cuenta (openspec comidas-en-la-cuenta): un servidor falso
  con lo justo de api/espacio.py (versiones, lapidas, comidas solo en espacios
  personales) y dos "telefonos" con su propio localStorage.
*/
type Reg = { id: string; tipo: string; datos: unknown; borrado: boolean; version: number };

function servidorFalso() {
  const espacios = new Map<string, { version: number; registros: Map<string, Reg> }>();
  const llamadas: { ruta: string; espacio: string; ids: string[] }[] = [];
  let invalido: string | null = null;
  const responder = (estado: number, cuerpo: unknown) => ({ ok: estado < 400, status: estado, json: async () => cuerpo }) as Response;
  const quiere = vi.fn(async (url: string, init?: RequestInit) => {
    const ruta = url.replace(/^.*\/api/, "");
    const cuerpo = JSON.parse(String(init?.body ?? "{}"));
    const uid = String((init?.headers as Record<string, string>).Authorization).split(":")[1];
    const id = cuerpo.espacio as string;
    if (id !== `p_${uid}` && !espacios.has(id)) return responder(404, { detail: { motivo: "no_existe", mensaje: "no existe" } });
    const esp = espacios.get(id) ?? espacios.set(id, { version: 0, registros: new Map() }).get(id)!;
    llamadas.push({ ruta, espacio: id, ids: (cuerpo.registros ?? []).map((r: { id: string }) => r.id) });
    if (ruta === "/espacio/subir") {
      for (const r of cuerpo.registros as { id: string; tipo: string; datos: unknown; borrado?: boolean }[]) {
        const esComida = ["comidas_dia", "comidas_metas", "producto_propio", "comida_guardada", "comidas_porciones"].includes(r.tipo);
        if ((esComida && !id.startsWith("p_")) || r.id === invalido) {
          return responder(422, { detail: { motivo: "dato_invalido", mensaje: "no", id: r.id } });
        }
      }
      for (const r of cuerpo.registros) {
        esp.version += 1;
        esp.registros.set(r.id, { id: r.id, tipo: r.tipo, datos: r.borrado ? null : r.datos, borrado: !!r.borrado, version: esp.version });
      }
      return responder(200, { version: esp.version, aceptados: cuerpo.registros.length });
    }
    const filas = [...esp.registros.values()].filter((r) => r.version > cuerpo.desde).sort((a, b) => a.version - b.version);
    return responder(200, {
      espacio: { id, tipo: id.startsWith("p_") ? "personal" : "hogar", miembros: [], ex: [], version: esp.version },
      registros: filas.slice(0, 200),
      hay_mas: filas.length > 200,
      completo: false,
    });
  });
  return {
    espacios,
    llamadas,
    quiere,
    vivos: (id: string) => [...(espacios.get(id)?.registros.values() ?? [])].filter((r) => !r.borrado),
    set invalido(v: string | null) {
      invalido = v;
    },
  };
}

const quien = { actual: "ro" };
const sesion: Sesion = { iniciar: async () => null, cerrar: async () => undefined, token: async () => `prueba:${quien.actual}:x`, alCambiar: () => () => undefined };

function telefonos() {
  const copias = new Map<string, Record<string, string>>();
  let actual = "";
  return (nombre: string) => {
    if (actual) {
      const copia: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) copia[localStorage.key(i)!] = localStorage.getItem(localStorage.key(i)!)!;
      copias.set(actual, copia);
    }
    localStorage.clear();
    for (const [k, v] of Object.entries(copias.get(nombre) ?? {})) localStorage.setItem(k, v);
    actual = nombre;
    olvidarSubidos();
  };
}

function resumen(uid: string, hogar: string | null = null): ResumenCuenta {
  return {
    uid,
    nombre: uid,
    nueva: false,
    espacio_personal: `p_${uid}`,
    espacio: hogar ?? `p_${uid}`,
    hogar: hogar ? { id: hogar, miembros: [{ uid, nombre: uid }] } : null,
    estudios: { acepta: false, version: null, fecha: null, vigente: false },
    version_texto_estudios: "2026-12-04",
  };
}

const POLLO = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };
const anotacion = (id: string, nombre = "Pollo", gramos = 200): Anotacion => ({ id, nombre, origen: "corte", gramos, por100: POLLO });
const fecha = (n: number) => new Date(Date.UTC(2026, 8, 1 + n)).toISOString().slice(0, 10);

let srv: ReturnType<typeof servidorFalso>;
beforeEach(() => {
  localStorage.clear();
  srv = servidorFalso();
  vi.stubGlobal("fetch", srv.quiere);
  quien.actual = "ro";
  usarSesion(sesion);
});
afterEach(() => {
  vi.unstubAllGlobals();
  usarSesion(null);
});

describe("Mis comidas en la cuenta", () => {
  it("sin sesión no marca nada para subir y no llama a la API", async () => {
    guardarDias({ [fecha(0)]: [anotacion("a")] });
    expect(leerPendientesComidas()).toEqual([]);
    expect(await sincronizarComidas()).toEqual({ estado: "sin_sesion" });
    expect(srv.llamadas).toEqual([]);
  });

  it("un teléfono nuevo recibe 90 días, metas, productos propios y comidas guardadas", async () => {
    const irA = telefonos();
    irA("viejo");
    aplicarResumen(resumen("ro"));
    const dias = Object.fromEntries(Array.from({ length: 90 }, (_, i) => [fecha(i), [anotacion(`a${i}`)]]));
    guardarDias(dias);
    guardarMetas({ kcal: 2000, proteinas: 120 });
    guardarPropios([{ id: "p1", nombre: "Mi barra", tabla: POLLO }]);
    guardarComidasGuardadas([{ id: "g1", nombre: "Almuerzo", partes: [anotacion("x")] }]);
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(leerPendientesComidas()).toEqual([]);
    expect(srv.vivos("p_ro")).toHaveLength(93);

    irA("nuevo");
    aplicarResumen(resumen("ro"));
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(leerDias()).toEqual(dias);
    expect(leerMetas()).toEqual({ kcal: 2000, proteinas: 120 });
    expect(leerPropios().map((p) => p.nombre)).toEqual(["Mi barra"]);
    expect(leerComidasGuardadas().map((c) => c.nombre)).toEqual(["Almuerzo"]);
    // Lo que se bajó no se vuelve a subir.
    expect(leerPendientesComidas()).toEqual([]);
    expect(srv.llamadas.filter((l) => l.ruta === "/espacio/subir")).toHaveLength(2);
  });

  it("un usuario en un hogar sube al espacio personal, nunca al del hogar", async () => {
    srv.espacios.set("hogar1", { version: 0, registros: new Map() });
    aplicarResumen(resumen("ro", "hogar1"));
    guardarDias({ [fecha(0)]: [anotacion("a")] });
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(srv.llamadas.every((l) => l.espacio === "p_ro")).toBe(true);
    expect(srv.vivos("p_ro").map((r) => r.id)).toEqual([`cd-${fecha(0)}`]);
    expect(srv.vivos("hogar1")).toEqual([]);
  });

  it("dos teléfonos que anotan el mismo día sin conexión no pierden anotaciones", async () => {
    const irA = telefonos();
    const dia = fecha(0);
    irA("A");
    aplicarResumen(resumen("ro"));
    guardarDias({ [dia]: [anotacion("a1")] });
    await sincronizarComidas();
    irA("B");
    aplicarResumen(resumen("ro"));
    await sincronizarComidas();
    expect(leerDias()[dia].map((a) => a.id)).toEqual(["a1"]);

    // Los dos anotan algo distinto sin conexión; A sube primero.
    irA("A");
    guardarDias({ [dia]: [...leerDias()[dia], anotacion("a2", "Arroz")] });
    await sincronizarComidas();
    irA("B");
    guardarDias({ [dia]: [...leerDias()[dia], anotacion("b2", "Fideos")] });
    await sincronizarComidas();
    expect(leerDias()[dia].map((a) => a.id).sort()).toEqual(["a1", "a2", "b2"]);
    expect(leerPendientesComidas()).toEqual([]);

    irA("A");
    await sincronizarComidas();
    expect(leerDias()[dia].map((a) => a.id).sort()).toEqual(["a1", "a2", "b2"]);
  });

  it("borrar una anotación mientras se sube no la resucita con el eco de la subida", async () => {
    aplicarResumen(resumen("ro"));
    const dia = fecha(0);
    guardarDias({ [dia]: [anotacion("a1"), anotacion("a2")] });
    await sincronizarComidas();
    guardarDias({ [dia]: [anotacion("a1")] });
    await sincronizarComidas();
    expect(leerDias()[dia].map((a) => a.id)).toEqual(["a1"]);
    expect((srv.vivos("p_ro")[0].datos as { anotaciones: unknown[] }).anotaciones).toHaveLength(1);
  });

  it("Borrar todo con sesión borra la cuenta, también lo que este teléfono no conocía, y otro teléfono queda vacío", async () => {
    const irA = telefonos();
    irA("A");
    aplicarResumen(resumen("ro"));
    guardarDias({ [fecha(0)]: [anotacion("a1")] });
    guardarMetas({ kcal: 2000 });
    await sincronizarComidas();
    irA("B");
    aplicarResumen(resumen("ro"));
    await sincronizarComidas();
    // A agrega un día que B todavía no bajó.
    irA("A");
    guardarDias({ ...leerDias(), [fecha(1)]: [anotacion("a2")] });
    await sincronizarComidas();

    irA("B");
    borrarTodo();
    expect(leerDias()).toEqual({});
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(srv.vivos("p_ro")).toEqual([]);
    expect(leerDias()).toEqual({});

    irA("A");
    await sincronizarComidas();
    expect(leerDias()).toEqual({});
    expect(leerMetas()).toEqual({});
  });

  it("un día que la API rechaza queda en el teléfono y no frena a los demás", async () => {
    aplicarResumen(resumen("ro"));
    guardarDias({ [fecha(0)]: [anotacion("a1")], [fecha(1)]: [anotacion("a2")], [fecha(2)]: [anotacion("a3")] });
    srv.invalido = `cd-${fecha(1)}`;
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(srv.vivos("p_ro").map((r) => r.id).sort()).toEqual([`cd-${fecha(0)}`, `cd-${fecha(2)}`]);
    expect(leerDias()[fecha(1)]).toHaveLength(1);
    expect(leerPendientesComidas()).toEqual([]);
  });

  it("cerrar la sesión deja las comidas en el teléfono y olvida lo pendiente", async () => {
    aplicarResumen(resumen("ro"));
    guardarDias({ [fecha(0)]: [anotacion("a1")] });
    expect(leerPendientesComidas()).toHaveLength(1);
    olvidarCuenta(true);
    expect(leerPendientesComidas()).toEqual([]);
    expect(leerDias()[fecha(0)]).toHaveLength(1);
  });

  it("tus porciones viajan con la cuenta y llegan a otro teléfono", async () => {
    const irA = telefonos();
    irA("viejo");
    aplicarResumen(resumen("ro"));
    guardarPorciones({ "plato:fideos-cocidos": [1.3, 1.25, 1.35] });
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(srv.vivos("p_ro").map((r) => r.id)).toEqual(["cp"]);
    irA("nuevo");
    aplicarResumen(resumen("ro"));
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(leerPorciones()).toEqual({ "plato:fideos-cocidos": [1.3, 1.25, 1.35] });
  });

  it("Borrar todo también borra tus porciones de la cuenta", async () => {
    aplicarResumen(resumen("ro"));
    guardarPorciones({ "plato:fideos-cocidos": [1.3, 1.25, 1.35] });
    await sincronizarComidas();
    borrarTodo();
    await sincronizarComidas();
    expect(srv.vivos("p_ro")).toEqual([]);
    expect(leerPorciones()).toEqual({});
  });
});
