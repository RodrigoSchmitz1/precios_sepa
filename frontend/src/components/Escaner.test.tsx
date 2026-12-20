// @vitest-environment jsdom
/* En la app de Android el escaner no usa video: lee la pantalla de Google (openspec app-nativa). */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Escaner from "./Escaner";
import ProveedorLista from "./ProveedorLista";

const escanear = vi.hoisted(() => vi.fn());
vi.mock("../utils/app/escaner", () => ({ escanearNativo: escanear }));
vi.mock("../api/client", () => ({ obtenerProducto: vi.fn().mockRejectedValue(new Error("no está")) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let caja: HTMLDivElement;
const onLeido = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("Capacitor", { isNativePlatform: () => true });
  caja = document.createElement("div");
  document.body.appendChild(caja);
  raiz = createRoot(caja);
});
afterEach(() => {
  act(() => raiz.unmount());
  caja.remove();
  vi.unstubAllGlobals();
});

const montar = () =>
  act(async () => {
    raiz.render(<MemoryRouter><ProveedorLista><Escaner onCerrar={() => {}} onLeido={onLeido} /></ProveedorLista></MemoryRouter>);
  });

describe("Escaner en la app", () => {
  it("entrega el código leído, sin abrir video", async () => {
    escanear.mockResolvedValue({ codigo: "7790895000997" });
    await montar();
    await vi.waitFor(() => expect(onLeido).toHaveBeenCalledWith("7790895000997", null));
    expect(caja.querySelector("video")).toBeNull();
  });

  it("si no se puede abrir el lector, queda la escritura a mano", async () => {
    escanear.mockResolvedValue("no-disponible");
    await montar();
    await vi.waitFor(() => expect(caja.textContent).toContain("No pudimos usar la cámara"));
    expect(caja.querySelector("input[aria-label='Código de barras']")).not.toBeNull();
  });

  it("cerrar el lector no es un error", async () => {
    escanear.mockResolvedValue("cancelado");
    await montar();
    await vi.waitFor(() => expect(caja.textContent).toContain("escanear de nuevo"));
    expect(caja.querySelector("[role=alert]")).toBeNull();
  });
});
