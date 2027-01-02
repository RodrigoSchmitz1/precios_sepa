// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router";
import ProveedorCuenta from "./ProveedorCuenta";
import { BotonesInicio, PreguntaSubida } from "./cuenta/SeccionCuenta";
import { useCuenta } from "../contexto/cuenta";
import * as api from "../api/cuentas";
import { usarSesion, type Sesion, type Usuario } from "../utils/sesion";
import { leerGastos } from "../utils/gastos";

vi.mock("../api/cuentas", async (original) => ({
  ...(await original<typeof import("../api/cuentas")>()),
  entrar: vi.fn(),
  cuentasActivas: vi.fn(async () => ({ activo: true, version_texto_estudios: null })),
}));

function sesionFalsa(volver: () => Promise<Usuario | null>, iniciar: Sesion["iniciar"] = async () => null): Sesion {
  return { iniciar, volver: vi.fn(volver), cerrar: async () => undefined, token: async () => "t", alCambiar: () => () => undefined };
}

function Pantalla() {
  const l = useLocation();
  const { aviso } = useCuenta();
  return (
    <>
      <p data-testid="ruta">{l.pathname + l.hash}</p>
      <p data-testid="aviso">{aviso}</p>
      <PreguntaSubida />
      <BotonesInicio sinAviso />
    </>
  );
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

const montar = async () => {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/"]}>
        <ProveedorCuenta>
          <Pantalla />
        </ProveedorCuenta>
      </MemoryRouter>,
    );
  });
  await act(async () => {});
};

const texto = (id: string) => contenedor.querySelector(`[data-testid="${id}"]`)?.textContent;
const boton = () => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Continuar con Google")!;
const GASTO = { id: "g1", origen: "mano", cadena: "Dia", fecha: "2027-01-01", total: 100, lineas: [], descuentos: [] };

beforeEach(() => {
  localStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.stubEnv("VITE_FIREBASE_API_KEY", "clave-publica");
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  usarSesion(null);
  vi.unstubAllEnvs();
  vi.mocked(api.entrar).mockReset();
});

const marcarVuelta = () => localStorage.setItem("changuito.entrando.v1", String(Date.now()));

describe("la vuelta de entrar con redirección", () => {
  it("termina en Mis gastos, pregunta si sube lo del teléfono y no lo toca", async () => {
    localStorage.setItem("changuito.gastos.v1", JSON.stringify([GASTO]));
    const antes = leerGastos();
    expect(antes).toHaveLength(1);
    marcarVuelta();
    usarSesion(sesionFalsa(async () => ({ uid: "u1", nombre: "Rodrigo" })));
    vi.mocked(api.entrar).mockResolvedValue({
      uid: "u1",
      nombre: "Rodrigo",
      estudios: { acepta: false, version: null, fecha: null },
      version_texto_estudios: "1",
      hogar: null,
    } as never);
    await montar();
    expect(contenedor.textContent).toContain("¿Subís tu gasto a tu cuenta?");
    expect(texto("ruta")).toBe("/gastos#cuenta");
    expect(leerGastos()).toEqual(antes);
  });

  it("sin haber entrado, lo dice y el botón queda libre", async () => {
    marcarVuelta();
    usarSesion(sesionFalsa(async () => null));
    await montar();
    expect(texto("aviso")).toMatch(/No terminaste de entrar/);
    expect(boton().disabled).toBe(false);
  });

  it("con un error, lo dice y el botón queda libre", async () => {
    marcarVuelta();
    usarSesion(sesionFalsa(async () => Promise.reject(new Error("x"))));
    await montar();
    expect(texto("aviso")).toMatch(/No se pudo iniciar sesión/);
    expect(boton().disabled).toBe(false);
  });

  it("sin marca no se mueve de donde está", async () => {
    const s = sesionFalsa(async () => null);
    usarSesion(s);
    await montar();
    expect(texto("ruta")).toBe("/");
    expect(s.volver).not.toHaveBeenCalled();
  });

  it("si la ida no resulta, lo dice y destraba el botón", async () => {
    usarSesion(sesionFalsa(async () => null, async () => Promise.reject(new Error("x"))));
    await montar();
    await act(async () => boton().click());
    expect(texto("aviso")).toMatch(/No se pudo iniciar sesión/);
    expect(boton().disabled).toBe(false);
  });
});
