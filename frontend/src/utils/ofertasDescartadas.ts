/*
  Ofertas de compartir el ahorro que la persona dijo "Ahora no"
  (openspec compartir-mi-ahorro). Quedan solo en el telefono; si el
  almacenamiento falla, la oferta se muestra de mas en vez de romper la pantalla.
*/
const CLAVE = "changuito.ofertas-descartadas";
const TOPE = 12;

type Descartadas = { meses: string[] };

function leer(): Descartadas {
  try {
    const x = JSON.parse(window.localStorage.getItem(CLAVE) ?? "{}");
    return {
      meses: Array.isArray(x.meses) ? x.meses.filter((v: unknown) => typeof v === "string") : [],
    };
  } catch {
    return { meses: [] };
  }
}

export function mesesDescartados(): string[] {
  return leer().meses;
}

export function descartarMes(mes: string): void {
  try {
    const meses = [...leer().meses.filter((v) => v !== mes), mes].slice(-TOPE);
    window.localStorage.setItem(CLAVE, JSON.stringify({ meses }));
  } catch {
    /* sin almacenamiento: se vuelve a ofrecer */
  }
}
