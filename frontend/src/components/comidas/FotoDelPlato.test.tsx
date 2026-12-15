// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FotoDelPlato from "./FotoDelPlato";
import { corregirPlato, leerPlato } from "../../api/client";
import { guardarComidasGuardadas, guardarDias, guardarPorciones, leerPorciones } from "../../utils/comidasGuardadas";
import type { AlimentoFresco, Corte } from "../../types";

vi.mock("../../api/client", () => ({ leerPlato: vi.fn(), corregirPlato: vi.fn() }));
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
  window.localStorage.clear();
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

  describe("foto del plato precisa", () => {
    const campoTexto = () => caja.querySelector('input[aria-label="Contalo con palabras"]') as HTMLInputElement;

    it("con palabras y foto: el texto viaja con la foto", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      await montar();
      await escribir(campoTexto(), "napolitana, comí la mitad de las papas");
      await sacarFoto();
      expect(leerPlato).toHaveBeenCalledWith("Zm90bw==", "napolitana, comí la mitad de las papas");
    });

    it("solo con el texto: sin foto, y el botón aparece cuando hay texto", async () => {
      vi.mocked(leerPlato).mockResolvedValue({
        hay_comida: true,
        partes: [
          { clave: "fresco:banana", nombre: "Banana", estado: "crudo", gramos: 118, confianza: "alta" },
        ],
      });
      await montar();
      expect(boton("Anotar solo con el texto")).toBeUndefined();
      await escribir(campoTexto(), "una banana");
      await clic(boton("Anotar solo con el texto"));
      expect(leerPlato).toHaveBeenCalledWith(null, "una banana");
      expect(gramos("Banana").value).toBe("118");
      expect(onAnotarTodo).not.toHaveBeenCalled();
    });

    const ENSALADA = {
      hay_comida: true,
      partes: [{ clave: "plato:pure-de-papas", nombre: "Puré", estado: null, gramos: 200, confianza: "alta" as const }],
      preguntas: [
        {
          parte: 0,
          texto: "¿Tiene manteca?",
          opciones: [
            { etiqueta: "Nada", efecto: { tipo: "nada" as const } },
            { etiqueta: "Una cucharada", efecto: { tipo: "sumar" as const, clave: null, nombre: "Manteca", gramos: 14, estimado: { kcal: 717, proteinas: 1, hidratos: 0, grasas: 81 } } },
            { etiqueta: "Comí la mitad", efecto: { tipo: "factor" as const, factor: 0.5 } },
          ],
        },
        { parte: 0, texto: "¿Y la sal?", opciones: [{ etiqueta: "Poca", efecto: { tipo: "nada" as const } }, { etiqueta: "Mucha", efecto: { tipo: "nada" as const } }] },
      ],
    };

    it("preguntas en botones: la respuesta suma una parte en el teléfono, sin otro pedido", async () => {
      vi.mocked(leerPlato).mockResolvedValue(ENSALADA);
      await montar();
      await sacarFoto();
      expect(caja.textContent).toContain("¿Tiene manteca?");
      expect(caja.textContent).toContain("Quedan 2 preguntas");
      await clic(boton("Una cucharada"));
      expect(caja.textContent).toContain("¿Y la sal?");
      await clic(boton("Poca"));
      expect(caja.textContent).toContain("Los gramos son una estimación");
      expect(caja.querySelector('input[aria-label="Nombre de la parte"]')).not.toBeNull();
      expect((caja.querySelector('input[aria-label="Nombre de la parte"]') as HTMLInputElement).value).toBe("Manteca");
      expect(gramos("Manteca").value).toBe("14");
      expect(leerPlato).toHaveBeenCalledTimes(1);
      expect(corregirPlato).not.toHaveBeenCalled();
    });

    it("una respuesta con factor cambia los gramos de su parte", async () => {
      vi.mocked(leerPlato).mockResolvedValue(ENSALADA);
      await montar();
      await sacarFoto();
      await clic(boton("Comí la mitad"));
      await clic(boton("Saltear"));
      expect(gramos("Puré de papas").value).toBe("100");
    });

    it("Saltear deja todas las preguntas y muestra el resultado", async () => {
      vi.mocked(leerPlato).mockResolvedValue(ENSALADA);
      await montar();
      await sacarFoto();
      await clic(boton("Saltear"));
      expect(caja.textContent).not.toContain("¿Tiene manteca?");
      expect(gramos("Puré de papas").value).toBe("200");
    });

    it("¿Qué cambio? recalcula con una frase, sin otra foto, y conserva lo editado a mano", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      vi.mocked(corregirPlato).mockResolvedValue({
        hay_comida: true,
        partes: [
          { clave: "plato:milanesa-de-carne-frita", nombre: "Milanesa", estado: null, gramos: 220, confianza: "alta" },
          { clave: "plato:arroz-blanco-cocido", nombre: "Arroz", estado: null, gramos: 200, confianza: "media" },
        ],
      });
      await montar();
      await sacarFoto();
      await escribir(gramos("Milanesa de carne, frita"), "220");
      await escribir(caja.querySelector('input[aria-label="Qué cambio"]') as HTMLInputElement, "era arroz");
      await clic(boton("Corregir"));
      const [enviadas, frase] = vi.mocked(corregirPlato).mock.calls[0];
      expect(frase).toBe("era arroz");
      expect(enviadas[0]).toMatchObject({ clave: "plato:milanesa-de-carne-frita", gramos: 220 });
      expect(leerPlato).toHaveBeenCalledTimes(1);
      expect(gramos("Milanesa de carne, frita").value).toBe("220");
      expect(gramos("Arroz blanco cocido").value).toBe("200");
      expect(caja.textContent).not.toContain("Puré de papas");
    });

    it("un error al corregir se dice y no pierde las partes", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      vi.mocked(corregirPlato).mockRejectedValue(new Error("Hoy se hicieron muchos pedidos."));
      await montar();
      await sacarFoto();
      await escribir(caja.querySelector('input[aria-label="Qué cambio"]') as HTMLInputElement, "x");
      await clic(boton("Corregir"));
      expect(caja.textContent).toContain("Hoy se hicieron muchos pedidos.");
      expect(gramos("Puré de papas").value).toBe("200");
    });

    it("ofrece tu comida de siempre y usa sus gramos", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      guardarComidasGuardadas([
        {
          id: "g1",
          nombre: "Milanesa con puré",
          partes: [
            { id: "a", nombre: "Milanesa de carne, frita", origen: "fresco", gramos: 220, por100: milanesa.crudo },
            { id: "b", nombre: "Puré de papas", origen: "fresco", gramos: 180, por100: pure.crudo },
          ],
        },
      ]);
      await montar();
      await sacarFoto();
      expect(caja.textContent).toContain("¿Es tu Milanesa con puré?");
      expect(caja.textContent).toContain("220 g y 180 g");
      await clic(boton("Sí, usar esos gramos"));
      expect(gramos("Milanesa de carne, frita").value).toBe("220");
      expect(gramos("Puré de papas").value).toBe("180");
      expect(caja.textContent).not.toContain("¿Es tu Milanesa");
    });

    it("No, es otra: deja los gramos de la foto y no insiste", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      const dia = (id: string) => [
        { id: `a${id}`, nombre: "Milanesa de carne, frita", origen: "fresco" as const, gramos: 220, momento: "almuerzo" as const, por100: milanesa.crudo },
        { id: `b${id}`, nombre: "Puré de papas", origen: "fresco" as const, gramos: 180, momento: "almuerzo" as const, por100: pure.crudo },
      ];
      const fecha = (atras: number) => {
        const d = new Date();
        d.setDate(d.getDate() - atras);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      };
      guardarDias({ [fecha(1)]: dia("1"), [fecha(2)]: dia("2"), [fecha(3)]: dia("3") });
      await montar();
      await sacarFoto();
      expect(caja.textContent).toContain("220 g y 180 g");
      await clic(boton("No, es otra"));
      expect(caja.textContent).not.toContain("¿Es tu");
      expect(gramos("Milanesa de carne, frita").value).toBe("150");
    });

    it("aprende tus porciones: con 3 correcciones ajusta y lo dice", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      guardarPorciones({ "plato:pure-de-papas": [1.3, 1.25, 1.35] });
      await montar();
      await sacarFoto();
      expect(gramos("Puré de papas").value).toBe("260");
      expect(gramos("Milanesa de carne, frita").value).toBe("150");
      expect(caja.textContent).toContain("Ajustado a tus porciones");
    });

    it("al anotar, recuerda cuánto corregiste cada alimento sobre lo que estimó el modelo", async () => {
      vi.mocked(leerPlato).mockResolvedValue(MILANESA_Y_PURE);
      await montar();
      await sacarFoto();
      await escribir(gramos("Puré de papas"), "300");
      await clic(boton("Anotar todo"));
      expect(leerPorciones()).toEqual({ "plato:milanesa-de-carne-frita": [1], "plato:pure-de-papas": [1.5] });
    });
  });
});
