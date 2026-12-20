// @vitest-environment jsdom
/* Lo que hace la app de Android (openspec app-nativa), con los plugins simulados. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const escaner = vi.hoisted(() => ({
  isGoogleBarcodeScannerModuleAvailable: vi.fn(),
  installGoogleBarcodeScannerModule: vi.fn(),
  addListener: vi.fn(),
  scan: vi.fn(),
}));
const compartir = vi.hoisted(() => vi.fn());
const salir = vi.hoisted(() => vi.fn());

vi.mock("@capacitor-mlkit/barcode-scanning", () => ({
  BarcodeScanner: escaner,
  BarcodeFormat: { Ean13: "EAN_13", Ean8: "EAN_8", UpcA: "UPC_A", UpcE: "UPC_E" },
  GoogleBarcodeScannerModuleInstallState: { CANCELED: 3, COMPLETED: 4, FAILED: 5 },
}));
vi.mock("@capacitor/share", () => ({ Share: { share: compartir } }));
vi.mock("@capacitor/app", () => ({ App: { exitApp: salir, addListener: vi.fn() } }));
vi.mock("@capacitor/filesystem", () => ({ Directory: { Cache: "CACHE" }, Filesystem: { writeFile: vi.fn(async () => ({ uri: "file:///x.png" })) } }));

import { origenPublico } from "../plataforma";
import { hayInicioDeSesion } from "../sesion";
import { compartirNativo, volverAtras } from "./arrancar";
import { escanearNativo } from "./escaner";

const comoApp = () => vi.stubGlobal("Capacitor", { isNativePlatform: () => true });

beforeEach(() => {
  vi.clearAllMocks();
  escaner.isGoogleBarcodeScannerModuleAvailable.mockResolvedValue({ available: true });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.body.innerHTML = "";
});

describe("la app de Android", () => {
  it("los links para otra persona son del sitio y no de https://localhost", () => {
    expect(origenPublico()).toBe(window.location.origin);
    comoApp();
    vi.stubEnv("VITE_API_URL", "https://ejemplo.run.app/api");
    expect(origenPublico()).toBe("https://ejemplo.run.app");
  });

  it("no ofrece iniciar sesión", () => {
    vi.stubEnv("VITE_FIREBASE_API_KEY", "clave");
    expect(hayInicioDeSesion()).toBe(true);
    comoApp();
    expect(hayInicioDeSesion()).toBe(false);
  });

  it("lee un código, y distingue cancelar de no poder", async () => {
    escaner.scan.mockResolvedValueOnce({ barcodes: [{ rawValue: "7790895000997" }] });
    expect(await escanearNativo()).toEqual({ codigo: "7790895000997" });
    escaner.scan.mockRejectedValueOnce(new Error("scan canceled."));
    expect(await escanearNativo()).toBe("cancelado");
    escaner.scan.mockRejectedValueOnce(new Error("Google Barcode Scanner Module is not available."));
    expect(await escanearNativo()).toBe("no-disponible");
  });

  it("instala el lector la primera vez y avisa si no se puede", async () => {
    escaner.isGoogleBarcodeScannerModuleAvailable.mockResolvedValue({ available: false });
    let avisar: (e: { state: number }) => void = () => {};
    escaner.addListener.mockImplementation(async (_evento, aviso) => {
      avisar = aviso;
      return { remove: vi.fn() };
    });
    escaner.installGoogleBarcodeScannerModule.mockImplementation(async () => avisar({ state: 5 }));
    expect(await escanearNativo()).toBe("no-disponible");
    expect(escaner.scan).not.toHaveBeenCalled();
  });

  it("comparte archivos por el diálogo de Android y cerrar el diálogo no es un error", async () => {
    await compartirNativo({ text: "hola", files: [new File(["x"], "x.png", { type: "image/png" })] });
    expect(compartir).toHaveBeenCalledWith({ title: undefined, text: "hola", url: undefined, files: ["file:///x.png"] });
    compartir.mockRejectedValueOnce(new Error("Share canceled"));
    await expect(compartirNativo({ text: "hola" })).rejects.toMatchObject({ name: "AbortError" });
  });

  it("atrás cierra lo abierto; si no, vuelve; en la primera pantalla sale", () => {
    const volver = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const teclas = vi.fn();
    window.addEventListener("keydown", teclas);
    document.body.innerHTML = '<div role="dialog"></div>';
    volverAtras(true);
    expect(teclas.mock.calls[0][0].key).toBe("Escape");
    expect(volver).not.toHaveBeenCalled();
    document.body.innerHTML = "";
    volverAtras(true);
    expect(volver).toHaveBeenCalledOnce();
    volverAtras(false);
    expect(salir).toHaveBeenCalledOnce();
    window.removeEventListener("keydown", teclas);
  });
});

describe("links que salen de la app", () => {
  it("invitación y gasto especial llevan la dirección del sitio", async () => {
    comoApp();
    vi.stubEnv("VITE_API_URL", "https://ejemplo.run.app/api");
    const { linkDeInvitacion } = await import("../reparto");
    const { linkDelEspecial } = await import("../especial");
    expect(linkDeInvitacion("abc").startsWith("https://ejemplo.run.app/")).toBe(true);
    expect(linkDelEspecial("id", "clave").startsWith("https://ejemplo.run.app/")).toBe(true);
  });

  it("ningún otro archivo arma links con la dirección de la ventana", () => {
    // Cubre Mi compra y la imagen del ahorro, y lo que se sume después.
    const fuentes = import.meta.glob("../../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
    const malos = Object.entries(fuentes)
      .filter(([ruta, texto]) => !/\.test\.|plataforma\.ts$/.test(ruta) && texto.includes("location.origin"))
      .map(([ruta]) => ruta);
    expect(Object.keys(fuentes).length).toBeGreaterThan(50);
    expect(malos).toEqual([]);
  });
});
