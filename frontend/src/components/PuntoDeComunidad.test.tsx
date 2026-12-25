// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { mirarNovedades } from "../utils/novedades";
import PuntoDeComunidad from "./PuntoDeComunidad";

const ZONA = { latitud: 1, longitud: 2 };
const estado = vi.hoisted(() => ({ sinZona: false }));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: estado.sinZona ? null : ZONA }) }));
vi.mock("../utils/novedades", () => ({ mirarNovedades: vi.fn(async () => {}) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("mira las novedades recien con la pantalla quieta, y no dibuja nada", async () => {
  vi.useFakeTimers();
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<PuntoDeComunidad />));
  expect(contenedor.innerHTML).toBe("");
  expect(mirarNovedades).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTimeAsync(4000));
  await vi.dynamicImportSettled();
  expect(mirarNovedades).toHaveBeenCalledWith(ZONA);
  act(() => raiz.unmount());
  vi.useRealTimers();
});

it("sin zona no mira nada", async () => {
  vi.useFakeTimers();
  vi.mocked(mirarNovedades).mockClear();
  estado.sinZona = true;
  const raiz = createRoot(document.createElement("div"));
  act(() => raiz.render(<PuntoDeComunidad />));
  await act(async () => vi.advanceTimersByTimeAsync(8000));
  expect(mirarNovedades).not.toHaveBeenCalled();
  act(() => raiz.unmount());
  vi.useRealTimers();
});
