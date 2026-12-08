// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextoCuenta, CUENTA_APAGADA } from "../contexto/cuenta";
import { useLista } from "../contexto/lista";
import * as sync from "../utils/sincronizar";
import { guardarLista, leerLista } from "../utils/lista";
import { guardarMarcaEjemplo } from "../utils/ejemploDeCompra";
import AvisoDelHogar from "./AvisoDelHogar";
import AvisoDeshacer from "./AvisoDeshacer";
import ProveedorLista from "./ProveedorLista";
import ProveedorSincronizar from "./ProveedorSincronizar";
import TuLista from "./TuLista";
import { cotizarLista } from "../api/client";
import type { ResultadoLista } from "../types";
import { ContextoZona, type EstadoZona } from "../contexto/zona";

/* Tachar y la lista del hogar (openspec lista-compartida-en-vivo). */

vi.mock("../api/client", async (original) => ({
  ...(await original<typeof import("../api/client")>()),
  cotizarLista: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const DOS = [
  { id_producto: "7790001", nombre: "Leche", cantidad: 1 },
  { id_producto: "7790002", nombre: "Pan", cantidad: 1 },
];
const CUENTA = { uid: "ro", nombre: "Ro", espacio: "p_ro", espacio_personal: "p_ro", hogar: null, ultima_version: 0, ultima_vez: null, estudios: { acepta: false, version: null, fecha: null, vigente: false }, version_texto_estudios: "x" };

let contenedor: HTMLDivElement;
let raiz: Root;
let acciones: ReturnType<typeof useLista>;
let ir: ReturnType<typeof useNavigate>;

function Espia() {
  const estado = useLista();
  const navegar = useNavigate();
  useEffect(() => {
    acciones = estado;
    ir = navegar;
  });
  return <output>{estado.lista.map((i) => i.nombre + (i.tachado ? "*" : "")).join(",")}</output>;
}
const mostrada = () => contenedor.querySelector("output")!.textContent;
const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent === nombre)!;

async function mostrar(conCuenta = false) {
  await act(async () =>
    raiz.render(
      <MemoryRouter>
        <ContextoCuenta.Provider value={conCuenta ? { ...CUENTA_APAGADA, activo: true, cuenta: CUENTA } : CUENTA_APAGADA}>
          <ProveedorLista>
            <ProveedorSincronizar>
              <Espia />
              <AvisoDeshacer />
              <AvisoDelHogar />
            </ProveedorSincronizar>
          </ProveedorLista>
        </ContextoCuenta.Provider>
      </MemoryRouter>,
    ),
  );
}
const pasar = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("tachar y terminar la compra", () => {
  it("saca los tachados y Deshacer los devuelve; sin cuenta no hay pendientes", async () => {
    guardarLista(DOS);
    await mostrar();
    act(() => acciones.tachar("7790001"));
    expect(mostrada()).toBe("Leche*,Pan");
    act(() => acciones.terminarCompra());
    expect(mostrada()).toBe("Pan");
    expect(contenedor.textContent).toContain("Sacamos lo que ya compraste.");
    act(() => boton("Deshacer").click());
    expect(mostrada()).toBe("Leche*,Pan");
    expect(sync.leerPendientes()).toEqual([]);
  });
});

describe("vaciar", () => {
  it("Deshacer devuelve la lista como estaba, con lo tachado", async () => {
    sync.guardarCuenta(CUENTA);
    guardarLista(DOS);
    await mostrar();
    act(() => acciones.tachar("7790001"));
    act(() => acciones.vaciar());
    expect(mostrada()).toBe("");
    expect(contenedor.textContent).toContain("Vaciaste la lista.");
    act(() => boton("Deshacer").click());
    expect(mostrada()).toBe("Leche*,Pan");
    expect(sync.leerPendientes().map((p) => p.borrado)).toEqual([false, false]);
  });

  it("borrar el ejemplo no ofrece Deshacer", async () => {
    guardarLista(DOS);
    guardarMarcaEjemplo("activo");
    await mostrar();
    act(() => acciones.borrarEjemplo());
    expect(boton("Deshacer")).toBeUndefined();
  });
});

describe("Mi compra con tachados", () => {
  it("tachar no cambia el total ni vuelve a cotizar", async () => {
    vi.mocked(cotizarLista).mockResolvedValue({
      productos: DOS.map((i) => ({ id_producto: i.id_producto, descripcion: i.nombre, marca: null, categoria: "x", cadenas: 2, empresas: 2, precio_mas_bajo: 1, precio_mas_alto: 2, diferencia_pct: 1, cantidad: 1, mas_barato: { cadena: "Dia", precio: 4000 } })) as ResultadoLista["productos"],
      no_encontrados: [],
      cadenas: [
        { cadena: "Dia", total: 8000, productos_con_precio: 2, completa: true, faltan: [] },
        { cadena: "Coto", total: 9000, productos_con_precio: 2, completa: true, faltan: [] },
      ],
      combinando_cadenas: 8000,
      fecha_datos: "2026-12-07",
    });
    guardarLista(DOS);
    const nada = () => {};
    const zona: EstadoZona = { zona: null, zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada };
    function Compra() {
      const l = useLista();
      return <TuLista lista={l.lista} onCambiarCantidad={nada} onQuitar={nada} onVaciar={nada} onVer={nada} onTachar={l.tachar} onTerminar={l.terminarCompra} />;
    }
    await act(async () =>
      raiz.render(
        <MemoryRouter>
          <ContextoZona.Provider value={zona}>
            <ProveedorLista>
              <Compra />
            </ProveedorLista>
          </ContextoZona.Provider>
        </MemoryRouter>,
      ),
    );
    await pasar(1000);
    const total = () => (contenedor.textContent ?? "").match(/\$\s?[\d.]+/g)?.join(" ") ?? "";
    const antes = total();
    expect(antes).toContain("8.000");
    const casilla = contenedor.querySelector<HTMLInputElement>('input[aria-label="Leche, en el changuito"]')!;
    expect(boton("Terminé la compra")).toBeUndefined();
    act(() => casilla.click());
    await pasar(1000);
    expect(casilla.checked).toBe(true);
    expect(total()).toBe(antes);
    expect(cotizarLista).toHaveBeenCalledTimes(1);
    expect(boton("Terminé la compra")).toBeDefined();
  });
});

describe("con cuenta", () => {
  it("el ejemplo no queda pendiente; al tocarlo, suben todos", async () => {
    sync.guardarCuenta(CUENTA);
    guardarLista(DOS);
    guardarMarcaEjemplo("activo");
    await mostrar();
    act(() => acciones.quitarGrupo("nada"));
    expect(sync.leerPendientes()).toEqual([]);
    act(() => acciones.tachar("7790001"));
    expect(sync.leerPendientes()).toHaveLength(2);
  });

  it("lo que llega del hogar se ve sin recargar", async () => {
    sync.guardarCuenta(CUENTA);
    await mostrar();
    act(() => sync.aplicarRegistros([{ id: "l-7790001", tipo: "item_lista", datos: { ...DOS[0], tachado: false, orden: 1 }, borrado: false, version: 1 }], false));
    expect(mostrada()).toBe("Leche");
    expect(leerLista()).toHaveLength(1);
  });

  it("sincroniza cada minuto, cada 10 s en la lista y nada en segundo plano", async () => {
    const vuelta = vi.spyOn(sync, "sincronizar").mockResolvedValue({ estado: "ok" });
    const visible = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    await mostrar(true);
    expect(vuelta).toHaveBeenCalledTimes(1);
    await pasar(30_000);
    expect(vuelta).toHaveBeenCalledTimes(1);
    await pasar(30_000);
    expect(vuelta).toHaveBeenCalledTimes(2);
    act(() => void ir("/lista"));
    await pasar(30_000);
    expect(vuelta).toHaveBeenCalledTimes(5);
    visible.mockReturnValue("hidden");
    await pasar(600_000);
    expect(vuelta).toHaveBeenCalledTimes(5);
  });

  it("muestra el aviso del hogar, se puede cerrar y se va solo", async () => {
    vi.spyOn(sync, "sincronizar").mockResolvedValue({ estado: "ok", delHogar: "Sofía tachó Leche" });
    await mostrar(true);
    const region = contenedor.querySelector('[aria-live="polite"]')!;
    expect(region.textContent).toContain("Sofía tachó Leche");
    act(() => boton("Cerrar").click());
    expect(region.textContent).toBe("");
    await pasar(60_000);
    expect(region.textContent).toContain("Sofía tachó Leche");
    await pasar(6_000);
    expect(region.textContent).toBe("");
  });
});
