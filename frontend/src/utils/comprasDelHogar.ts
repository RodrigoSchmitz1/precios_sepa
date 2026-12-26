/*
  Las compras empezadas o por retirar (openspec terminar-la-compra). Se ven en
  Mi compra y, con cuenta, viajan al espacio como un registro "compra" cada una:
  solo el super, como se recibe, si esta pagada, quien la hace y desde cuando.
  Sin productos ni montos: los productos ya estan en la lista y el monto, en el
  gasto. Sin cuenta quedan en este telefono.
*/
export type ModoDeCompra = "retira" | "traen" | "voy";
export type CompraDelHogar = {
  id: string;
  /** "Día", "ChangoMás"; en persona, el super al que va ("Maxi"). */
  sitio: string;
  modo: ModoDeCompra;
  estado: "en_curso" | "pagada";
  /** uid de quien la hace; vacio sin cuenta. */
  de: string;
  /** Desde cuando esta en ese estado (ms). */
  desde: number;
};

export const CLAVE_COMPRAS = "changuito.compras.v1";
/** Cambio lo guardado: las pantallas lo vuelven a leer. */
export const EVENTO_COMPRAS = "changuito:compras";
/** El aviso de "la esta haciendo" dura 2 horas; una pagada sin recibir, 7 dias. */
export const VIVE_EN_CURSO_MS = 2 * 60 * 60 * 1000;
export const VIVE_PAGADA_MS = 7 * 24 * 60 * 60 * 1000;

export function compraValida(c: unknown): c is CompraDelHogar {
  const x = c as CompraDelHogar;
  return (
    typeof x?.id === "string" &&
    typeof x.sitio === "string" &&
    (x.modo === "retira" || x.modo === "traen" || x.modo === "voy") &&
    (x.estado === "en_curso" || x.estado === "pagada") &&
    typeof x.de === "string" &&
    typeof x.desde === "number"
  );
}

export const vigente = (c: CompraDelHogar, ahora = Date.now()) => ahora - c.desde <= (c.estado === "pagada" ? VIVE_PAGADA_MS : VIVE_EN_CURSO_MS);

/** Todo lo guardado, vencidas incluidas (para sincronizar y borrarlas). */
export function leerTodas(): CompraDelHogar[] {
  try {
    const datos: unknown = JSON.parse(window.localStorage.getItem(CLAVE_COMPRAS) ?? "[]");
    return Array.isArray(datos) ? datos.filter(compraValida) : [];
  } catch {
    return [];
  }
}

/** Lo que se muestra: sin las vencidas, aunque nadie las haya borrado todavia. */
export const leerCompras = (ahora = Date.now()) => leerTodas().filter((c) => vigente(c, ahora));

export function guardarCompras(compras: CompraDelHogar[]): void {
  try {
    if (compras.length === 0) window.localStorage.removeItem(CLAVE_COMPRAS);
    else window.localStorage.setItem(CLAVE_COMPRAS, JSON.stringify(compras));
  } catch {
    // Sin almacenamiento no se ve el aviso: no rompe nada.
  }
  try {
    window.dispatchEvent(new Event(EVENTO_COMPRAS));
  } catch {
    // nada
  }
}

/** "Sofía la está pidiendo en Día", "Sofía está comprando en Maxi". */
export function textoEnCurso(c: CompraDelHogar, nombre: string): string {
  return c.modo === "voy" ? `${nombre} está comprando en ${c.sitio}` : `${nombre} la está pidiendo en ${c.sitio}`;
}

/** Arriba de la lista, una compra pagada: la propia sola ("Retirás en") o la del hogar ("Para retirar en"). */
export function textoPagada(c: CompraDelHogar, enHogar: boolean): string {
  if (enHogar) return c.modo === "retira" ? `Para retirar en ${c.sitio}` : `La trae ${c.sitio}`;
  return c.modo === "retira" ? `Retirás en ${c.sitio}` : `Te la trae ${c.sitio}`;
}
