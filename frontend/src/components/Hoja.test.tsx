// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useHoja } from "../contexto/useHoja";
import Hoja from "./Hoja";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Pantalla() {
  const { hoja, abrir, cerrar } = useHoja();
  const navegar = useNavigate();
  return (
    <>
      <button onClick={() => abrir("anotar")}>Anotar</button>
      <button onClick={() => navegar(-1)}>Atrás</button>
      <button onClick={cerrar}>Cerrar de afuera</button>
      {hoja === "anotar" && (
        <Hoja titulo="Anotar un gasto" onCerrar={cerrar}>
          <input aria-label="Monto" />
          <input type="date" aria-label="Fecha" defaultValue="2026-12-22" />
        </Hoja>
      )}
    </>
  );
}

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter initialEntries={["/", "/gastos"]} initialIndex={1}><Pantalla /></MemoryRouter>));
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

const boton = (nombre: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === nombre || b.getAttribute("aria-label") === nombre)!;
const tocar = (nombre: string) => act(() => boton(nombre).click());
const dialogo = () => document.querySelector('[role="dialog"]');
const afuera = () => act(() => document.querySelector<HTMLElement>("[data-afuera]")!.click());
const abrir = () => {
  boton("Anotar").focus();
  tocar("Anotar");
};
function escribir(valor: string) {
  const campo = document.querySelector<HTMLInputElement>('input[aria-label="Monto"]')!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(campo, valor);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("la hoja", () => {
  it("toma el foco, deja la página quieta y lo devuelve al cerrar", () => {
    abrir();
    expect(dialogo()!.contains(document.activeElement)).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    tocar("Cerrar");
    expect(dialogo()).toBeNull();
    expect(document.activeElement).toBe(boton("Anotar"));
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("se cierra con Escape", () => {
    abrir();
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(dialogo()).toBeNull();
  });

  it("se cierra con atrás", () => {
    abrir();
    tocar("Atrás");
    expect(dialogo()).toBeNull();
  });

  it("tocar afuera la cierra solo si no hay nada escrito (la fecha no cuenta)", () => {
    abrir();
    escribir("100");
    afuera();
    expect(dialogo()).not.toBeNull();
    escribir("");
    afuera();
    expect(dialogo()).toBeNull();
  });

  it("cerrar sin una hoja abierta no sale de la pantalla", () => {
    tocar("Cerrar de afuera");
    abrir();
    expect(dialogo()).not.toBeNull();
  });
});
