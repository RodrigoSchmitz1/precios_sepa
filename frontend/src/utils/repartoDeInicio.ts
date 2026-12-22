/*
  Que promos del super van arriba, en grande, y cuales abajo en tarjetas
  (openspec inicio-con-promos-destacadas). Cuales son destacadas lo decide la API.
*/
import type { FilaDeCadena, PromoVidriera } from "../types";

const TOPE = 6;
/** Los codigos de 13 digitos que empiezan con 2 son internos de cada cadena: nunca llevan foto. */
const PESABLE = /^2\d{12}$/;

export const puedeTenerFoto = (p: PromoVidriera): boolean => !!p.id_producto && !PESABLE.test(p.id_producto);

const clave = (p: PromoVidriera) => p.id_producto ?? p.descripcion;

export function repartoDeInicio(fila: FilaDeCadena): { arriba: PromoVidriera[]; abajo: PromoVidriera[] } {
  const destacadas = fila.destacadas ?? fila.promos;
  const arriba: PromoVidriera[] = [];
  const vistas = new Set<string>();
  for (const p of destacadas) {
    if (arriba.length < TOPE && puedeTenerFoto(p) && !vistas.has(clave(p))) {
      arriba.push(p);
      vistas.add(clave(p));
    }
  }
  const abajo: PromoVidriera[] = [];
  for (const p of [...destacadas.filter((d) => !puedeTenerFoto(d)), ...fila.promos]) {
    if (!vistas.has(clave(p))) {
      abajo.push(p);
      vistas.add(clave(p));
    }
  }
  if (arriba.length === 0 && abajo.length > 0) arriba.push(abajo.shift()!);
  return { arriba, abajo: abajo.slice(0, TOPE) };
}
