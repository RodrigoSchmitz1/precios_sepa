// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guardarGastos, leerGastos } from "../utils/gastos";
import { CLAVE_TARJETA, guardarTarjeta, leerTarjeta, MAXIMO_CONSUMOS, type ConsumoTarjeta, type TarjetaCredito } from "../utils/tarjetaCredito";
import { ContextoZona, type EstadoZona } from "../contexto/zona";
import TarjetaPage from "./TarjetaPage";

/* La pantalla Tarjeta (openspec tarjeta-de-credito): los escenarios de la spec. */

vi.mock("../utils/gastos", async (original) => ({ ...(await original<object>()), hoyEnArgentina: () => "2026-12-15" }));

vi.mock("../api/client", async (original) => ({
  ...(await original<object>()),
  obtenerPromosBancarias: vi.fn(() =>
    Promise.resolve({ promos: [{ entidad: "Naranja X" }, { entidad: "Banco Ciudad" }], revisadas_hasta: null }),
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const VISA: TarjetaCredito = { id: "visa", nombre: "Visa Galicia", cierre: 25 };

function consumo(parcial: Partial<ConsumoTarjeta>): ConsumoTarjeta {
  return {
    id: Math.random().toString(36).slice(2),
    tarjeta: "visa",
    fecha: "2026-12-10",
    comercio: "Algo",
    moneda: "ARS",
    total: 1000,
    cuotas: 1,
    primera_cuota: "2027-01",
    creado: 1,
    actualizado: 1,
    ...parcial,
  };
}

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  window.localStorage.clear();
  // La hoja se dibuja fuera de la raiz: las consultas miran todo el documento.
  contenedor = document.body as HTMLDivElement;
  raiz = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(() => {
  act(() => raiz.unmount());
  document.body.innerHTML = "";
});

const nada = () => {};
const ZONA: EstadoZona = {
  zona: { nombre: "Lomas", provincia: "AR-B", latitud: -34.7, longitud: -58.4, cadenas: ["Coto", "Dia"] },
  zonas: [], lista: true, aviso: null, elegir: nada, usarUbicacion: nada, ubicando: false, errorUbicacion: null, cerrarAviso: nada,
};
/** Las columnas de los meses, como las lee el lector de pantalla. */
const meses = () => [...contenedor.querySelectorAll<HTMLButtonElement>('ul[aria-label="Meses"] button')];
const nombresDeMeses = () => meses().map((b) => b.getAttribute("aria-label")!.replace(/^.*? · /, "").replace(/\s+/g, " "));
const altos = () => meses().map((b) => [...b.querySelectorAll("[data-alto]")].reduce((s, e) => s + Number(e.getAttribute("data-alto")), 0));
const cifra = () => (contenedor.querySelector("[data-total]")!.textContent ?? "").replace(/\s+/g, " ");

async function mostrar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter>
        <ContextoZona.Provider value={ZONA}>
          <TarjetaPage />
        </ContextoZona.Provider>
      </MemoryRouter>,
    );
  });
}

const texto = () => (contenedor.textContent ?? "").replace(/\s+/g, " ");
const botones = (t: string) => [...contenedor.querySelectorAll<HTMLButtonElement>("button")].filter((b) => b.textContent?.trim() === t);
async function tocar(t: string, cual = 0) {
  const b = botones(t)[cual];
  expect(b, t).toBeTruthy();
  await act(async () => b.click());
}
async function abrir(texto: string) {
  const s = [...contenedor.querySelectorAll("summary")].find((x) => x.textContent?.includes(texto))!;
  expect(s, texto).toBeTruthy();
  await act(async () => s.click());
}

function escribir(el: HTMLInputElement | HTMLSelectElement, valor: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, valor);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}
const campo = (etiqueta: string) => {
  const label = [...contenedor.querySelectorAll("label")].find((l) => l.textContent?.includes(etiqueta))!;
  expect(label, etiqueta).toBeTruthy();
  return (label.querySelector("input, select") ?? contenedor.querySelector(`#${CSS.escape(label.htmlFor)}`)) as HTMLInputElement;
};

async function anotar({ comercio, fecha = "2026-12-10", monto, cuotas = "1" }: { comercio: string; fecha?: string; monto: string; cuotas?: string }) {
  await tocar("Anotar una compra");
  await act(async () => {
    escribir(campo("¿Dónde o qué compraste?"), comercio);
    escribir(campo("Fecha de compra"), fecha);
    escribir(campo("Monto total"), monto);
    escribir(campo("Cuotas"), cuotas);
  });
}

describe("Tus tarjetas", () => {
  it("primera tarjeta: se ve el ejemplo dibujado, su línea de meses y ningún campo vacío", async () => {
    await mostrar();
    expect(texto()).toContain("Anotá una compra en cuotas una sola vez");
    const ejemplo = contenedor.querySelector('article[aria-label="Tarjeta de ejemplo"]')!;
    expect(ejemplo.textContent).toContain("Ejemplo");
    expect(meses()).toHaveLength(6);
    expect(contenedor.querySelector("input, select")).toBeNull();
    expect(botones("Cargar mi tarjeta")).toHaveLength(1);
    expect(window.localStorage.getItem(CLAVE_TARJETA)).toBeNull();
  });

  it("abrir el formulario desde el ejemplo: cierre en 25 y al guardar el ejemplo desaparece", async () => {
    await mostrar();
    await tocar("Cargar mi tarjeta");
    expect(texto()).toContain("No te pedimos el número de la tarjeta");
    expect(campo("Día de cierre").value).toBe("25");
    await act(async () => escribir(campo("¿Cómo le decís a tu tarjeta?"), "Visa Galicia"));
    await tocar("Agregar mi tarjeta");
    expect(leerTarjeta().tarjetas).toEqual([expect.objectContaining({ nombre: "Visa Galicia", cierre: 25 })]);
    expect(botones("Anotar una compra")).toHaveLength(1);
    expect(contenedor.querySelector('article[aria-label="Tarjeta de ejemplo"]')).toBeNull();
    expect(texto()).toContain("No tenés cuotas por pagar desde este mes");
  });

  it("dos tarjetas: cada una dibujada con su próximo pago, y un punto por tarjeta", async () => {
    guardarTarjeta({
      tarjetas: [VISA, { id: "master", nombre: "Master BNA", cierre: 3 }],
      consumos: [consumo({ total: 80000 }), consumo({ tarjeta: "master", total: 5000, primera_cuota: "2027-02" })],
    });
    await mostrar();
    const dibujadas = [...contenedor.querySelectorAll("article")].map((a) => a.textContent!.replace(/\s+/g, " "));
    // Con dos, la rueda las repite.
    expect(dibujadas).toHaveLength(4);
    expect(dibujadas[0]).toContain("Visa GaliciaCierra en 10 días");
    expect(dibujadas[1]).toContain("Master BNACierra el 3 de enero");
    expect(texto()).toContain("En enero 2027 pagás");
    expect(cifra()).toContain("$ 80.000");
    expect([...contenedor.querySelectorAll("button[aria-current]")].map((b) => b.getAttribute("aria-label"))).toEqual(["Ver Visa Galicia", "Ver Master BNA"]);
    await act(async () => contenedor.querySelector<HTMLButtonElement>('button[aria-label="Ver Master BNA"]')!.click());
    expect(contenedor.querySelector('button[aria-label="Ver Master BNA"]')!.getAttribute("aria-current")).toBe("true");
    expect(texto()).toContain("En febrero 2027 pagás");
    expect(cifra()).toContain("$ 5.000");
  });

  it("sacar una tarjeta con 7 consumos avisa cuántos se borran y espera la confirmación", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: Array.from({ length: 7 }, () => consumo({})) });
    await mostrar();
    await abrir("Agregar o cambiar tarjetas");
    await tocar("Sacar");
    expect(texto()).toContain("¿Sacar «Visa Galicia»? Se borran sus 7 consumos.");
    expect(leerTarjeta().consumos).toHaveLength(7);
    await tocar("Sí, sacar");
    expect(window.localStorage.getItem(CLAVE_TARJETA)).toBeNull();
    expect(botones("Cargar mi tarjeta")).toHaveLength(1);
  });

  it("renombrar y cambiar el cierre", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [] });
    await mostrar();
    await abrir("Agregar o cambiar tarjetas");
    await act(async () => {
      escribir(campo("Nombre"), "Visa");
      escribir(campo("Cierre"), "3");
    });
    await tocar("Guardar cambios");
    expect(leerTarjeta().tarjetas).toEqual([{ id: "visa", nombre: "Visa", cierre: 3 }]);
  });

  it("el vencimiento es opcional y se puede cargar al editar (openspec socios-fundadores)", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [] });
    await mostrar();
    await abrir("Agregar o cambiar tarjetas");
    expect(campo("Vencimiento").value).toBe("");
    await act(async () => escribir(campo("Vencimiento"), "5"));
    await tocar("Guardar cambios");
    expect(leerTarjeta().tarjetas).toEqual([{ ...VISA, vence: 5 }]);
  });
});

describe("Anotar un consumo", () => {
  beforeEach(() => guardarTarjeta({ tarjetas: [VISA], consumos: [] }));

  it("una heladera de $ 600.000 en 6 cuotas: 6 de $ 100.000 de enero a junio", async () => {
    await mostrar();
    await anotar({ comercio: "Heladera", monto: "600000", cuotas: "6" });
    expect(campo("Monto total").value).toBe("600.000");
    expect(texto()).toContain("Primera cuota en enero 2027 · 6 de $ 100.000");
    await tocar("Guardar");
    const [c] = leerTarjeta().consumos;
    expect(c).toMatchObject({ comercio: "Heladera", total: 600000, cuotas: 6, primera_cuota: "2027-01", moneda: "ARS" });
    expect(meses()).toHaveLength(6);
    expect(nombresDeMeses()[0]).toBe("enero 2027: $ 100.000");
    expect(contenedor.querySelectorAll("[data-bloque]")).toHaveLength(6);
    await act(async () => meses()[5].click());
    expect(texto()).toContain("Terminás de pagar: Heladera.");
  });

  it("una compra después del cierre se paga en febrero", async () => {
    await mostrar();
    await anotar({ comercio: "Zapatillas", fecha: "2026-11-28", monto: "50000" });
    expect(texto()).toContain("Lo pagás en enero 2027");
    await act(async () => escribir(campo("Fecha de compra"), "2026-11-20"));
    expect(texto()).toContain("Lo pagás en diciembre");
  });

  it("el mes de la primera cuota se puede corregir", async () => {
    await mostrar();
    await anotar({ comercio: "Vuelo", monto: "300000", cuotas: "3" });
    await tocar("Corregir");
    await act(async () => escribir(campo("Mes de la primera cuota"), "2027-02"));
    await tocar("Guardar");
    expect(leerTarjeta().consumos[0].primera_cuota).toBe("2027-02");
  });

  it("anotado dos veces: avisa y deja guardar igual o cancelar", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Heladera", total: 600000 })] });
    await mostrar();
    await anotar({ comercio: "Heladera otra vez", monto: "600000" });
    await tocar("Guardar");
    expect(texto()).toContain("Ya anotaste un consumo igual: Heladera, 10 de diciembre");
    expect(leerTarjeta().consumos).toHaveLength(1);
    await tocar("Guardar igual");
    expect(leerTarjeta().consumos).toHaveLength(2);
  });

  it("los dólares van aparte", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ total: 50000 })] });
    await mostrar();
    await anotar({ comercio: "Netflix", monto: "20" });
    await tocar("US$");
    await tocar("Guardar");
    expect(leerTarjeta().consumos[1]).toMatchObject({ moneda: "USD", total: 20 });
    expect(nombresDeMeses()[0]).toBe("enero 2027: $ 50.000 y US$ 20");
  });

  it("recuerda la última tarjeta usada", async () => {
    guardarTarjeta({ tarjetas: [VISA, { id: "master", nombre: "Master", cierre: 5 }], consumos: [] });
    await mostrar();
    await anotar({ comercio: "Algo", monto: "1000" });
    await act(async () => escribir(campo("Tarjeta"), "master"));
    await tocar("Guardar");
    expect(leerTarjeta().ultima_tarjeta).toBe("master");
    await tocar("Anotar una compra");
    expect(campo("Tarjeta").value).toBe("master");
  });

  it("con 2.000 consumos pide borrar viejos", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: Array.from({ length: MAXIMO_CONSUMOS }, (_, i) => consumo({ id: `c${i}`, fecha: "2020-01-01", primera_cuota: "2020-02" })) });
    await mostrar();
    await anotar({ comercio: "Uno más", monto: "1000", fecha: "2026-12-01" });
    await tocar("Guardar");
    expect(texto()).toContain("Borrá consumos viejos para anotar más");
    expect(leerTarjeta().consumos).toHaveLength(MAXIMO_CONSUMOS);
  });
});

describe("Los meses, editar y borrar", () => {
  it("heladera en 6 y vuelo en 3: enero a marzo $ 200.000, y en marzo termina el vuelo", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Heladera", total: 600000, cuotas: 6 }), consumo({ comercio: "Vuelo", total: 300000, cuotas: 3 })] });
    await mostrar();
    expect(nombresDeMeses()[0]).toBe("enero 2027: $ 200.000");
    expect(nombresDeMeses()[3]).toBe("abril 2027: $ 100.000");
    expect(altos()).toEqual([138, 138, 138, 69, 69, 69]);
    await act(async () => meses()[1].click());
    expect(contenedor.querySelector('[aria-label="Cuota 2 de 6"]')).toBeTruthy();
    expect(texto()).toContain("Lo que pagás en febrero 2027");
    await act(async () => meses()[2].click());
    expect(texto()).toContain("Terminás de pagar: Vuelo.");
  });

  it("cada compra tiene el mismo color en todos los meses, y la que termina más tarde va abajo", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ id: "largo", total: 600000, cuotas: 6 }), consumo({ id: "corto", total: 300000, cuotas: 3 })] });
    await mostrar();
    const [enero, febrero] = meses().map((b) => [...b.querySelectorAll<HTMLElement>("[data-bloque]")]);
    expect(enero.map((e) => e.dataset.bloque)).toEqual(["corto", "largo"]);
    expect(febrero.map((e) => e.style.background)).toEqual(enero.map((e) => e.style.background));
  });

  it("si no entran todas, las más chicas van juntas", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: Array.from({ length: 12 }, (_, i) => consumo({ id: `c${i}`, total: 1000 * (i + 1) })) });
    await mostrar();
    expect(meses()[0].querySelectorAll("[data-bloque]")).toHaveLength(8);
    expect(meses()[0].querySelector('[data-bloque="otras"]')).toBeTruthy();
    expect(cifra()).toContain("$ 78.000");
  });

  it("los dólares van aparte y no suman a los bloques", async () => {
    guardarTarjeta({
      tarjetas: [VISA],
      consumos: [consumo({ total: 50000 }), consumo({ comercio: "Netflix", moneda: "USD", total: 20 }), consumo({ total: 100000, primera_cuota: "2027-02" })],
    });
    await mostrar();
    expect(nombresDeMeses()[0]).toBe("enero 2027: $ 50.000 y US$ 20");
    expect(altos()).toEqual([69, 138]);
    expect(texto()).toContain("y US$ 20");
  });

  it("un mes solo en dólares se puede elegir y la cifra grande es en dólares", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ total: 50000 }), consumo({ comercio: "Netflix", moneda: "USD", total: 20, primera_cuota: "2027-02" })] });
    await mostrar();
    await act(async () => meses()[1].click());
    expect(meses()[1].querySelector("[data-solo-dolares]")).toBeTruthy();
    expect(cifra()).toContain("US$ 20");
  });

  it("con el vencimiento pasado entra en el mes siguiente y el anterior sigue a la vista", async () => {
    guardarTarjeta({ tarjetas: [{ ...VISA, vence: 10 }], consumos: [consumo({ total: 3000, cuotas: 2, primera_cuota: "2026-12" })] });
    await mostrar();
    expect(texto()).toContain("El 10 de enero 2027 pagás");
    expect(meses().map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
  });

  it("todas juntas suman y dicen el total por tarjeta", async () => {
    guardarTarjeta({
      tarjetas: [VISA, { id: "master", nombre: "Master", cierre: 3 }],
      consumos: [consumo({ total: 80000 }), consumo({ tarjeta: "master", total: 5000 })],
    });
    await mostrar();
    await tocar("Las 2 juntas");
    expect(cifra()).toContain("$ 85.000");
    expect(texto()).toContain("Visa Galicia: $ 80.000 · Master: $ 5.000");
  });

  it("corregir de 3 a 6 cuotas recalcula lo que viene", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Tele", total: 600, cuotas: 3 })] });
    await mostrar();
    await abrir("Tele");
    await tocar("Editar");
    await act(async () => escribir(campo("Cuotas"), "6"));
    await tocar("Guardar");
    expect(leerTarjeta().consumos[0].cuotas).toBe(6);
    expect(meses()).toHaveLength(6);
  });

  it("borrar pide confirmación", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Tele" })] });
    await mostrar();
    await abrir("Tele");
    await tocar("Borrar");
    expect(texto()).toContain("¿Borrar este consumo?");
    await tocar("Sí, borrar");
    expect(leerTarjeta().consumos).toHaveLength(0);
  });
});

describe("Sumar a Mis gastos", () => {
  it("una compra en Coto pasa como gasto del súper, queda marcada y vuelve si se borra el gasto", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ id: "coto", comercio: "Coto", total: 45000, fecha: "2026-12-03" })] });
    await mostrar();
    await abrir("Coto");
    await tocar("Sumar a Mis gastos");
    await tocar("Sumar");
    const [g] = leerGastos();
    expect(g).toMatchObject({ origen: "mano", cadena: "Coto", total: 45000, fecha: "2026-12-03", de_tarjeta: "coto" });
    expect(leerTarjeta().consumos[0].gasto_id).toBe(g.id);
    expect(texto()).toContain("En Mis gastos");
    expect(botones("Sumar a Mis gastos")).toHaveLength(0);

    guardarGastos([]);
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);
    await mostrar();
    await abrir("Coto");
    expect(texto()).not.toContain("En Mis gastos");
    expect(botones("Sumar a Mis gastos")).toHaveLength(1);
  });

  it("con un rubro, el comercio va como detalle", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Pasajes a Bariloche", total: 300000 })] });
    await mostrar();
    await abrir("Pasajes");
    await tocar("Sumar a Mis gastos");
    const select = campo("¿En qué lo anotamos?") as unknown as HTMLSelectElement;
    const rubro = [...select.options].find((o) => o.value !== "super")!.value;
    await act(async () => escribir(select, rubro));
    await tocar("Sumar");
    expect(leerGastos()[0]).toMatchObject({ rubro, descripcion: "Pasajes a Bariloche", cadena: "" });
  });

  it("los consumos en dólares no se suman", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [consumo({ comercio: "Netflix", moneda: "USD", total: 20 })] });
    await mostrar();
    await abrir("Netflix");
    expect(botones("Sumar a Mis gastos")).toHaveLength(0);
  });
});

describe("el banco de la tarjeta (gastos-y-tarjetas-con-estilo-nuevo)", () => {
  const banco = () => campo("Banco o billetera") as unknown as HTMLSelectElement;
  const cargarPrimera = async (nombre: string) => {
    await mostrar();
    await tocar("Cargar mi tarjeta");
    await act(async () => escribir(campo("¿Cómo le decís a tu tarjeta?"), nombre));
  };

  it("lo propone si el nombre coincide, y se guarda", async () => {
    await cargarPrimera("naranja x");
    expect(banco().value).toBe("Naranja X");
    await tocar("Agregar mi tarjeta");
    expect(leerTarjeta().tarjetas[0].entidad).toBe("Naranja X");
  });

  it("si no coincide queda sin elegir", async () => {
    await cargarPrimera("Visa Galicia");
    expect(banco().value).toBe("");
    await tocar("Agregar mi tarjeta");
    expect(leerTarjeta().tarjetas[0]).not.toHaveProperty("entidad");
  });

  it("la persona lo puede sacar antes de guardar", async () => {
    await cargarPrimera("naranja x");
    await act(async () => escribir(banco(), ""));
    await tocar("Agregar mi tarjeta");
    expect(leerTarjeta().tarjetas[0]).not.toHaveProperty("entidad");
  });

  it("una tarjeta que ya existía se ve igual y puede sumarlo", async () => {
    guardarTarjeta({ tarjetas: [{ id: "n", nombre: "Naranja X", cierre: 25 }], consumos: [] });
    await mostrar();
    await abrir("Agregar o cambiar tarjetas");
    expect(banco().value).toBe("");
    await act(async () => escribir(banco(), "Banco Ciudad"));
    await tocar("Guardar cambios");
    expect(leerTarjeta().tarjetas[0]).toMatchObject({ nombre: "Naranja X", entidad: "Banco Ciudad" });
  });
});

describe("la rueda y la tarjeta del frente", () => {
  const TRES: TarjetaCredito[] = [VISA, { id: "m", nombre: "Master", cierre: 15 }, { id: "n", nombre: "Naranja X", cierre: 27, entidad: "Naranja X" }];
  const rueda = () => contenedor.querySelector<HTMLDivElement>('[role="group"][tabindex="0"]')!;
  const tecla = (key: string) => act(async () => void rueda().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
  const alFrente = () => contenedor.querySelector("[data-pieza]:not([inert]) article")!.getAttribute("aria-label");
  const dada = () => contenedor.querySelector<HTMLButtonElement>("[data-pieza]:not([inert]) article button")!.hasAttribute("inert");

  it("con una tarjeta no hay puntos ni juntas", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [] });
    await mostrar();
    expect(contenedor.querySelectorAll("button[aria-current]")).toHaveLength(0);
    expect(texto()).not.toContain("juntas");
  });

  it("las flechas del teclado la giran y dan la vuelta entera", async () => {
    guardarTarjeta({ tarjetas: TRES, consumos: [] });
    await mostrar();
    expect(alFrente()).toBe("Visa Galicia");
    await tecla("ArrowRight");
    expect(alFrente()).toBe("Master");
    await tecla("ArrowRight");
    await tecla("ArrowRight");
    expect(alFrente()).toBe("Visa Galicia");
    await tecla("ArrowLeft");
    expect(alFrente()).toBe("Naranja X");
  });

  it("al tocarla muestra el dorso, sin un vencimiento inventado", async () => {
    guardarTarjeta({ tarjetas: [VISA], consumos: [] });
    await mostrar();
    expect(dada()).toBe(false);
    await act(async () => contenedor.querySelector<HTMLButtonElement>("[data-pieza] article button")!.click());
    expect(dada()).toBe(true);
    expect(texto()).toContain("Cierrael 25 de cada mes");
    expect(contenedor.querySelector("[data-pieza] dl")!.textContent).not.toContain("Vence");
    expect(botones("Cambiar")).toHaveLength(1);
    await tocar("Cambiar");
    expect(contenedor.querySelector<HTMLDetailsElement>("#tus-tarjetas details")!.open).toBe(true);
  });

  it("dice cuándo cierra la del frente y cuándo se paga lo de hoy", async () => {
    guardarTarjeta({ tarjetas: TRES, consumos: [] });
    await mostrar();
    expect(texto()).toContain("Cierra en 10 días. Lo que compres hoy lo pagás en enero 2027, según el cierre cargado.");
    await tecla("ArrowRight");
    expect(texto()).toContain("Cierra hoy. Lo que compres hoy lo pagás en enero 2027");
  });
});
