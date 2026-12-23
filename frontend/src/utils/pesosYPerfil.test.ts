// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usarSesion, type Sesion } from "./sesion";
import { aplicarResumen } from "./sincronizar";
import { anotarActividad, anotarPeso, borrarTodo, leerActividades, guardarPerfil, guardarPesos, leerPerfil, leerPesos } from "./comidasGuardadas";
import { leerPendientesComidas } from "./comidasPendientes";
import { olvidarSubidos, sincronizarComidas } from "./sincronizarComidas";
import type { Perfil } from "./objetivo";
import type { ResumenCuenta } from "../api/cuentas";

/* Peso y perfil (openspec objetivo-y-progreso): en el telefono, y con sesion en el espacio personal. */

type Reg = { id: string; tipo: string; datos: unknown; borrado: boolean; version: number };

function servidorFalso() {
  const registros = new Map<string, Reg>();
  let version = 0;
  const responder = (cuerpo: unknown) => ({ ok: true, status: 200, json: async () => cuerpo }) as Response;
  const quiere = vi.fn(async (url: string, init?: RequestInit) => {
    const ruta = url.replace(/^.*\/api/, "");
    const cuerpo = JSON.parse(String(init?.body ?? "{}"));
    if (ruta === "/espacio/subir") {
      for (const r of cuerpo.registros) {
        version += 1;
        registros.set(r.id, { id: r.id, tipo: r.tipo, datos: r.borrado ? null : r.datos, borrado: !!r.borrado, version });
      }
      return responder({ version, aceptados: cuerpo.registros.length });
    }
    const filas = [...registros.values()].filter((r) => r.version > cuerpo.desde).sort((a, b) => a.version - b.version);
    return responder({ espacio: { id: cuerpo.espacio, tipo: "personal", miembros: [], ex: [], version }, registros: filas, hay_mas: false, completo: false });
  });
  return { quiere, vivos: () => [...registros.values()].filter((r) => !r.borrado) };
}

const sesion: Sesion = { iniciar: async () => null, cerrar: async () => undefined, token: async () => "prueba:ro:x", alCambiar: () => () => undefined };
const resumen: ResumenCuenta = {
  uid: "ro",
  nombre: "ro",
  nueva: false,
  espacio_personal: "p_ro",
  espacio: "p_ro",
  hogar: null,
  estudios: { acepta: false, version: null, fecha: null, vigente: false },
  version_texto_estudios: "2026-12-04",
};
const PERFIL: Perfil = { sexo: "hombre", nacimiento: 1996, altura: 180, actividad: 2, objetivo: "bajar", peso_meta: 75 };

let srv: ReturnType<typeof servidorFalso>;
beforeEach(() => {
  localStorage.clear();
  olvidarSubidos();
  srv = servidorFalso();
  vi.stubGlobal("fetch", srv.quiere);
  usarSesion(sesion);
});
afterEach(() => {
  vi.unstubAllGlobals();
  usarSesion(null);
});

describe("pesos y perfil en el teléfono", () => {
  it("un segundo peso del mismo día reemplaza al primero", () => {
    anotarPeso("2026-12-15", 80);
    anotarPeso("2026-12-15", 79.6);
    anotarPeso("2026-12-14", 80.2);
    expect(leerPesos()).toEqual({ "2026-12-15": 79.6, "2026-12-14": 80.2 });
  });

  it("ignora lo que no es un peso de 30 a 300 kg", () => {
    localStorage.setItem("changuito.fitness.pesos.v1", JSON.stringify({ "2026-12-15": 79, "2026-12-14": 5, "2026-12-13": "80", mal: 70 }));
    expect(leerPesos()).toEqual({ "2026-12-15": 79 });
  });

  it("el perfil se guarda y un perfil roto se ignora", () => {
    guardarPerfil(PERFIL);
    expect(leerPerfil()).toEqual(PERFIL);
    localStorage.setItem("changuito.fitness.perfil.v1", JSON.stringify({ sexo: "x" }));
    expect(leerPerfil()).toBeNull();
  });

  it("Borrar todo los borra", () => {
    guardarPesos({ "2026-12-15": 80 });
    guardarPerfil(PERFIL);
    borrarTodo();
    expect(leerPesos()).toEqual({});
    expect(leerPerfil()).toBeNull();
  });
});

describe("pesos y perfil en la cuenta", () => {
  it("sin sesión no marca nada para subir", () => {
    usarSesion(null);
    anotarPeso("2026-12-15", 80);
    guardarPerfil(PERFIL);
    expect(leerPendientesComidas()).toEqual([]);
  });

  it("sube un registro por mes y el perfil, y un teléfono nuevo los recibe", async () => {
    aplicarResumen(resumen);
    guardarPesos({ "2026-11-30": 80.4, "2026-12-14": 79.5, "2026-12-15": 79.8 });
    guardarPerfil(PERFIL);
    expect(leerPendientesComidas().map((p) => p.id).sort()).toEqual(["pe-2026-11", "pe-2026-12", "pf"]);
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(srv.vivos().map((r) => r.id).sort()).toEqual(["pe-2026-11", "pe-2026-12", "pf"]);
    expect(srv.vivos().find((r) => r.id === "pe-2026-12")?.datos).toEqual({ mes: "2026-12", dias: { "2026-12-14": 79.5, "2026-12-15": 79.8 } });

    const copia = srv.vivos();
    localStorage.clear();
    olvidarSubidos();
    aplicarResumen(resumen);
    expect(await sincronizarComidas()).toEqual({ estado: "ok" });
    expect(leerPesos()).toEqual({ "2026-11-30": 80.4, "2026-12-14": 79.5, "2026-12-15": 79.8 });
    expect(leerPerfil()).toEqual(PERFIL);
    expect(leerPendientesComidas()).toEqual([]);
    expect(srv.vivos()).toHaveLength(copia.length);
  });

  it("corregir un peso cambia solo el registro de su mes", async () => {
    aplicarResumen(resumen);
    guardarPesos({ "2026-11-30": 80.4, "2026-12-15": 79.8 });
    await sincronizarComidas();
    anotarPeso("2026-12-15", 79.4);
    expect(leerPendientesComidas().map((p) => p.id)).toEqual(["pe-2026-12"]);
  });

  it("Borrar todo borra también de la cuenta", async () => {
    aplicarResumen(resumen);
    guardarPesos({ "2026-12-15": 79.8 });
    guardarPerfil(PERFIL);
    await sincronizarComidas();
    expect(srv.vivos()).toHaveLength(2);
    borrarTodo();
    await sincronizarComidas();
    expect(srv.vivos()).toHaveLength(0);
  });
});

describe("caminatas y corridas en la cuenta", () => {
  it("se suben por mes, otro teléfono las baja y al borrar quedan borradas", async () => {
    aplicarResumen(resumen);
    anotarActividad({ fecha: "2026-12-22", que: "correr", minutos: 30, ritmo: 360, kg: 80 });
    await sincronizarComidas();
    expect(srv.vivos().map((r) => r.id)).toContain("ac-2026-12");

    localStorage.clear();
    olvidarSubidos();
    aplicarResumen(resumen);
    await sincronizarComidas();
    expect(leerActividades()).toHaveLength(1);

    borrarTodo();
    await sincronizarComidas();
    expect(srv.vivos().map((r) => r.id)).not.toContain("ac-2026-12");
  });
});
