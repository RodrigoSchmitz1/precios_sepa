// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { esCancelacion, esVentanaBloqueada, sesionDePrueba, sesionFirebase } from "./sesion";

/** Un SDK de Firebase simulado: lo justo que usa sesion.ts. */
function sdkFalso() {
  const usuario = { uid: "u1", displayName: "Rodrigo", email: "r@x.com", getIdToken: vi.fn(async (forzar?: boolean) => (forzar ? "nuevo" : "viejo")) };
  const instancia = { currentUser: null as typeof usuario | null, authStateReady: async () => undefined };
  const auth = {
    getAuth: vi.fn(() => instancia),
    GoogleAuthProvider: class {
      id = "google.com";
    },
    OAuthProvider: class {
      scopes: string[] = [];
      id: string;
      constructor(id: string) {
        this.id = id;
      }
      addScope(s: string) {
        this.scopes.push(s);
      }
    },
    signInWithPopup: vi.fn(async () => {
      instancia.currentUser = usuario;
      return { user: usuario };
    }),
    signInWithRedirect: vi.fn(async () => undefined),
    signOut: vi.fn(async () => {
      instancia.currentUser = null;
    }),
    onAuthStateChanged: vi.fn(() => () => undefined),
  };
  const app = { getApps: () => [], initializeApp: vi.fn(() => ({})) };
  return { auth, app, instancia, usuario, cargar: async () => ({ auth, app }) as never };
}

function celular(es: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: es }));
  Object.defineProperty(window, "innerWidth", { configurable: true, value: es ? 414 : 1280 });
}

beforeEach(() => {
  vi.stubEnv("VITE_FIREBASE_API_KEY", "clave-publica");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sesionFirebase", () => {
  it("inicia con ventana emergente y devuelve el nombre", async () => {
    celular(false);
    const sdk = sdkFalso();
    const s = sesionFirebase(sdk.cargar);
    expect(await s.iniciar("google")).toEqual({ uid: "u1", nombre: "Rodrigo" });
    expect(sdk.auth.signInWithPopup).toHaveBeenCalledOnce();
    expect(sdk.auth.signInWithRedirect).not.toHaveBeenCalled();
    expect(await s.token()).toBe("viejo");
    expect(await s.token(true)).toBe("nuevo");
  });

  it("en el celular también usa ventana emergente (la redirección no anda con firebaseapp.com)", async () => {
    celular(true);
    const sdk = sdkFalso();
    expect(await sesionFirebase(sdk.cargar).iniciar("google")).toEqual({ uid: "u1", nombre: "Rodrigo" });
    expect(sdk.auth.signInWithPopup).toHaveBeenCalledOnce();
    expect(sdk.auth.signInWithRedirect).not.toHaveBeenCalled();
  });

  it("la ventana bloqueada se informa, no se toma como cancelación", async () => {
    celular(true);
    const sdk = sdkFalso();
    sdk.auth.signInWithPopup.mockRejectedValueOnce(Object.assign(new Error("bloqueada"), { code: "auth/popup-blocked" }));
    const error = await sesionFirebase(sdk.cargar).iniciar("google").catch((e) => e);
    expect(esVentanaBloqueada(error)).toBe(true);
    expect(esCancelacion(error)).toBe(false);
  });

  it("cerrar la ventana de Google no es un error: sigue sin cuenta", async () => {
    celular(false);
    const sdk = sdkFalso();
    sdk.auth.signInWithPopup.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "auth/popup-closed-by-user" }));
    const s = sesionFirebase(sdk.cargar);
    expect(await s.iniciar("google")).toBeNull();
    expect(await s.token()).toBeNull();
  });

  it("otra falla sí se informa", async () => {
    celular(false);
    const sdk = sdkFalso();
    sdk.auth.signInWithPopup.mockRejectedValueOnce(Object.assign(new Error("red"), { code: "auth/network-request-failed" }));
    await expect(sesionFirebase(sdk.cargar).iniciar("google")).rejects.toThrow("red");
  });

  it("Apple pide el mail y el nombre", async () => {
    celular(false);
    const sdk = sdkFalso();
    await sesionFirebase(sdk.cargar).iniciar("apple");
    const proveedor = sdk.auth.signInWithPopup.mock.calls[0] as unknown as [unknown, { id: string; scopes: string[] }];
    expect(proveedor[1]).toMatchObject({ id: "apple.com", scopes: ["email", "name"] });
  });

  it("reconoce las cancelaciones", () => {
    expect(esCancelacion({ code: "auth/cancelled-popup-request" })).toBe(true);
    expect(esCancelacion({ code: "auth/internal-error" })).toBe(false);
    expect(esCancelacion(null)).toBe(false);
  });
});

describe("sesionDePrueba", () => {
  it("arma el token de prueba con el nombre y lo olvida al cerrar", async () => {
    sessionStorage.clear();
    const s = sesionDePrueba(() => "Sofía");
    const vistos: unknown[] = [];
    s.alCambiar((u) => vistos.push(u));
    expect(await s.iniciar("google")).toEqual({ uid: "sofia", nombre: "Sofía" });
    expect(await s.token()).toBe("prueba:sofia:Sof%C3%ADa");
    await s.cerrar();
    expect(await s.token()).toBeNull();
    expect(vistos).toEqual([null, { uid: "sofia", nombre: "Sofía" }, null]);
  });

  it("si no escribe un nombre, es como cancelar", async () => {
    expect(await sesionDePrueba(() => null).iniciar("google")).toBeNull();
  });
});
