// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerNutricionDelProducto, obtenerTablaDeUsuarios } from "../api/client";
import type { CortesRespuesta, FrescosRespuesta, NutricionProducto, ProductoDetalle } from "../types";
import { borrarTodo } from "../utils/comidasGuardadas";
import { pedir } from "../api/cuentas";
import { ContextoCuenta, CUENTA_APAGADA } from "../contexto/cuenta";
import ComidasPage from "./ComidasPage";

/* Mis comidas (openspec registro-de-comidas). */

vi.mock("../api/cuentas", () => ({ pedir: vi.fn() }));

vi.mock("../api/client", () => ({
  obtenerCortes: vi.fn(),
  obtenerFrutasYVerduras: vi.fn(),
  buscarProductos: vi.fn(),
  obtenerNutricionDelProducto: vi.fn(),
  obtenerTablaDeUsuarios: vi.fn(),
  obtenerProducto: vi.fn(),
}));

// La camara no existe en jsdom: el lector "lee" un codigo al tocar un boton.
vi.mock("../components/Escaner", () => ({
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
          <ComidasPage />
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    );
  });
  // El lector de codigos es diferido.
  await act(async () => {});
}

async function anotarSuprema(gramos: string) {
  await tocar(boton("Anotar una comida"));
  await tocar(boton("Pechuga sin piel (suprema)"));
  await tocar(campo('input[value="cocido"]'));
  await escribir(campo('input[name="gramos"]'), gramos);
  await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
}

describe("Mis comidas", () => {
  it("la primera visita no muestra frases de meta y nombra las fuentes", async () => {
    await mostrar();
    expect(texto()).toContain("Anotá lo que comés");
    expect(texto()).not.toContain("Te faltan");
    expect(texto()).toContain("USDA FoodData Central");
    expect(texto()).toContain("Open Food Facts (ODbL)");
  });

  it("anotar una suprema cocida y cambiarle los gramos", async () => {
    await mostrar();
    await anotarSuprema("150");
    expect(texto()).toContain("Hoy sumás 248 kcal y 46,5 g de proteína");
    expect(texto()).toContain("Valor de referencia del USDA");

    await escribir(campo('input[aria-label^="Gramos de"]'), "100");
    expect(texto()).toContain("165 kcal · 31 g de proteína");
    await escribir(campo('input[aria-label^="Gramos de"]'), "5000");
    expect(texto()).toContain("Los gramos van de 1 a 2000.");
    expect(texto()).toContain("165 kcal · 31 g de proteína");
  });

  it("dos bananas medianas: 236 g, 210 kcal, y se anotan con su nombre", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await tocar(boton("Banana"));
    const cantidad = contenedor.querySelector<HTMLSelectElement>('select[name="cantidad"]')!;
    await act(async () => {
      cantidad.value = "2";
      cantidad.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(texto()).toContain("2 bananas medianas = 236 g");
    expect(texto()).toContain("210 kcal");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
    expect(texto()).toContain("2 bananas medianas");
    expect(campo('input[aria-label^="Gramos de"]').value).toBe("236");
    // Cambiar los gramos a mano saca el nombre de la unidad: ya no es esa cuenta.
    await escribir(campo('input[aria-label^="Gramos de"]'), "100");
    expect(texto()).not.toContain("2 bananas medianas");
  });

  it("media palta: 101 g", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await tocar(boton("Palta"));
    const cantidad = contenedor.querySelector<HTMLSelectElement>('select[name="cantidad"]')!;
    await act(async () => {
      cantidad.value = "0.5";
      cantidad.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(texto()).toContain("½ palta = 101 g");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);
    expect(texto()).toContain("½ palta");
    expect(campo('input[aria-label^="Gramos de"]').value).toBe("101");
  });

  it("buscar sin tilde encuentra la fruta con tilde", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await escribir(campo('input[type="search"]'), "anana");
    expect(boton("Ananá")).toBeDefined();
    expect(boton("Palta")).toBeUndefined();
  });

  it("sin unidades se anota en gramos; sin la API de frescos igual anda", async () => {
    vi.mocked(obtenerFrutasYVerduras).mockRejectedValue(new Error("caído"));
    await mostrar();
    await tocar(boton("Anotar una comida"));
    expect(boton("Pechuga sin piel (suprema)")).toBeDefined();
    expect(boton("Banana")).toBeUndefined();
  });

  it("no deja anotar gramos fuera de rango", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await tocar(boton("Pechuga sin piel (suprema)"));
    await tocar(campo('input[value="crudo"]'));
    await escribir(campo('input[name="gramos"]'), "0");
    expect(texto()).toContain("Los gramos van de 1 a 2000.");
    expect(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!.disabled).toBe(true);
  });

  it("crudo o cocido se elige la primera vez y se recuerda", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await tocar(boton("Vacío"));
    expect(contenedor.querySelectorAll("input[type=radio]:checked")).toHaveLength(0);
    expect(texto()).toContain("Sin la grasa de afuera.");
    await tocar(campo('input[value="cocido"]'));
    await escribir(campo('input[name="gramos"]'), "200");
    await tocar(contenedor.querySelector<HTMLButtonElement>('form button[type="submit"]')!);

    await tocar(boton("Anotar una comida"));
    await tocar(boton("Vacío"));
    expect(campo('input[value="cocido"]').checked).toBe(true);
  });

  it("con meta de proteína dice cuánto falta", async () => {
    await mostrar();
    await tocar(boton("Poner una meta diaria"));
    await escribir(campo('input[name="meta-proteinas"]'), "140");
    await tocar(boton("Guardar metas"));
    await anotarSuprema("150");
    expect(texto()).toContain("Te faltan 93,5 g de proteína");
  });

  it("escanear un producto sin tabla ofrece cargarla", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
    await tocar(boton("📷 Escanear"));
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
    await tocar(boton("Anotar una comida"));
    await tocar(boton("📷 Escanear"));
    await act(async () => {});
    await tocar(boton("leer código"));
    expect(texto()).toContain("Tabla de Open Food Facts");
    expect(campo('input[name="gramos"]')).toBeTruthy();
  });

  it("una tabla que no cierra no se guarda; la buena, sí, sin botón de compartir", async () => {
    await mostrar();
    await tocar(boton("Anotar una comida"));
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
    expect(texto()).toContain("Anotá lo que comés");
    expect(window.localStorage.getItem("changuito.comidas.v1")).toBeNull();
  });

  it("compartir sin sesión pide iniciarla y no manda la tabla", async () => {
    vi.mocked(obtenerCortes).mockResolvedValue({ ...CORTES, tablas_compartidas: true });
    await mostrar({ ...CUENTA_APAGADA, activo: true });
    await tocar(boton("Anotar una comida"));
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
    await tocar(boton("Anotar una comida"));
    await tocar(boton("📷 Escanear"));
    await act(async () => {});
    await tocar(boton("leer código"));
    expect(texto()).toContain("Cargada por usuarios, coinciden 2 personas");
  });
});
