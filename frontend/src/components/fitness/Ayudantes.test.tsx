// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirPanelDelAyudante } from "../../utils/ayudante/desdeAlmacen";
import PanelConAyudante, { SEGUNDOS_DEL_GLOBO } from "../ayudante/PanelConAyudante";
import AyudanteAnimado from "./AyudanteAnimado";
import { crearAyudante, type Escena, type Placa } from "./marioneta/marioneta.js";

/* El ayudante animado en la pantalla (openspec fitness-con-estilo-nuevo). */

vi.mock("./marioneta/marioneta.js", () => ({ crearAyudante: vi.fn() }));
vi.mock("../../utils/ayudante/desdeAlmacen", async (original) => ({
  ...(await original<typeof import("../../utils/ayudante/desdeAlmacen")>()),
  abrirPanelDelAyudante: vi.fn(),
}));
vi.mock("../ayudante/useAyudante", async (original) => ({
  ...(await original<typeof import("../ayudante/useAyudante")>()),
  useCtx: () => null,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let contenedor: HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(crearAyudante).mockReset();
  vi.mocked(abrirPanelDelAyudante).mockReset();
  window.localStorage.clear();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const escenaFalsa = () =>
  ({ soltar: vi.fn(), cargar: vi.fn(), hacer: vi.fn(), alAzar: vi.fn(), levantar: vi.fn(), arriba: () => false, origen: () => [50, 50], ver: vi.fn() }) as unknown as Escena;
const placa = (id: string, kcal: number): Placa => ({ id, nombre: id, kcal, color: "#fff", tinta: "#000" });
const lienzo = () => contenedor.querySelector<HTMLElement>('[data-testid="lienzo"]')!;
const dibujo = () => contenedor.querySelector('[data-testid="dibujo"]');

async function animado(placas: Placa[] = []) {
  await act(async () => {
    raiz.render(<AyudanteAnimado quien="gorila" placas={placas} dibujo={<i data-testid="dibujo" />} onGolpe={() => {}} onEscena={() => {}} sostenido={false} />);
  });
  await act(async () => {
    await vi.dynamicImportSettled();
  });
}

describe("mientras no está la animación se ve el dibujo de siempre", () => {
  it("mientras bajan las piezas", async () => {
    vi.mocked(crearAyudante).mockReturnValue(new Promise(() => {}));
    await animado();
    expect(dibujo()).not.toBeNull();
    expect(lienzo().dataset.animado).toBe("no");
  });

  it("sin WebGL 2", async () => {
    vi.mocked(crearAyudante).mockResolvedValue(null);
    await animado();
    expect(dibujo()).not.toBeNull();
  });

  it("con un error, sin romper la pantalla", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(crearAyudante).mockRejectedValue(new Error("no bajó"));
    await animado();
    expect(dibujo()).not.toBeNull();
    expect(aviso).toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("con la escena lista el dibujo se va, y al salir se suelta", async () => {
    const escena = escenaFalsa();
    vi.mocked(crearAyudante).mockResolvedValue(escena);
    await animado();
    expect(dibujo()).toBeNull();
    expect(lienzo().dataset.animado).toBe("si");
    act(() => raiz.render(<p />));
    expect(escena.soltar).toHaveBeenCalledOnce();
  });
});

describe("anotar", () => {
  it("carga el disco, levanta y corta el movimiento que hubiera", async () => {
    const escena = escenaFalsa();
    vi.mocked(crearAyudante).mockResolvedValue(escena);
    await animado();
    await animado([placa("cena", 500)]);
    act(() => void vi.advanceTimersByTime(1400));
    expect(escena.cargar).toHaveBeenLastCalledWith([placa("cena", 500)]);
    // levantar(true) termina el gesto en curso (ver marioneta.test.ts).
    expect(escena.levantar).toHaveBeenCalledWith(true);
  });
});

async function panel(mascota: "gorila" | "ninguna") {
  window.localStorage.setItem("changuito.ayudante.v1", JSON.stringify({ mascota }));
  vi.mocked(crearAyudante).mockResolvedValue(null);
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <PanelConAyudante dias={{}} metas={{}} esHoy placas={[placa("cena", 500)]} onGolpe={() => {}} onEscena={() => {}} sostenido={false} />
      </MemoryRouter>,
    );
  });
}

describe("tocar y arrastrar", () => {
  const helper = () => contenedor.querySelector<HTMLElement>('[role="button"]')!;
  const globo = () => contenedor.querySelector<HTMLButtonElement>('[data-testid="globo"]');
  const evento = async (tipo: string, clientX: number) =>
    act(async () => void helper().dispatchEvent(new MouseEvent(tipo, { bubbles: true, clientX, detail: 1 })));

  it("arrastrar no abre el globo ni el panel; tocar muestra el globo y el globo abre el panel", async () => {
    await panel("gorila");
    await evento("pointerdown", 0);
    await evento("pointermove", 60);
    await evento("click", 60);
    act(() => void vi.advanceTimersByTime(SEGUNDOS_DEL_GLOBO * 1000));
    await evento("pointerdown", 0);
    await evento("pointermove", 60);
    await evento("click", 60);
    expect(globo()).toBeNull();
    expect(abrirPanelDelAyudante).not.toHaveBeenCalled();
    await evento("pointerdown", 0);
    await evento("click", 0);
    expect(abrirPanelDelAyudante).not.toHaveBeenCalled();
    await act(async () => globo()!.click());
    expect(abrirPanelDelAyudante).toHaveBeenCalledOnce();
  });

  it("sin mascota queda la barra sola y el botón para preguntar", async () => {
    await panel("ninguna");
    expect(helper()).toBeNull();
    expect(contenedor.querySelector("svg")).not.toBeNull();
    expect(crearAyudante).not.toHaveBeenCalled();
    await act(async () => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === "Preguntale a tu ayudante")!.click());
    expect(abrirPanelDelAyudante).toHaveBeenCalledOnce();
  });
});
