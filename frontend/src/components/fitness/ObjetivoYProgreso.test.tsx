// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { anotarPeso, borrarTodo, correrDia, fechaLocal, guardarDias, guardarMetas, guardarPerfil, guardarPesos, leerMetas, leerPerfil, leerPesos, type Anotacion } from "../../utils/comidasGuardadas";
import Progreso from "./Progreso";

/* Objetivo y progreso (openspec objetivo-y-progreso): las pantallas. */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
const campo = (nombre: string) => contenedor.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${nombre}"]`)!;
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre)!;

async function tocar(elemento: HTMLElement) {
  await act(async () => elemento.click());
}

async function escribir(nombre: string, valor: string) {
  const el = campo(nombre);
  await act(async () => {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, valor);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
}

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <Progreso />
      </MemoryRouter>,
    );
  });
  // El peso esta cerrado hasta que se abre (openspec fitness-progreso-y-cuidado).
  await tocar(contenedor.querySelector<HTMLButtonElement>('section[aria-label="Tu peso"] > button')!);
}

async function llenarPerfil(nacimiento: string) {
  await tocar(boton("Mis metas y objetivo"));
  await escribir("sexo", "hombre");
  await escribir("nacimiento", nacimiento);
  await escribir("altura", "180");
  await escribir("peso-perfil", "80");
  await escribir("actividad", "2");
  await escribir("objetivo", "bajar");
  await tocar(boton("Ver mis metas sugeridas"));
}

const anioDeHoy = new Date().getFullYear();

describe("sugerencia de metas", () => {
  it("la sugerencia muestra la cuenta y no cambia nada hasta que se acepta", async () => {
    guardarMetas({ kcal: 1800 });
    await mostrar();
    await llenarPerfil(String(anioDeHoy - 30));
    expect(texto()).toContain("Estimación");
    expect(texto()).toContain("2.207 kcal");
    expect(texto()).toContain("128 g");
    expect(texto()).toContain("Mifflin-St Jeor");
    expect(boton("Aceptar")).toBeDefined();
    expect(boton("Editar")).toBeDefined();
    // Sin aceptar, la meta sigue como estaba y no se guardó el perfil.
    expect(leerMetas()).toEqual({ kcal: 1800 });
    expect(leerPerfil()).toBeNull();
  });

  it("rechazada: Ahora no deja las metas como estaban", async () => {
    guardarMetas({ kcal: 1800 });
    await mostrar();
    await llenarPerfil(String(anioDeHoy - 30));
    await tocar(boton("Ahora no"));
    expect(leerMetas()).toEqual({ kcal: 1800 });
    expect(leerPerfil()).toBeNull();
    expect(contenedor.querySelector('form[aria-label="Objetivo y perfil"]')).toBeNull();
  });

  it("aceptada: guarda las metas, el perfil y el peso de hoy", async () => {
    await mostrar();
    await llenarPerfil(String(anioDeHoy - 30));
    await tocar(boton("Aceptar"));
    expect(leerMetas()).toMatchObject({ kcal: 2207, proteinas: 128 });
    expect(leerPerfil()).toMatchObject({ sexo: "hombre", altura: 180, actividad: 2, objetivo: "bajar" });
    expect(leerPesos()).toEqual({ [fechaLocal()]: 80 });
  });

  it("Editar deja cambiar las metas antes de guardarlas", async () => {
    await mostrar();
    await llenarPerfil(String(anioDeHoy - 30));
    await tocar(boton("Editar"));
    expect(campo("sugerida-kcal").value).toBe("2207");
    await escribir("sugerida-kcal", "2300");
    await tocar(boton("Guardar mis metas"));
    expect(leerMetas()).toMatchObject({ kcal: 2300, proteinas: 128 });
  });

  it("un menor de edad no recibe metas y no se guarda nada", async () => {
    await mostrar();
    await llenarPerfil(String(anioDeHoy - 16));
    expect(texto()).toContain("consultar a un médico o a un nutricionista");
    expect(texto()).not.toContain("Estimación");
    expect(contenedor.querySelector('section[aria-label="Metas sugeridas"]')).toBeNull();
    expect(leerMetas()).toEqual({});
    expect(leerPerfil()).toBeNull();
    expect(leerPesos()).toEqual({});
  });

  it("embarazo o lactancia tampoco recibe metas", async () => {
    await mostrar();
    await tocar(boton("Mis metas y objetivo"));
    await escribir("sexo", "mujer");
    await escribir("nacimiento", String(anioDeHoy - 30));
    await escribir("altura", "165");
    await escribir("peso-perfil", "65");
    await act(async () => campo("embarazo").click());
    await tocar(boton("Ver mis metas sugeridas"));
    expect(texto()).toContain("embarazo y la lactancia");
    expect(contenedor.querySelector('section[aria-label="Metas sugeridas"]')).toBeNull();
  });

  it("pide los datos que faltan en vez de inventarlos", async () => {
    await mostrar();
    await tocar(boton("Mis metas y objetivo"));
    await tocar(boton("Ver mis metas sugeridas"));
    expect(texto()).toContain("Elegí tu sexo");
  });
});

describe("peso", () => {
  it("un segundo peso del mismo día reemplaza al primero", async () => {
    await mostrar();
    await tocar(boton("Anotar el peso de hoy"));
    await escribir("peso", "80");
    await tocar(boton("Anotar peso"));
    expect(texto()).toContain("Hoy: 80 kg");
    await tocar(boton("Hoy: 80 kg. Cambiar"));
    await escribir("peso", "79,6");
    await tocar(boton("Anotar peso"));
    expect(texto()).toContain("Hoy: 79,6 kg");
    expect(leerPesos()).toEqual({ [fechaLocal()]: 79.6 });
    expect(contenedor.querySelectorAll('[data-testid="punto-de-peso"]')).toHaveLength(1);
  });

  it("un peso imposible no se guarda y dice el rango", async () => {
    await mostrar();
    await tocar(boton("Anotar el peso de hoy"));
    await escribir("peso", "20");
    await tocar(boton("Anotar peso"));
    expect(texto()).toContain("El peso va de 30 a 300 kg");
    expect(leerPesos()).toEqual({});
  });

  it("con pesos y objetivo dice la tendencia, el ritmo y cuándo llega", async () => {
    const hoy = fechaLocal();
    // 15 días bajando 0,5 kg por semana: de 80 a 79 kg.
    const pesos = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [correrDia(hoy, i - 14), Math.round((80 - (i * 0.5) / 7) * 10) / 10]));
    guardarPesos(pesos);
    guardarPerfil({ sexo: "hombre", nacimiento: anioDeHoy - 30, altura: 180, actividad: 2, objetivo: "bajar", peso_meta: 75 });
    await mostrar();
    expect(texto()).toContain("kilos, promedio de tus últimos 7 pesos");
    expect(texto()).toContain("Objetivo: bajar a 75 kg");
    expect(texto()).toMatch(/Bajás 0,\d kg por semana\. A este ritmo llegás a 75 kg en \d+ semanas/);
    expect(contenedor.querySelector('[data-testid="linea-de-tendencia"]')).not.toBeNull();
  });

  it("con el ritmo en contra lo dice y no da fecha", async () => {
    const hoy = fechaLocal();
    guardarPesos(Object.fromEntries(Array.from({ length: 15 }, (_, i) => [correrDia(hoy, i - 14), 80 + i * 0.1])));
    guardarPerfil({ sexo: "hombre", nacimiento: anioDeHoy - 30, altura: 180, actividad: 2, objetivo: "bajar", peso_meta: 75 });
    await mostrar();
    expect(texto()).toMatch(/Subís 0,\d kg por semana\./);
    expect(texto()).not.toContain("al revés");
    expect(texto()).not.toContain("A este ritmo");
  });
});

describe("ajuste con tus datos", () => {
  const comida = (kcal: number): Anotacion[] => [{ id: "x", nombre: "Algo", origen: "propio", gramos: 100, por100: { kcal, proteinas: 0, hidratos: 0, grasas: 0 } }];

  function veintiun() {
    const hoy = fechaLocal();
    const dias: Record<string, Anotacion[]> = {};
    const pesos: Record<string, number> = {};
    for (let i = 0; i < 21; i++) {
      const f = correrDia(hoy, i - 20);
      dias[f] = comida(2200);
      pesos[f] = i < 14 ? 81 : 79.8;
    }
    guardarDias(dias);
    guardarPesos(pesos);
    guardarPerfil({ sexo: "hombre", nacimiento: anioDeHoy - 30, altura: 180, actividad: 2, objetivo: "mantener" });
    guardarMetas({ kcal: 2400 });
  }

  it("propone ajustar la meta con la cuenta a la vista y la cambia solo con el OK", async () => {
    veintiun();
    await mostrar();
    expect(texto()).toContain("¿ajustamos tu meta?");
    expect(texto()).toContain("2.640 kcal");
    expect(texto()).toContain("Tu meta usaba 2.400");
    expect(leerMetas().kcal).toBe(2400);
    await tocar(boton("Ajustar mi meta"));
    expect(leerMetas().kcal).toBe(2640);
    expect(texto()).not.toContain("¿ajustamos tu meta?");
  });

  it("Dejarla como está no cambia la meta y el aviso no vuelve enseguida", async () => {
    veintiun();
    await mostrar();
    await tocar(boton("Dejarla como está"));
    expect(leerMetas().kcal).toBe(2400);
    expect(texto()).not.toContain("¿ajustamos tu meta?");
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await mostrar();
    expect(texto()).not.toContain("¿ajustamos tu meta?");
  });

  it("sin 14 días con peso y comidas no propone nada", async () => {
    const hoy = fechaLocal();
    for (let i = 0; i < 5; i++) anotarPeso(correrDia(hoy, -i), 80);
    guardarPerfil({ sexo: "hombre", nacimiento: anioDeHoy - 30, altura: 180, actividad: 2, objetivo: "mantener" });
    guardarMetas({ kcal: 2400 });
    await mostrar();
    expect(texto()).not.toContain("¿ajustamos tu meta?");
  });
});
