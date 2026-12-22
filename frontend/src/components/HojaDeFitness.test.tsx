// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Hoja from "./HojaDeFitness";

/* La hoja comun (openspec fitness-con-estilo-nuevo). */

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

function Prueba({ dos = false }: { dos?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const [otra, setOtra] = useState(false);
  return (
    <>
      <button onClick={() => setAbierta(true)}>abrir</button>
      {abierta && (
        <Hoja etiqueta="Prueba" onCerrar={() => setAbierta(false)}>
          <button onClick={() => dos && setOtra(true)}>primero</button>
          <button>último</button>
          {otra && (
            <Hoja etiqueta="Encima" onCerrar={() => setOtra(false)}>
              <button>adentro</button>
            </Hoja>
          )}
        </Hoja>
      )}
    </>
  );
}

const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === nombre)!;
const tocar = (b: HTMLElement) =>
  act(async () => {
    b.focus();
    b.click();
  });
const tecla = (key: string, shiftKey = false) => act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, cancelable: true })));
const dialogos = () => contenedor.querySelectorAll('[role="dialog"]');

describe("Hoja", () => {
  it("toma el foco, lo atrapa y lo devuelve al cerrar con Escape; la página queda quieta", async () => {
    await act(async () => raiz.render(<Prueba />));
    await tocar(boton("abrir"));
    expect(document.activeElement).toBe(dialogos()[0]);
    expect(document.body.style.overflow).toBe("hidden");

    boton("último").focus();
    await tecla("Tab");
    expect(document.activeElement).toBe(boton("primero"));
    await tecla("Tab", true);
    expect(document.activeElement).toBe(boton("último"));

    await tecla("Escape");
    expect(dialogos()).toHaveLength(0);
    expect(document.activeElement).toBe(boton("abrir"));
    expect(document.body.style.overflow).toBe("");
  });

  it("con una hoja encima, Escape cierra solo la de arriba", async () => {
    await act(async () => raiz.render(<Prueba dos />));
    await tocar(boton("abrir"));
    await tocar(boton("primero"));
    expect(dialogos()).toHaveLength(2);
    await tecla("Escape");
    expect(dialogos()).toHaveLength(1);
    expect(document.body.style.overflow).toBe("hidden");
  });
});
