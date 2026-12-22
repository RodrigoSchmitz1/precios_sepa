// @vitest-environment jsdom
import { expect, it, vi } from "vitest";

// Como en produccion.
vi.mock("./utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false }));

it("con la seccion oculta, /comunidad no existe: cae en la pagina de no encontrada", async () => {
  const { default: router } = await import("./router");
  const { matchRoutes } = await import("react-router");
  for (const direccion of ["/comunidad", "/comunidad/desafio/yerba"]) {
    expect(matchRoutes(router.routes, direccion)!.at(-1)!.route.path).toBe("*");
  }
}, 30_000);
