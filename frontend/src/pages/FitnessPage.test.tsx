// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RedirigirAFitness from "../components/RedirigirAFitness";
import { pestanaDe } from "../components/fitness/pestanas";

/* Fitness: las pestañas y los redirects de las direcciones viejas (openspec seccion-fitness). */

vi.mock("../components/fitness/Hoy", () => ({ default: () => <p>pestaña hoy</p> }));
vi.mock("../components/fitness/Progreso", () => ({ default: () => <p>pestaña progreso</p> }));
vi.mock("../components/fitness/Alimentos", () => ({ default: () => <p>pestaña alimentos</p> }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

async function abrir(url: string) {
  const { default: FitnessPage } = await import("./FitnessPage");
  const router = createMemoryRouter(
    [
      { path: "fitness/*", element: <FitnessPage /> },
      { path: "nutricion", element: <RedirigirAFitness desde="nutricion" /> },
      { path: "comidas", element: <RedirigirAFitness desde="comidas" /> },
      { path: "frutas-y-verduras", element: <RedirigirAFitness desde="frutas-y-verduras" /> },
    ],
    { initialEntries: [url] },
  );
  await act(async () => {
    raiz.render(<RouterProvider router={router} />);
  });
  await act(async () => {});
  return router;
}

describe("Fitness", () => {
  it("la dirección dice la pestaña; cualquier otra abre Hoy", () => {
    expect(pestanaDe("/fitness")).toBe("hoy");
    expect(pestanaDe("/fitness/")).toBe("hoy");
    expect(pestanaDe("/fitness/progreso")).toBe("progreso");
    expect(pestanaDe("/fitness/alimentos")).toBe("alimentos");
    expect(pestanaDe("/fitness/otra")).toBe("hoy");
  });

  it("abre en Hoy y las pestañas cambian la dirección", async () => {
    const router = await abrir("/fitness");
    expect(contenedor.textContent).toContain("pestaña hoy");
    const tab = (nombre: string) => [...contenedor.querySelectorAll<HTMLAnchorElement>('[role="tab"]')].find((a) => a.textContent === nombre)!;
    await act(async () => tab("Progreso").click());
    expect(router.state.location.pathname).toBe("/fitness/progreso");
    expect(contenedor.textContent).toContain("pestaña progreso");
    await act(async () => tab("Alimentos").click());
    expect(router.state.location.pathname).toBe("/fitness/alimentos");
    expect(contenedor.textContent).toContain("pestaña alimentos");
  });

  it("/nutricion redirige a Alimentos con Proteína barata", async () => {
    const router = await abrir("/nutricion");
    expect(router.state.location.pathname).toBe("/fitness/alimentos");
    expect(router.state.location.search).toBe("");
    expect(contenedor.textContent).toContain("pestaña alimentos");
  });

  it("/nutricion?n=fibra redirige al filtro de fibra", async () => {
    const router = await abrir("/nutricion?n=fibra");
    expect(router.state.location.search).toBe("?filtro=fibra");
  });

  it("/comidas redirige a Hoy y conserva lo que traía", async () => {
    const router = await abrir("/comidas?alimento=banana");
    expect(router.state.location.pathname).toBe("/fitness");
    expect(router.state.location.search).toBe("?alimento=banana");
    expect(contenedor.textContent).toContain("pestaña hoy");
  });

  it("/frutas-y-verduras redirige a Alimentos con el filtro Frutas", async () => {
    const router = await abrir("/frutas-y-verduras");
    expect(router.state.location.pathname).toBe("/fitness/alimentos");
    expect(router.state.location.search).toBe("?filtro=frutas");
  });
});
