// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerNutricionDelProducto, obtenerPlatos, obtenerTablaDeUsuarios } from "../../api/client";
import type { CortesRespuesta, FrescosRespuesta, NutricionProducto, ProductoDetalle } from "../../types";
import { borrarTodo, correrDia, fechaLocal, guardarComidasGuardadas, guardarDias, type Anotacion } from "../../utils/comidasGuardadas";
import { pedir } from "../../api/cuentas";
import { ContextoCuenta, CUENTA_APAGADA } from "../../contexto/cuenta";
import Hoy from "./Hoy";

/* Mis comidas (openspec registro-de-comidas). */

vi.mock("../../api/cuentas", () => ({ pedir: vi.fn() }));
// Las cifras de Hoy cuentan hacia arriba; aca se leen ya en su valor final.
vi.mock("../../contexto/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));

vi.mock("../../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  obtenerPlatos: vi.fn(),
  obtenerPreciosDeReferencia: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerTablaDeUsuarios: vi.fn(),
  obtenerProducto: vi.fn(),
}));

// La camara no existe en jsdom: el lector "lee" un codigo al tocar un boton.
vi.mock("../Escaner", () => ({
  default: ({ onLeido }: { onLeido: (codigo: string, p: ProductoDetalle | null) => void }) => (
    <button
      type="button"
      onClick={() =>
        onLeido("7790000000017", { id_producto: "7790000000017", descripcion: "GALLETITAS SURTIDAS 300G", marca: null } as ProductoDetalle)
      }
    >
      leer código
    </button>
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CORTES: CortesRespuesta = {
  fecha: "2026-12-15",
  fuente: "USDA FoodData Central, SR Legacy",
  licencia: "Dominio público",
  umbrales: { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 },
  tablas_compartidas: false,
  cortes: [
    {
      clave: "pollo-pechuga-sin-piel",
      nombre: "Pechuga sin piel (suprema)",
      grupo: "Pollo",
      crudo: { kcal: 120, proteinas: 22.5, hidratos: 0, grasas: 2.6 },
      cocido: { como: "al horno", kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 },
    },
    {
      clave: "vaca-nalga",
      nombre: "Nalga",
      grupo: "Carne vacuna",
      crudo: { kcal: 150, proteinas: 22, hidratos: 0, grasas: 6 },
    },
    {
      clave: "vaca-vacio",
      nombre: "Vacío",
      grupo: "Carne vacuna",
      nota: "Sin la grasa de afuera.",
      crudo: { kcal: 140, proteinas: 21, hidratos: 0, grasas: 6 },
      cocido: { como: "a la parrilla", kcal: 190, proteinas: 28, hidratos: 0, grasas: 8 },
    },
  ],
};

const FRESCOS: FrescosRespuesta = {
  fecha: "2026-12-15",
  fuente: "USDA FoodData Central, SR Legacy",
  licencia: "Dominio público",
  umbrales: CORTES.umbrales,
  alimentos: [
    {
      clave: "banana",
      nombre: "Banana",
      grupo: "Frutas",
      desperdicio: { porcentaje: 36, que: "cáscara" },
      crudo: {
        kcal: 89,
        proteinas: 1.1,
        hidratos: 20.2,
        grasas: 0.3,
        unidades: [
          { nombre: "1 mediana", gramos: 118 },
          { nombre: "1 grande", gramos: 136 },
        ],
      },
    },
    {
      clave: "palta",
      nombre: "Palta",
      grupo: "Frutas",
      crudo: { kcal: 160, proteinas: 2, hidratos: 1.8, grasas: 14.7, fibra: 6.7, unidades: [{ nombre: "1 palta", gramos: 201 }] },
    },
    { clave: "ananá", nombre: "Ananá", grupo: "Frutas", crudo: { kcal: 50, proteinas: 0.5, hidratos: 11.8, grasas: 0.1 } },
  ],
};

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  borrarTodo();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(obtenerCortes).mockResolvedValue(CORTES);
  vi.mocked(obtenerFrutasYVerduras).mockResolvedValue(FRESCOS);
  vi.mocked(obtenerPlatos).mockResolvedValue([]);
  vi.mocked(buscarProductos).mockResolvedValue([]);
  vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ tabla: null } as NutricionProducto);
  vi.mocked(obtenerTablaDeUsuarios).mockResolvedValue({ tabla: null, fuente: null, personas: 0 });
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

const texto = () => (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
const campo = (selector: string) => contenedor.querySelector<HTMLInputElement>(selector)!;
const boton = (nombre: string) =>
  [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre || b.getAttribute("aria-label") === nombre)!;

async function tocar(elemento: HTMLElement) {
  await act(async () => elemento.click());
}

async function escribir(input: HTMLInputElement, valor: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function mostrar(cuenta = CUENTA_APAGADA) {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoCuenta.Provider value={cuenta}>
          <Hoy />
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    );
  });
  // El lector de codigos es diferido.
  await act(async () => {});
}

/** Abre "Anotar" desde el disco de una comida. */
const abrir = (comida = "al almuerzo") => tocar([...contenedor.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.startsWith(`Sumar ${comida}`))!);
/** Lo comido, como lista: ahi estan los gramos de cada alimento. */
const verTodo = () => tocar(boton("Ver todo"));

async function anotarSuprema(gramos: string) {
  await abrir();
  await tocar(boton("Pechuga sin piel (suprema)"));
  await tocar(campo('input[value="cocido"]'));
  await escribir(campo('input[name="gramos"]'), gramos);
  await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
}

describe("Mis comidas", () => {
  it("la primera visita no muestra frases de meta y nombra las fuentes", async () => {
    await mostrar();
    expect(texto()).toContain("Cargá el primer disco");
    expect(texto()).not.toContain("de tu meta");
    expect(texto()).toContain("USDA FoodData Central");
    expect(texto()).toContain("Open Food Facts (ODbL)");
  });

  it("anotar una suprema cocida y cambiarle los gramos", async () => {
    await mostrar();
    await anotarSuprema("150");
    expect(texto()).toContain("248 kcal");
    expect(texto()).toContain("46,5 gProteínas");
    await verTodo();
    expect(texto()).toContain("Valor de referencia del USDA");

    await escribir(campo('input[aria-label^="Gramos de"]'), "100");
    expect(texto()).toContain("165 kcal · 31 g de proteína");
    await escribir(campo('input[aria-label^="Gramos de"]'), "5000");
    expect(texto()).toContain("Los gramos van de 1 a 2000.");
    expect(texto()).toContain("165 kcal · 31 g de proteína");
  });

  it("dos bananas medianas: 236 g, 210 kcal, y se anotan con su nombre", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Banana"));
    const cantidad = contenedor.querySelector<HTMLSelectElement>('select[name="cantidad"]')!;
    await act(async () => {
      cantidad.value = "2";
      cantidad.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(texto()).toContain("2 bananas medianas = 236 g");
    expect(texto()).toContain("210 kcal");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
    await verTodo();
    expect(texto()).toContain("2 bananas medianas");
    expect(campo('input[aria-label^="Gramos de"]').value).toBe("236");
    // Cambiar los gramos a mano saca el nombre de la unidad: ya no es esa cuenta.
    await escribir(campo('input[aria-label^="Gramos de"]'), "100");
    expect(texto()).not.toContain("2 bananas medianas");
  });

  it("media palta: 101 g", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Palta"));
    const cantidad = contenedor.querySelector<HTMLSelectElement>('select[name="cantidad"]')!;
    await act(async () => {
      cantidad.value = "0.5";
      cantidad.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(texto()).toContain("½ palta = 101 g");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
    await verTodo();
    expect(texto()).toContain("½ palta");
    expect(campo('input[aria-label^="Gramos de"]').value).toBe("101");
  });

  it("buscar sin tilde encuentra la fruta con tilde", async () => {
    await mostrar();
    await abrir();
    await escribir(campo('input[type="search"]'), "anana");
    expect(boton("Ananá")).toBeDefined();
    expect(boton("Palta")).toBeUndefined();
  });

  it("sin unidades se anota en gramos; sin la API de frescos igual anda", async () => {
    vi.mocked(obtenerFrutasYVerduras).mockRejectedValue(new Error("caído"));
    await mostrar();
    await abrir();
    expect(boton("Pechuga sin piel (suprema)")).toBeDefined();
    expect(boton("Banana")).toBeUndefined();
  });

  it("no deja anotar gramos fuera de rango", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Pechuga sin piel (suprema)"));
    await tocar(campo('input[value="crudo"]'));
    await escribir(campo('input[name="gramos"]'), "0");
    expect(texto()).toContain("Los gramos van de 1 a 2000.");
    expect(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!.disabled).toBe(true);
  });

  it("crudo o cocido se elige la primera vez y se recuerda", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Vacío"));
    expect(contenedor.querySelectorAll("input[type=radio]:checked")).toHaveLength(0);
    expect(texto()).toContain("Sin la grasa de afuera.");
    await tocar(campo('input[value="cocido"]'));
    await escribir(campo('input[name="gramos"]'), "200");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);

    await abrir();
    await tocar(boton("Vacío"));
    expect(campo('input[value="cocido"]').checked).toBe(true);
  });

  it("con meta de proteína muestra lo anotado contra la meta", async () => {
    await mostrar();
    await tocar(boton("Poner una meta diaria"));
    await escribir(campo('input[name="meta-proteinas"]'), "140");
    await tocar(boton("Guardar metas"));
    await anotarSuprema("150");
    expect(texto()).toContain("46,5 gProteínas de 140");
  });

  it("escanear un producto sin tabla ofrece cargarla", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Código"));
    await act(async () => {});
    await tocar(boton("leer código"));
    expect(texto()).toContain("No tenemos su tabla.");
    await tocar(boton("Cargarla desde el envase"));
    expect(campo('input[name="codigo"]').value).toBe("7790000000017");
    expect(campo('input[name="nombre"]').value).toContain("Galletitas");
    // Con las tablas compartidas apagadas no se pregunta por las de usuarios.
    expect(obtenerTablaDeUsuarios).not.toHaveBeenCalled();
  });

  it("escanear un producto con tabla deja solo poner los gramos", async () => {
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ tabla: { kcal: 450, proteinas: 7 } } as NutricionProducto);
    await mostrar();
    await abrir();
    await tocar(boton("Código"));
    await act(async () => {});
    await tocar(boton("leer código"));
    expect(texto()).toContain("Tabla de Open Food Facts");
    expect(campo('input[name="gramos"]')).toBeTruthy();
  });

  it("una tabla que no cierra no se guarda; la buena, sí, sin botón de compartir", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Cargar un producto del envase"));
    await escribir(campo('input[name="nombre"]'), "Barra");
    for (const [nombre, valor] of [["kcal", "50"], ["proteinas", "20"], ["hidratos", "0"], ["grasas", "10"]]) {
      await escribir(campo(`input[name="${nombre}"]`), valor);
    }
    await tocar(boton("Guardar producto"));
    expect(texto()).toContain("Las calorías no cierran");

    await escribir(campo('input[name="kcal"]'), "170");
    await tocar(boton("Guardar producto"));
    expect(texto()).toContain("Cargado por vos");
    expect(texto()).not.toContain("Compartir la tabla");
  });

  it("si no deja guardar, avisa y sigue", async () => {
    const lleno = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    await mostrar();
    await anotarSuprema("150");
    expect(texto()).toContain("se pierde al cerrar");
    expect(texto()).toContain("248 kcal");
    lleno.mockRestore();
  });

  it("borrar todo vacía el día y las metas", async () => {
    await mostrar();
    await anotarSuprema("150");
    await tocar(boton("Borrar todo lo de Mis comidas"));
    await tocar(boton("Sí, borrar todo"));
    expect(texto()).toContain("Cargá el primer disco");
    expect(window.localStorage.getItem("changuito.comidas.v1")).toBeNull();
  });

  it("compartir sin sesión pide iniciarla y no manda la tabla", async () => {
    vi.mocked(obtenerCortes).mockResolvedValue({ ...CORTES, tablas_compartidas: true });
    await mostrar({ ...CUENTA_APAGADA, activo: true });
    await abrir();
    await tocar(boton("Cargar un producto del envase"));
    for (const [nombre, valor] of [["nombre", "Barra"], ["codigo", "7790000000017"], ["kcal", "170"], ["proteinas", "20"], ["hidratos", "0"], ["grasas", "10"]]) {
      await escribir(campo(`input[name="${nombre}"]`), valor);
    }
    await tocar(boton("Guardar producto"));
    await tocar(boton("Compartir la tabla"));
    expect(texto()).toContain("Para compartir la tabla hay que iniciar sesión.");
    expect(pedir).not.toHaveBeenCalled();
  });

  it("un producto que solo tiene tabla de usuarios lo dice", async () => {
    vi.mocked(obtenerCortes).mockResolvedValue({ ...CORTES, tablas_compartidas: true });
    vi.mocked(obtenerTablaDeUsuarios).mockResolvedValue({ tabla: { kcal: 95, proteinas: 3.1 }, fuente: "usuarios", personas: 2 });
    await mostrar();
    await abrir();
    await tocar(boton("Código"));
    await act(async () => {});
    await tocar(boton("leer código"));
    expect(texto()).toContain("Cargada por usuarios, coinciden 2 personas");
  });
});

/* Comidas de todos los dias (openspec comidas-de-todos-los-dias). */

const SUPREMA = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };
const CAFE = { kcal: 40, proteinas: 2, hidratos: 4, grasas: 2 };
const parte = (id: string, nombre: string, gramos: number, momento?: Anotacion["momento"], por100 = SUPREMA): Anotacion => ({
  id,
  nombre,
  origen: "corte",
  gramos,
  por100,
  ...(momento ? { momento } : {}),
});
const AYER = () => correrDia(fechaLocal(), -1);
const HOY = () => fechaLocal();

describe("Hoy (openspec seccion-fitness)", () => {
  it("con meta de 2.200 kcal y 1.550 en tres comidas dice las calorías, sin comparar", async () => {
    window.localStorage.setItem("changuito.comidas.metas.v1", JSON.stringify({ kcal: 2200 }));
    guardarDias({
      [HOY()]: [
        parte("h1", "Comida", 100, "desayuno", { kcal: 350, proteinas: 10, hidratos: 20, grasas: 5 }),
        parte("h2", "Comida", 100, "almuerzo", { kcal: 800, proteinas: 30, hidratos: 60, grasas: 25 }),
        parte("h3", "Comida", 100, "merienda", { kcal: 400, proteinas: 10, hidratos: 20, grasas: 10 }),
      ],
    });
    await mostrar();
    expect(texto()).toContain("1.550 kcal");
    expect(texto()).toContain("caloríasen 3 comidas");
    expect(texto()).toContain("2.200tu meta");
    expect(texto()).not.toMatch(/te quedan|de tu meta|%/i);
    expect(boton("Sumar al almuerzo, lleva 800 calorías")).toBeDefined();
  });

  it("por encima de la meta se ve igual que cualquier otro día", async () => {
    window.localStorage.setItem("changuito.comidas.metas.v1", JSON.stringify({ kcal: 2200, proteinas: 100 }));
    guardarDias({ [HOY()]: [parte("h1", "Comida", 100, "cena", { kcal: 2350, proteinas: 150, hidratos: 100, grasas: 40 })] });
    await mostrar();
    expect(contenedor.querySelector(".fit-dia p")!.textContent).toBe("caloríasen 1 comida");
    expect(texto()).not.toMatch(/te pasaste|te quedan/i);
  });

  it("sin comidas lo dice, sin restar de la meta", async () => {
    window.localStorage.setItem("changuito.comidas.metas.v1", JSON.stringify({ kcal: 2200 }));
    await mostrar();
    expect(contenedor.querySelector(".fit-dia p")!.textContent).toBe("Todavía sincomidas");
    expect(texto()).not.toMatch(/te quedan/i);
  });

  it("sin meta no inventa un porcentaje y ofrece poner una", async () => {
    guardarDias({ [HOY()]: [parte("h1", "Suprema", 150, "almuerzo")] });
    await mostrar();
    expect(texto()).not.toContain("de tu meta");
    await tocar(boton("Poner una meta diaria"));
    expect(campo('input[name="meta-kcal"]')).not.toBeNull();
  });

  it("los cinco discos se ven siempre y el de la merienda abre Anotar con la merienda elegida", async () => {
    await mostrar();
    for (const m of ["Desayuno", "Almuerzo", "Merienda", "Cena", "Colación"]) expect(texto()).toContain(m);
    await abrir("a la merienda");
    expect(contenedor.querySelector<HTMLSelectElement>('select[name="momento"]')!.value).toBe("merienda");
    expect(contenedor.querySelector('[role="dialog"] h2')?.textContent).toBe("Merienda");
  });

  it("lo que no tiene momento no tiene disco propio", async () => {
    guardarDias({ [HOY()]: [parte("h1", "Suprema", 150)] });
    await mostrar();
    expect(contenedor.querySelectorAll(".fit-disco")).toHaveLength(5);
    expect(contenedor.querySelectorAll(".fit-disco.fit-vacio")).toHaveLength(5);
    expect(texto()).toContain("248 kcal");
  });

  it("en otro día cambian la cifra y el color de la última comida", async () => {
    guardarDias({ [AYER()]: [parte("a1", "Suprema", 150, "cena")] });
    await mostrar();
    const escena = () => contenedor.querySelector<HTMLElement>(".fit-hoy")!;
    expect(texto()).toContain("0 kcal");
    await tocar(boton("Día anterior"));
    expect(texto()).toContain("248 kcal");
    expect(escena().style.getPropertyValue("--sobre")).toBe("#fff");
  });

  it("en Anotar están Código y el buscador; Del súper y Repetir ayer solo si corresponde", async () => {
    await mostrar();
    expect(boton("Repetir ayer")).toBeUndefined();
    await abrir("a la cena");
    expect(boton("Código")).toBeDefined();
    expect(campo('input[type="search"]')).toBeDefined();
    expect(boton("Foto del plato")).toBeUndefined();
    expect(boton("Del súper")).toBeUndefined();
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    guardarDias({ [AYER()]: [parte("a1", "Suprema", 150, "almuerzo")] });
    await mostrar();
    expect(boton("Repetir ayer")).toBeDefined();
  });

  it("Anotar no ofrece foto del plato: se cuenta con palabras", async () => {
    await mostrar();
    await abrir();
    expect(texto()).not.toContain("Foto del plato");
    await tocar(boton("Contar con palabras"));
    expect(contenedor.querySelector('input[aria-label="Contalo con palabras"]')).not.toBeNull();
  });
});

describe("Mis comidas, de todos los días", () => {
  it("repetir lo de ayer copia todo y se deshace", async () => {
    guardarDias({
      [AYER()]: [
        parte("a1", "Café con leche", 200, "desayuno", CAFE),
        parte("a2", "Suprema", 150, "almuerzo"),
        parte("a3", "Viejo", 50),
      ],
    });
    await mostrar();
    await tocar(boton("Repetir ayer"));
    await verTodo();
    expect(texto()).toContain("Desayuno");
    expect(texto()).toContain("Almuerzo");
    expect(texto()).toContain("Sin momento");
    expect(contenedor.querySelectorAll('input[aria-label^="Gramos de"]')).toHaveLength(3);
    expect(texto()).toContain("Repetiste lo de ayer");
    await tocar(boton("Deshacer"));
    expect(contenedor.querySelectorAll('input[aria-label^="Gramos de"]')).toHaveLength(0);
    expect(texto()).not.toContain("Deshacer");
  });

  it("repetir solo el desayuno suma sin tocar el almuerzo de hoy", async () => {
    guardarDias({
      [AYER()]: [parte("a1", "Café con leche", 200, "desayuno", CAFE), parte("a2", "Tostadas", 60, "desayuno", CAFE)],
      [HOY()]: [parte("h1", "Suprema", 150, "almuerzo")],
    });
    await mostrar();
    expect(boton("Repetir ayer")).toBeDefined();
    await abrir("al desayuno");
    await tocar(boton("Repetir el desayuno de ayer"));
    await verTodo();
    expect(contenedor.querySelectorAll('input[aria-label^="Gramos de"]')).toHaveLength(3);
    expect(texto()).toContain("Café con leche");
    expect(texto()).toContain("Tostadas");
    expect(texto()).toContain("Suprema");
    await abrir("al desayuno");
    expect(boton("Repetir el desayuno de ayer")).toBeUndefined();
  });

  it("copiar una anotación de otro día a hoy", async () => {
    guardarDias({ [AYER()]: [parte("a1", "Suprema", 150, "almuerzo")] });
    await mostrar();
    await tocar(boton("Día anterior"));
    await verTodo();
    await tocar(boton("Copiar Suprema a hoy"));
    await tocar(boton("Día siguiente"));
    expect(contenedor.querySelectorAll('input[aria-label^="Gramos de"]')).toHaveLength(1);
  });

  it("un frecuente se anota con un toque más, con los gramos de la última vez", async () => {
    const dias: Record<string, Anotacion[]> = {};
    for (let i = 2; i <= 6; i++) dias[correrDia(HOY(), -i)] = [parte(`p${i}`, "Suprema", 200)];
    dias[correrDia(HOY(), -1)] = [parte("u", "Banana", 120)];
    guardarDias(dias);
    await mostrar();
    await abrir();
    expect(texto()).toContain("Recientes");
    await tocar(boton("Suprema, 200 g"));
    expect(campo('input[name="gramos"]').value).toBe("200");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
    expect(texto()).toContain("330 kcal");
  });

  it("una comida guardada se anota con las partes editables", async () => {
    guardarComidasGuardadas([
      { id: "g1", nombre: "Mi desayuno", partes: [parte("x1", "Café con leche", 200, undefined, CAFE), parte("x2", "Tostadas", 60, undefined, CAFE)] },
    ]);
    await mostrar();
    await abrir();
    await tocar(boton("Mi desayuno2 partes"));
    await escribir(campo('input[aria-label="Gramos de Tostadas"]'), "100");
    await tocar(boton("Anotar todo"));
    await verTodo();
    expect(contenedor.querySelectorAll('input[aria-label^="Gramos de"]')).toHaveLength(2);
    expect(campo('input[aria-label="Gramos de Tostadas"]').value).toBe("100");
  });

  it("guardar un momento como comida", async () => {
    guardarDias({ [HOY()]: [parte("h1", "Café con leche", 200, "desayuno", CAFE)] });
    await mostrar();
    await verTodo();
    await tocar(boton("Guardar como comida"));
    await escribir(campo('input[aria-label="Nombre de la comida"]'), "Mi desayuno");
    await tocar(boton("Guardar"));
    await abrir();
    expect(texto()).toContain("Mi desayuno");
  });

  it("metas de hidratos y grasas", async () => {
    guardarDias({ [HOY()]: [parte("h1", "Pan", 270, undefined, { kcal: 250, proteinas: 8, hidratos: 100, grasas: 2 })] });
    await mostrar();
    await tocar(boton("Poner una meta diaria"));
    await escribir(campo('input[name="meta-hidratos"]'), "250");
    await tocar(boton("Guardar metas"));
    expect(texto()).toContain("270 gHidratos de 250");
    expect(texto()).toContain("+20 g");
  });

  describe("el respaldo en la cuenta (openspec comidas-en-la-cuenta)", () => {
    const sesion = (activo: boolean, conCuenta: boolean) =>
      ({ ...CUENTA_APAGADA, activo, cuenta: conCuenta ? ({ uid: "ro", espacio_personal: "p_ro" } as never) : null }) as typeof CUENTA_APAGADA;

    it("sin cuentas prendidas no dice nada del respaldo", async () => {
      await mostrar(sesion(false, false));
      expect(texto()).not.toContain("Respaldado");
      expect(texto()).not.toContain("Solo en este teléfono");
      expect(texto()).toContain("Todo queda en este teléfono");
    });

    it("sin sesión dice que está solo en el teléfono y lleva a iniciar sesión", async () => {
      await mostrar(sesion(true, false));
      expect(texto()).toContain("Solo en este teléfono");
      expect(contenedor.querySelector('a[href="/gastos#cuenta"]')).not.toBeNull();
    });

    it("con sesión dice que está respaldado en la cuenta", async () => {
      await mostrar(sesion(true, true));
      expect(texto()).toContain("Respaldado en tu cuenta");
      expect(texto()).toContain("se copia a tu cuenta");
    });
  });
});

describe("Mis comidas, cuánto te cuesta comer (openspec cuanto-te-cuesta-comer)", () => {
  const anotarElegido = async () => tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
  const cargarPrecio = async (precio: string) => {
    if (boton("Ver todo")) await verTodo();
    await tocar(boton("¿Cuánto pagaste el kilo?"));
    await escribir(campo('input[aria-label^="Cuánto pagaste"]'), precio);
    await tocar(boton("Guardar mi precio"));
  };

  it("un yogur del súper guarda el precio de la cadena: 200 g a $ 4.000 el kilo son $ 800", async () => {
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({
      tabla: { kcal: 60, proteinas: 4 },
      precio_por_kilo: 4000,
      cadena: "Dia",
    } as NutricionProducto);
    await mostrar();
    await abrir();
    await tocar(boton("Código"));
    await act(async () => {});
    await tocar(boton("leer código"));
    await escribir(campo('input[name="gramos"]'), "200");
    expect(texto()).toContain("$ 800 · precio de Dia en tu zona");
    await anotarElegido();
    await verTodo();
    expect(texto()).toContain("$ 800");
    expect(texto()).toContain("$ 4.000 el kilo, precio de Dia en tu zona");
    expect(texto()).toContain("Comer hoy te costó $ 800 (1 de 1 con precio)");
    // Un producto del súper no pide "Tu precio".
    expect(boton("¿Cuánto pagaste el kilo?")).toBeUndefined();
  });

  it("la nalga con \"Tu precio\" cuesta $ 2.800 los 200 g y al día siguiente se recuerda", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Nalga"));
    await tocar(campo('input[name="estado"][value="crudo"]') ?? campo('input[name="gramos"]'));
    await escribir(campo('input[name="gramos"]'), "200");
    await anotarElegido();
    expect(texto()).not.toContain("Comer hoy te costó");
    await cargarPrecio("14.000");
    expect(texto()).toContain("$ 2.800");
    expect(texto()).toContain("$ 14.000 el kilo, tu precio");
    expect(texto()).toContain("Comer hoy te costó $ 2.800 (1 de 1 con precio)");
    // La próxima nalga ya trae el precio.
    await abrir();
    await tocar(boton("Nalga"));
    await escribir(campo('input[name="gramos"]'), "100");
    expect(texto()).toContain("$ 1.400 · tu precio");
  });

  it("un precio fuera de rango no se guarda", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Nalga"));
    await escribir(campo('input[name="gramos"]'), "200");
    await anotarElegido();
    await verTodo();
    await tocar(boton("¿Cuánto pagaste el kilo?"));
    await escribir(campo('input[aria-label^="Cuánto pagaste"]'), "50");
    expect(texto()).toContain("El kilo va de $ 100 a $ 200.000.");
    expect(boton("Guardar mi precio").disabled).toBe(true);
  });

  it("la banana se paga con cáscara: 118 g comidos son 184 g pagados", async () => {
    await mostrar();
    await abrir();
    await tocar(boton("Banana"));
    await anotarElegido();
    await cargarPrecio("2790");
    expect(texto()).toContain("$ 514");
    expect(texto()).toContain("184 g pagados (con cáscara)");
  });

  it("la suprema al horno se paga cruda: 150 g cocidos son 207 g crudos", async () => {
    await mostrar();
    await anotarSuprema("150");
    await cargarPrecio("10000");
    expect(texto()).toContain("$ 2.067");
    expect(texto()).toContain("207 g pagados (crudo, según la proteína)");
  });

  it("con pocas anotaciones con precio el total es parcial", async () => {
    await mostrar();
    await anotarSuprema("150");
    await cargarPrecio("10000");
    for (let i = 0; i < 3; i++) {
      await abrir();
      await tocar(boton("Palta"));
      await anotarElegido();
    }
    expect(texto()).toContain("Total parcial: solo 1 de 4 anotaciones tienen precio");
  });

  it("sin ninguna con precio no se dice nada del costo", async () => {
    await mostrar();
    await anotarSuprema("150");
    expect(texto()).not.toContain("te costó");
    expect(texto()).not.toContain("Total parcial");
  });
});

/* Lo comido como cartas (openspec fitness-con-estilo-nuevo). */

describe("Hoy: el mazo y el detalle", () => {
  const cartas = () => [...contenedor.querySelectorAll<HTMLButtonElement>(".fit-carta")];
  const arriba = () => cartas().find((c) => c.getAttribute("aria-hidden") === "false")!;

  it("la última arriba; las flechas y el teclado la pasan; sin foto va un icono", async () => {
    guardarDias({ [HOY()]: [parte("a", "Suprema", 150, "almuerzo"), parte("b", "Café con leche", 200, "desayuno", CAFE)] });
    await mostrar();
    expect(arriba().textContent).toContain("Café con leche");
    expect(arriba().querySelector(".fit-sin svg")).not.toBeNull();
    expect(texto()).toContain("1 de 2");
    await tocar(boton("Carta siguiente"));
    expect(arriba().textContent).toContain("Suprema");
    await act(async () => void arriba().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
    expect(arriba().textContent).toContain("Café con leche");
  });

  it("con una sola carta las flechas no hacen nada", async () => {
    guardarDias({ [HOY()]: [parte("a", "Suprema", 150, "almuerzo")] });
    await mostrar();
    expect(texto()).toContain("1 de 1");
    expect(boton("Carta siguiente").disabled).toBe(true);
    expect(boton("Carta anterior").disabled).toBe(true);
  });

  it("tocar la carta abre gramos, precio y borrar; los gramos cambian la carta, el disco y el día", async () => {
    guardarDias({ [HOY()]: [parte("a", "Suprema", 150, "almuerzo")] });
    await mostrar();
    await tocar(arriba());
    const hoja = () => contenedor.querySelector('[role="dialog"]')!;
    expect(hoja().getAttribute("aria-label")).toBe("Suprema");
    await escribir(campo('input[aria-label="Gramos de Suprema"]'), "200");
    expect(arriba().textContent).toContain("330 kcal");
    expect(boton("Sumar al almuerzo, lleva 330 calorías")).toBeDefined();
    expect(boton("¿Cuánto pagaste el kilo?")).toBeDefined();
    await tocar(boton("Borrar Suprema"));
    expect(hoja()).toBeNull();
    expect(cartas()).toHaveLength(0);
  });

  it("al anotar se guarda antes, ofrece Deshacer y dos seguidas suman las dos", async () => {
    await mostrar();
    await anotarSuprema("150");
    expect(JSON.parse(window.localStorage.getItem("changuito.comidas.v1")!)[HOY()]).toHaveLength(1);
    expect(texto()).toContain("Anotado en Almuerzo");
    await anotarSuprema("100");
    expect(texto()).toContain("413 kcal");
    await tocar(boton("Deshacer"));
    expect(texto()).toContain("248 kcal");
    expect(cartas()).toHaveLength(1);
  });
});

describe("Hoy: nutrientes, costo y movimiento", () => {
  it("sin meta de un nutriente muestra la cifra sin porcentaje; sin precios no hay costo", async () => {
    window.localStorage.setItem("changuito.comidas.metas.v1", JSON.stringify({ proteinas: 140 }));
    guardarDias({ [HOY()]: [parte("h1", "Suprema", 150, "almuerzo")] });
    await mostrar();
    expect(contenedor.querySelector('[data-testid="arco-proteinas"]')).not.toBeNull();
    expect(contenedor.querySelector('[data-testid="arco-hidratos"]')).toBeNull();
    expect(texto()).toContain("Hidratos");
    expect(contenedor.querySelector(".fit-plata")).toBeNull();
  });

  it("con Reducir movimiento la cifra cambia al anotar, sin esperar ningún golpe", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    await mostrar();
    await anotarSuprema("150");
    expect(contenedor.querySelector(".fit-kcal")!.textContent).toContain("248");
    vi.unstubAllGlobals();
  });
});
