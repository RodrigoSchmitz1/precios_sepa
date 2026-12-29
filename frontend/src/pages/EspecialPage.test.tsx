// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TusEspeciales from "../components/especial/TusEspeciales";
import * as especial from "../utils/especial";
import { FallaEspecial, leerMisEspeciales, type Especial, type Operacion } from "../utils/especial";
import EspecialNuevoPage from "./EspecialNuevoPage";
import EspecialPage from "./EspecialPage";

/* Gastos especiales (openspec gasto-especial y cuentas-compartidas-con-estilo-nuevo): pantallas con la API simulada. */

vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2027-01-15" }));
vi.mock("../utils/especial", async (original) => {
  const real = await original<typeof especial>();
  return { ...real, consultarActivos: vi.fn(), crearEspecial: vi.fn(), leerEspecial: vi.fn(), cambiarEspecial: vi.fn() };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* Un servidor de mentira: aplica las operaciones sobre un documento. */
let servidor: Especial;
const CLAVE = "claveclaveclaveclave22";
const ID = "AbCdEfGhIjKl";
function nuevoServidor(): Especial {
  return {
    id: ID,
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
  if (op.op === "sumarme") e.participantes.push({ id: `n${e.participantes.length}`, nombre: op.nombre });
  if (op.op === "cerrar") e.cerrado = true;
  if (op.op === "reabrir") e.cerrado = false;
  e.version += 1;
  servidor = e;
  return e;
}

const CABANA = { id: "g1", descripcion: "Cabaña", monto: 300000, fecha: "2027-01-10", pago_de: "ro", entre: ["ro", "so", "ju"], creado: 1, actualizado: 1 };
const soy = (yo: string) => window.localStorage.setItem(especial.CLAVE_ESPECIALES, JSON.stringify([{ id: ID, clave: CLAVE, nombre: "Bariloche 2027", yo, abierto_en: 1 }]));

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
  contenedor.id = "root";
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  delete (navigator as { share?: unknown }).share;
});

function Ruta() {
  const l = useLocation();
  return <p data-testid="ruta">{l.pathname + l.hash}</p>;
}

async function abrir(ruta = `/especial/${ID}#${CLAVE}`) {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/especial/nuevo" element={<EspecialNuevoPage />} />
          <Route path="/especial/:id" element={<EspecialPage />} />
          <Route path="/gastos" element={<TusEspeciales />} />
        </Routes>
        <Ruta />
      </MemoryRouter>,
    );
  });
  await act(async () => {});
}

// La pantalla y las hojas, que van fuera de ella.
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");
const botones = () => [...document.body.querySelectorAll<HTMLButtonElement>("button")];
const boton = (t: string) => botones().find((b) => b.getAttribute("aria-label") === t || b.textContent?.trim() === t);
async function tocar(t: string) {
  const b = boton(t);
  expect(b, t).toBeTruthy();
  await act(async () => b!.click());
}
function escribir(el: HTMLInputElement, valor: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, valor);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
const campo = (etiqueta: string) => {
  const directo = document.body.querySelector<HTMLInputElement>(`input[aria-label="${etiqueta}"]`);
  if (directo) return directo;
  const label = [...document.body.querySelectorAll("label")].find((l) => l.textContent?.trim().startsWith(etiqueta));
  expect(label, etiqueta).toBeTruthy();
  return label!.querySelector("input")!;
};
const poner = (etiqueta: string, valor: string) => act(async () => escribir(campo(etiqueta), valor));
const enGrupo = (grupo: string, nombre: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>(`[role="group"][aria-label="${grupo}"] button`)].find((b) => b.textContent === nombre)!;
const filaDelGasto = (que: string) => botones().find((b) => b.textContent?.includes(que) && b.textContent.includes("Pag"))!;

describe("Abrir con el link", () => {
  it("Sofía abre el link, elige quién es y queda recordada", async () => {
    await abrir();
    expect(texto()).toContain("Bariloche 2027. ¿Quién sos?");
    expect(texto()).toContain("Quien tenga el link puede ver y anotar gastos");
    await act(async () => botones().find((b) => b.textContent === "SSofía")!.click());
    expect(texto()).not.toContain("¿Quién sos?");
    expect(leerMisEspeciales()[0]).toMatchObject({ id: ID, clave: CLAVE, nombre: "Bariloche 2027", yo: "so" });
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await abrir();
    expect(texto()).not.toContain("¿Quién sos?");
    await tocar("Opciones");
    expect(boton("No soy Sofía")).toBeTruthy();
  });

  it("alguien que no estaba se suma con su nombre, sin preguntar si no hay gastos", async () => {
    await abrir();
    await tocar("No estoy en la lista");
    await poner("Tu nombre", "Pedro");
    await tocar("Sumarme");
    expect(especial.cambiarEspecial).toHaveBeenCalledWith(ID, CLAVE, { op: "sumarme", nombre: "Pedro" });
    expect(leerMisEspeciales()[0].yo).toBe("n3");
    expect(texto()).not.toContain("¿Quién sos?");
  });

  it("un nombre repetido no deja sumarse", async () => {
    await abrir();
    await tocar("No estoy en la lista");
    await poner("Tu nombre", "juan");
    expect(texto()).toContain("Ya hay alguien con ese nombre");
    expect(boton("Sumarme")!.disabled).toBe(true);
  });

  it.each([
    ["Entrar en los gastos que ya hay", true],
    ["Solo en los que vengan", false],
  ])("con gastos entre todos pregunta: %s", async (opcion, entra) => {
    servidor.gastos = [CABANA];
    await abrir();
    await tocar("No estoy en la lista");
    await poner("Tu nombre", "Pedro");
    await tocar("Sumarme");
    expect(texto()).toContain("Hay 1 gasto repartido entre todos. Si entrás, te tocan $ 75.000");
    expect(especial.cambiarEspecial).not.toHaveBeenCalled();
    await tocar(opcion);
    expect(especial.cambiarEspecial).toHaveBeenCalledWith(ID, CLAVE, { op: "sumarme", nombre: "Pedro", a_los_anteriores: entra });
  });

  it("'Sumar a alguien' no cambia quién soy", async () => {
    soy("ro");
    servidor.gastos = [CABANA];
    await abrir();
    await tocar("Opciones");
    await tocar("Sumar a alguien");
    await poner("Su nombre", "Abuelo");
    await tocar("Sumar");
    expect(texto()).toContain("¿Abuelo entra en los anteriores?");
    expect(texto()).toContain("Si Abuelo entra, le tocan $ 75.000");
    await tocar("Solo en los que vengan");
    expect(servidor.participantes.map((p) => p.nombre)).toContain("Abuelo");
    expect(leerMisEspeciales()[0].yo).toBe("ro");
    expect(texto()).toContain("Abuelo ya está en Bariloche 2027");
  });

  it("cambiar quién soy", async () => {
    soy("ro");
    await abrir();
    await tocar("Opciones");
    await tocar("No soy Rodrigo");
    await act(async () => botones().find((b) => b.textContent === "JJuan")!.click());
    expect(leerMisEspeciales()[0].yo).toBe("ju");
  });

  it("clave equivocada: el link no es válido", async () => {
    await abrir(`/especial/${ID}#otra-cosa`);
    expect(texto()).toContain("El link no es válido o el gasto especial ya no existe");
    expect(leerMisEspeciales()).toEqual([]);
  });

  it("sin clave en el link ni siquiera pregunta a la API", async () => {
    await abrir(`/especial/${ID}`);
    expect(texto()).toContain("El link no es válido");
    expect(especial.leerEspecial).not.toHaveBeenCalled();
  });

  it("con el servicio apagado dice que todavía no está disponible", async () => {
    vi.mocked(especial.leerEspecial).mockRejectedValue(new FallaEspecial(404, "apagado", especial.MENSAJE_APAGADO));
    await abrir();
    expect(texto()).toContain("Los gastos especiales todavía no están disponibles");
  });
});

async function anotar(que: string, monto: string, pago?: string, entre?: string[]) {
  await tocar("Anotar un gasto");
  await poner("Monto en pesos", monto);
  await poner("Qué fue, con tus palabras", que);
  if (pago || entre) {
    await act(async () => botones().find((b) => b.getAttribute("aria-expanded") === "false")!.click());
    if (pago) await act(async () => enGrupo("Quién pagó", pago).click());
    if (entre) {
      for (const b of [...document.body.querySelectorAll<HTMLButtonElement>('[aria-label="Entre quiénes"] button')]) {
        if ((b.getAttribute("aria-pressed") === "true") !== entre.includes(b.textContent!)) await act(async () => b.click());
      }
    }
  }
  await tocar("Anotar");
}

describe("Anotar, la respuesta y saldar", () => {
  beforeEach(() => soy("so"));

  it("con lo que viene puesto queda pagado por mí, hoy y entre todos", async () => {
    await abrir();
    expect(texto()).toContain("Todavía no hay gastos");
    expect(boton("Mandar el link al grupo")).toBeTruthy();
    await tocar("Anotar un gasto");
    await poner("Monto en pesos", "300000");
    await act(async () => enGrupo("Qué fue", "Alojamiento").click());
    expect(texto()).toContain("Pagaste vos, entre todos$ 100.000 cada uno");
    await tocar("Anotar");
    expect(vi.mocked(especial.cambiarEspecial).mock.calls[0][2]).toMatchObject({
      op: "anotar",
      gasto: { descripcion: "Alojamiento", monto: 300000, fecha: "2027-01-15", pago_de: "so", entre: ["ro", "so", "ju"] },
    });
    expect(texto()).toContain("Te deben $ 200.000");
    expect(texto()).toContain("Anotado para todos");
  });

  it("otra persona pagó y solo entre algunos; los propios van primero; 'Ya pagué' lo anota y se deshace", async () => {
    await abrir();
    await anotar("Cabaña", "300000", "Rodrigo");
    await anotar("Cena", "60000", "Juan", ["Vos", "Juan"]);
    expect(texto()).toContain("Debés $ 130.000".replace("Debés", "Le debés a Rodrigo"));
    expect(texto()).toContain("Le pagás a Rodrigo$ 130.000");
    expect(texto()).toContain("Juan le paga a Rodrigo$ 70.000");
    expect(texto().indexOf("Le pagás a Rodrigo")).toBeLessThan(texto().indexOf("Juan le paga a Rodrigo"));
    expect(texto()).toContain("Pagó Juan, entre 2 · 15 de enero");
    expect(texto()).toContain("Vos: te falta poner $ 130.000");

    await tocar("Ya pagué a Rodrigo");
    expect(texto()).toContain("Vos ya estás a mano");
    expect(texto()).toContain("Vos: a mano");
    expect(texto()).toContain("Sofía le pagó $ 130.000 a Rodrigo");
    expect(texto()).toContain("Le pagaste $ 130.000 a Rodrigo");

    const [deshacerDelAviso] = botones().filter((b) => b.textContent === "Deshacer" && b.closest('[role="status"]'));
    await act(async () => deshacerDelAviso.click());
    expect(servidor.pagos).toEqual([]);
    expect(texto()).toContain("Le pagás a Rodrigo");
  });

  it("si falla, la hoja queda con lo escrito y muestra el motivo; al reintentar va el mismo id", async () => {
    vi.mocked(especial.cambiarEspecial).mockRejectedValueOnce(new FallaEspecial(0, "sin_red", especial.MENSAJE_SIN_RED));
    await abrir();
    await anotar("Peaje", "45000");
    expect(texto()).toContain("No hay conexión");
    expect(campo("Qué fue, con tus palabras").value).toBe("Peaje");
    expect(campo("Monto en pesos").value).toBe("45.000");
    await tocar("Anotar");
    const [a, b] = vi.mocked(especial.cambiarEspecial).mock.calls.map((c) => (c[2] as { gasto: { id: string } }).gasto.id);
    expect(a).toBe(b);
  });

  it("editar uno viejo y borrar con confirmación", async () => {
    servidor.gastos = [CABANA];
    await abrir();
    await act(async () => filaDelGasto("Cabaña").click());
    expect(campo("Monto en pesos").value).toBe("300.000");
    await poner("Monto en pesos", "360000");
    await tocar("Guardar");
    expect(servidor.gastos[0]).toMatchObject({ id: "g1", monto: 360000, fecha: "2027-01-10", pago_de: "ro" });
    await act(async () => filaDelGasto("Cabaña").click());
    await tocar("Borrar para todos");
    expect(texto()).toContain("¿Borrar este gasto? Se borra para todos.");
    expect(servidor.gastos).toHaveLength(1);
    await tocar("Sí, borrar");
    expect(servidor.gastos).toEqual([]);
  });

  it("sin reconocimiento de voz no hay micrófono", async () => {
    await abrir();
    await tocar("Anotar un gasto");
    expect(boton("Decirlo en voz alta")).toBeUndefined();
  });

  it("dictar completa la hoja y no guarda", async () => {
    let reconocedor: { onresult?: (e: unknown) => void; onend?: () => void } = {};
    vi.stubGlobal(
      "SpeechRecognition",
      class {
        constructor() {
          reconocedor = this as typeof reconocedor;
        }
        start() {}
        stop() {}
        abort() {}
      },
    );
    await abrir();
    await tocar("Anotar un gasto");
    await tocar("Decirlo en voz alta");
    await act(async () => {
      reconocedor.onresult?.({ results: [{ isFinal: true, 0: { transcript: "nafta, cuarenta y dos mil" }, length: 1 }] });
      reconocedor.onend?.();
    });
    expect(campo("Monto en pesos").value).toBe("42.000");
    expect(enGrupo("Qué fue", "Nafta").getAttribute("aria-pressed")).toBe("true");
    expect(especial.cambiarEspecial).not.toHaveBeenCalled();
  });

  it("con uno solo no dice que están a mano", async () => {
    servidor.participantes = [{ id: "so", nombre: "Sofía" }];
    servidor.gastos = [{ ...CABANA, pago_de: "so", entre: ["so"] }];
    await abrir();
    expect(texto()).toContain("Falta que entren los demás");
    expect(texto()).not.toContain("a mano");
    expect(boton("Mandar el link al grupo")).toBeTruthy();
  });

  it("terminar y reabrir", async () => {
    servidor.gastos = [CABANA];
    await abrir();
    await tocar("Opciones");
    await tocar("Terminar");
    expect(texto()).toContain("Bariloche 2027 · Terminado");
    expect(boton("Anotar un gasto")).toBeUndefined();
    expect(filaDelGasto("Cabaña")).toBeUndefined();
    await tocar("Opciones");
    await tocar("Reabrir");
    expect(boton("Anotar un gasto")).toBeTruthy();
  });

  it("Actualizar trae lo que anotó otro", async () => {
    await abrir();
    servidor = { ...servidor, gastos: [{ ...CABANA, descripcion: "Súper" }] };
    await tocar("Opciones");
    await tocar("Actualizar");
    expect(texto()).toContain("Súper");
  });

  it("mandar las cuentas: sin menú, copia el texto con el link", async () => {
    const copiar = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText: copiar }, configurable: true });
    servidor.gastos = [CABANA];
    await abrir();
    await tocar("Mandar las cuentas al grupo");
    const [mensaje] = copiar.mock.calls[0] as unknown as [string];
    expect(mensaje.replace(/\u00a0/g, " ")).toContain("Bariloche 2027: Sofía le paga $ 100.000 a Rodrigo");
    expect(mensaje).toContain(`/especial/${ID}#${CLAVE}`);
    expect(texto()).toContain("Copiamos las cuentas");
  });
});

describe("Crear", () => {
  const creado = () =>
    vi.mocked(especial.crearEspecial).mockImplementation(async (nombre, personas) => ({
      id: ID,
      clave: CLAVE,
      especial: (servidor = { ...nuevoServidor(), nombre, participantes: personas.map((n, i) => ({ id: `p${i}`, nombre: n })) }),
    }));

  async function completar() {
    await abrir("/especial/nuevo");
    await poner("Nombre", "Bariloche");
    await poner("Tu nombre", "Caro");
  }

  it("con dos datos crea, lo recuerda como mío y abre el viaje con el link para mandar", async () => {
    creado();
    await completar();
    await tocar("Crear y mandar el link");
    await act(async () => {});
    expect(especial.crearEspecial).toHaveBeenCalledWith("Bariloche", ["Caro"]);
    expect(leerMisEspeciales()[0]).toMatchObject({ id: ID, yo: "p0" });
    expect(document.querySelector("[data-testid=ruta]")?.textContent).toBe(`/especial/${ID}#${CLAVE}`);
    expect(boton("Mandar el link al grupo")).toBeTruthy();
  });

  it("si el teléfono no deja abrir el menú, no copia ni avisa un error", async () => {
    creado();
    const copiar = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText: copiar }, configurable: true });
    Object.defineProperty(navigator, "share", { value: vi.fn(() => Promise.reject(new DOMException("", "NotAllowedError"))), configurable: true });
    await completar();
    await tocar("Crear y mandar el link");
    await act(async () => {});
    expect(copiar).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alert"]')).toBeNull();
    expect(boton("Mandar el link al grupo")).toBeTruthy();
  });

  it("doble toque crea uno solo", async () => {
    creado();
    await completar();
    const b = boton("Crear y mandar el link")!;
    await act(async () => {
      b.click();
      b.click();
    });
    expect(especial.crearEspecial).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["sin conexión", new FallaEspecial(0, "sin_red", especial.MENSAJE_SIN_RED), especial.MENSAJE_SIN_RED],
    ["apagado", new FallaEspecial(404, "apagado", especial.MENSAJE_APAGADO), especial.MENSAJE_APAGADO],
  ])("%s: dice el motivo y no pierde lo escrito", async (_caso, falla, mensaje) => {
    vi.mocked(especial.crearEspecial).mockRejectedValue(falla);
    await completar();
    await tocar("Crear y mandar el link");
    expect(texto()).toContain(mensaje);
    expect(campo("Nombre").value).toBe("Bariloche");
    expect(campo("Tu nombre").value).toBe("Caro");
  });

  it("trae puesto el nombre usado en otro gasto especial del teléfono", async () => {
    soy("so");
    await abrir("/especial/nuevo");
    expect(campo("Tu nombre").value).toBe("Sofía");
  });
});

describe("Gastos especiales en Mis gastos", () => {
  it("apagado: no aparece", async () => {
    vi.mocked(especial.consultarActivos).mockResolvedValue(false);
    await abrir("/gastos");
    expect(texto()).not.toContain("Gastos especiales");
  });

  it("el botón abre la pantalla para crear uno", async () => {
    await abrir("/gastos");
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent?.includes("Nuevo gasto especial"))!;
    expect(link.getAttribute("href")).toBe("/especial/nuevo");
  });

  it("la lista del teléfono: abrir y sacar sin borrarlo para los demás", async () => {
    soy("ro");
    await abrir("/gastos");
    const link = [...document.querySelectorAll("a")].find((a) => a.textContent?.includes("Bariloche 2027"))!;
    expect(link.getAttribute("href")).toBe(`/especial/${ID}#${CLAVE}`);
    await tocar("Sacar Bariloche 2027 de este teléfono");
    expect(texto()).toContain("los demás lo siguen viendo con su link");
    await tocar("Sacar");
    expect(leerMisEspeciales()).toEqual([]);
    expect(especial.cambiarEspecial).not.toHaveBeenCalled();
  });
});
