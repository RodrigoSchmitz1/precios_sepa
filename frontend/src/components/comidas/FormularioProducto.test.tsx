// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FormularioProducto from "./FormularioProducto";
import { leerTablaDelEnvase } from "../../api/client";

vi.mock("../../api/client", () => ({ leerTablaDelEnvase: vi.fn() }));
vi.mock("../../utils/fotos", () => ({ achicarFoto: vi.fn().mockResolvedValue("Zm90bw==") }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const umbrales = { maximo_gramos: 100, maximo_suma_macros: 100, tolerancia_kcal_pct: 0.15, tolerancia_kcal: 15 };
const onGuardar = vi.fn();
let raiz: Root;
let caja: HTMLDivElement;

const campo = (nombre: string) => caja.querySelector(`input[name=${nombre}]`) as HTMLInputElement;

async function escribir(nombre: string, texto: string) {
  const el = campo(nombre);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, texto);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function sacarFoto() {
  const entrada = caja.querySelector("input[type=file]") as HTMLInputElement;
  Object.defineProperty(entrada, "files", { value: [new File(["x"], "t.jpg", { type: "image/jpeg" })], configurable: true });
  await act(async () => {
    entrada.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function montar(inicial?: { nombre?: string }) {
  await act(async () => {
    raiz.render(<FormularioProducto umbrales={umbrales} inicial={inicial} onGuardar={onGuardar} onCancelar={() => {}} />);
  });
}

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

describe("FormularioProducto con foto de la tabla", () => {
  it("una tabla por porción completa el formulario", async () => {
    vi.mocked(leerTablaDelEnvase).mockResolvedValue({
      legible: true, base: "porcion", gramos_porcion: 30, nombre: "Galletitas",
      tabla: { kcal: 120, proteinas: 3, hidratos: 20, grasas: 3.5 },
    });
    await montar();
    await sacarFoto();
    expect(campo("kcal").value).toBe("120");
    expect(campo("porcion").value).toBe("30");
    expect(campo("grasas").value).toBe("3,5");
    expect(campo("nombre").value).toBe("Galletitas");
    expect((caja.querySelector("input[type=radio]:checked") as HTMLInputElement).parentElement?.textContent).toContain("Por porción");
  });

  it("una foto ilegible deja el formulario como estaba", async () => {
    vi.mocked(leerTablaDelEnvase).mockResolvedValue({ legible: false });
    await montar({ nombre: "Mi yogur" });
    await escribir("kcal", "99");
    await sacarFoto();
    expect(caja.textContent).toContain("No pudimos leer la tabla");
    expect(campo("kcal").value).toBe("99");
    expect(campo("nombre").value).toBe("Mi yogur");
  });

  it("un tope o un corte de red dejan el formulario a mano", async () => {
    vi.mocked(leerTablaDelEnvase).mockRejectedValue(new Error("Hoy llegamos al tope del día."));
    await montar();
    await sacarFoto();
    expect(caja.textContent).toMatch(/tope del día\. Podés completar la tabla a mano/);
    expect(campo("kcal").disabled).toBe(false);
  });

  it("lo leído que no cierra no se guarda", async () => {
    vi.mocked(leerTablaDelEnvase).mockResolvedValue({
      legible: true, base: "100g", gramos_porcion: null, nombre: "Raro",
      tabla: { kcal: 50, proteinas: 20, hidratos: 1, grasas: 10 },
    });
    await montar();
    await sacarFoto();
    expect(campo("kcal").value).toBe("50");
    await act(async () => {
      caja.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(caja.querySelector("[role=alert]")).not.toBeNull();
    expect(onGuardar).not.toHaveBeenCalled();
  });
});
