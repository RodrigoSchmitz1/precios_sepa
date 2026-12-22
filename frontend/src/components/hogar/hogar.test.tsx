// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../api/cuentas";
import { ContextoCuenta, CUENTA_APAGADA, type EstadoDeLaCuenta } from "../../contexto/cuenta";
import type { Gasto } from "../../types";
import { gastoAMano, guardarGastos } from "../../utils/gastos";
import { filasGastos, filasPagos } from "../../utils/excelGastos";
import { textoQuienPago } from "../../utils/reparto";
import type { Miembro } from "../../utils/saldoHogar";
import { leerCuenta, leerPersonales, type EstadoCuenta } from "../../utils/sincronizar";
import AnotarMonto from "../gastos/AnotarMonto";
import SeccionCuenta, { PreguntaSubida } from "../cuenta/SeccionCuenta";
import { SeccionHogar, TarjetaCompartir } from "./Hogar";
import TarjetaSaldo from "./TarjetaSaldo";
import UnirsePage from "../../pages/UnirsePage";

/* La cuenta y el hogar en pantalla (openspec gastos-compartidos, seccion 4). */

vi.mock("../../api/cuentas", async (original) => {
  const real = await original<typeof import("../../api/cuentas")>();
  return {
    ...real,
    crearHogar: vi.fn(),
    invitar: vi.fn(),
    invitaciones: vi.fn(() => Promise.resolve({ invitaciones: [] })),
    anularInvitacion: vi.fn(),
    verInvitacion: vi.fn(),
    unirse: vi.fn(),
    salirDelHogar: vi.fn(),
    decidirEstudios: vi.fn(),
    traerCambios: vi.fn(() => Promise.reject(new real.FallaCuenta(0, "sin_red", "No hay conexión."))),
    subir: vi.fn(),
  };
});
vi.mock("qrcode", () => ({ toDataURL: vi.fn(() => Promise.resolve("data:image/png;base64,QR")) }));
vi.mock("../../api/client", () => ({ obtenerEstadoGastos: vi.fn(() => Promise.resolve({ fotos: false })) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RO: Miembro = { uid: "ro", nombre: "Rodrigo" };
const SO: Miembro = { uid: "so", nombre: "Sofía" };

function estadoCuenta(hogar: Miembro[] | null): EstadoCuenta {
  return {
    uid: "ro",
    nombre: "Rodrigo",
    espacio: hogar ? "h1" : "p_ro",
    espacio_personal: "p_ro",
    hogar: hogar ? { id: "h1", miembros: hogar } : null,
    ultima_version: 0,
    ultima_vez: null,
    estudios: { acepta: false, version: null, fecha: null, vigente: false },
    version_texto_estudios: "2026-12-04",
  };
}

const resumen = (hogar: Miembro[] | null): api.ResumenCuenta => ({
  uid: "ro",
  nombre: "Rodrigo",
  nueva: false,
  espacio_personal: "p_ro",
  espacio: hogar ? "h1" : "p_ro",
  hogar: hogar ? { id: "h1", miembros: hogar } : null,
  estudios: { acepta: false, version: null, fecha: null, vigente: false },
  version_texto_estudios: "2026-12-04",
});

let contenedor: HTMLDivElement;
let raiz: Root;
const texto = () => (contenedor.textContent ?? "").replace(/\u00a0/g, " ");

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
  window.location.hash = "";
});

async function mostrar(nodo: ReactNode, cuenta: Partial<EstadoDeLaCuenta> = {}, ruta = "/prueba") {
  const valor = { ...CUENTA_APAGADA, activo: true, ...cuenta };
  await act(async () => {
    raiz.render(
      <ContextoCuenta.Provider value={valor}>
        <MemoryRouter initialEntries={[ruta]}>
          <Routes>
            <Route path="*" element={nodo} />
            <Route path="/gastos" element={<p>Mis gastos</p>} />
          </Routes>
        </MemoryRouter>
      </ContextoCuenta.Provider>,
    );
  });
}

const boton = (nombre: string) => [...contenedor.querySelectorAll("button")].find((b) => b.textContent?.trim().startsWith(nombre))!;
async function tocar(nombre: string) {
  const b = boton(nombre);
  expect(b, nombre).toBeTruthy();
  await act(async () => b.click());
}
async function escribir(input: HTMLInputElement, valor: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setter.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Tu cuenta", () => {
  it("apagada no muestra nada", async () => {
    await mostrar(<SeccionCuenta />, { activo: false });
    expect(texto()).toBe("");
  });

  it("sin sesión ofrece Google (Apple queda oculto hasta configurarlo) y explica que no hace falta para lo demás", async () => {
    const iniciar = vi.fn(async () => undefined);
    await mostrar(<SeccionCuenta />, { iniciar });
    expect(texto()).toContain("Buscar precios, las promos y cargar gastos en el teléfono no la necesitan");
    expect(boton("Continuar con Apple")).toBeUndefined();
    await tocar("Continuar con Google");
    expect(iniciar).toHaveBeenCalledWith("google");
  });

  it("con Apple configurado, los dos botones tienen el mismo estilo", async () => {
    vi.stubEnv("VITE_APPLE_ACTIVO", "1");
    await mostrar(<SeccionCuenta />);
    expect(boton("Continuar con Apple").className).toBe(boton("Continuar con Google").className);
    vi.unstubAllEnvs();
  });

  it("con sesión muestra el nombre, los estudios apagados con su link, y aceptar manda la versión del texto", async () => {
    vi.mocked(api.decidirEstudios).mockResolvedValue({ ...resumen(null), estudios: { acepta: true, version: "2026-12-04", fecha: "2026-12-05T15:21:05Z", vigente: true } });
    const recargar = vi.fn();
    await mostrar(<SeccionCuenta />, { cuenta: estadoCuenta(null), recargar });
    expect(texto()).toContain("Rodrigo");
    const casilla = contenedor.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(casilla.checked).toBe(false);
    expect(texto()).toContain("nunca datos tuyos ni de ninguna persona");
    expect(contenedor.querySelector('a[href="/privacidad#estudios"]')).toBeTruthy();
    await act(async () => casilla.click());
    expect(api.decidirEstudios).toHaveBeenCalledWith(true, "2026-12-04");
    expect(leerCuenta()?.estudios.acepta).toBe(true);
    expect(recargar).toHaveBeenCalled();
    // Sin boton de enviar: la casilla dice que quedo guardado y cuando (hora argentina).
    expect(texto()).toContain("✓ Activado el 5 de diciembre a las 12:21");
    expect(casilla.checked).toBe(true);
  });

  it("con los estudios ya aceptados, la casilla queda plegada y se abre para sacar el permiso (pedido del 05-12)", async () => {
    vi.mocked(api.decidirEstudios).mockResolvedValue({ ...resumen(null), estudios: { acepta: false, version: "2026-12-04", fecha: "2026-12-05T18:00:00Z", vigente: false } });
    const cuenta = { ...estadoCuenta(null), estudios: { acepta: true, version: "2026-12-04", fecha: "2026-12-05T15:21:05Z", vigente: true } };
    await mostrar(<SeccionCuenta />, { cuenta, recargar: vi.fn() });
    // Plegada: una línea, sin el texto largo ni la casilla.
    expect(contenedor.querySelector('input[type="checkbox"]')).toBeNull();
    expect(texto()).not.toContain("nunca datos tuyos ni de ninguna persona");
    expect(texto()).toContain("Tus gastos suman a los estudios");
    expect(boton("Ver o sacar el permiso").getAttribute("aria-expanded")).toBe("false");
    await tocar("Ver o sacar el permiso");
    const casilla = contenedor.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(casilla.checked).toBe(true);
    expect(texto()).toContain("nunca datos tuyos ni de ninguna persona");
    await act(async () => casilla.click());
    expect(api.decidirEstudios).toHaveBeenCalledWith(false, "2026-12-04");
    // Recién sacado: queda abierta para que se vea que se apagó.
    expect(texto()).toContain("Apagado: tus gastos no se usan en los estudios.");
  });

  it("si el texto de los estudios cambió, la casilla no se pliega: hay que leerlo de nuevo", async () => {
    const cuenta = { ...estadoCuenta(null), estudios: { acepta: true, version: "2026-11-01", fecha: "2026-11-05T15:21:05Z", vigente: false } };
    await mostrar(<SeccionCuenta />, { cuenta });
    expect(contenedor.querySelector('input[type="checkbox"]')).toBeTruthy();
    expect(texto()).toContain("El texto de los estudios cambió");
  });

  it("cerrar sesión pregunta si deja una copia", async () => {
    const cerrarSesion = vi.fn(async () => undefined);
    await mostrar(<SeccionCuenta />, { cuenta: estadoCuenta(null), cerrarSesion });
    await tocar("Cerrar sesión");
    expect(texto()).toContain("¿Dejás una copia de tus gastos en este teléfono?");
    await tocar("No, borrarlos del teléfono");
    expect(cerrarSesion).toHaveBeenCalledWith(false);
  });

  it("borrar la cuenta explica qué se borra, pide confirmación y dice qué pasó", async () => {
    const borrarCuenta = vi.fn(async () => "Tu cuenta y tus datos se borraron.");
    await mostrar(<SeccionCuenta />, { cuenta: estadoCuenta([RO, SO]), borrarCuenta });
    await tocar("Borrar mi cuenta");
    expect(texto()).toContain('con "Ex miembro" en lugar de tu nombre');
    expect(borrarCuenta).not.toHaveBeenCalled();
    await tocar("Sí, borrar mi cuenta");
    expect(borrarCuenta).toHaveBeenCalledOnce();
    expect(texto()).toContain("Tu cuenta y tus datos se borraron.");
  });

  it("la primera vez pregunta si sube los gastos del teléfono", async () => {
    const responderSubida = vi.fn();
    await mostrar(<PreguntaSubida />, { cuenta: estadoCuenta(null), preguntaSubida: 12, responderSubida });
    expect(texto()).toContain("¿Subís tus 12 gastos a tu cuenta?");
    await tocar("No, solo en este teléfono");
    expect(responderSubida).toHaveBeenCalledWith(false);
  });
});

describe("Compartir con mi hogar", () => {
  it("sin cuenta, al tocar Compartir explica que hace falta una y ofrece entrar", async () => {
    await mostrar(<TarjetaCompartir />);
    expect(boton("Continuar con Google")).toBeUndefined();
    await tocar("Compartir con mi hogar");
    expect(texto()).toContain("Para compartir hace falta una cuenta");
    expect(boton("Continuar con Google")).toBeTruthy();
  });

  it("crear sin sumar lo anterior deja esos gastos como personales", async () => {
    localStorage.setItem("changuito.cuenta.v1", JSON.stringify(estadoCuenta(null)));
    guardarGastos([gastoAMano("Día", "2026-12-01", 1000)]);
    vi.mocked(api.crearHogar).mockResolvedValue(resumen([RO]));
    const recargar = vi.fn();
    await mostrar(<TarjetaCompartir />, { cuenta: estadoCuenta(null), recargar });
    await tocar("Crear un hogar");
    expect(texto()).toContain("¿Sumás tus 1 gastos anteriores al hogar?");
    await tocar("No, empezar de cero");
    expect(api.crearHogar).toHaveBeenCalledWith(false);
    expect(leerCuenta()?.espacio).toBe("h1");
    expect(leerPersonales()).toHaveLength(1);
    expect(recargar).toHaveBeenCalled();
  });
});

describe("Tu hogar", () => {
  it("invitar muestra el link de un solo uso, el QR y cuándo vence", async () => {
    vi.mocked(api.invitar).mockResolvedValue({ codigo: "abc123abc123", id: "x", vence: Date.now() + 7 * 86_400_000 });
    await mostrar(<SeccionHogar />, { cuenta: estadoCuenta([RO, SO]) });
    expect(texto()).toContain("Tu hogar · 2 personas");
    await tocar("Invitar a alguien");
    await act(async () => undefined);
    expect(texto()).toContain("Sirve para una sola persona y vence en 7 días");
    expect(texto()).toContain("/gastos/unirse#c=abc123abc123");
    expect(contenedor.querySelector('img[alt="QR de la invitación"]')?.getAttribute("src")).toBe("data:image/png;base64,QR");
  });

  it("salir pide confirmación y vuelve al espacio personal", async () => {
    localStorage.setItem("changuito.cuenta.v1", JSON.stringify(estadoCuenta([RO, SO])));
    vi.mocked(api.salirDelHogar).mockResolvedValue(resumen(null));
    const recargar = vi.fn();
    await mostrar(<SeccionHogar />, { cuenta: estadoCuenta([RO, SO]), recargar });
    await tocar("Salir del hogar");
    expect(texto()).toContain("Los que cargaste te quedan en tu cuenta");
    await tocar("Sí, salir");
    expect(leerCuenta()).toMatchObject({ espacio: "p_ro", hogar: null });
    expect(recargar).toHaveBeenCalled();
  });
});

describe("Quién pagó y el reparto", () => {
  it("un gasto por defecto dice 'Pagó Rodrigo · mitad y mitad'", () => {
    expect(textoQuienPago({ pago_de: "ro", reparto: null }, [RO, SO])).toBe("Pagó Rodrigo · mitad y mitad");
    expect(textoQuienPago({ pago_de: "so", reparto: { ro: 100 } }, [RO, SO])).toBe("Pagó Sofía · todo para Rodrigo");
    expect(textoQuienPago({ pago_de: "ro", reparto: { ro: 70, so: 30 } }, [RO, SO])).toBe("Pagó Rodrigo · Rodrigo 70 % · Sofía 30 %");
  });

  it("un reparto que no suma 100 no deja guardar", async () => {
    const onGuardar = vi.fn();
    await mostrar(<AnotarMonto onGuardar={onGuardar} onCancelar={() => undefined} />, { cuenta: estadoCuenta([RO, SO]) });
    await escribir(contenedor.querySelector<HTMLInputElement>('input[placeholder="Coto, Edenor, alquiler…"]')!, "Coto");
    await escribir(contenedor.querySelector<HTMLInputElement>('input[placeholder="$ 25.000"]')!, "30000");
    await tocar("Porcentajes");
    const [a, b] = [...contenedor.querySelectorAll<HTMLInputElement>("fieldset input")];
    await escribir(a, "70");
    await escribir(b, "20");
    expect(texto()).toContain("El reparto tiene que sumar 100 %.");
    expect(boton("Guardar").disabled).toBe(true);
    await escribir(b, "30");
    await tocar("Guardar");
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ total: 30000, pago_de: "ro", reparto: { ro: 70, so: 30 } });
  });

  it("mitad y mitad se guarda explícito, así sacar a alguien después no cambia el saldo", async () => {
    const onGuardar = vi.fn();
    await mostrar(<AnotarMonto onGuardar={onGuardar} onCancelar={() => undefined} />, { cuenta: estadoCuenta([RO, SO]) });
    await escribir(contenedor.querySelector<HTMLInputElement>('input[placeholder="Coto, Edenor, alquiler…"]')!, "Día");
    await escribir(contenedor.querySelector<HTMLInputElement>('input[placeholder="$ 25.000"]')!, "9000");
    await tocar("Guardar");
    const g = { ...onGuardar.mock.calls[0][0], pago_de: "so" } as Gasto;
    expect(g.reparto).toEqual({ ro: 50, so: 50 });
    expect(textoQuienPago(g, [RO, SO])).toBe("Pagó Sofía · mitad y mitad");
    const { saldoDelHogar, frasesDelSaldo } = await import("../../utils/saldoHogar");
    const frases = (ms: Miembro[]) => frasesDelSaldo(saldoDelHogar([g], [], ms)).map((f) => f.replace(/\u00a0/g, " "));
    expect(frases([RO, SO])).toEqual(["Rodrigo le debe $ 4.500 a Sofía"]);
    expect(frases([RO, { ...SO, ex: true }])).toEqual(["Rodrigo le debe $ 4.500 a Sofía"]);
  });

  it("sin hogar el formulario no pregunta quién pagó", async () => {
    await mostrar(<AnotarMonto onGuardar={() => undefined} onCancelar={() => undefined} />, { cuenta: estadoCuenta(null) });
    expect(texto()).not.toContain("¿Quién pagó?");
  });
});

describe("Saldo del hogar", () => {
  const g = (pago_de: string, total: number, fecha: string): Gasto => ({ ...gastoAMano("Coto", fecha, total), pago_de, reparto: null });
  const gastos = [g("so", 10000, "2026-11-10"), g("ro", 40000, "2026-12-02"), g("so", 15400, "2026-12-05")];

  it("muestra el acumulado, el mes con lo que puso cada uno, y Saldamos anota el pago", async () => {
    const onSaldar = vi.fn();
    await mostrar(<TarjetaSaldo gastos={gastos} pagos={[]} miembros={[RO, SO]} mes="2026-12" onSaldar={onSaldar} />);
    // Noviembre: Sofía puso 10.000 (Rodrigo le debe 5.000); diciembre: Sofía le debe 12.300. Acumulado: 7.300.
    expect(texto()).toContain("Sofía le debe $ 7.300 a Rodrigo");
    expect(texto()).toContain("Rodrigo puso $ 40.000 y Sofía $ 15.400; a cada uno le tocaba $ 27.700");
    expect(texto()).toContain("Sofía le debe $ 12.300 a Rodrigo");
    await tocar("Saldamos");
    await tocar("Confirmar");
    expect(onSaldar.mock.calls[0][0]).toMatchObject({ de: "so", a: "ro", monto: 7300 });
  });

  it("después de saldar están a mano y el mes no cambia", async () => {
    const pago = { id: "p", de: "so", a: "ro", monto: 7300, fecha: "2026-12-06", creado: 1 };
    await mostrar(<TarjetaSaldo gastos={gastos} pagos={[pago]} miembros={[RO, SO]} mes="2026-12" onSaldar={() => undefined} />);
    expect(texto()).toContain("Están a mano");
    expect(texto()).toContain("Sofía le debe $ 12.300 a Rodrigo");
  });

  it("la barra reparte el mes según lo que puso cada uno", async () => {
    await mostrar(<TarjetaSaldo gastos={gastos} pagos={[]} miembros={[RO, SO]} mes="2026-12" onSaldar={() => undefined} />);
    const partes = [...document.querySelectorAll<HTMLElement>("[data-barra] > div")];
    expect(partes.map((p) => p.style.flexGrow)).toEqual(["40000", "15400"]);
  });

  it("si varios deben, cada pago tiene su Saldamos, y quien ya no está sigue en la cuenta", async () => {
    const tres = [RO, SO, { uid: "ju", nombre: "Juli", ex: true }];
    const reparto = { ro: 1, so: 1, ju: 1 };
    await mostrar(<TarjetaSaldo gastos={[{ ...g("ro", 30000, "2026-12-02"), reparto }]} pagos={[]} miembros={tres} mes="2026-12" onSaldar={() => undefined} />);
    expect(texto()).toContain("Sofía le paga $ 10.000 a Rodrigo");
    expect(texto()).toContain("Juli le paga $ 10.000 a Rodrigo");
    expect([...document.querySelectorAll("button")].filter((b) => b.textContent === "Saldamos")).toHaveLength(2);
  });
});

describe("Excel con hogar", () => {
  it("suma quién pagó, la parte de cada miembro y la hoja de pagos", () => {
    const gastos: Gasto[] = [{ ...gastoAMano("Coto", "2026-12-02", 30001), pago_de: "ro", reparto: null }];
    const hogar = { miembros: [RO, SO], pagos: [{ id: "p", de: "so", a: "ro", monto: 15000, fecha: "2026-12-06", creado: 1 }] };
    const filas = filasGastos(gastos, hogar);
    expect(filas[0].slice(-3)).toEqual(["Pagó", "Parte de Rodrigo", "Parte de Sofía"]);
    // El centavo que sobra lo absorbe quien pagó.
    expect(filas[1].slice(-3)).toEqual(["Rodrigo", 15000.5, 15000.5]);
    expect(filasPagos(hogar)).toEqual([["Fecha", "De", "A", "Monto"], ["06/12/2026", "Sofía", "Rodrigo", 15000]]);
    expect(filasGastos(gastos)[0]).toHaveLength(5);
  });
});

describe("Sumarse con una invitación", () => {
  it("sin sesión pide entrar con Google", async () => {
    await mostrar(<UnirsePage />, {}, "/gastos/unirse#c=codigo-de-prueba");
    expect(texto()).toContain("Para sumarte, entrá con tu cuenta");
    expect(boton("Continuar con Google")).toBeTruthy();
  });

  it("una invitación usada dice que pida otra", async () => {
    vi.mocked(api.verInvitacion).mockResolvedValue({ valida: false, motivo: "usada", mensaje: "Esta invitación ya se usó. Pedile una nueva a quien te invitó." });
    await mostrar(<UnirsePage />, { cuenta: estadoCuenta(null) }, "/gastos/unirse#c=codigo-de-prueba");
    expect(texto()).toContain("Esta invitación ya se usó");
  });

  it("una válida pregunta '¿Te sumás al hogar de Rodrigo?', avisa si deja otro hogar y se suma", async () => {
    localStorage.setItem("changuito.cuenta.v1", JSON.stringify({ ...estadoCuenta([RO]), uid: "so", nombre: "Sofía", espacio_personal: "p_so" }));
    vi.mocked(api.verInvitacion).mockResolvedValue({ valida: true, invita: "Rodrigo", miembros: 1, otro_hogar: true });
    vi.mocked(api.unirse).mockResolvedValue({ ...resumen([RO, SO]), uid: "so", nombre: "Sofía", espacio_personal: "p_so" });
    await mostrar(<UnirsePage />, { cuenta: { ...estadoCuenta(null), uid: "so", nombre: "Sofía" } }, "/gastos/unirse#c=codigo-de-prueba");
    expect(texto()).toContain("¿Te sumás al hogar de Rodrigo?");
    await tocar("Sí, sumarme");
    expect(api.unirse).toHaveBeenCalledWith("codigo-de-prueba", false);
    expect(leerCuenta()).toMatchObject({ uid: "so", espacio: "h1" });
    expect(texto()).toContain("Mis gastos");
  });
});
