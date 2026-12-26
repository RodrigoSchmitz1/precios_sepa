import type { Gasto, LineaGasto } from "../types";

/*
  La compra que se llevo al super con "Lleva tu compra" (openspec
  confirmar-compra-online). Changuito no sabe si la persona compro: al volver le
  pregunta, y con un "Si" se guarda como gasto con sus productos. Queda solo en
  el telefono, como el resto de Mis gastos. Una sola a la vez; vence a los 3 dias.
*/
export const CLAVE_COMPRA_ONLINE = "changuito.compra-online.v1";
export const VENCE_MS = 3 * 24 * 60 * 60 * 1000;
/** Avisa a la tarjeta de confirmar que hay (o ya no hay) una compra pendiente. */
export const EVENTO_COMPRA_ONLINE = "changuito:compra-online";

function avisar() {
  try {
    window.dispatchEvent(new Event(EVENTO_COMPRA_ONLINE));
  } catch {
    // nada
  }
}

export type ItemCompraOnline = {
  id_producto: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  categoria: string | null;
};

export type CompraOnline = {
  /** Como se muestra la cadena de la cifra o la elegida ("Día", "Market (Carrefour)"). */
  cadena: string;
  cadenas_sepa: string[];
  /** El sitio donde se llevo ("Carrefour", "ChangoMás"). */
  sitio: string;
  items: ItemCompraOnline[];
  total: number;
  /** Cuando se llevo (ms desde 1970). */
  llevada: number;
  /** openspec terminar-la-compra. Una guardada antes no los tiene: se lee como "me la traen" sin pagar. */
  id?: string;
  modo?: "retira" | "traen";
  /** Dijo "Todavía no": queda "Sin pagar en {super}" y no se vuelve a preguntar sola. */
  sin?: boolean;
};

function valida(c: unknown): c is CompraOnline {
  const x = c as CompraOnline;
  return (
    typeof x?.cadena === "string" &&
    typeof x.sitio === "string" &&
    Array.isArray(x.items) &&
    x.items.length > 0 &&
    typeof x.total === "number" &&
    typeof x.llevada === "number"
  );
}

/** Guarda la compra pendiente; `llevada` es ahora si no se pasa. */
export function guardarPendiente(compra: Omit<CompraOnline, "llevada"> & { llevada?: number }): void {
  try {
    window.localStorage.setItem(CLAVE_COMPRA_ONLINE, JSON.stringify({ ...compra, llevada: compra.llevada ?? Date.now() }));
  } catch {
    // Sin almacenamiento no hay pregunta despues: no rompe nada.
  }
  avisar();
}

/** La compra pendiente, o null. Si vencio (mas de 3 dias), la borra. */
export function leerPendiente(ahora = Date.now()): CompraOnline | null {
  try {
    const crudo = window.localStorage.getItem(CLAVE_COMPRA_ONLINE);
    if (!crudo) return null;
    const compra: unknown = JSON.parse(crudo);
    if (!valida(compra) || ahora - compra.llevada > VENCE_MS) {
      window.localStorage.removeItem(CLAVE_COMPRA_ONLINE);
      return null;
    }
    return { ...compra, modo: compra.modo ?? "traen" };
  } catch {
    return null;
  }
}

export function descartarPendiente(): void {
  try {
    window.localStorage.removeItem(CLAVE_COMPRA_ONLINE);
  } catch {
    // nada
  }
  avisar();
}

/** El gasto de una compra online confirmada: origen "online" y una linea por producto. */
export function gastoDeCompraOnline(
  compra: CompraOnline,
  confirmado: { total: number; fecha: string },
  ahora = Date.now(),
): Gasto {
  const lineas: LineaGasto[] = compra.items.map((i) => ({
    descripcion: i.nombre,
    cantidad: i.cantidad,
    precio_unitario: i.precio_unitario,
    importe: Math.round(i.precio_unitario * i.cantidad * 100) / 100,
    codigo: i.id_producto,
    id_producto: i.id_producto,
    nombre: i.nombre,
    categoria: i.categoria || "Otros",
    vinculo: "codigo",
  }));
  return {
    id: `${ahora.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    origen: "online",
    cadena: compra.cadena,
    cadenas_sepa: compra.cadenas_sepa,
    sucursal: null,
    fecha: confirmado.fecha,
    comprobante: null,
    total: confirmado.total,
    lineas,
    descuentos: [],
    creado: ahora,
  };
}

/** Si el gasto trae productos (ticket leido, compra online confirmada o "Termine la compra"). */
export function conProductos(g: Gasto): boolean {
  return g.origen === "foto" || g.origen === "online" || g.lineas.length > 0;
}
