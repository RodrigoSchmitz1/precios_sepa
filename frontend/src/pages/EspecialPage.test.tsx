// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TusEspeciales from "../components/especial/TusEspeciales";
import * as especial from "../utils/especial";
import { FallaEspecial, leerMisEspeciales, type Especial, type Operacion } from "../utils/especial";
import EspecialPage from "./EspecialPage";

/* Gastos especiales (openspec gasto-especial): pantallas con la API simulada. */

vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2027-01-15" }));
vi.mock("../utils/especial", async (original) => {
  const real = await original<typeof especial>();
  return { ...real, consultarActivos: vi.fn(), crearEspecial: vi.fn(), leerEspecial: vi.fn(), cambiarEspecial: vi.fn() };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* Un servidor de mentira: aplica las operaciones sobre un documento. */
let servidor: Especial;
const CLAVE = "claveclaveclaveclave22";
function nuevoServidor(): Especial {
  return {
    id: "AbCdEfGhIjKl",
    nombre: "Bariloche 2027",
    cerrado: false,
    version: 1,
    participantes: [
      { id: "ro", nombre: "Rodrigo" },
      { id: "so", nombre: "Sofía" },
      { id: "ju", nombre: "Juan" },
    ],
    gastos: [],
    pagos: [],
  };
}
function aplicar(op: Operacion): Especial {
  const e = structuredClone(servidor);
  if (op.op === "anotar") e.gastos.unshift({ ...op.gasto, creado: 1, actualizado: 1 });
  if (op.op === "editar") e.gastos = e.gastos.map((g) => (g.id === op.gasto.id ? { ...g, ...op.gasto, actualizado: 2 } : g));
  if (op.op === "borrar") e.gastos = e.gastos.filter((g) => g.id !== op.id);
  if (op.op === "saldar") e.pagos.push({ ...op.pago, creado: 1 });
  if (op.op === "borrar_pago") e.pagos = e.pagos.filter((p) => p.id !== op.id);
  if (op.op === "sumarme") e.participantes.push({ id: "pe", nombre: op.nombre });
  if (op.op === "cerrar") e.cerrado = true;
  if (op.op === "reabrir") e.cerrado = false;
  e.version += 1;
  servidor = e;
  return e;
}

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  servidor = nuevoServidor();
  vi.mocked(especial.consultarActivos).mockResolvedValue(true);
  vi.mocked(especial.leerEspecial).mockImplementation(async (_id, clave) => {
    if (clave !== CLAVE) throw new FallaEspecial(404, "no_encontrado", "El link no es válido o el gasto especial ya no existe.");
    return structuredClone(servidor);
  });
  vi.mocked(especial.cambiarEspecial).mockImplementation(async (_id, _clave, op) => aplicar(op));
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

function Ruta() {
  const l = useLocation();
  return <p data-testid="ruta">{l.pathname + l.hash}</p>;
}

async function abrir(ruta = `/especial/AbCdEfGhIjKl#${CLAVE}`) {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/especial/:id" element={<EspecialPage />} />
          <Route path="/gastos" element={<TusEspeciales />} />
        </Routes>
        <Ruta />
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");
const boton = (t: string) => [...contenedor.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === t);
async function tocar(t: string) {
  const b = boton(t);
  expect(b, t).toBeTruthy();
  await act(async () => b!.click());
}
function escribir(el: HTMLInputElement | HTMLSelectElement, valor: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, valor);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}
const campo = (etiqueta: string) => {
  const label = [...contenedor.querySelectorAll("label")].find((l) => l.textContent?.includes(etiqueta))!;
  expect(label, etiqueta).toBeTruthy();
  return (label.querySelector("input, select") ?? contenedor.querySelector(`[id="${label.htmlFor}"]`)) as HTMLInputElement;
};

async function anotar(descripcion: string, monto: string, pago: string, entre?: string[]) {
  await tocar("+ Anotar un gasto");
  await act(async () => {
    escribir(campo("¿Qué fue?"), descripcion);
    escribir(campo("Monto"), monto);
    escribir(campo("¿Quién pagó?"), pago);
  });
  if (entre) {
    for (const p of servidor.participantes) {
      const b = [...contenedor.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")].find((x) => x.textContent === p.nombre)!;
      const quiero = entre.includes(p.id);
      if ((b.getAttribute("aria-pressed") === "true") !== quiero) await act(async () => b.click());
    }
  }
  await tocar("Guardar");
}

describe("Abrir con el link", () => {
  it("Sofía abre el link, elige quién es y queda recordada", async () => {
    await abrir();
    expect(texto()).toContain("Bariloche 2027");
    expect(texto()).toContain("Quien tenga el link puede ver y anotar gastos");
    expect(texto()).toContain("¿Quién sos?");
    await tocar("Sofía");
    expect(texto()).not.toContain("¿Quién sos?");
    expect(leerMisEspeciales()[0]).toMatchObject({ id: "AbCdEfGhIjKl", clave: CLAVE, nombre: "Bariloche 2027", yo: "so" });
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await abrir();
    expect(texto()).not.toContain("¿Quién sos?");
    expect(texto()).toContain("No soy Sofía");
  });

  it("alguien que no estaba se suma con su nombre", async () => {
    await abrir();
    await tocar("Soy otra persona");
    await act(async () => escribir(contenedor.querySelector<HTMLInputElement>('input[aria-label="Tu nombre"]')!, "Pedro"));
    await tocar("Sumarme");
    expect(vi.mocked(especial.cambiarEspecial)).toHaveBeenCalledWith("AbCdEfGhIjKl", CLAVE, { op: "sumarme", nombre: "Pedro" });
    expect(leerMisEspeciales()[0].yo).toBe("pe");
    expect(texto()).toContain("No soy Pedro");
  });

  it("clave equivocada: el link no es válido", async () => {
    await abrir("/especial/AbCdEfGhIjKl#otra-cosa");
    expect(texto()).toContain("El link no es válido o el gasto especial ya no existe");
    expect(leerMisEspeciales()).toEqual([]);
  });

  it("sin clave en el link ni siquiera pregunta a la API", async () => {
    await abrir("/especial/AbCdEfGhIjKl");
    expect(texto()).toContain("El link no es válido");
    expect(especial.leerEspecial).not.toHaveBeenCalled();
  });

  it("con el servicio apagado dice que todavía no está disponible", async () => {
    vi.mocked(especial.leerEspecial).mockRejectedValue(new FallaEspecial(404, "apagado", especial.MENSAJE_APAGADO));
    await abrir();
    expect(texto()).toContain("Los gastos especiales todavía no están disponibles");
  });
});

describe("Anotar, saldo y saldar", () => {
  beforeEach(() => window.localStorage.setItem(especial.CLAVE_ESPECIALES, JSON.stringify([{ id: "AbCdEfGhIjKl", clave: CLAVE, nombre: "Bariloche 2027", yo: "ro", abierto_en: 1 }])));

  it("la cabaña y la cena: Sofía le paga 130.000 y Juan 70.000 a Rodrigo; saldar lo anota", async () => {
    await abrir();
    expect(texto()).toContain("Todavía no hay gastos");
    await anotar("Cabaña", "300000", "ro");
    const [op] = vi.mocked(especial.cambiarEspecial).mock.calls[0].slice(2) as [Operacion];
    expect(op).toMatchObject({ op: "anotar", gasto: { descripcion: "Cabaña", monto: 300000, fecha: "2027-01-15", pago_de: "ro", entre: ["ro", "so", "ju"] } });
    await anotar("Cena", "60000", "ju", ["so", "ju"]);
    expect(texto()).toContain("Sofía le paga $ 130.000 a Rodrigo");
    expect(texto()).toContain("Juan le paga $ 70.000 a Rodrigo");
    expect(texto()).toContain("Pagó Juan · entre Sofía, Juan");
    const saldado = [...contenedor.querySelectorAll("li")].find((li) => li.textContent?.includes("Sofía le paga"))!.querySelector("button")!;
    await act(async () => saldado.click());
    expect(texto()).not.toContain("Sofía le paga");
    expect(texto()).toContain("✓ Sofía le pagó $ 130.000 a Rodrigo");
  });

  it("si falla, el formulario queda con lo escrito y muestra el motivo", async () => {
    vi.mocked(especial.cambiarEspecial).mockRejectedValueOnce(new FallaEspecial(409, "gastos_por_especial", "Este gasto especial llegó al tope de 500 gastos."));
    await abrir();
    await anotar("Nafta", "45000", "ro");
    expect(texto()).toContain("llegó al tope de 500 gastos");
    expect(campo("¿Qué fue?").value).toBe("Nafta");
    expect(campo("Monto").value).toBe("45.000");
  });

  it("editar y borrar con confirmación", async () => {
    servidor.gastos = [{ id: "g1", descripcion: "Cabaña", monto: 300000, fecha: "2027-01-10", pago_de: "ro", entre: ["ro", "so", "ju"], creado: 1, actualizado: 1 }];
    await abrir();
    await act(async () => [...contenedor.querySelectorAll("summary")].find((s) => s.textContent?.includes("Cabaña"))!.click());
    await tocar("Editar");
    await act(async () => escribir(campo("Monto"), "360000"));
    await tocar("Guardar");
    expect(servidor.gastos[0].monto).toBe(360000);
    await act(async () => [...contenedor.querySelectorAll("summary")].find((s) => s.textContent?.includes("Cabaña"))!.click());
    await tocar("Borrar");
    expect(texto()).toContain("¿Borrar este gasto? Se borra para todos.");
    await tocar("Sí, borrar");
    expect(servidor.gastos).toEqual([]);
  });

  it("cerrado: se ve el saldo y no se puede anotar; se reabre", async () => {
    await abrir();
    await tocar("Cerrar el gasto especial");
    expect(texto()).toContain("Gasto especial · cerrado");
    expect(boton("+ Anotar un gasto")).toBeUndefined();
    await tocar("Reabrir");
    expect(boton("+ Anotar un gasto")).toBeTruthy();
  });

  it("Actualizar trae lo que anotó otro", async () => {
    await abrir();
    servidor = { ...servidor, gastos: [{ id: "x", descripcion: "Súper", monto: 30000, fecha: "2027-01-12", pago_de: "so", entre: ["ro", "so", "ju"], creado: 1, actualizado: 1 }] };
    await tocar("Actualizar");
    expect(texto()).toContain("Súper");
  });
});

describe("Gastos especiales en Mis gastos", () => {
  it("apagado: no aparece", async () => {
    vi.mocked(especial.consultarActivos).mockResolvedValue(false);
    await abrir("/gastos");
    expect(texto()).not.toContain("Gastos especiales");
  });

  it("crear: nombre repetido no deja; después crea, lo recuerda y abre el link", async () => {
    vi.mocked(especial.crearEspecial).mockImplementation(async (nombre, personas) => ({
      id: "AbCdEfGhIjKl",
      clave: CLAVE,
      especial: { ...nuevoServidor(), nombre, participantes: personas.map((n, i) => ({ id: ["ro", "so", "ju"][i], nombre: n })) },
    }));
    await abrir("/gastos");
    await tocar("+ Nuevo gasto especial");
    await act(async () => {
      escribir(campo("Nombre"), "Bariloche 2027");
      escribir(contenedor.querySelector<HTMLInputElement>('input[aria-label="Persona 1"]')!, "Rodrigo");
      escribir(contenedor.querySelector<HTMLInputElement>('input[aria-label="Persona 2"]')!, "Juan");
      escribir(contenedor.querySelector<HTMLInputElement>('input[aria-label="Persona 3"]')!, "juan");
    });
    expect(texto()).toContain("Hay un nombre repetido");
    expect(boton("Crear y compartir")!.disabled).toBe(true);
    await act(async () => escribir(contenedor.querySelector<HTMLInputElement>('input[aria-label="Persona 3"]')!, "Sofía"));
    await tocar("Crear y compartir");
    await act(async () => {});
    expect(especial.crearEspecial).toHaveBeenCalledWith("Bariloche 2027", ["Rodrigo", "Juan", "Sofía"]);
    expect(leerMisEspeciales()[0]).toMatchObject({ id: "AbCdEfGhIjKl", yo: "ro" });
    expect(contenedor.querySelector("[data-testid=ruta]")?.textContent).toBe(`/especial/AbCdEfGhIjKl#${CLAVE}`);
    expect(texto()).toContain("¡Listo! Compartilo con los demás");
  });

  it("la lista del teléfono: abrir y sacar sin borrarlo para los demás", async () => {
    window.localStorage.setItem(especial.CLAVE_ESPECIALES, JSON.stringify([{ id: "AbCdEfGhIjKl", clave: CLAVE, nombre: "Bariloche 2027", yo: "ro", abierto_en: 1 }]));
    await abrir("/gastos");
    const link = [...contenedor.querySelectorAll("a")].find((a) => a.textContent?.includes("Bariloche 2027"))!;
    expect(link.getAttribute("href")).toBe(`/especial/AbCdEfGhIjKl#${CLAVE}`);
    await act(async () => contenedor.querySelector<HTMLButtonElement>('button[aria-label="Sacar Bariloche 2027 de este teléfono"]')!.click());
    expect(texto()).toContain("los demás lo siguen viendo con su link");
    await tocar("Sacar");
    expect(leerMisEspeciales()).toEqual([]);
    expect(especial.cambiarEspecial).not.toHaveBeenCalled();
  });
});
