// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardarAyudante, leerAyudante } from "../../utils/ayudante/almacen";
import { borrarTodo, correrDia, fechaLocal, guardarDias, guardarMetas, guardarPerfil, guardarPesos, type Anotacion, type Momento } from "../../utils/comidasGuardadas";
import { lunesDe } from "../../utils/ayudante/foco";
import Progreso from "./Progreso";

/* Progreso (openspec fitness-progreso-y-cuidado). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../../api/client", () => ({
  obtenerCortes: () => Promise.resolve({ cortes: [] }),
  obtenerFrutasYVerduras: () => Promise.resolve({ alimentos: [] }),
  obtenerPlatos: () => Promise.resolve([]),
  obtenerPreciosDeReferencia: () => Promise.resolve(null),
}));

const SUPREMA = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };
const parte = (id: string, gramos: number, momento: Momento | undefined = "almuerzo", nombre = "Suprema"): Anotacion => ({ id, nombre, origen: "corte", gramos, por100: SUPREMA, momento });
const HOY = () => fechaLocal();
const AYER = () => correrDia(fechaLocal(), -1);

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
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre || b.getAttribute("aria-label") === nombre)!;
const tocar = (b: HTMLElement) => act(async () => b.click());
const seccion = (nombre: string) => contenedor.querySelector<HTMLElement>(`section[aria-label="${nombre}"]`)!;

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <Progreso />
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

describe("el foco de la semana", () => {
  it("propuesto: se puede sumar, y recién ahí cuenta los días", async () => {
    guardarDias({ [HOY()]: [parte("a", 200)] });
    await mostrar();
    expect(texto()).toContain("Esta semana:");
    expect(boton("Otro foco")).toBeDefined();
    expect(boton("Sin foco")).toBeDefined();
    await tocar(boton("Me sumo"));
    expect(leerAyudante().foco?.habito).toBeTruthy();
    expect(seccion("Foco de la semana").textContent).toContain("de 7");
    expect(boton("Cambiar")).toBeDefined();
  });

  it("aceptado: marca los días cumplidos, con los otros vacíos", async () => {
    guardarAyudante({ ...leerAyudante(), foco: { semana: lunesDe(HOY()), habito: "proteina-almuerzo" } });
    guardarDias({ [HOY()]: [parte("a", 200)] });
    await mostrar();
    expect(contenedor.querySelector('[data-testid="cumplimiento"]')!.textContent).toBe("1 de 7");
    expect(contenedor.querySelectorAll(".fit-marcas .fit-si")).toHaveLength(1);
    expect(texto()).toContain("de proteína en el almuerzo");
    expect(texto()).toContain("(hoy): cumplido");
  });

  it("se cambia desde la hoja, y sin foco cuenta los días anotados", async () => {
    guardarAyudante({ ...leerAyudante(), foco: { semana: lunesDe(HOY()), habito: "verduras" } });
    guardarDias({ [HOY()]: [parte("a", 200)] });
    await mostrar();
    await tocar(boton("Cambiar"));
    expect(contenedor.querySelector('[role="dialog"]')!.textContent).toContain("Tu foco");
    await tocar(boton("Esta semana, sin foco"));
    expect(leerAyudante().foco?.habito).toBeNull();
    expect(contenedor.querySelector('[role="dialog"]')).toBeNull();
    expect(texto()).toContain("estos son los días que anotaste");
    expect(contenedor.querySelector('[data-testid="cumplimiento"]')!.textContent).toBe("1 de 7");
  });

  it("sin mascota queda la barra sola", async () => {
    await mostrar();
    expect(contenedor.querySelector('[data-testid="lienzo"]')).toBeNull();
    expect(seccion("Foco de la semana").querySelector('svg[aria-label^="Una barra"]')).not.toBeNull();
  });
});

describe("la semana y el mes", () => {
  it("tocar un día dice sus calorías por comida, sin comparar con la meta", async () => {
    guardarDias({ [AYER()]: [parte("a", 200, "desayuno"), parte("b", 400)] });
    guardarMetas({ kcal: 2200 });
    await mostrar();
    await tocar(boton("ayer: 990 kcal"));
    const semana = seccion("Tu semana").textContent;
    expect(semana).toContain("990kcalayer");
    expect(semana).toContain("330Desayuno660Almuerzo");
    expect(texto()).not.toMatch(/meta de|menos que|más que|te quedan/i);
  });

  it("un día sin anotar es un palo solo, lo dice sin reto y no cuenta en el promedio", async () => {
    guardarDias({ [HOY()]: [parte("a", 200)], [AYER()]: [parte("b", 400)] });
    await mostrar();
    expect(seccion("Tu semana").textContent).toContain("495kcalpor día, en promedio");
    expect(contenedor.querySelectorAll('[data-testid="dia-vacio"]')).toHaveLength(5);
    expect(contenedor.querySelectorAll('[data-testid="disco-de-pila"]')).toHaveLength(2);
    await tocar(contenedor.querySelector<HTMLButtonElement>('[data-testid="dia-vacio"]')!);
    expect(seccion("Tu semana").textContent).toContain("no anotaste");
  });

  it("lo anotado sin comida va aparte", async () => {
    guardarDias({ [HOY()]: [{ ...parte("a", 200), momento: undefined }] });
    await mostrar();
    expect(seccion("Tu semana").textContent).toContain("330Sin comida");
  });

  it("proteínas y mes están a un toque", async () => {
    guardarDias({ [HOY()]: [parte("a", 400)], [correrDia(HOY(), -20)]: [parte("b", 200)] });
    await mostrar();
    await tocar(boton("Proteínas"));
    expect(seccion("Tu semana").textContent).toContain("124g de proteínapor día, en promedio");
    await tocar(boton("Mes"));
    expect(seccion("Tu mes").textContent).toContain("93g de proteína");
    expect(contenedor.querySelectorAll(".fit-mes button")).toHaveLength(30);
    expect(contenedor.querySelectorAll('[data-testid="disco-del-mes"]')).toHaveLength(2);
    await tocar(boton("hoy: 124 g de proteína"));
    expect(seccion("Tu mes").textContent).toContain("124g de proteínahoy");
  });

  it("los días son botones y con «Reducir movimiento» no se anima nada", async () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    const observar = vi.fn();
    vi.stubGlobal("IntersectionObserver", class { observe = observar; disconnect() {} });
    guardarDias({ [HOY()]: [parte("a", 200)] });
    await mostrar();
    expect(contenedor.querySelectorAll(".fit-tapa button")).toHaveLength(7);
    expect(observar).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    window.matchMedia = original;
  });
});

describe("lo más comido, la racha y el costo", () => {
  it("con menos de tres alimentos muestra los que hay, con icono si no hay foto", async () => {
    guardarDias({ [HOY()]: [parte("a", 200), parte("b", 200)], [AYER()]: [parte("c", 100, "cena", "Banana")] });
    await mostrar();
    const podio = seccion("Lo que más comiste");
    expect(podio.querySelectorAll("figure")).toHaveLength(2);
    expect(podio.querySelectorAll("img")).toHaveLength(0);
    expect(podio.textContent).toContain("2 veces");
    expect(podio.textContent).toContain("Banana");
  });

  it("12 días seguidos, y sin precios no inventa un costo", async () => {
    const dias: Record<string, Anotacion[]> = {};
    for (let i = 0; i < 12; i++) dias[correrDia(HOY(), -i)] = [parte(`d${i}`, 200)];
    guardarDias(dias);
    await mostrar();
    expect(texto()).toContain("12días seguidos anotando");
    expect(texto()).toContain("sin anotaciones con precio");
    expect(seccion("Costo promedio").querySelector("svg")).toBeNull();
  });

  it("si hoy todavía no anotaste, la racha cuenta desde ayer; un hueco la corta", async () => {
    guardarDias({ [AYER()]: [parte("a", 200)], [correrDia(HOY(), -2)]: [parte("b", 200)], [correrDia(HOY(), -4)]: [parte("c", 200)] });
    await mostrar();
    expect(texto()).toContain("2días seguidos anotando");
  });
});

describe("tu peso", () => {
  const conPesos = () => {
    const pesos = [80.0, 79.8, 79.9, 79.6, 79.7, 79.5, 81.0];
    guardarPesos(Object.fromEntries(pesos.map((p, i) => [correrDia(HOY(), i - 6), p])));
    guardarPerfil({ sexo: "hombre", nacimiento: 1996, altura: 180, actividad: 2, objetivo: "bajar", peso_meta: 75 });
  };
  const todoLoQueSeLee = () => `${texto()} ${[...contenedor.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).join(" ")}`;

  it("cerrado no hay ningún peso, ni para el lector de pantalla", async () => {
    conPesos();
    await mostrar();
    expect(texto()).toContain("Se ve solo si lo abrís");
    expect(todoLoQueSeLee()).not.toMatch(/kg|kilos|79[,.]|81|75/);
  });

  it("abierto muestra la tendencia, y al cerrarlo se va", async () => {
    conPesos();
    await mostrar();
    const abrir = () => seccion("Tu peso").querySelector("button")!;
    await tocar(abrir());
    expect(texto()).toContain("79,9kilos, promedio de tus últimos 7 pesos");
    expect(contenedor.querySelectorAll('[data-testid="punto-de-peso"]')).toHaveLength(7);
    await tocar(abrir());
    expect(todoLoQueSeLee()).not.toMatch(/kg|79,9/);
  });
});

describe("Progreso sin datos", () => {
  it("lo dice sin cifras inventadas", async () => {
    await mostrar();
    expect(texto()).toContain("Elegí un foco para esta semana");
    expect(texto()).toContain("Acá se apilan tus comidas");
    expect(contenedor.querySelectorAll('[data-testid="dia-vacio"]')).toHaveLength(7);
    expect(seccion("Lo que más comiste")).toBeNull();
    expect(seccion("Días seguidos")).toBeNull();
    expect(boton("Mis metas y objetivo")).toBeDefined();
    await tocar(seccion("Tu peso").querySelector("button")!);
    expect(texto()).toContain("Todavía no anotaste tu peso");
  });
});
