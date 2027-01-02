// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ESPERA_DE_IDA_MS,
  ESPERA_DE_VUELTA_MS,
  configuracionFirebase,
  esCancelacion,
  esVentanaBloqueada,
  hayVuelta,
  sesionDePrueba,
  sesionFirebase,
} from "./sesion";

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
    // Como el real: si sale bien, la pagina se va y la promesa no termina.
    signInWithRedirect: vi.fn(() => new Promise<void>(() => undefined)),
    getRedirectResult: vi.fn(async (): Promise<{ user: typeof usuario } | null> => null),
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

function enElIcono() {
  Object.defineProperty(window.navigator, "standalone", { configurable: true, value: true });
}

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(window.navigator, "standalone", { configurable: true, value: undefined });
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

  it("en el navegador del celular también usa ventana emergente", async () => {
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

describe("desde el icono del iPhone", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** Toca el boton y espera a que salga para Google, sin que la ida termine. */
  async function ir(sdk: ReturnType<typeof sdkFalso>) {
    const resultado = sesionFirebase(sdk.cargar)
      .iniciar("google")
      .catch((e: unknown) => e);
    await vi.waitFor(() => expect(sdk.auth.signInWithRedirect).toHaveBeenCalledOnce());
    return { resultado };
  }

  it("entra con redirección, con nuestro dominio, y deja la marca para la vuelta", async () => {
    enElIcono();
    const sdk = sdkFalso();
    await ir(sdk);
    expect(sdk.auth.signInWithPopup).not.toHaveBeenCalled();
    expect(configuracionFirebase()?.authDomain).toBe(window.location.host);
    expect(hayVuelta()).toBe(true);
    expect(hayVuelta(Date.now() + 11 * 60_000)).toBe(false);
  });

  it("fuera del ícono el dominio sigue siendo el de Firebase", () => {
    expect(configuracionFirebase()?.authDomain).toBe("proyecto-precios-504221.firebaseapp.com");
  });

  it("si la ida falla, se informa y no queda la marca", async () => {
    enElIcono();
    const sdk = sdkFalso();
    sdk.auth.signInWithRedirect.mockRejectedValueOnce(Object.assign(new Error("red"), { code: "auth/network-request-failed" }));
    await expect(sesionFirebase(sdk.cargar).iniciar("google")).rejects.toThrow("red");
    expect(hayVuelta()).toBe(false);
  });

  it("si se vuelve atrás a la misma página, destraba y olvida la ida", async () => {
    enElIcono();
    const sdk = sdkFalso();
    const { resultado } = await ir(sdk);
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    expect(await resultado).toMatchObject({ code: "changuito/no-se-entro" });
    expect(hayVuelta()).toBe(false);
  });

  it("si la página sigue acá, destraba a los 15 segundos y guarda la marca", async () => {
    enElIcono();
    vi.useFakeTimers();
    const sdk = sdkFalso();
    const { resultado } = await ir(sdk);
    await vi.advanceTimersByTimeAsync(ESPERA_DE_IDA_MS);
    expect(await resultado).toMatchObject({ code: "changuito/no-se-entro" });
    expect(hayVuelta()).toBe(true);
  });

  it("a la vuelta devuelve el usuario y borra la marca", async () => {
    enElIcono();
    localStorage.setItem("changuito.entrando.v1", String(Date.now()));
    const sdk = sdkFalso();
    sdk.auth.getRedirectResult.mockResolvedValueOnce({ user: sdk.usuario });
    expect(await sesionFirebase(sdk.cargar).volver!()).toEqual({ uid: "u1", nombre: "Rodrigo" });
    expect(hayVuelta()).toBe(false);
  });

  it("volver sin haber entrado, o cancelando, es null", async () => {
    enElIcono();
    const sdk = sdkFalso();
    expect(await sesionFirebase(sdk.cargar).volver!()).toBeNull();
    sdk.auth.getRedirectResult.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "auth/user-cancelled" }));
    expect(await sesionFirebase(sdk.cargar).volver!()).toBeNull();
  });

  it("a la vuelta, un error o un SDK que no contesta se informan", async () => {
    enElIcono();
    const sdk = sdkFalso();
    sdk.auth.getRedirectResult.mockRejectedValueOnce(Object.assign(new Error("mal"), { code: "auth/internal-error" }));
    await expect(sesionFirebase(sdk.cargar).volver!()).rejects.toThrow("mal");

    vi.useFakeTimers();
    sdk.auth.getRedirectResult.mockImplementationOnce(() => new Promise(() => undefined));
    const colgado = sesionFirebase(sdk.cargar)
      .volver!()
      .catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(ESPERA_DE_VUELTA_MS);
    expect(await colgado).toMatchObject({ code: "changuito/no-se-entro" });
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
