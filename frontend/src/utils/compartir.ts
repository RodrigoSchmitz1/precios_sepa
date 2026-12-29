/*
  Compartir un link (openspec compartir-por-whatsapp).

  En el celular abre el menu nativo (WhatsApp, Telegram, lo que tenga la
  persona). Donde no existe, como en la mayoria de las computadoras, copia el
  link. Si tampoco se puede copiar, avisa para que se copie a mano.
*/

import { fechaEnPalabras } from "./formato";
import { diaDeLaSemana, nombreDia } from "./promosBancarias";

export type DatosParaCompartir = { titulo: string; texto: string; url: string };

/** "cancelado" es el usuario cerrando el menu: no es un error y no se avisa. */
export type ResultadoCompartir = "compartido" | "cancelado" | "copiado" | "fallo";

type Navegador = Pick<Navigator, "share" | "clipboard">;

/**
 * copiarTexto: donde no hay menu nativo se copian el texto y el link juntos, y
 * no solo el link. En una lista el texto es el contenido (los productos y donde
 * sale menos); el link es para rearmarla (openspec compartir-y-pegar-la-lista).
 */
export async function compartir(
  datos: DatosParaCompartir,
  nav: Navegador = navigator,
  // copiar false: si el menu no abre, no se copia nada ("fallo" y nada se avisa).
  { copiarTexto = false, copiar = true }: { copiarTexto?: boolean; copiar?: boolean } = {},
): Promise<ResultadoCompartir> {
  if (typeof nav.share === "function") {
    try {
      await nav.share({ title: datos.titulo, text: datos.texto, url: datos.url });
      return "compartido";
    } catch (error) {
      // Por el nombre y no con instanceof Error: segun el entorno, DOMException
      // no hereda de Error (paso en jsdom).
      if ((error as { name?: string } | null)?.name === "AbortError") return "cancelado";
      // Otro error (p. ej. NotAllowedError sin gesto directo): se intenta copiar.
    }
  }
  if (!copiar) return "fallo";
  try {
    await nav.clipboard.writeText(copiarTexto ? `${datos.texto}\n${datos.url}` : datos.url);
    return "copiado";
  } catch {
    return "fallo";
  }
}

/** El texto de un titular tal como se ve, en una linea. */
export function textoEnUnaLinea(texto: string | null | undefined): string {
  return (texto ?? "").replace(/\s+/g, " ").trim();
}

/**
 * El texto que acompaña el link: el producto y el titular de la pagina. Quien
 * lo recibe no esta en "tu zona": "En tu zona" pasa a ser la zona de quien
 * comparte ("En Palermo, CABA cuesta casi lo mismo...").
 */
export function textoParaCompartir(nombre: string, titular: string, zona: string | null): string {
  const linea = textoEnUnaLinea(titular);
  if (!linea) return nombre;
  const conZona = zona ? linea.replace(/\b[Ee]n tu zona\b/g, `en ${zona}`).replace(/^en /, "En ") : linea;
  return `${nombre}: ${conZona}`;
}

/** Cuantas cadenas nombra el mensaje y cuantos productos lista. */
export const CADENAS_EN_EL_MENSAJE = 3;
export const PRODUCTOS_EN_EL_MENSAJE = 10;

export type DatosDelResultado = {
  items: { nombre: string; cantidad: number }[];
  /** La zona de quien comparte, como se muestra; null sin zona. */
  zona: string | null;
  /** Las cadenas de la zona con la lista completa (sin zona no se usan). */
  completas: { cadena: string; total: number }[];
  /** Cuantos productos entran en la comparacion de la zona. */
  comparados: number;
  /** fecha_datos de la cotizacion, "AAAA-MM-DD". */
  fecha: string | null;
  /** Hoy en la Argentina, "AAAA-MM-DD". */
  hoy: string;
  formatearPesos: (valor: number) => string;
  /** Lo que no vende la primera de `completas` (la que conviene), en palabras cortas. */
  falta?: string[];
};

/** "de hoy", "del domingo 6 de diciembre" o "" si la fecha no sirve. */
function cuandoSonLosPrecios(fecha: string | null, hoy: string): string {
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return "";
  if (fecha === hoy) return " de hoy";
  const enPalabras = fechaEnPalabras(fecha);
  return enPalabras ? ` del ${nombreDia(diaDeLaSemana(fecha))} ${enPalabras}` : "";
}

/**
 * El mensaje de Mi compra (openspec resultado-para-compartir): el resultado de
 * la comparacion en la zona de quien comparte, con la fecha del dato oficial, y
 * despues los productos. Los totales son los de gondola, sin promos: las del
 * banco dependen de las tarjetas de quien comparte y no le sirven a quien lo
 * recibe. Sin zona o sin una cadena con todo, no nombra ganadora ni precios.
 */
export function textoDelResultado(d: DatosDelResultado): string {
  const { items, zona, comparados, formatearPesos } = d;
  const total = items.length;
  const productos = `${total} ${total === 1 ? "producto" : "productos"}`;
  // El mismo orden que la cifra de la pantalla (cifraDeLista): total y, si empata, nombre.
  // Con algo que falta, la que conviene ya viene primera y no se reordena.
  const falta = d.falta?.length ? `sin ${d.falta.join(" ni ")}` : "";
  const ordenadas = !zona ? [] : falta ? d.completas : [...d.completas].sort((a, b) => a.total - b.total || a.cadena.localeCompare(b.cadena));
  const lineas: string[] = [];
  if (ordenadas.length > 0) {
    lineas.push(`🛒 Mi compra de ${productos} en ${zona}:`);
    if (comparados < total) lineas.push(`(comparando ${comparados} de los ${total} productos)`);
    const [barata] = ordenadas;
    if (ordenadas.length === 1 && falta) {
      lineas.push(`${barata.cadena}, ${falta}: ${formatearPesos(barata.total)}`);
    } else if (ordenadas.length === 1) {
      lineas.push(`Solo ${barata.cadena} tiene todo cerca: ${formatearPesos(barata.total)}`);
    } else {
      for (const [i, c] of ordenadas.slice(0, CADENAS_EN_EL_MENSAJE).entries()) {
        const mas = c.total - barata.total;
        const extra = i === 0 ? (falta ? `(conviene, ${falta})` : "(la más barata)") : mas >= 0 ? `(+${formatearPesos(mas)})` : "";
        lineas.push(`• ${c.cadena} ${formatearPesos(c.total)}${extra && ` ${extra}`}`);
      }
    }
    lineas.push(`Precios oficiales (SEPA)${cuandoSonLosPrecios(d.fecha, d.hoy)}.`);
    lineas.push("");
    lineas.push("La lista:");
  } else {
    lineas.push(`Mi lista del súper · ${productos}`);
  }
  for (const i of items.slice(0, PRODUCTOS_EN_EL_MENSAJE)) lineas.push(`• ${i.cantidad} × ${i.nombre}`);
  if (total > PRODUCTOS_EN_EL_MENSAJE) lineas.push(`y ${total - PRODUCTOS_EN_EL_MENSAJE} más`);
  lineas.push(ordenadas.length > 0 ? "Mirá la lista y compará en tu zona:" : "Armala y comparala en tu zona:");
  return lineas.join("\n");
}
