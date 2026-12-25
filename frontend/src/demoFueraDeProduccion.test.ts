// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// La demostracion de Comunidad tiene premios y personas inventados: la imagen de produccion no la prende.
it("el Dockerfile no prende la demostracion de Comunidad", () => {
  expect(readFileSync("../Dockerfile", "utf-8")).not.toContain("VITE_COMUNIDAD_DEMO");
});
