/*
  Ofertas de compartir el ahorro que la persona dijo "Ahora no"
  (openspec compartir-mi-ahorro). Quedan solo en el telefono; si el
  almacenamiento falla, la oferta se muestra de mas en vez de romper la pantalla.
*/
const CLAVE = "changuito.ofertas-descartadas";
const TOPE = 12;

type Descartadas = { meses: string[]; tickets: string[] };

function leer(): Descartadas {
  try {
    const x = JSON.parse(window.localStorage.getItem(CLAVE) ?? "{}");
    return {
      meses: Array.isArray(x.meses) ? x.meses.filter((v: unknown) => typeof v === "string") : [],
      tickets: Array.isArray(x.tickets) ? x.tickets.filter((v: unknown) => typeof v === "string") : [],
    };
  } catch {
    return { meses: [], tickets: [] };
  }
}

export function mesesDescartados(): string[] {
  return leer().meses;
}

export function ticketDescartado(id: string): boolean {
  return leer().tickets.includes(id);
}

export function descartarMes(mes: string): void {
  guardar("meses", mes);
}

export function descartarTicket(id: string): void {
  guardar("tickets", id);
}

function guardar(tipo: keyof Descartadas, valor: string): void {
  try {
    const d = leer();
    d[tipo] = [...d[tipo].filter((v) => v !== valor), valor].slice(-TOPE);
    window.localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch {
    /* sin almacenamiento: se vuelve a ofrecer */
  }
}
