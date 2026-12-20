/*
  Correcciones sobre un ticket leido, antes de guardarlo (openspec
  confirmar-lectura-del-ticket). Un renglon tiene "identidad" (que producto es)
  y "numeros" (cuanto se pago): un nombre corrido se arregla moviendo las
  identidades y dejando los numeros donde estan.
*/
import type { DescuentoGasto, LineaGasto } from "../types";

/** El mismo rubro que pone la API a una linea sin producto (api/tickets.py). */
export const CATEGORIA_SIN_PRODUCTO = "Otros";

type Identidad = Pick<LineaGasto, "descripcion" | "codigo" | "id_producto" | "nombre" | "categoria" | "vinculo">;

const SIN_PRODUCTO: Omit<Identidad, "descripcion"> = {
  codigo: null,
  id_producto: null,
  nombre: null,
  categoria: CATEGORIA_SIN_PRODUCTO,
  vinculo: "ninguno",
};

const identidadDe = ({ descripcion, codigo, id_producto, nombre, categoria, vinculo }: LineaGasto): Identidad => ({
  descripcion, codigo, id_producto, nombre, categoria, vinculo,
});

export const lineaNueva = (): LineaGasto => ({ ...SIN_PRODUCTO, descripcion: "", cantidad: 1, precio_unitario: 0, importe: 0 });

/** Con otro nombre la linea queda sin producto; cambiar solo los numeros lo conserva. */
export function corregirLinea(linea: LineaGasto, cambios: { descripcion: string; cantidad: number; importe: number }): LineaGasto {
  const { descripcion, cantidad, importe } = cambios;
  const identidad = descripcion === linea.descripcion ? identidadDe(linea) : { ...SIN_PRODUCTO, descripcion };
  const mismosNumeros = cantidad === linea.cantidad && importe === linea.importe;
  const precio_unitario = mismosNumeros ? linea.precio_unitario : Math.round((importe / cantidad) * 100) / 100;
  return { ...identidad, cantidad, importe, precio_unitario };
}

/**
 * Sube o baja un lugar los nombres desde el renglon "desde" hasta el final.
 * Al subir queda sin nombre el ultimo; al bajar, el elegido (y el nombre del
 * ultimo se descarta: para eso esta "Deshacer").
 */
export function correrNombres(lineas: LineaGasto[], desde: number, hacia: "arriba" | "abajo"): LineaGasto[] {
  const paso = hacia === "arriba" ? 1 : -1;
  return lineas.map((linea, i) => {
    if (i < desde) return linea;
    const j = i + paso;
    const otra = j >= desde && j < lineas.length ? identidadDe(lineas[j]) : { ...SIN_PRODUCTO, descripcion: "" };
    return { ...linea, ...otra };
  });
}

export function pasarADescuento(lineas: LineaGasto[], descuentos: DescuentoGasto[], i: number) {
  const { descripcion, importe } = lineas[i];
  return {
    lineas: lineas.filter((_, j) => j !== i),
    descuentos: [...descuentos, { descripcion, importe: Math.abs(importe) }],
  };
}

/** Una cantidad escrita a mano: "2", "0,755". Lo que no se entiende deja la anterior. */
export function leerCantidad(texto: string, anterior: number): number {
  const valor = Number(texto.trim().replace(",", "."));
  return Number.isFinite(valor) && valor > 0 ? Math.round(valor * 1000) / 1000 : anterior;
}

export const sinNombre = (lineas: LineaGasto[]) => lineas.filter((l) => !l.descripcion.trim()).length;
