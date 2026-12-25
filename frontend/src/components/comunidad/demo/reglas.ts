/*
  Las reglas de Comunidad (openspec comunidad-como-red-social), sin React ni DOM.
  Las fechas son "AAAA-MM-DD" y el dia es el de Buenos Aires.
*/

const DIA_MS = 86_400_000;

export function hoyEnBuenosAires(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(ahora);
}

function aDias(fecha: string): number {
  const [a, m, d] = fecha.split("-").map(Number);
  return Date.UTC(a, m - 1, d) / DIA_MS;
}

export function sumarDias(fecha: string, dias: number): string {
  return new Date((aDias(fecha) + dias) * DIA_MS).toISOString().slice(0, 10);
}

export function diasEntre(desde: string, hasta: string): number {
  return aDias(hasta) - aDias(desde);
}

/** "15/01". */
export function fechaCorta(fecha: string): string {
  const [, m, d] = fecha.split("-");
  return `${d}/${m}`;
}

/** En cuantos dias cierra, contando desde hoy: negativo es cerrado. */
export function textoDeCierre(faltan: number): string {
  if (faltan < 0) return "Cerrado";
  if (faltan === 0) return "Cierra hoy";
  return faltan === 1 ? "Cierra en 1 día" : `Cierra en ${faltan} días`;
}

const HOSTS = new Set(["instagram.com", "tiktok.com"].flatMap((d) => [d, `www.${d}`, `m.${d}`, `vm.${d}`]));
/* Solo publicaciones, no perfiles. */
const RUTA_INSTAGRAM = /^\/(?:[\w.]+\/)?(?:reel|reels|p)\/[\w-]+\/?$/;
const RUTA_TIKTOK = /^\/(?:@[\w.-]+\/(?:video|photo)|t)\/[\w-]+\/?$/;
const RUTA_CORTA_TIKTOK = /^\/[\w-]+\/?$/;

export type LinkDeVideo = { link: string; red: "Instagram" | "TikTok" };

/**
 * El link de una publicacion de Instagram o TikTok, sin los parametros (suelen
 * llevar datos de quien comparte), o null si no es uno.
 */
export function validarLink(texto: string): LinkDeVideo | null {
  const limpio = texto.trim();
  if (!limpio || /\s/.test(limpio)) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(limpio) ? limpio : `https://${limpio}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port || !HOSTS.has(url.hostname)) return null;
  const tiktok = url.hostname.endsWith("tiktok.com");
  const rutaValida = tiktok
    ? (url.hostname === "vm.tiktok.com" ? RUTA_CORTA_TIKTOK : RUTA_TIKTOK).test(url.pathname)
    : RUTA_INSTAGRAM.test(url.pathname);
  if (!rutaValida) return null;
  return { link: `https://${url.hostname}${url.pathname}`, red: tiktok ? "TikTok" : "Instagram" };
}
