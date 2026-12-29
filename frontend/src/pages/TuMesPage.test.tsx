// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CartelSocios from "../components/historial/CartelSocios";
import type { Gasto, PromoBancaria } from "../types";
import { compartirAhorro, compartirAhorroDelMes } from "../utils/ahorroImagen";
import { gastoAMano, gastoNoSuper, guardarGastos } from "../utils/gastos";
import { guardarPresupuesto, leerPresupuesto } from "../utils/presupuesto";
import { CLAVE_TARJETA } from "../utils/tarjetaCredito";
import TuMesPage from "./TuMesPage";

/* openspec socios-fundadores y tu-mes-con-calendario. Hoy es viernes 25 de diciembre de 2026. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Lo que responde la API y lo elegido, para cada prueba.
const api = vi.hoisted(() => ({
  productos: [] as unknown[],
  zona: null as null | { cadenas: string[] },
  promos: [] as unknown[],
  errorDePromos: false,
  fotos: true,
  entidades: [] as string[],
}));

vi.mock("../api/client", () => ({
  obtenerPromosBancarias: () =>
    api.errorDePromos ? Promise.reject(new Error("sin red")) : Promise.resolve({ promos: api.promos, revisadas_hasta: null }),
  obtenerEstadoGastos: () => Promise.resolve({ fotos: api.fotos, rubros: { Almacen: "Almacén" } }),
  cotizarLista: () => Promise.resolve({ productos: api.productos }),
  obtenerEstadoSenales: () => Promise.resolve({ activas: false }),
}));
vi.mock("../utils/ahorroImagen", () => ({
  compartirAhorro: vi.fn(() => Promise.resolve("compartida")),
  compartirAhorroDelMes: vi.fn(() => Promise.resolve("compartida")),
}));
vi.mock("../contexto/zona", () => ({ useZona: () => ({ zona: api.zona }) }));
// Las promos se piden una sola vez por sesion: aca, lo que diga cada prueba.
vi.mock("../contexto/usePromosBancarias", () => ({
  usePromosBancarias: () => (api.errorDePromos ? "error" : { promos: api.promos, revisadas_hasta: null }),
}));
vi.mock("../utils/tarjetas", () => ({ useTarjetas: () => ({ entidades: api.entidades, segmentos: [] }) }));

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  Object.assign(api, { productos: [], zona: null, promos: [], errorDePromos: false, fotos: true, entidades: [] });
  vi.mocked(compartirAhorro).mockClear();
  vi.mocked(compartirAhorroDelMes).mockClear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-25T15:00:00Z"));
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

function Ruta() {
  const { pathname, search } = useLocation();
  return <p data-testid="ruta">{pathname + search}</p>;
}
const pintar = (nodo: React.ReactNode = <TuMesPage />) =>
  act(async () =>
    raiz.render(
      <MemoryRouter initialEntries={["/mes"]}>
        {nodo}
        <Ruta />
      </MemoryRouter>,
    ),
  );
const limpio = (s: string | null | undefined) => (s ?? "").replace(/\u00a0/g, " ");
const texto = () => limpio(document.body.textContent);
const boton = (nombre: string) =>
  [...document.querySelectorAll<HTMLElement>("button, a")].find((b) => limpio(b.textContent) === nombre || b.getAttribute("aria-label") === nombre);
const tocar = async (nombre: string) => {
  const b = boton(nombre);
  expect(b, nombre).toBeDefined();
  await act(async () => b!.click());
};
const elDia = (dia: number) => contenedor.querySelector<HTMLButtonElement>(`button[data-fecha="2026-12-${String(dia).padStart(2, "0")}"]`)!;
const seccion = (nombre: string) => limpio(contenedor.querySelector(`[aria-label="${nombre}"]`)?.textContent);

const compra = (fecha: string, total = 10000, extra: Partial<Gasto> = {}, cadena = "Coto"): Gasto => ({
  ...gastoAMano(cadena, fecha, total, Date.parse(`${fecha}T12:00:00-03:00`)),
  ...extra,
});
const conBanco = (ahorro: number) => ({ pago: { entidad: "Galicia", tipo: "descuento" as const, porcentaje: 20, ahorro } });
const modo = (dias: string[]) =>
  ({
    id: "m", entidad: "MODO", tipo: "reintegro", porcentaje: 20, dias, cadenas: ["Dia"], canal: "sucursal",
    tope: 20000, tope_periodo: "mes", vigente_desde: "2026-12-01", vigente_hasta: "2026-12-31",
  }) as unknown as PromoBancaria;
/** Dos compras por semana en las seis anteriores y una hoy. */
const unMesConDatos = (extra: Gasto[] = []) =>
  guardarGastos([
    ...["11-09", "11-11", "11-16", "11-18", "11-23", "11-25", "11-30", "12-02", "12-07", "12-09"].map((d) => compra(`2026-${d}`)),
    compra("2026-12-15"),
    compra("2026-12-25", 10000, conBanco(2000)),
    ...extra,
  ]);

describe("el ahorro primero", () => {
  const tresPartes = () =>
    compra("2026-12-18", 36000, {
      origen: "foto",
      descuentos: [{ descripcion: "PROMO", importe: 11550 }],
      comparacion: { cara: { cadena: "Vea", total: 58300 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000, productos: 2, productos_del_ticket: 2 },
      ...conBanco(8000),
    });

  it("un solo mes de uso: la cifra, las tres partes, compartir al lado y sin elegir desde cuándo", async () => {
    guardarGastos([tresPartes()]);
    await pintar();
    const ahorro = seccion("Lo que ahorraste");
    expect(ahorro).toContain("Ahorraste en diciembre");
    expect(ahorro).toContain("$ 41.850");
    expect(ahorro).toContain("Frente al súper más caro$ 22.300");
    expect(ahorro).toContain("Ofertas de la góndola$ 11.550");
    expect(ahorro).toContain("Tu banco o billetera$ 8.000");
    expect(boton("Desde diciembre")).toBeUndefined();
    await tocar("Compartir tu ahorro");
    expect(compartirAhorroDelMes).toHaveBeenCalledWith(41850, "2026-12");
  });

  it("con meses anteriores se ve el acumulado, y compartir manda la cifra que se ve", async () => {
    guardarGastos([tresPartes(), compra("2026-10-03", 9000, conBanco(5000))]);
    await pintar();
    await tocar("Desde octubre");
    expect(seccion("Lo que ahorraste")).toContain("$ 46.850");
    expect(seccion("Lo que ahorraste")).toContain("Tu banco o billetera$ 13.000");
    await tocar("Compartir tu ahorro");
    expect(compartirAhorro).toHaveBeenCalledWith(46850, "2026-10");
  });

  it("con el mes en cero abre en el acumulado, y un año anterior se dice", async () => {
    guardarGastos([compra("2025-10-03", 100000, conBanco(112400)), compra("2026-12-02")]);
    await pintar();
    expect(seccion("Lo que ahorraste")).toContain("$ 112.400");
    expect(boton("Desde octubre de 2025")!.getAttribute("aria-pressed")).toBe("true");
  });

  it("lo pendiente se dice, una parte en cero no aparece y con poco no se ofrece compartir", async () => {
    guardarGastos([compra("2026-12-10", 6000, { pago: { entidad: "Galicia", tipo: "reintegro", porcentaje: 20, ahorro: 1200 } })]);
    await pintar();
    expect(seccion("Lo que ahorraste")).toContain("$ 1.200");
    expect(seccion("Lo que ahorraste")).toContain("Falta que te devuelvan $ 1.200");
    expect(seccion("Lo que ahorraste")).not.toContain("góndola");
    expect(boton("Compartir tu ahorro")).toBeUndefined();
  });
});

describe("el presupuesto en una frase", () => {
  const escribir = async (monto: string) => {
    const campo = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
    const poner = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      poner.call(campo, monto);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };

  it("ponerlo, cambiarlo y sacarlo sin salir", async () => {
    guardarGastos([compra("2026-12-02", 100000)]);
    await pintar();
    expect(seccion("Tu presupuesto")).toContain("Gastaste en el súper$ 100.000");
    await tocar("Ponerlo");
    await escribir("400000");
    await tocar("Guardar");
    expect(leerPresupuesto()).toBe(400000);
    // Quedan 7 días contando hoy.
    expect(seccion("Tu presupuesto")).toContain("Te quedan para el súper$ 300.000$ 42.857 por día. A este paso te sobran $ 276.000");
    await tocar("Cambiar");
    await escribir("300000");
    await tocar("Guardar");
    expect(seccion("Tu presupuesto")).toContain("$ 200.000");
    await tocar("Cambiar");
    await tocar("Sacar presupuesto");
    expect(leerPresupuesto()).toBeNull();
    expect(seccion("Tu presupuesto")).toContain("Ponerlo");
  });

  it("pasado: cuánto de más y sin cifra por día", async () => {
    guardarGastos([compra("2026-12-02", 312600)]);
    guardarPresupuesto(280000);
    await pintar();
    expect(seccion("Tu presupuesto")).toContain("Gastaste de más en el súper$ 32.600Llevás $ 312.600 de $ 280.000");
    expect(seccion("Tu presupuesto")).not.toContain("por día");
  });

  it("si termina con menos de $ 1.000 de diferencia, justo", async () => {
    guardarGastos([compra("2026-12-02", 250000)]);
    guardarPresupuesto(310500);
    await pintar();
    expect(seccion("Tu presupuesto")).toContain("A este paso terminás justo");
  });

  it("antes del día 7 no dice cómo termina", async () => {
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
    guardarGastos([compra("2026-12-02", 1000)]);
    guardarPresupuesto(400000);
    await pintar();
    expect(seccion("Tu presupuesto")).toContain("por día");
    expect(seccion("Tu presupuesto")).not.toContain("A este paso");
  });

  it("sin lugar para guardar, vale para la visita y se dice", async () => {
    guardarGastos([compra("2026-12-02", 100000)]);
    await pintar();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    await tocar("Ponerlo");
    await escribir("400000");
    await tocar("Guardar");
    expect(seccion("Tu presupuesto")).toContain("$ 300.000");
    expect(seccion("Tu presupuesto")).toContain("vale solo para esta visita");
  });
});

describe("un solo calendario", () => {
  it("barra en el día con compra, icono en lo que viene y todo se lee", async () => {
    window.localStorage.setItem(CLAVE_TARJETA, JSON.stringify({ tarjetas: [{ id: "v", nombre: "Visa", cierre: 28 }], consumos: [] }));
    guardarGastos([compra("2026-12-18", 54100, conBanco(8700))]);
    await pintar();
    expect(elDia(18).dataset.compra).toBe("true");
    expect(elDia(18).getAttribute("aria-label")?.replace(/\u00a0/g, " ")).toBe("viernes 18, Coto, $ 54.100");
    expect(elDia(28).getAttribute("aria-label")).toBe("lunes 28, Cierra Visa");
    expect(elDia(28).querySelector("svg")).not.toBeNull();
    expect(elDia(25).getAttribute("aria-current")).toBe("date");
  });

  it("tocar un día muestra sus compras con el ahorro, y tocarlo otra vez vuelve", async () => {
    guardarGastos([compra("2026-12-22", 31700, conBanco(4600), "Dia"), compra("2026-12-22", 14800, {}, "Verdulería")]);
    await pintar();
    await act(async () => elDia(22).click());
    expect(elDia(22).getAttribute("aria-pressed")).toBe("true");
    expect(texto()).toContain("Martes 22");
    expect(texto()).toContain("DiaAhorraste $ 4.600$ 31.700");
    expect(texto()).toContain("VerduleríaCompra del súper$ 14.800");
    expect(boton("¿Compraste algo ese día?Anotalo o sacale foto al ticket")).toBeUndefined();
    await act(async () => elDia(22).click());
    expect(texto()).toContain("Lo que viene");
    expect(texto()).not.toContain("Martes 22");
  });

  it("hoy con compra y promo; un día vacío ofrece anotar con esa fecha", async () => {
    api.entidades = ["MODO"];
    api.promos = [modo(["viernes"])];
    guardarGastos([compra("2026-12-25", 5000)]);
    await pintar();
    await act(async () => elDia(25).click());
    expect(texto()).toContain("Hoy");
    expect(texto()).toContain("20% en Día con MODO");
    expect(texto()).toContain("Coto");
    await act(async () => elDia(16).click());
    const anotar = contenedor.querySelector<HTMLAnchorElement>('a[href="/gastos?fecha=2026-12-16"]')!;
    expect(anotar.textContent).toContain("¿Compraste algo ese día?");
  });

  it("un día futuro sin nada dice que no hay nada anotado, y 'Lo que viene' vuelve", async () => {
    guardarGastos([compra("2026-12-02")]);
    await pintar();
    await act(async () => elDia(30).click());
    expect(texto()).toContain("Nada anotado");
    await tocar("Lo que viene");
    expect(texto()).not.toContain("Nada anotado");
  });
});

describe("lo que viene", () => {
  const conFijos = (cuantos: number) =>
    window.localStorage.setItem(
      "changuito.gastos.fijos.v1",
      JSON.stringify(
        Array.from({ length: cuantos }, (_, i) => ({ id: `f${i}`, rubro: "alquiler", descripcion: `Fijo ${i}`, monto: 1000, dia: 26, desde: "2026-12", saltear: [], actualizado: 1 })),
      ),
    );

  it("con 7 renglones muestra 6 y 'Ver todo'", async () => {
    conFijos(7);
    guardarGastos([compra("2026-12-02")]);
    await pintar();
    expect(contenedor.querySelectorAll("[data-renglon]")).toHaveLength(6);
    await tocar("Ver todo");
    expect(contenedor.querySelectorAll("[data-renglon]")).toHaveLength(7);
  });

  it("la promo de hoy y mañana va en un renglón, y lleva a Inicio", async () => {
    api.entidades = ["MODO"];
    api.promos = [modo(["viernes", "sabado"])];
    guardarGastos([compra("2026-12-02")]);
    await pintar();
    const renglones = [...contenedor.querySelectorAll("[data-renglon]")];
    expect(renglones).toHaveLength(1);
    expect(limpio(renglones[0].textContent)).toContain("hoy2520% en Día con MODOTambién mañana. Te devuelven hasta $ 20.000");
    expect(renglones[0].querySelector("a")!.getAttribute("href")).toBe("/");
  });

  it("sin nada: lo dice e invita a una sola cosa", async () => {
    guardarGastos([compra("2026-12-02")]);
    await pintar();
    expect(texto()).toContain("Nada en los próximos 7 días");
    expect(texto()).toContain("Marcá tus bancos");
    expect(texto()).not.toContain("Sumá tu tarjeta");
  });

  it("si no llegan las promos, se avisa", async () => {
    api.entidades = ["MODO"];
    api.errorDePromos = true;
    guardarGastos([compra("2026-12-02")]);
    await pintar();
    expect(texto()).toContain("No pudimos traer las promos de tus bancos.");
  });

  it("pregunta por la semana con una compra menos, y 'No falta' la cierra", async () => {
    vi.setSystemTime(new Date("2026-12-21T15:00:00Z"));
    guardarGastos(["11-09", "11-11", "11-16", "11-18", "11-23", "11-25", "11-30", "12-02", "12-07", "12-09", "12-15"].map((d) => compra(`2026-${d}`)));
    await pintar();
    expect(texto()).toContain("La semana pasada anotaste 1 compra y solés hacer 2. ¿Falta una?");
    expect(boton("Anotarla")!.getAttribute("href")).toBe("/gastos?cargar=1");
    await tocar("No falta");
    expect(texto()).not.toContain("¿Falta una?");
  });
});

describe("las comparaciones y el pie", () => {
  it("pañales más baratos en otra cadena, contra el mes anterior, cómo se calcula y el distintivo al final", async () => {
    window.localStorage.setItem("changuito.gastos.constantes.v1", JSON.stringify({ cobertura_minima_comparacion: 0.6 }));
    const ticket = (id_producto: string, importe: number, fecha: string) =>
      compra(fecha, importe, {
        origen: "foto",
        cadenas_sepa: ["Carrefour"],
        lineas: [{ descripcion: id_producto, cantidad: 1, precio_unitario: importe, importe, codigo: id_producto, id_producto, nombre: id_producto, categoria: "Almacen", vinculo: "codigo" }],
      }, "Carrefour");
    guardarGastos([ticket("p1", 20000, "2026-12-02"), ticket("p2", 18000, "2026-12-10"), ticket("p1", 30000, "2026-11-05")]);
    api.zona = { cadenas: ["Carrefour", "Coto"] };
    api.productos = [
      { id_producto: "p1", grupos: ["panales"], precios: { Carrefour: 20000, Coto: 16500 } },
      { id_producto: "p2", grupos: ["panales"], precios: { Carrefour: 18000, Coto: 15000 } },
    ];
    await pintar();
    const salia = limpio(contenedor.querySelector('[aria-labelledby="titulo-salia-menos"]')?.textContent);
    expect(salia).toContain("Pañales$ 6.500 menos");
    expect(salia).toContain("Pagaste $ 38.000");
    expect(salia).toContain("En Coto $ 31.500");
    expect(salia).toContain("precios de lista de hoy");
    const contra = limpio(contenedor.querySelector('[aria-labelledby="titulo-contra"]')?.textContent);
    expect(contra).toContain("Contra noviembre");
    expect(contra).toContain("27% más");
    expect(contra).toContain("Del 1 al 25 de cada mes.");
    expect(texto()).toContain("¿Cómo se calcula?");
    expect(texto().trimEnd().replace("/mes", "")).toMatch(/Socio fundador desde noviembre 2026$/);
  });

  it("sin tickets no hay comparaciones", async () => {
    unMesConDatos();
    await pintar();
    expect(texto()).not.toContain("salía menos");
    expect(texto()).not.toContain("Contra noviembre");
    expect(texto()).not.toMatch(/nivel|insignia|racha/i);
  });
});

describe("empezar", () => {
  it("sin gastos: una frase, el botón y para empezar; sin calendario ni cifras en cero", async () => {
    await pintar();
    expect(texto()).toContain("Tu primer ticket te dice cuánto ahorraste");
    expect(boton("Escanear un ticket")!.getAttribute("href")).toBe("/gastos?cargar=1");
    expect(texto()).toContain("Para empezar");
    expect(texto()).toContain("Marcá tus bancos");
    expect(texto()).toContain("Sumá tu tarjeta");
    expect(texto()).not.toContain("$ 0");
    expect(texto()).not.toContain("Lo que viene");
    expect(contenedor.querySelector("[data-compra]")).toBeNull();
    expect(texto()).not.toContain("Socio fundador");
  });

  it("con las fotos apagadas, anotar; con bancos, lo que viene", async () => {
    api.fotos = false;
    api.entidades = ["MODO"];
    api.promos = [modo(["viernes"])];
    await pintar();
    expect(boton("Anotar mi primer gasto")).toBeDefined();
    expect(texto()).toContain("Lo que viene");
    expect(texto()).toContain("20% en Día con MODO");
    expect(texto()).not.toContain("Marcá tus bancos");
  });

  it("con gastos y sin ahorro: la frase arriba y el calendario", async () => {
    guardarGastos([compra("2026-12-10"), gastoNoSuper("alquiler", "2026-12-01", 500, null)]);
    await pintar();
    expect(texto()).toContain("Tu primer ticket te dice cuánto ahorraste");
    expect(texto()).not.toContain("$ 0");
    expect(elDia(10).dataset.compra).toBe("true");
    expect(elDia(1).dataset.compra).toBe("false");
  });
});

describe("compartir mi ahorro al cerrar el mes (compartir-mi-ahorro)", () => {
  const conAhorro = () => guardarGastos([compra("2026-11-10", 100000, conBanco(38400))]);

  it("del 1 al 5 ofrece compartir el mes que cerró, y 'Ahora no' lo saca", async () => {
    vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
    conAhorro();
    await pintar();
    expect(seccion("Cierre del mes")).toContain("Cerraste noviembre ahorrando $ 38.400");
    await tocar("Compartir");
    expect(compartirAhorroDelMes).toHaveBeenCalledWith(38400, "2026-11");
    await tocar("Ahora no");
    expect(texto()).not.toContain("Cerraste noviembre");
  });

  it("el día 9 no ofrece nada", async () => {
    vi.setSystemTime(new Date("2026-12-09T15:00:00Z"));
    conAhorro();
    await pintar();
    expect(texto()).not.toContain("Cerraste noviembre");
  });
});

describe("el cartel de socios", () => {
  it("no promete puntos, niveles, montos ni fechas, y aclara que no se canjea", async () => {
    await pintar(<CartelSocios gastos={[]} />);
    const cartel = limpio(contenedor.textContent).replace("/mes", "");
    expect(cartel).not.toMatch(/punto|nivel|\$|\d/i);
    expect(cartel).toContain("meses con su mes completo");
    expect(cartel).toContain("no es dinero ni se canjea");
    expect(cartel).toContain("sin tu permiso");
    expect(contenedor.querySelector('a[href="/mes"]')).not.toBeNull();
  });
});
