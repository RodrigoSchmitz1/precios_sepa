/*
  Si hay ofertas que la persona no vio de sus marcas. Se descarga aparte y se
  pide una vez por visita, con la pantalla ya quieta; se guarda por el dia.
*/
import { ofertasDeMarcas } from "../api/marcas";
import { hoyEnArgentina } from "./gastos";
import { claveDeOferta, leerMarcas } from "./misMarcas";
import { ponerPunto } from "./punto";
import type { Zona } from "./zona";

const CLAVE = "changuito.marcas.ofertas";

export async function mirarNovedades(zona: Pick<Zona, "latitud" | "longitud">): Promise<void> {
  const ids = leerMarcas().seguidas.filter((s) => !s.silenciada).map((s) => s.id);
  if (ids.length === 0) return ponerPunto(false);
  const llave = `${hoyEnArgentina()}|${zona.latitud},${zona.longitud}|${ids.join()}`;
  let claves: string[] | null = null;
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (d?.llave === llave && Array.isArray(d.claves)) claves = d.claves;
  } catch {
    // Se vuelve a pedir.
  }
  if (!claves) {
    try {
      claves = Object.values((await ofertasDeMarcas(zona, ids)).marcas ?? {}).map((o) => claveDeOferta(o.mejor));
    } catch {
      return;
    }
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ llave, claves }));
    } catch {
      // Sin guardar, se pide otra vez en la proxima visita.
    }
  }
  const { vistas } = leerMarcas();
  ponerPunto(claves.some((c) => !vistas.includes(c)));
}
