/*
  Los pedidos de la cuenta y del hogar (openspec gastos-compartidos). Van todos
  por POST con el token en el encabezado y los datos en el cuerpo, nunca en la
  URL. Un 401 renueva el token y reintenta una vez.

  No pasa por leerJson de client.ts: ese cambia los nombres de cadena, y aca
  viajan los gastos tal como los guardo la persona.
*/
import { sesion } from "../utils/sesion";
import type { PagoEntreMiembros } from "../utils/saldoHogar";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

/** Una respuesta fallida, con el motivo que da la API. estado 0 = sin red. */
export class FallaCuenta extends Error {
  estado: number;
  motivo: string;
  /** El registro que la API rechazo, cuando dice cual (422 dato_invalido, 413 bytes_por_gasto). */
  id?: string;
  constructor(estado: number, motivo: string, mensaje: string, id?: string) {
    super(mensaje);
    this.estado = estado;
    this.motivo = motivo;
    this.id = id;
  }
}

export const SIN_RED = "sin_red";

export type MiembroApi = { uid: string; nombre: string };

export type ResumenCuenta = {
  uid: string;
  nombre: string;
  nueva: boolean;
  espacio_personal: string;
  espacio: string;
  hogar: { id: string; miembros: MiembroApi[] } | null;
  estudios: { acepta: boolean; version: string | null; fecha: string | null; vigente: boolean };
  version_texto_estudios: string;
};

/** Los de Mis comidas (openspec comidas-en-la-cuenta): solo en el espacio personal. */
export type TipoDeComidas = "comidas_dia" | "comidas_metas" | "producto_propio" | "comida_guardada" | "comidas_porciones" | "peso" | "actividad" | "perfil_fitness" | "ayudante";

export type RegistroApi = {
  id: string;
  tipo: "gasto" | "pago_entre_miembros" | "rubros" | "fijos" | "item_lista" | "compra" | "fundador" | "ex_miembro" | TipoDeComidas;
  datos: Record<string, unknown> | null;
  borrado: boolean;
  version: number;
  autor?: string | null;
  /** Quien lo cambio por ultima vez; los registros viejos no lo tienen. */
  editado_por?: string | null;
};

export type RespuestaCambios = {
  espacio: { id: string; tipo: "personal" | "hogar"; miembros: MiembroApi[]; ex: MiembroApi[]; version: number };
  registros: RegistroApi[];
  hay_mas: boolean;
  completo: boolean;
};

export type RegistroSubida = { id: string; tipo: "gasto" | "pago_entre_miembros" | "rubros" | "fijos" | "item_lista" | "compra" | "fundador" | TipoDeComidas; datos?: unknown; borrado?: boolean };

/** El pedido base. `quiere` permite reemplazar fetch en los tests. */
export async function pedir<T>(ruta: string, cuerpo: unknown = {}, quiere: typeof fetch = fetch): Promise<T> {
  const enviar = async (forzar: boolean) => {
    const token = await sesion().token(forzar);
    if (!token) throw new FallaCuenta(401, "sin_sesion", "Iniciá sesión de nuevo.");
    try {
      return await quiere(`${API_BASE}${ruta}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(cuerpo),
      });
    } catch {
      throw new FallaCuenta(0, SIN_RED, "No hay conexión.");
    }
  };
  let respuesta = await enviar(false);
  if (respuesta.status === 401) respuesta = await enviar(true);
  if (!respuesta.ok) {
    let motivo = "error";
    let mensaje = "No se pudo completar. Probá de nuevo en un rato.";
    let id: string | undefined;
    try {
      const detalle = (await respuesta.json())?.detail;
      if (typeof detalle?.motivo === "string") motivo = detalle.motivo;
      if (typeof detalle?.mensaje === "string") mensaje = detalle.mensaje;
      if (typeof detalle?.id === "string") id = detalle.id;
      if (detalle?.activo === false) motivo = "apagado";
    } catch {
      /* sin cuerpo JSON: un error del balanceador */
    }
    throw new FallaCuenta(respuesta.status, motivo, mensaje, id);
  }
  return (await respuesta.json()) as T;
}

const CLAVE_PRUEBA = "changuito.probar-cuentas.v1";

/**
 * En la prueba (CUENTAS_ACTIVAS=prueba) la cuenta se ofrece solo en el telefono
 * que abrio un link con #probar-cuentas; queda recordado en ese telefono.
 */
export function quierePrueba(hash = window.location.hash): boolean {
  try {
    if (hash === "#probar-cuentas") window.localStorage.setItem(CLAVE_PRUEBA, "1");
    return window.localStorage.getItem(CLAVE_PRUEBA) === "1";
  } catch {
    return hash === "#probar-cuentas";
  }
}

/**
 * Lo mismo que abrir el link con #probar-cuentas, desde adentro del icono del
 * iPhone: agregarlo de nuevo perderia lo que ya guardo. Entrar sigue siendo solo
 * para las cuentas permitidas por la API.
 */
export function activarPrueba(): void {
  quierePrueba("#probar-cuentas");
}

/**
 * El icono de la pantalla de inicio del iPhone guarda aparte de Safari: sin esto
 * arranca sin saber que ese telefono prueba las cuentas. Con la prueba prendida,
 * el icono que se agregue abre con #probar-cuentas. Se llama al arrancar.
 */
export function prepararIconoDePrueba(): void {
  if (quierePrueba()) document.querySelector('link[rel="manifest"]')?.setAttribute("href", "/manifest-prueba.webmanifest");
}

/** Si la app debe ofrecer la cuenta. Cualquier falla cuenta como apagado. */
export async function cuentasActivas(quiere: typeof fetch = fetch): Promise<{ activo: boolean; version_texto_estudios: string | null }> {
  try {
    const r = await quiere(`${API_BASE}/cuenta/estado`);
    if (!r.ok) return { activo: false, version_texto_estudios: null };
    const d = await r.json();
    const activo = d?.activo === true || (d?.prueba === true && quierePrueba());
    return { activo, version_texto_estudios: typeof d?.version_texto_estudios === "string" ? d.version_texto_estudios : null };
  } catch {
    return { activo: false, version_texto_estudios: null };
  }
}

export const entrar = () => pedir<ResumenCuenta | { borrando: boolean; mensaje: string }>("/cuenta/entrar");
export const cambiarNombre = (nombre: string) => pedir<ResumenCuenta>("/cuenta/nombre", { nombre });
export const decidirEstudios = (acepta: boolean, version: string) => pedir<ResumenCuenta>("/cuenta/estudios", { acepta, version });
export const borrarCuenta = () => pedir<{ borrada: boolean; mensaje: string }>("/cuenta/borrar");

export const subir = (espacio: string, registros: RegistroSubida[]) => pedir<{ version: number; aceptados: number; rechazados?: string[]; mensaje?: string }>("/espacio/subir", { espacio, registros });
export const traerCambios = (espacio: string, desde: number, ultima_vez: number | null) =>
  pedir<RespuestaCambios>("/espacio/cambios", { espacio, desde, ultima_vez });

export const crearHogar = (sumar_anteriores: boolean) => pedir<ResumenCuenta>("/hogar/crear", { sumar_anteriores });
export const invitar = () => pedir<{ codigo: string; id: string; vence: number }>("/hogar/invitar");
export const invitaciones = () => pedir<{ invitaciones: { id: string; invita: string; vence: number }[] }>("/hogar/invitaciones");
export const anularInvitacion = (id: string) => pedir<{ anulada: boolean }>("/hogar/anular-invitacion", { id });
export const verInvitacion = (codigo: string) =>
  pedir<{ valida: true; invita: string; miembros: number; otro_hogar: boolean } | { valida: false; motivo: string; mensaje: string }>("/hogar/ver-invitacion", { codigo });
export const unirse = (codigo: string, sumar_anteriores: boolean) => pedir<ResumenCuenta>("/hogar/unirse", { codigo, sumar_anteriores });
export const sacarMiembro = (uid: string) => pedir<ResumenCuenta>("/hogar/sacar", { uid });
export const salirDelHogar = () => pedir<ResumenCuenta>("/hogar/salir");
export const borrarHogar = () => pedir<ResumenCuenta>("/hogar/borrar");

export type { PagoEntreMiembros };
