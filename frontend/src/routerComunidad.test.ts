// @vitest-environment jsdom
import { expect, it, vi } from "vitest";

// Como en produccion.
vi.mock("./utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false, COMUNIDAD_DEMO: false }));

it("con la seccion oculta, /comunidad no existe: cae en la pagina de no encontrada", async () => {
  const { default: router } = await import("./router");
  const { matchRoutes } = await import("react-router");
  for (const direccion of ["/comunidad", "/comunidad/marca/playadito", "/comunidad/demo"]) {
    expect(matchRoutes(router.routes, direccion)!.at(-1)!.route.path).toBe("*");
  }
}, 30_000);
