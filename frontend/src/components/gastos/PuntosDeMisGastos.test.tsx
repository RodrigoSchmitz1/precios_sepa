// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PuntosDeMisGastos from "./PuntosDeMisGastos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const estado = vi.hoisted(() => ({ cuenta: { uid: "u" } as object | null, activo: true }));
vi.mock("../../contexto/cuenta", () => ({ useCuenta: () => ({ cuenta: estado.cuenta, activo: estado.activo }) }));
const api = vi.hoisted(() => ({ estadoDePuntos: vi.fn(), misPuntos: vi.fn() }));
vi.mock("../../api/puntos", () => api);

const constantes = (plural = "puntos Changuito") => ({
  nombre: { singular: "punto Changuito", plural },
  pesos_por_punto: 1000,
  puntos_invitada: 20,
  texto_del_canje: "Los puntos no tienen valor en dinero; el canje se habilita cuando sumemos marcas.",
});
const libro = (extra = {}) => ({
  activo: true, saldo: 7, movimientos: [{ fecha: 1, motivo: "ticket", puntos: 3, doble: false, marcas: [] }, { fecha: 1, motivo: "invitacion", puntos: 20, doble: false, marcas: [] }],
  marcas: [{ marca: "COLA CO", puntos: 1, pesos: 1400, resto: 400, tickets: 1, productos: [{ id: "1", nombre: "Gaseosa", pesos: 1400, tickets: 1 }] }],
  ...constantes(), ...extra,
});

const texto = () => (document.body.textContent ?? "").replace(/\u00a0/g, " ");
let contenedor: HTMLDivElement;
let raiz: Root;
const pintar = async (revision = 0) => {
  await act(async () => {
    raiz.render(<PuntosDeMisGastos revision={revision} />);
  });
  await act(async () => {});
};

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  estado.cuenta = { uid: "u" };
  estado.activo = true;
  api.estadoDePuntos.mockReset().mockResolvedValue({ activo: true, ...constantes() });
  api.misPuntos.mockReset().mockResolvedValue(libro());
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

describe("PuntosDeMisGastos", () => {
  it("muestra el saldo, el singular con 1 punto y no repite keys de movimientos", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await pintar();
    expect(texto()).toContain("Puntos Changuito: 7");
    expect(texto()).toMatch(/1 punto Changuito · te faltan \$ 600 para el próximo/);
    expect(errores.mock.calls.filter((c) => String(c[0]).includes("same key"))).toEqual([]);
    errores.mockRestore();
  });

  it("dice cuanto falta para el proximo punto, no cuanto hay acumulado", async () => {
    const marca = (resto: number) => ({ marca: "M", puntos: 2, pesos: 2000 + resto, resto, tickets: 1, productos: [] });
    for (const [resto, falta] of [[0, "1.000"], [1, "999"], [999, "1"]] as const) {
      api.misPuntos.mockResolvedValue(libro({ marcas: [marca(resto)] }));
      await pintar(resto + 1);
      expect(texto(), `resto ${resto}`).toContain(`te faltan $ ${falta} para el próximo`);
      expect(texto()).not.toMatch(/acumulad/);
    }
  });

  it("si falla ofrece reintentar", async () => {
    api.misPuntos.mockRejectedValueOnce(new Error("sin red"));
    await pintar();
    expect(texto()).toContain("No pudimos traer tus puntos Changuito");
    const boton = [...document.querySelectorAll("button")].find((b) => /Probar de nuevo/.test(b.textContent ?? ""))!;
    await act(async () => boton.click());
    await act(async () => {});
    expect(texto()).toContain("Puntos Changuito: 7");
  });

  it("al tocar 'Probar de nuevo' se ve que esta cargando otra vez", async () => {
    api.misPuntos.mockRejectedValueOnce(new Error("sin red"));
    await pintar();
    api.misPuntos.mockReturnValue(new Promise(() => {}));
    const boton = [...document.querySelectorAll("button")].find((b) => /Probar de nuevo/.test(b.textContent ?? ""))!;
    await act(async () => boton.click());
    expect(texto()).toContain("Cargando…");
    expect(texto()).not.toContain("No pudimos traer");
  });

  it("al cambiar de cuenta no queda el saldo de la anterior si el pedido nuevo falla", async () => {
    await pintar();
    expect(texto()).toContain("Puntos Changuito: 7");
    estado.cuenta = { uid: "otra" };
    api.misPuntos.mockRejectedValue(new Error("sin red"));
    await pintar(1);
    expect(texto()).not.toContain(": 7");
    expect(texto()).toContain("No pudimos traer");
  });

  it("con los puntos apagados a mitad de sesion no muestra ningun aviso", async () => {
    api.misPuntos.mockRejectedValue(Object.assign(new Error("x"), { motivo: "apagado" }));
    await pintar();
    expect(contenedor.textContent).toBe("");
  });

  it("si el servidor se apaga y contesta activo:false, la tarjeta se va y no ofrece reintentar", async () => {
    await pintar();
    expect(texto()).toContain("Puntos Changuito: 7");
    api.misPuntos.mockResolvedValue({ activo: false });
    await pintar(1);
    expect(texto()).not.toContain("Puntos Changuito");
    expect(texto()).not.toContain("No pudimos");
    expect(texto()).not.toContain("Probar de nuevo");
  });

  it("mientras carga dice que carga", async () => {
    api.misPuntos.mockReturnValue(new Promise(() => {}));
    await pintar();
    expect(texto()).toContain("Cargando…");
  });

  it("un nombre vacio no deja la pagina en blanco", async () => {
    api.estadoDePuntos.mockResolvedValue({ activo: true, ...constantes("") });
    api.misPuntos.mockResolvedValue(libro(constantes("")));
    await pintar();
    expect(texto()).toContain(": 7");
  });

  it("sin cuenta invita a crearla, con enlace", async () => {
    estado.cuenta = null;
    await pintar();
    const enlace = [...document.querySelectorAll("a")].find((a) => /Crear mi cuenta/.test(a.textContent ?? ""));
    expect(enlace?.getAttribute("href")).toBe("#cuenta");
  });

  it("apagado no pinta nada", async () => {
    api.estadoDePuntos.mockResolvedValue({ activo: false });
    await pintar();
    expect(contenedor.textContent).toBe("");
  });

  it("vuelve a pedir el saldo cuando cambia la revision", async () => {
    await pintar(0);
    api.misPuntos.mockResolvedValue(libro({ saldo: 12 }));
    await pintar(1);
    expect(texto()).toContain("Puntos Changuito: 12");
  });
});
