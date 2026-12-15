// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FotoDelPlato from "./FotoDelPlato";
import { leerPlato } from "../../api/client";
import type { AlimentoFresco, Corte } from "../../types";

vi.mock("../../api/client", () => ({ leerPlato: vi.fn() }));
vi.mock("../../utils/fotos", () => ({ achicarFoto: vi.fn().mockResolvedValue("Zm90bw==") }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const milanesa: AlimentoFresco = {
  clave: "milanesa-de-carne-frita", nombre: "Milanesa de carne, frita", grupo: "Platos",
  crudo: { kcal: 238, proteinas: 27.3, hidratos: 9.6, grasas: 9.2 },
};
const pure: AlimentoFresco = {
  clave: "pure-de-papas", nombre: "Puré de papas", grupo: "Platos",
  crudo: { kcal: 114, proteinas: 2.2, hidratos: 16.4, grasas: 4.1 },
};
const arroz: AlimentoFresco = {
  clave: "arroz-blanco-cocido", nombre: "Arroz blanco cocido", grupo: "Platos",
  crudo: { kcal: 130, proteinas: 2.7, hidratos: 27.8, grasas: 0.3 },
};
const banana: AlimentoFresco = {
  clave: "banana", nombre: "Banana", grupo: "Frutas",
  crudo: { kcal: 89, proteinas: 1.1, hidratos: 20.2, grasas: 0.3 },
};
const pechuga: Corte = {
  clave: "pollo-pechuga", nombre: "Pechuga sin piel", grupo: "Pollo",
  crudo: { kcal: 120, proteinas: 22.5, hidratos: 0, grasas: 2.6 },
  cocido: { como: "al horno", kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 },
};

const umbrales = { maximo_gramos: 100, maximo_suma_macros: 100, tolerancia_kcal_pct: 0.15, tolerancia_kcal: 15 };
const onAnotarTodo = vi.fn();
const onVolver = vi.fn();
let raiz: Root;
let caja: HTMLDivElement;

const boton = (texto: string) => [...caja.querySelectorAll("button")].find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;
const gramos = (nombre: string) => caja.querySelector(`input[aria-label="Gramos de ${nombre}"]`) as HTMLInputElement;

async function escribir(el: HTMLInputElement, texto: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function clic(el: HTMLElement) {
  await act(async () => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
}

async function sacarFoto() {
  const entrada = caja.querySelector("input[type=file]") as HTMLInputElement;
  Object.defineProperty(entrada, "files", { value: [new File(["x"], "p.jpg", { type: "image/jpeg" })], configurable: true });
  await act(async () => {
    entrada.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function montar() {
  await act(async () => {
    raiz.render(<FotoDelPlato cortes={[pechuga]} umbrales={umbrales} frescos={[milanesa, pure, arroz, banana]} propios={[]} onAnotarTodo={onAnotarTodo} onVolver={onVolver} />);
  });
}

const MILANESA_Y_PURE = {
  hay_comida: true,
  partes: [
    { clave: "plato:milanesa-de-carne-frita", nombre: "Milanesa", estado: null, gramos: 150, confianza: "alta" as const },
    { clave: "plato:pure-de-papas", nombre: "Puré", estado: null, gramos: 200, confianza: "media" as const },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  caja = document.createElement("div");
  document.body.appendChild(caja);
  raiz = createRoot(caja);
});
afterEach(() => {
  act(() => raiz.unmount());
  caja.remove();
});

describe("FotoDelPlato", () => {
  it("milanesa con puré: dos partes, el aviso y el total, y no anota nada sola", async () => {
    vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
    await montar();
    await sacarFoto();
    expect(caja.textContent).toContain("Milanesa de carne, frita");
    expect(caja.textContent).toContain("Puré de papas");
    expect(caja.textContent).toContain("Los gramos son una estimación por la foto. Revisalos antes de anotar.");
    // 150 g * 2,38 + 200 g * 1,14 = 357 + 228 = 585
    expect(caja.textContent).toContain("Total: 585 kcal");
    expect(onAnotarTodo).not.toHaveBeenCalled();
  });

  it("corregir los gramos recalcula y se anota con la marca de la foto", async () => {
    vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
    await montar();
    await sacarFoto();
    await escribir(gramos("Milanesa de carne, frita"), "220");
    await clic(boton("Anotar todo"));
    const partes = onAnotarTodo.mock.calls[0][0];
    expect(partes).toHaveLength(2);
    expect(partes[0]).toMatchObject({ nombre: "Milanesa de carne, frita", gramos: 220, desde: "foto", origen: "fresco" });
    expect(partes[0].estado).toBeUndefined();
    expect(partes[0].por100).toEqual(milanesa.crudo);
    expect(partes[1].gramos).toBe(200);
  });

  it("cambiar el alimento toma los valores del elegido y conserva los gramos", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [{ clave: "plato:arroz-blanco-cocido", nombre: "Arroz", estado: null, gramos: 180, confianza: "alta" }],
    });
    await montar();
    await sacarFoto();
    await clic(boton("Cambiar el alimento"));
    await escribir(caja.querySelector("input[type=search]") as HTMLInputElement, "banana");
    await clic(boton("Banana"));
    expect(gramos("Banana").value).toBe("180");
    await clic(boton("Anotar todo"));
    expect(onAnotarTodo.mock.calls[0][0][0]).toMatchObject({ nombre: "Banana", gramos: 180, estado: "crudo", desde: "foto" });
  });

  it("una parte que no está en las bases se registra con los valores estimados por la IA, marcada", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [
        { clave: "plato:milanesa-de-carne-frita", nombre: "Milanesa", estado: null, gramos: 150, confianza: "alta" },
        { clave: null, nombre: "Locro", estado: null, gramos: 300, confianza: "media", estimado: { kcal: 120, proteinas: 6, hidratos: 12, grasas: 5 } },
      ],
    });
    await montar();
    await sacarFoto();
    expect(caja.textContent).toContain("la IA estimó estos valores");
    expect(caja.textContent).not.toContain("Sin valores");
    await clic(boton("Anotar todo"));
    const partes = onAnotarTodo.mock.calls[0][0];
    expect(partes.map((a: { nombre: string }) => a.nombre)).toEqual(["Milanesa de carne, frita", "Locro"]);
    expect(partes[1]).toMatchObject({ origen: "estimado", desde: "foto", gramos: 300, por100: { kcal: 120, proteinas: 6, hidratos: 12, grasas: 5 } });
  });

  it("se pueden editar el nombre, los gramos y los valores de la parte estimada", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [{ clave: null, nombre: "Locro", estado: null, gramos: 300, confianza: "media", estimado: { kcal: 120, proteinas: 6, hidratos: 12, grasas: 5 } }],
    });
    await montar();
    await sacarFoto();
    await escribir(caja.querySelector('input[aria-label="Nombre de la parte"]') as HTMLInputElement, "Locro con chorizo");
    await escribir(caja.querySelector('input[aria-label="Calorías (kcal) de Locro con chorizo"]') as HTMLInputElement, "125");
    await escribir(gramos("Locro con chorizo"), "250");
    await clic(boton("Anotar todo"));
    expect(onAnotarTodo.mock.calls[0][0][0]).toMatchObject({ nombre: "Locro con chorizo", gramos: 250, por100: { kcal: 125, proteinas: 6 } });
  });

  it("valores editados que no cierran frenan Anotar todo y dicen por qué", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [{ clave: null, nombre: "Locro", estado: null, gramos: 300, confianza: "media", estimado: { kcal: 120, proteinas: 6, hidratos: 12, grasas: 5 } }],
    });
    await montar();
    await sacarFoto();
    await escribir(caja.querySelector('input[aria-label="Calorías (kcal) de Locro"]') as HTMLInputElement, "20");
    expect(boton("Anotar todo").disabled).toBe(true);
    expect(caja.querySelector(".text-alerta")?.textContent).toBeTruthy();
  });

  it("una parte que la IA no pudo estimar queda sin valores, afuera de Anotar todo, hasta elegirla o sacarla", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [
        { clave: "plato:milanesa-de-carne-frita", nombre: "Milanesa", estado: null, gramos: 150, confianza: "alta" },
        { clave: null, nombre: "Salsa criolla", estado: null, gramos: 40, confianza: "baja" },
      ],
    });
    await montar();
    await sacarFoto();
    expect(caja.textContent).toContain("Salsa criolla");
    expect(caja.textContent).toContain("Sin valores");
    await clic(boton("Anotar todo"));
    expect(onAnotarTodo.mock.calls[0][0].map((a: { nombre: string }) => a.nombre)).toEqual(["Milanesa de carne, frita"]);
    await clic(boton("Sacar"));
    expect(caja.textContent).not.toContain("Salsa criolla");
  });

  it("elegir qué es una parte estimada cambia a los valores de nuestras bases", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [{ clave: null, nombre: "Locro", estado: null, gramos: 300, confianza: "media", estimado: { kcal: 120, proteinas: 6, hidratos: 12, grasas: 5 } }],
    });
    await montar();
    await sacarFoto();
    await clic(boton("Cambiar el alimento"));
    await escribir(caja.querySelector("input[type=search]") as HTMLInputElement, "arroz");
    await clic(boton("Arroz blanco cocido"));
    expect(caja.textContent).not.toContain("la IA estimó");
    await clic(boton("Anotar todo"));
    expect(onAnotarTodo.mock.calls[0][0][0]).toMatchObject({ nombre: "Arroz blanco cocido", origen: "fresco", gramos: 300 });
  });

  it("un corte con cocido pregunta crudo o cocido y lo anota con la cocción", async () => {
    vi.mocked(leerPlato).mockResolvedValue({
      hay_comida: true,
      partes: [{ clave: "corte:pollo-pechuga", nombre: "Pollo", estado: "cocido", gramos: 150, confianza: "alta" }],
    });
    await montar();
    await sacarFoto();
    await clic(boton("Anotar todo"));
    expect(onAnotarTodo.mock.calls[0][0][0]).toMatchObject({ origen: "corte", estado: "cocido", como: "al horno", por100: { kcal: 165 } });
  });

  it("foto sin comida", async () => {
    vi.mocked(leerPlato).mockResolvedValue({ hay_comida: false, partes: [] });
    await montar();
    await sacarFoto();
    expect(caja.textContent).toContain("No encontramos comida en la foto");
    await clic(boton("Buscar a mano"));
    expect(onVolver).toHaveBeenCalled();
  });

  it("un error de la lectura se dice y deja buscar a mano", async () => {
    vi.mocked(leerPlato).mockRejectedValue(new Error("Hoy se leyeron muchas fotos y llegamos al tope del día."));
    await montar();
    await sacarFoto();
    expect(caja.querySelector("[role=alert]")?.textContent).toContain("tope del día");
    expect(caja.textContent).toContain("Buscar a mano");
  });

  it("gramos fuera de rango frenan Anotar todo", async () => {
    vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
    await montar();
    await sacarFoto();
    await escribir(gramos("Puré de papas"), "0");
    expect(boton("Anotar todo").disabled).toBe(true);
  });
});
