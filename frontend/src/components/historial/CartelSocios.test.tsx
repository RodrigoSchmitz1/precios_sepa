// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CartelSocios from "./CartelSocios";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const inicio = vi.hoisted(() => ({ hay: true }));
vi.mock("../../utils/sesion", async (original) => ({ ...(await original<typeof import("../../utils/sesion")>()), hayInicioDeSesion: () => inicio.hay }));
vi.mock("../../api/puntos", () => ({
  estadoDePuntos: () => Promise.resolve({ activo: true, nombre: { singular: "punto Changuito", plural: "puntos Changuito" }, pesos_por_punto: 1000, puntos_invitada: 20, texto_del_canje: "x" }),
}));

let contenedor: HTMLDivElement;
let raiz: Root;
const pintar = async () => {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <CartelSocios gastos={[]} />
      </MemoryRouter>,
    );
  });
  await act(async () => {});
};
beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  inicio.hay = true;
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

describe("CartelSocios y los puntos", () => {
  it("dice que los fundadores suman el doble donde hay cuentas", async () => {
    await pintar();
    expect(document.body.textContent).toContain("suman el doble de puntos Changuito");
  });

  it("en la app de Android, donde no hay inicio de sesion, no promete puntos", async () => {
    inicio.hay = false;
    await pintar();
    expect(document.body.textContent).toContain("Socios fundadores");
    expect(document.body.textContent).not.toContain("puntos");
  });
});
