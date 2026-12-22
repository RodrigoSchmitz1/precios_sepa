// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import Pestanas from "./Pestanas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("las pestañas Gastos y Tarjetas", () => {
  let navegar: NavigateFunction;
  let ruta = "";
  function Espia() {
    navegar = useNavigate();
    ruta = useLocation().pathname;
    return null;
  }
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  afterEach(() => act(() => raiz.unmount()));

  const marcada = () => contenedor.querySelector('a[aria-current="page"]')!.textContent;
  const enlace = (nombre: string) => [...contenedor.querySelectorAll("a")].find((a) => a.textContent === nombre)!;

  it("entrando directo marca la suya, y atrás vuelve a la otra", async () => {
    await act(async () =>
      raiz.render(
        <MemoryRouter initialEntries={["/tarjeta"]}>
          <Pestanas />
          <Espia />
        </MemoryRouter>,
      ),
    );
    expect(marcada()).toBe("Tarjetas");
    await act(async () => enlace("Gastos").click());
    expect([ruta, marcada()]).toEqual(["/gastos", "Gastos"]);
    await act(async () => void navegar(-1));
    expect([ruta, marcada()]).toEqual(["/tarjeta", "Tarjetas"]);
  });
});
