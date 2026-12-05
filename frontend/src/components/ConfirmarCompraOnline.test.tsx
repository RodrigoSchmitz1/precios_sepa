// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPromosBancarias } from "../api/client";
import { reiniciarPromosBancariasParaTests } from "../contexto/usePromosBancarias";
import { guardarPendiente, leerPendiente, VENCE_MS } from "../utils/compraOnline";
import { leerGastos } from "../utils/gastos";
import { ContextoCuenta, CUENTA_APAGADA } from "../contexto/cuenta";
import { guardarCuenta, leerPendientes, type EstadoCuenta } from "../utils/sincronizar";
import ConfirmarCompraOnline from "./ConfirmarCompraOnline";

/* "¿Hiciste la compra en {súper}?" (openspec confirmar-compra-online). */

vi.mock("../api/client", () => ({ obtenerPromosBancarias: vi.fn() }));
vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2026-12-03" }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const COMPRA = {
  cadena: "Día",
  cadenas_sepa: ["Dia"],
  sitio: "Día",
  items: [
    { id_producto: "7792710000175", nombre: "Yerba Amanda 1 kg", cantidad: 1, precio_unitario: 5060, categoria: "Yerba mate" },
    { id_producto: "7790070433114", nombre: "Arroz Gallo Oro", cantidad: 2, precio_unitario: 1711, categoria: "Arroz" },
  ],
  total: 8482,
};

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  reiniciarPromosBancariasParaTests();
  vi.mocked(obtenerPromosBancarias).mockResolvedValue({ promos: [], revisadas_hasta: "2026-12-01" });
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar(onGuardar?: Parameters<typeof ConfirmarCompraOnline>[0]["onGuardar"], cuenta: EstadoCuenta | null = null) {
  await act(async () => {
    raiz.render(
      <ContextoCuenta.Provider value={cuenta ? { ...CUENTA_APAGADA, activo: true, cuenta } : CUENTA_APAGADA}>
        <ConfirmarCompraOnline onGuardar={onGuardar} />
      </ContextoCuenta.Provider>,
    );
  });
}

const CUENTA: EstadoCuenta = {
  uid: "u1",
  nombre: "Rodrigo",
  espacio: "hogar-1",
  espacio_personal: "personal-u1",
  hogar: { id: "hogar-1", miembros: [{ uid: "u1", nombre: "Rodrigo" }, { uid: "u2", nombre: "Ana" }] },
  ultima_version: 3,
  ultima_vez: 1,
  estudios: { acepta: false, version: null, fecha: null, vigente: false },
  version_texto_estudios: "1",
};

const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");
const boton = (t: string) => [...contenedor.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes(t))!;

function escribir(input: HTMLInputElement, valor: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, valor);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("Confirmar una compra online", () => {
  it("sin compra pendiente no muestra nada", async () => {
    await mostrar();
    expect(contenedor.textContent).toBe("");
  });

  it("con Sí y otro total, guarda el gasto con sus productos y borra la pendiente", async () => {
    guardarPendiente(COMPRA);
    await mostrar();
    expect(texto()).toContain("¿Hiciste la compra en Día?");
    expect(texto()).toContain("2 productos");
    await act(async () => boton("Sí, la hice").click());
    const total = contenedor.querySelector<HTMLInputElement>("input[inputmode='decimal']")!;
    expect(total.value).toBe("8.482");
    await act(async () => escribir(total, "8.300"));
    await act(async () => boton("Guardar en Mis gastos").click());
    const [gasto] = leerGastos();
    expect(gasto.origen).toBe("online");
    expect(gasto.total).toBe(8300);
    expect(gasto.fecha).toBe("2026-12-03");
    expect(gasto.lineas).toHaveLength(2);
    expect(leerPendiente()).toBeNull();
    expect(texto()).toContain("Guardamos tu compra online en Mis gastos");
  });

  it("en Mis gastos guarda con la función de la página", async () => {
    guardarPendiente(COMPRA);
    const onGuardar = vi.fn();
    await mostrar(onGuardar);
    await act(async () => boton("Sí, la hice").click());
    await act(async () => boton("Guardar en Mis gastos").click());
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0].origen).toBe("online");
    expect(leerGastos()).toHaveLength(0);
  });

  it("en Mi compra con cuenta y hogar, el gasto queda pendiente de subir y lo pagó quien lo carga", async () => {
    guardarCuenta(CUENTA);
    guardarPendiente(COMPRA);
    await mostrar(undefined, CUENTA);
    await act(async () => boton("Sí, la hice").click());
    await act(async () => boton("Guardar en Mis gastos").click());
    const [gasto] = leerGastos();
    expect(gasto.pago_de).toBe("u1");
    expect(gasto.reparto).toEqual({ u1: 50, u2: 50 });
    expect(leerPendientes()).toEqual([{ espacio: "hogar-1", id: gasto.id, tipo: "gasto", borrado: false }]);
  });

  it("No la hice descarta sin guardar", async () => {
    guardarPendiente(COMPRA);
    await mostrar();
    await act(async () => boton("No la hice").click());
    expect(contenedor.textContent).toBe("");
    expect(leerGastos()).toHaveLength(0);
    expect(leerPendiente()).toBeNull();
  });

  it("una compra de hace 4 días no pregunta", async () => {
    guardarPendiente({ ...COMPRA, llevada: Date.now() - VENCE_MS - 24 * 60 * 60 * 1000 });
    await mostrar();
    expect(contenedor.textContent).toBe("");
  });
});
