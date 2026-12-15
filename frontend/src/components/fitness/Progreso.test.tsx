// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { borrarTodo, correrDia, fechaLocal, guardarDias, guardarMetas, type Anotacion } from "../../utils/comidasGuardadas";
import Progreso from "./Progreso";

/* Progreso (openspec seccion-fitness). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SUPREMA = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };
const parte = (id: string, gramos: number): Anotacion => ({ id, nombre: "Suprema", origen: "corte", gramos, por100: SUPREMA, momento: "almuerzo" });

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  borrarTodo();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <Progreso />
      </MemoryRouter>,
    );
  });
}

describe("Progreso", () => {
  it("12 días anotados seguidos dicen 12 días seguidos anotando", async () => {
    const dias: Record<string, Anotacion[]> = {};
    for (let i = 0; i < 12; i++) dias[correrDia(fechaLocal(), -i)] = [parte(`d${i}`, 200)];
    guardarDias(dias);
    await mostrar();
    expect(texto()).toContain("12días seguidos anotando");
  });

  it("si hoy todavía no anotaste, la racha cuenta desde ayer", async () => {
    guardarDias({ [correrDia(fechaLocal(), -1)]: [parte("a", 200)], [correrDia(fechaLocal(), -2)]: [parte("b", 200)] });
    await mostrar();
    expect(texto()).toContain("2días seguidos anotando");
  });

  it("un día sin anotar corta la racha", async () => {
    guardarDias({ [fechaLocal()]: [parte("a", 200)], [correrDia(fechaLocal(), -2)]: [parte("b", 200)] });
    await mostrar();
    expect(texto()).toContain("1día seguido anotando");
  });

  it("la semana con dos días vacíos no los cuenta y marca la meta", async () => {
    const dias: Record<string, Anotacion[]> = {};
    for (let i = 0; i < 5; i++) dias[correrDia(fechaLocal(), -i)] = [parte(`s${i}`, 400)];
    guardarDias(dias);
    guardarMetas({ proteinas: 140 });
    await mostrar();
    expect(texto()).toContain("Esta semana promediaste 124 g de proteína, 16 menos que tu meta (5 días anotados)");
    expect(texto()).toContain("Este mes promediaste 124 g de proteína, 16 menos que tu meta (5 días anotados)");
    expect(contenedor.querySelectorAll('[data-testid="dia-vacio"]').length).toBeGreaterThanOrEqual(2);
    expect(contenedor.querySelector('[data-testid="linea-de-meta"]')).not.toBeNull();
  });

  it("sin anotaciones lo dice, sin ceros inventados", async () => {
    await mostrar();
    expect(texto()).toContain("Todavía no anotaste nada esta semana");
    expect(texto()).toContain("0días seguidos anotando");
  });
});
