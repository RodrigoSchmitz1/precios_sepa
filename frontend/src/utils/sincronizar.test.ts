// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Gasto } from "../types";
import { usarSesion, type Sesion } from "./sesion";
import { gastoAMano, guardarGastos, leerGastos } from "./gastos";
import { guardarFijos, idDelGastoFijo, leerFijos } from "./gastosFijos";
import {
  aplicarResumen,
  decidirSubida,
  entrarAlHogar,
  guardarPagos,
  leerCuenta,
  leerPendientes,
  leerPersonales,
  marcarPendientes,
  olvidarCuenta,
  pendientesDeGastos,
  sincronizar,
  TANDA,
} from "./sincronizar";
import type { ResumenCuenta } from "../api/cuentas";

/*
  Un servidor falso con lo justo de api/espacio.py: espacios con miembros y
  versiones, lapidas, 403 al que no es miembro y 404 al espacio borrado.
*/
type Reg = { id: string; tipo: string; datos: unknown; borrado: boolean; version: number; autor: string };
function servidorFalso() {
  const espacios = new Map<string, { tipo: "personal" | "hogar"; miembros: string[]; version: number; registros: Map<string, Reg> }>();
  const llamadas: { ruta: string; cuerpo: Record<string, unknown>; uid: string }[] = [];
  let sinRed = false;
  let tope = false;
  const crear = (id: string, tipo: "personal" | "hogar", miembros: string[]) =>
    espacios.set(id, { tipo, miembros, version: 0, registros: new Map() });
  const responder = (estado: number, cuerpo: unknown) =>
    ({ ok: estado < 400, status: estado, json: async () => cuerpo }) as Response;
  const quiere = vi.fn(async (url: string, init?: RequestInit) => {
    if (sinRed) throw new TypeError("Failed to fetch");
    const ruta = url.replace(/^.*\/api/, "");
    const uid = String((init?.headers as Record<string, string>).Authorization).split(":")[1];
    if (uid === "vencido") return responder(401, { detail: { motivo: "sin_sesion", mensaje: "Iniciá sesión de nuevo." } });
    const cuerpo = JSON.parse(String(init?.body ?? "{}"));
    llamadas.push({ ruta, cuerpo, uid });
    const esp = espacios.get(cuerpo.espacio);
    if (!esp) return responder(404, { detail: { motivo: "no_existe", mensaje: "El hogar se borró; tus gastos quedaron en tu cuenta." } });
    if (!esp.miembros.includes(uid)) return responder(403, { detail: { motivo: "no_miembro", mensaje: "Ya no estás en este hogar." } });
    if (ruta === "/espacio/subir") {
      if (tope) return responder(429, { detail: { motivo: "escrituras_por_dia", mensaje: "La sincronización se reanuda mañana." } });
      for (const r of cuerpo.registros) {
        esp.version += 1;
        esp.registros.set(r.id, { id: r.id, tipo: r.tipo, datos: r.borrado ? null : r.datos, borrado: !!r.borrado, version: esp.version, autor: r.borrado ? "" : uid });
      }
      return responder(200, { version: esp.version, aceptados: cuerpo.registros.length });
    }
    const filas = [...esp.registros.values()].filter((r) => r.version > cuerpo.desde).sort((a, b) => a.version - b.version);
    return responder(200, {
      espacio: { id: cuerpo.espacio, tipo: esp.tipo, miembros: esp.miembros.map((u) => ({ uid: u, nombre: u.toUpperCase() })), ex: [], version: esp.version },
      registros: filas.slice(0, 200),
      hay_mas: filas.length > 200,
      completo: false,
    });
  });
  return {
    espacios,
    crear,
    llamadas,
    quiere,
    set sinRed(v: boolean) {
      sinRed = v;
    },
    set tope(v: boolean) {
      tope = v;
    },
  };
}

function sesionDe(uid: { actual: string }): Sesion {
  return {
    iniciar: async () => null,
    cerrar: async () => undefined,
    token: async (forzar) => (uid.actual === "vencido" && forzar ? "prueba:ro:Ro" : `prueba:${uid.actual}:x`),
    alCambiar: () => () => undefined,
  };
}

/** Cada "telefono" tiene su localStorage: se guarda y se repone al cambiar. */
function telefonos() {
  const copias = new Map<string, Record<string, string>>();
  let actual = "";
  return (nombre: string) => {
    if (actual) {
      const copia: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        copia[k] = localStorage.getItem(k)!;
      }
      copias.set(actual, copia);
    }
    localStorage.clear();
    for (const [k, v] of Object.entries(copias.get(nombre) ?? {})) localStorage.setItem(k, v);
    actual = nombre;
  };
}

function resumen(uid: string, espacio: string, hogar: string[] | null = null): ResumenCuenta {
  return {
    uid,
    nombre: uid.toUpperCase(),
    nueva: false,
    espacio_personal: `p_${uid}`,
    espacio,
    hogar: hogar ? { id: espacio, miembros: hogar.map((u) => ({ uid: u, nombre: u.toUpperCase() })) } : null,
    estudios: { acepta: false, version: null, fecha: null, vigente: false },
    version_texto_estudios: "2026-12-04",
  };
}

const gasto = (total: number, id?: string): Gasto => ({ ...gastoAMano("Día", "2026-12-03", total), ...(id ? { id } : {}) });

/** Lo que hace la pagina al guardar: el cambio en el telefono y su pendiente. */
function guardarYMarcar(nuevos: Gasto[]) {
  const antes = leerGastos();
  guardarGastos(nuevos);
  marcarPendientes(pendientesDeGastos(antes, nuevos, leerCuenta()!.espacio));
}

let srv: ReturnType<typeof servidorFalso>;
const quien = { actual: "ro" };
beforeEach(() => {
  localStorage.clear();
  srv = servidorFalso();
  vi.stubGlobal("fetch", srv.quiere);
  quien.actual = "ro";
  usarSesion(sesionDe(quien));
});
afterEach(() => {
  vi.unstubAllGlobals();
  usarSesion(null);
});

describe("sincronizar", () => {
  it("sin conexión el gasto queda pendiente y al volver se sube una sola vez", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    aplicarResumen(resumen("ro", "p_ro"));
    srv.sinRed = true;
    guardarYMarcar([gasto(9000, "g1")]);
    expect(await sincronizar()).toEqual({ estado: "sin_red" });
    expect(leerPendientes()).toHaveLength(1);
    expect(leerGastos()).toHaveLength(1);

    srv.sinRed = false;
    expect(await sincronizar()).toEqual({ estado: "ok" });
    expect(await sincronizar()).toEqual({ estado: "ok" });
    const subidas = srv.llamadas.filter((l) => l.ruta === "/espacio/subir");
    expect(subidas).toHaveLength(1);
    expect(subidas[0].cuerpo.registros).toEqual([expect.objectContaining({ id: "g1", tipo: "gasto" })]);
    expect(srv.espacios.get("p_ro")!.registros.size).toBe(1);
    expect(leerPendientes()).toEqual([]);
  });

  it("un gasto y un borrado llegan al otro teléfono del hogar", async () => {
    const tel = telefonos();
    srv.crear("h1", "hogar", ["ro", "so"]);
    srv.crear("p_ro", "personal", ["ro"]);
    srv.crear("p_so", "personal", ["so"]);

    tel("sofia");
    quien.actual = "so";
    aplicarResumen(resumen("so", "h1", ["ro", "so"]));
    guardarYMarcar([{ ...gasto(18400, "dia1"), pago_de: "so" }]);
    await sincronizar();

    tel("rodrigo");
    quien.actual = "ro";
    aplicarResumen(resumen("ro", "h1", ["ro", "so"]));
    await sincronizar();
    expect(leerGastos().map((g) => [g.id, g.total, g.cargado_por])).toEqual([["dia1", 18400, "so"]]);
    // El campo local no viaja.
    expect(JSON.stringify([...srv.espacios.get("h1")!.registros.values()])).not.toContain("cargado_por");

    guardarYMarcar([]);
    await sincronizar();

    tel("sofia");
    quien.actual = "so";
    await sincronizar();
    expect(leerGastos()).toEqual([]);
  });

  it("al ser sacado del hogar pasa al espacio personal con sus gastos y un aviso", async () => {
    srv.crear("h1", "hogar", ["ro", "so"]);
    srv.crear("p_so", "personal", ["so"]);
    quien.actual = "so";
    aplicarResumen(resumen("so", "h1", ["ro", "so"]));
    guardarYMarcar([gasto(5000, "suyo"), gasto(7000, "de-ro")]);
    await sincronizar();
    // Lo saca Rodrigo: el servidor copio lo suyo a su espacio personal.
    srv.espacios.get("h1")!.miembros = ["ro"];
    srv.espacios.get("p_so")!.registros.set("suyo", { id: "suyo", tipo: "gasto", datos: gasto(5000, "suyo"), borrado: false, version: 1, autor: "" });
    srv.espacios.get("p_so")!.version = 1;

    const r = await sincronizar();
    expect(r).toEqual({ estado: "fuera_del_hogar", mensaje: "Ya no estás en el hogar: tus gastos quedaron en tu cuenta." });
    expect(leerCuenta()).toMatchObject({ espacio: "p_so", hogar: null, ultima_version: 1 });
    expect(leerGastos().map((g) => g.id)).toEqual(["suyo"]);
  });

  it("si el hogar se borró dice eso y no pierde lo que no llegó a subir", async () => {
    srv.crear("p_so", "personal", ["so"]);
    quien.actual = "so";
    aplicarResumen(resumen("so", "h-borrado", ["ro", "so"]));
    guardarYMarcar([gasto(3000, "offline")]);
    const r = await sincronizar();
    expect(r).toEqual({ estado: "fuera_del_hogar", mensaje: "El hogar se borró; tus gastos quedaron en tu cuenta." });
    expect(srv.espacios.get("p_so")!.registros.has("offline")).toBe(true);
    expect(leerGastos().map((g) => g.id)).toEqual(["offline"]);
  });

  it("con el tope del día muestra el motivo y el gasto queda sin subir", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    aplicarResumen(resumen("ro", "p_ro"));
    srv.tope = true;
    guardarYMarcar([gasto(1000, "g1")]);
    expect(await sincronizar()).toEqual({ estado: "tope", mensaje: "La sincronización se reanuda mañana." });
    expect(leerPendientes()).toHaveLength(1);
    srv.tope = false;
    await sincronizar();
    expect(leerPendientes()).toEqual([]);
  });

  it("con el token vencido lo renueva y reintenta", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    aplicarResumen(resumen("ro", "p_ro"));
    quien.actual = "vencido";
    expect(await sincronizar()).toEqual({ estado: "ok" });
  });

  it("sube en tandas de 50", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    aplicarResumen(resumen("ro", "p_ro"));
    guardarYMarcar(Array.from({ length: 120 }, (_, i) => gasto(100 + i, `g${i}`)));
    await sincronizar();
    const tandas = srv.llamadas.filter((l) => l.ruta === "/espacio/subir").map((l) => (l.cuerpo.registros as unknown[]).length);
    expect(tandas).toEqual([TANDA, TANDA, 20]);
  });

  it("sin cuenta no sale ningún pedido", async () => {
    guardarGastos([gasto(1000)]);
    marcarPendientes([{ espacio: "p_x", id: "a", tipo: "gasto", borrado: false }]);
    expect(await sincronizar()).toEqual({ estado: "sin_sesion" });
    expect(srv.quiere).not.toHaveBeenCalled();
    expect(leerPendientes()).toEqual([]);
  });
});

describe("primera vez, hogar y cerrar sesión", () => {
  it("subir los gastos del teléfono los deja en la cuenta", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    guardarGastos(Array.from({ length: 12 }, (_, i) => gasto(1000 + i, `t${i}`)));
    aplicarResumen(resumen("ro", "p_ro"));
    decidirSubida(true);
    await sincronizar();
    expect(srv.espacios.get("p_ro")!.registros.size).toBe(12);
  });

  it("si dice que no, quedan solo en este teléfono y no se suben", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    guardarGastos([gasto(1000, "a"), gasto(2000, "b")]);
    aplicarResumen(resumen("ro", "p_ro"));
    decidirSubida(false);
    guardarYMarcar([...leerGastos()]);
    await sincronizar();
    expect(leerGastos().every((g) => g.solo_en_telefono)).toBe(true);
    expect(srv.espacios.get("p_ro")!.registros.size).toBe(0);
  });

  it("crear un hogar sin lo anterior deja esos gastos en Solo míos y sube los rubros", async () => {
    srv.crear("p_ro", "personal", ["ro"]);
    srv.crear("h1", "hogar", ["ro"]);
    aplicarResumen(resumen("ro", "p_ro"));
    guardarGastos([gasto(1000, "a")]);
    entrarAlHogar(resumen("ro", "h1", ["ro"]), false, true);
    expect(leerGastos()).toEqual([]);
    expect(leerPersonales().map((g) => g.id)).toEqual(["a"]);
    await sincronizar();
    expect(srv.espacios.get("h1")!.registros.get("rubros")?.tipo).toBe("rubros");
  });

  it("los gastos fijos suben con el hogar que se crea, y quien se suma recibe los del hogar", async () => {
    const fijo = { id: "f1", rubro: "alquiler", descripcion: "Depto", monto: 450000, dia: 10, desde: "2026-11", saltear: [], actualizado: 1 };
    srv.crear("p_ro", "personal", ["ro"]);
    srv.crear("h1", "hogar", ["ro", "so"]);
    aplicarResumen(resumen("ro", "p_ro"));
    guardarFijos([fijo]);
    entrarAlHogar(resumen("ro", "h1", ["ro", "so"]), false, true);
    await sincronizar();
    expect(srv.espacios.get("h1")!.registros.get("fijos")?.datos).toEqual({ lista: [fijo] });

    // El otro miembro, que tenia un fijo propio, ve el del hogar.
    localStorage.clear();
    srv.crear("p_so", "personal", ["so"]);
    quien.actual = "so";
    aplicarResumen(resumen("so", "p_so"));
    guardarFijos([{ ...fijo, id: "propio" }]);
    entrarAlHogar(resumen("so", "h1", ["ro", "so"]), false, false);
    expect(leerFijos()).toEqual([]);
    await sincronizar();
    expect(leerFijos().map((f) => f.id)).toEqual(["f1"]);
  });

  it("el mismo gasto fijo anotado en dos teléfonos queda uno solo", async () => {
    srv.crear("h1", "hogar", ["ro", "so"]);
    aplicarResumen(resumen("ro", "h1", ["ro", "so"]));
    const id = idDelGastoFijo("f1", "2026-12");
    guardarYMarcar([{ ...gasto(450000, id), fijo: "f1" }]);
    await sincronizar();
    quien.actual = "so";
    localStorage.clear();
    aplicarResumen(resumen("so", "h1", ["ro", "so"]));
    guardarYMarcar([{ ...gasto(450000, id), fijo: "f1" }]);
    await sincronizar();
    expect([...srv.espacios.get("h1")!.registros.values()].filter((r) => r.tipo === "gasto")).toHaveLength(1);
    expect(leerGastos().map((g) => g.id)).toEqual([id]);
  });

  it("cerrar sesión sin copia deja el teléfono vacío; con copia, quedan como gastos sin cuenta", () => {
    aplicarResumen(resumen("ro", "h1", ["ro", "so"]));
    guardarGastos([{ ...gasto(1000, "a"), cargado_por: "so" }]);
    guardarPagos([{ id: "p", de: "so", a: "ro", monto: 10, fecha: "2026-12-01", creado: 1 }]);
    olvidarCuenta(true);
    expect(leerGastos()).toEqual([expect.not.objectContaining({ cargado_por: "so" })]);
    expect(leerCuenta()).toBeNull();

    aplicarResumen(resumen("ro", "p_ro"));
    guardarFijos([{ id: "f1", rubro: "alquiler", descripcion: null, monto: 1, dia: 1, desde: "2026-11", saltear: [], actualizado: 1 }]);
    olvidarCuenta(false);
    expect(leerGastos()).toEqual([]);
    expect(leerFijos()).toEqual([]);
    expect(leerPendientes()).toEqual([]);
  });
});
