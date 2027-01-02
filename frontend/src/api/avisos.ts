/*
  Los pedidos del aviso de promo bancaria (openspec aviso-de-promo-bancaria).
  Todo va en el cuerpo, nunca en la direccion, y sin cuenta: la direccion de
  avisos del telefono es la llave.
*/
import { quierePrueba } from "./cuentas";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

export type EstadoDeAvisos = {
  /** La app la ofrece en este telefono: prendida, o en prueba y el telefono prueba. */
  activo: boolean;
  clavePublica: string | null;
};

export type AvisoAGuardar = {
  direccion: string;
  claves: { p256dh: string; auth: string };
  bancos: string[];
  segmentos: string[];
  cadenas: string[];
  dia: string | null;
  reemplaza?: string | null;
};

/** Lo que respondio el servidor, o null si no se supo (sin conexion). */
export async function estadoDeAvisos(): Promise<EstadoDeAvisos | null> {
  try {
    const r = await fetch(`${API_BASE}/avisos/estado`);
    if (!r.ok) return null;
    const d = await r.json();
    const clavePublica = typeof d?.clave_publica === "string" ? d.clave_publica : null;
    return { activo: !!clavePublica && (d.activo === true || (d.prueba === true && quierePrueba())), clavePublica };
  } catch {
    return null;
  }
}

async function pedir<T>(ruta: string, cuerpo: unknown): Promise<T> {
  const r = await fetch(`${API_BASE}${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  if (!r.ok) throw new Error(`avisos ${r.status}`);
  return (await r.json()) as T;
}

export const guardarAviso = (aviso: AvisoAGuardar) => pedir<{ ultimo_aviso: string | null }>("/avisos/guardar", aviso);
export const miAviso = (direccion: string) => pedir<{ existe: boolean; ultimo_aviso: string | null }>("/avisos/mio", { direccion });
export const borrarAviso = (direccion: string) => pedir<{ borrado: boolean }>("/avisos/borrar", { direccion });
