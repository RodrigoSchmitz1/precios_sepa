/*
  Que tarjeta usar en el recorrido: las promos cambian cada mes, asi que se
  elige del archivo del dia una con reintegro, en un super conocido, que haya
  valido algun dia de este mes hasta hoy (la mas reciente) y siga vigente.
*/
import type { APIRequestContext } from "@playwright/test"
import { API, hoy } from "./comun"

type Promo = {
  entidad: string
  cadenas: string[]
  dias: string[]
  tipo: string
  canal: string
  segmento: string | null
  rubros: string[] | null
  compra_minima: number | null
  vigente_desde: string
  vigente_hasta: string
}

const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]
// Cadenas que en la zona del recorrido tienen precio para la lista.
const SUPERS = ["Dia", "Carrefour", "Jumbo"]

export type TarjetaDelRecorrido = { entidad: string; cadena: string; fecha: string }

export async function tarjetaDelRecorrido(request: APIRequestContext): Promise<TarjetaDelRecorrido | null> {
  const respuesta = await request.get(`${API}/promos-bancarias`)
  const { promos } = (await respuesta.json()) as { promos: Promo[] }
  const [anio, mes, dia] = hoy().split("-").map(Number)
  // De hoy hacia atras, sin salir del mes: Mis gastos muestra el mes en curso.
  for (let d = dia; d >= 1; d--) {
    const fecha = `${anio}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    const nombre = DIAS[new Date(Date.UTC(anio, mes - 1, d)).getUTCDay()]
    for (const p of promos) {
      const cadena = SUPERS.find((s) => p.cadenas.includes(s))
      if (!cadena || p.tipo !== "reintegro" || p.canal === "online" || p.segmento || p.rubros?.length) continue
      // Sin compra minima: la lista de 5 productos tiene que alcanzar. Y todavia vigente,
      // para que Mi compra la muestre.
      if (p.compra_minima || !p.dias.includes(nombre) || fecha < p.vigente_desde || hoy() > p.vigente_hasta) continue
      return { entidad: p.entidad, cadena, fecha }
    }
  }
  return null
}
