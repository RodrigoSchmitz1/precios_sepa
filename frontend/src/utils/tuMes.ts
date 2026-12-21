/*
  Tu mes (openspec socios-fundadores): lo que te queda, la agenda de la plata,
  el mes completo, el ahorro acumulado, las frases del mes y el distintivo de
  socio fundador. Una funcion pura por bloque; todo se calcula en el telefono con
  los gastos reales (el ejemplo vive solo en memoria y nunca llega aca).
*/
import type { Gasto, GastoFijo, PromoBancaria } from "../types";
import { importe, pesosYDolares } from "../components/tarjeta/formato";
import { ahorroDelMes } from "./ahorroDelMes";
import { compararConPrecios } from "./comparacionTicket";
import { PREFIJO_EJEMPLO } from "./gastosDeEjemplo";
import { formatearPesos, mesEnPalabras } from "./formato";
import { CATEGORIA_SIN_DETALLE, hoyEnArgentina, leerGastos, nombreRubroNoSuper, soloSuper } from "./gastos";
import { diasDelMes, fechaDelMes, fijosQueFaltan, sumarMeses } from "./gastosFijos";
import { nombreCadena } from "./nombres";
import { avancePresupuesto, type Avance } from "./presupuesto";
import { diaDeLaSemana, type Tarjetas } from "./promosBancarias";
import { estadoDelReintegro, reintegrosDelMes } from "./reintegros";
import { RUBRO_OTROS, esNoSuper, mesDe, resumirMes, rubroDe, type MapaRubros } from "./resumenGastos";
import { leerCuenta, leerPersonales } from "./sincronizar";
import { proximosPagos, type ConsumoTarjeta, type TarjetaCredito } from "./tarjetaCredito";
import { lunesDe, sumarDias, topeRestante } from "./topes";

/** Socios fundadores: hasta que no haya fecha ("AAAA-MM-DD"), sigue abierto. */
export const FECHA_CIERRE_FUNDADORES: string | null = null;

/** Si hoy todavia es antes del cierre de socios fundadores (sin fecha, siempre). El borde es el mismo
 *  que el de la API (`es_fundador_a_la_fecha`): el dia del cierre ya no. */
export function fundadoresAbiertos(hoy: string, cierre: string | null = FECHA_CIERRE_FUNDADORES): boolean {
  return cierre === null || hoy < cierre;
}

/** Antes del dia 7 una compra grande proyecta cualquier cosa. */
export const DIA_DEL_RITMO = 7;
export const DIAS_DE_AGENDA = 7;
export const SEMANAS_MIRADAS = 8;
export const MINIMO_SEMANAS = 4;
export const UMBRAL_RUBRO = 0.15;
export const MINIMO_RUBRO = 10000;
export const MINIMO_DE_MAS = 5000;
export const MAXIMO_FRASES = 2;
/* Lo que compras seguido (openspec grupos-tematicos). */
export const MINIMO_GRUPO = 5000;
export const COMPRAS_DE_GRUPO = 2;
export const DIAS_DE_GRUPO = 60;
export const MINIMO_DE_MAS_GRUPO = 1000;
export const MAXIMO_GRUPOS = 3;

/** Como se muestra cada grupo. Que productos son lo dice api/datos/grupos.json;
 *  un test comprueba que esten los mismos. */
export const GRUPOS: Record<string, { nombre: string; icono: string }> = {
  perro: { nombre: "Perro", icono: "🐶" },
  panales: { nombre: "Pañales", icono: "👶" },
  cerveza: { nombre: "Cerveza", icono: "🍺" },
  vino: { nombre: "Vino", icono: "🍷" },
};

const CLAVE_FUNDADOR = "changuito.fundador.v1";
const CLAVE_COMPLETAS = "changuito.semanas-completas.v1";

/** Los gastos reales de esta persona (en un hogar, solo los que cargo). */
export function leerGastosPropios(): Gasto[] {
  const cuenta = leerCuenta();
  const porId = new Map([...leerPersonales(), ...leerGastos()].map((g) => [g.id, g]));
  return [...porId.values()].filter((g) => !g.cargado_por || g.cargado_por === cuenta?.uid);
}

/** Los que muestra Mis gastos, con los fijos que ya llegaron aunque no se haya abierto. */
export function gastosConFijos(gastos: Gasto[], fijos: GastoFijo[], hoy: string): Gasto[] {
  return [...gastos, ...fijosQueFaltan(fijos, gastos, hoy)];
}

/* --- Lo que te queda ----------------------------------------------------- */

export type LoQueTeQueda = {
  /** Lo gastado en el super este mes (lo que se compara con el presupuesto). */
  gastado: number;
  /** Todos los gastos del mes: el total del panel de Mis gastos. */
  total: number;
  presupuesto: number | null;
  avance: Avance | null;
  diasRestantes: number;
  /** null sin presupuesto o si ya te pasaste. */
  porDia: number | null;
  /** Proyeccion a fin de mes menos el presupuesto; null antes del dia 7. */
  ritmo: number | null;
  /** El gasto del super acumulado, del dia 1 a hoy. */
  acumulado: number[];
  diasDelMes: number;
};

export function loQueTeQueda(gastos: Gasto[], presupuesto: number | null, hoy: string): LoQueTeQueda {
  const resumen = resumirMes(gastos, mesDe(hoy));
  const dias = diasDelMes(mesDe(hoy));
  const diaHoy = Number(hoy.slice(8, 10));
  const gastado = resumen.totalSuper;
  const avance = presupuesto === null ? null : avancePresupuesto(gastado, presupuesto);
  const diasRestantes = dias - diaHoy + 1;
  const porDiaDelMes = new Array<number>(diaHoy).fill(0);
  // Una compra con fecha posterior a hoy entra en el dia de hoy.
  for (const g of soloSuper(resumen.gastos)) porDiaDelMes[Math.min(Number(g.fecha.slice(8, 10)), diaHoy) - 1] += g.total;
  let suma = 0;
  return {
    gastado,
    total: resumen.total,
    presupuesto,
    avance,
    diasRestantes,
    porDia: avance && avance.queda > 0 ? Math.round(avance.queda / diasRestantes) : null,
    ritmo: presupuesto !== null && diaHoy >= DIA_DEL_RITMO && gastado > 0 ? Math.round((gastado / diaHoy) * dias - presupuesto) : null,
    acumulado: porDiaDelMes.map((n) => (suma += n)),
    diasDelMes: dias,
  };
}

/* --- Agenda de la plata -------------------------------------------------- */

export type Evento = {
  tipo: "promo" | "cierre" | "vencimiento" | "reintegro" | "fijo";
  fecha: string;
  texto: string;
  monto?: string;
  detalle?: string;
  destino: string;
};

export type DatosDeAgenda = {
  hoy: string;
  gastos: Gasto[];
  fijos: GastoFijo[];
  promos: PromoBancaria[];
  /** Los bancos y billeteras marcados. */
  mias: Tarjetas;
  cadenasZona: string[] | null;
  tarjetas: TarjetaCredito[];
  consumos: ConsumoTarjeta[];
  /** En un hogar, de quien es el tope. */
  yo: string | null;
};

const enLista = (nombres: string[]) => new Intl.ListFormat("es-AR").format(nombres);

function promosDeLaFecha(d: DatosDeAgenda, fecha: string): Evento[] {
  const dia = diaDeLaSemana(fecha);
  const zona = d.cadenasZona ? new Set(d.cadenasZona) : null;
  const grupos = new Map<string, { promo: PromoBancaria; detalle?: string; cadenas: Set<string> }>();
  for (const p of d.promos) {
    if (!d.mias.entidades.includes(p.entidad) || !p.dias.includes(dia) || p.canal === "online") continue;
    if (fecha < p.vigente_desde || fecha > p.vigente_hasta) continue;
    if (p.segmento && !d.mias.segmentos.includes(p.segmento)) continue;
    const cadenas = p.cadenas.filter((c) => !zona || zona.has(c));
    if (cadenas.length === 0) continue;
    const queda = topeRestante(p, d.gastos, fecha, d.yo, d.promos);
    const tope =
      queda === null ? "" : queda === 0 ? "tope ya usado" : queda < (p.tope ?? 0) ? `te quedan ${formatearPesos(queda)} de tope` : `tope ${formatearPesos(queda)}`;
    const detalle = [tope, p.rubros && p.rubros.length > 0 ? "solo algunos rubros" : ""].filter(Boolean).join(" · ") || undefined;
    const clave = `${p.entidad}|${p.porcentaje}|${p.tipo}|${detalle}`;
    const grupo = grupos.get(clave) ?? { promo: p, detalle, cadenas: new Set<string>() };
    for (const c of cadenas) grupo.cadenas.add(nombreCadena(c));
    grupos.set(clave, grupo);
  }
  return [...grupos.values()]
    .sort((a, b) => b.promo.porcentaje - a.promo.porcentaje || a.promo.entidad.localeCompare(b.promo.entidad, "es"))
    .map(({ promo, detalle, cadenas }) => ({
      tipo: "promo",
      fecha,
      texto: `${promo.entidad} · ${promo.porcentaje}% en ${enLista([...cadenas].sort())}`,
      ...(detalle ? { detalle } : {}),
      destino: "/",
    }));
}

/** Lo que se paga del resumen que cierra en el mes `cierra`: en la app, el mes siguiente. */
function montoDelResumen(d: DatosDeAgenda, t: TarjetaCredito, cierra: string): string | undefined {
  const pago = sumarMeses(cierra, 1);
  const [mes] = proximosPagos(
    d.consumos.filter((c) => c.tarjeta === t.id),
    [t],
    pago,
    1,
  );
  return mes ? pesosYDolares(mes.pesos, mes.dolares) : undefined;
}

function tarjetasDeLaFecha(d: DatosDeAgenda, fecha: string): Evento[] {
  const mes = mesDe(fecha);
  const eventos: Evento[] = [];
  for (const t of d.tarjetas) {
    if (fecha === fechaDelMes(mes, t.cierre)) {
      eventos.push({ tipo: "cierre", fecha, texto: `Cierra ${t.nombre}`, monto: montoDelResumen(d, t, mes), destino: "/tarjeta" });
    }
    if (t.vence && fecha === fechaDelMes(mes, t.vence)) {
      // Vence despues del cierre: en el mismo mes si el dia es posterior; si no, en el siguiente.
      const cierra = t.vence > t.cierre ? mes : sumarMeses(mes, -1);
      eventos.push({ tipo: "vencimiento", fecha, texto: `Vence ${t.nombre}`, monto: montoDelResumen(d, t, cierra), destino: "/tarjeta" });
    }
  }
  return eventos;
}

function reintegrosDeLaFecha(d: DatosDeAgenda, fecha: string): Evento[] {
  const eventos: Evento[] = [];
  const vencidos: number[] = [];
  for (const g of d.gastos) {
    const estado = estadoDelReintegro(g, d.hoy);
    if (estado === "pendiente" && g.pago!.acredita_hasta === fecha) {
      eventos.push({
        tipo: "reintegro",
        fecha,
        texto: `Debería llegar tu reintegro de ${formatearPesos(g.pago!.ahorro)}`,
        detalle: g.pago!.entidad,
        destino: "/gastos",
      });
    }
    if (estado === "vencido" && fecha === d.hoy) vencidos.push(g.pago!.ahorro);
  }
  if (vencidos.length > 0) {
    const suma = formatearPesos(vencidos.reduce((s, n) => s + n, 0));
    eventos.push({
      tipo: "reintegro",
      fecha,
      texto: vencidos.length === 1 ? `Se pasó el plazo de un reintegro de ${suma}` : `Se pasó el plazo de ${vencidos.length} reintegros por ${suma}`,
      detalle: "¿Te llegó?",
      destino: "/gastos",
    });
  }
  return eventos;
}

function fijosDeLaFecha(d: DatosDeAgenda, fecha: string): Evento[] {
  const mes = mesDe(fecha);
  return d.fijos
    .filter((f) => f.desde <= mes && !f.saltear.includes(mes) && fechaDelMes(mes, f.dia) === fecha)
    .map((f) => ({ tipo: "fijo", fecha, texto: f.descripcion || nombreRubroNoSuper(f.rubro), monto: importe(f.monto), destino: "/gastos" }));
}

/** Los proximos 7 dias, empezando hoy; cada uno con lo que pasa con la plata. */
export function agendaDeLaPlata(d: DatosDeAgenda): { fecha: string; eventos: Evento[] }[] {
  return Array.from({ length: DIAS_DE_AGENDA }, (_, i) => {
    const fecha = sumarDias(d.hoy, i);
    return {
      fecha,
      eventos: [...tarjetasDeLaFecha(d, fecha), ...fijosDeLaFecha(d, fecha), ...reintegrosDeLaFecha(d, fecha), ...promosDeLaFecha(d, fecha)],
    };
  });
}

/* --- Mes completo -------------------------------------------------------- */

export function leerSemanasCompletas(): string[] {
  try {
    const datos = JSON.parse(window.localStorage.getItem(CLAVE_COMPLETAS) ?? "[]");
    return Array.isArray(datos) ? datos.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function marcarSemanaCompleta(lunes: string): void {
  try {
    const nuevas = [...new Set([...leerSemanasCompletas(), lunes])].sort().slice(-SEMANAS_MIRADAS);
    window.localStorage.setItem(CLAVE_COMPLETAS, JSON.stringify(nuevas));
  } catch {
    /* sin almacenamiento, vuelve a preguntar */
  }
}

export type MesCompleto = {
  /** Cuantas casillas vacias van antes del dia 1 (la semana empieza el lunes). */
  huecos: number;
  dias: { dia: number; compra: boolean; hoy: boolean }[];
  pregunta: { lunes: string; habitual: number; cargadas: number } | null;
};

export function mesCompleto(gastos: Gasto[], hoy: string, completas: string[]): MesCompleto {
  const delSuper = soloSuper(gastos);
  const mes = mesDe(hoy);
  const conCompra = new Set(delSuper.map((g) => g.fecha));
  const dias = Array.from({ length: diasDelMes(mes) }, (_, i) => {
    const fecha = fechaDelMes(mes, i + 1);
    return { dia: i + 1, compra: conCompra.has(fecha), hoy: fecha === hoy };
  });
  const primero = `${mes}-01`;
  // Dias entre el lunes de esa semana y el dia 1.
  let huecos = 0;
  while (sumarDias(lunesDe(primero), huecos) < primero) huecos += 1;

  const porSemana = new Map<string, number>();
  for (const g of delSuper) porSemana.set(lunesDe(g.fecha), (porSemana.get(lunesDe(g.fecha)) ?? 0) + 1);
  const anterior = sumarDias(lunesDe(hoy), -7);
  // La semana que se mira no entra en su propia vara.
  const cuentas = Array.from({ length: SEMANAS_MIRADAS }, (_, i) => porSemana.get(sumarDias(anterior, -7 * (i + 1))) ?? 0)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  let pregunta: MesCompleto["pregunta"] = null;
  if (cuentas.length >= MINIMO_SEMANAS && !completas.includes(anterior)) {
    const medio = Math.floor(cuentas.length / 2);
    // Con mediana 1,5 se toma 1: mejor no preguntar de mas.
    const habitual = Math.floor(cuentas.length % 2 ? cuentas[medio] : (cuentas[medio - 1] + cuentas[medio]) / 2);
    const cargadas = porSemana.get(anterior) ?? 0;
    if (cargadas < habitual) pregunta = { lunes: anterior, habitual, cargadas };
  }
  return { huecos, dias, pregunta };
}

/* --- Lo que te ayudo a ahorrar ------------------------------------------- */

export type AhorroAcumulado = {
  total: number;
  /** Las tres partes del total (openspec ahorro-por-ticket). */
  gondola: number;
  banco: number;
  zona: number;
  /** "AAAA-MM" del primer gasto; null sin gastos. */
  desde: string | null;
  devuelto: number;
  pendiente: number;
};

export function ahorroAcumulado(gastos: Gasto[], hoy: string): AhorroAcumulado {
  const { filas } = reintegrosDelMes(gastos, hoy);
  const suma = (estados: string[]) => Math.round(filas.filter((f) => estados.includes(f.estado)).reduce((s, f) => s + f.gasto.pago!.ahorro, 0));
  const { total, gondola, banco, zona } = ahorroDelMes(gastos);
  return {
    total,
    gondola,
    banco,
    zona,
    desde: gastos.length > 0 ? mesDe(gastos.reduce((a, b) => (b.fecha < a.fecha ? b : a)).fecha) : null,
    devuelto: suma(["recibido"]),
    pendiente: suma(["pendiente", "vencido"]),
  };
}

/* --- Frases del mes ------------------------------------------------------ */

export type Frase = {
  clave: string;
  /** La plata que separa las dos barras: ordena las frases. */
  diferencia: number;
  porcentaje?: number;
  rubro: string;
  cadena?: string;
  barras: { etiqueta: string; valor: number }[];
};

export type PreciosDeZona = { precios: Record<string, Record<string, number>>; cadenas: Set<string>; coberturaMinima: number };

/** Lo gastado por rubro en el super entre el dia 1 y el dia `hasta` de un mes. */
function porRubroHasta(gastos: Gasto[], mes: string, hasta: number, rubros: MapaRubros): Map<string, number> {
  const tramo = soloSuper(gastos).filter((g) => Number(g.fecha.slice(8, 10)) <= hasta);
  const suma = new Map<string, number>();
  for (const f of resumirMes(tramo, mes).porCategoria) {
    if (esNoSuper(f.nombre)) continue;
    const rubro = rubroDe(f.nombre, rubros);
    if (rubro === CATEGORIA_SIN_DETALLE || rubro === RUBRO_OTROS) continue;
    suma.set(rubro, (suma.get(rubro) ?? 0) + f.total);
  }
  return suma;
}

function frasesDeRubro(gastos: Gasto[], hoy: string, rubros: MapaRubros): Frase[] {
  const mes = mesDe(hoy);
  const hasta = Number(hoy.slice(8, 10));
  const ahora = porRubroHasta(gastos, mes, hasta, rubros);
  const antes = porRubroHasta(gastos, sumarMeses(mes, -1), hasta, rubros);
  return [...ahora].flatMap(([rubro, total]) => {
    const previo = antes.get(rubro) ?? 0;
    // Sin las dos cifras no hay comparacion: un rubro casi en cero suele ser un ticket sin cargar.
    if (total < MINIMO_RUBRO || previo < MINIMO_RUBRO) return [];
    const porcentaje = total / previo - 1;
    if (Math.abs(porcentaje) <= UMBRAL_RUBRO) return [];
    return [
      {
        clave: `rubro:${rubro}`,
        diferencia: Math.abs(total - previo),
        porcentaje,
        rubro,
        barras: [
          { etiqueta: "Este mes", valor: Math.round(total) },
          { etiqueta: "El mes pasado", valor: Math.round(previo) },
        ],
      },
    ];
  });
}

function frasesDePagadoDeMas(gastos: Gasto[], hoy: string, rubros: MapaRubros, zona: PreciosDeZona): Frase[] {
  const grupos = new Map<string, { rubro: string; cadena: string; pagado: number; barato: number }>();
  for (const g of soloSuper(gastos).filter((x) => mesDe(x.fecha) === mesDe(hoy) && x.origen === "foto")) {
    for (const rubro of new Set(g.lineas.map((l) => rubroDe(l.categoria, rubros)))) {
      if (rubro === RUBRO_OTROS || rubro === CATEGORIA_SIN_DETALLE) continue;
      const lineas = g.lineas.filter((l) => rubroDe(l.categoria, rubros) === rubro);
      const c = compararConPrecios({ ...g, lineas }, zona.precios, zona.cadenas, zona.coberturaMinima);
      if (c.estado !== "ok" || c.esLaMisma || c.diferencia <= 0) continue;
      const clave = `${rubro}|${g.cadena}`;
      const grupo = grupos.get(clave) ?? { rubro, cadena: g.cadena, pagado: 0, barato: 0 };
      grupo.pagado += c.pagado;
      grupo.barato += c.total;
      grupos.set(clave, grupo);
    }
  }
  return [...grupos].flatMap(([clave, g]) => {
    const diferencia = Math.round(g.pagado - g.barato);
    if (diferencia <= MINIMO_DE_MAS) return [];
    return [
      {
        clave: `demas:${clave}`,
        diferencia,
        rubro: g.rubro,
        cadena: g.cadena,
        barras: [
          { etiqueta: `En ${g.cadena}`, valor: Math.round(g.pagado) },
          { etiqueta: "En la más barata de tu zona", valor: Math.round(g.barato) },
        ],
      },
    ];
  });
}

/** Como mucho dos, las que mueven mas plata. Sin rubros no hay de que hablar. */
export function frasesDelMes(gastos: Gasto[], hoy: string, rubros: MapaRubros | null, zona: PreciosDeZona | null): Frase[] {
  if (!rubros) return [];
  return [...frasesDeRubro(gastos, hoy, rubros), ...(zona ? frasesDePagadoDeMas(gastos, hoy, rubros, zona) : [])]
    .sort((a, b) => b.diferencia - a.diferencia)
    .slice(0, MAXIMO_FRASES);
}

/* --- Lo que compras seguido ---------------------------------------------- */

export type GrupoDelMes = {
  id: string;
  gastado: number;
  /** El mismo tramo del mes anterior. */
  anterior: number;
  /** Donde los mismos productos salian menos; null sin zona o sin diferencia que valga. */
  enOtra: { cadena: string; total: number } | null;
};

/** Las compras del super de las que salen los grupos: reales y con productos. */
function comprasConProductos(gastos: Gasto[], hoy: string): Gasto[] {
  const desde = sumarMeses(mesDe(hoy), -1);
  const reciente = sumarDias(hoy, -DIAS_DE_GRUPO);
  return soloSuper(gastos).filter(
    (g) => !g.id.startsWith(PREFIJO_EJEMPLO) && (mesDe(g.fecha) >= desde || g.fecha > reciente) && g.lineas.some((l) => l.id_producto),
  );
}

/** Los productos que hay que cotizar para Tu mes: los del mes primero y, dentro
 *  de cada tanda, los de mas importe (la cotizacion tiene un tope). */
export function productosParaGrupos(gastos: Gasto[], hoy: string): string[] {
  const suma = new Map<string, { delMes: number; total: number }>();
  for (const g of comprasConProductos(gastos, hoy)) {
    for (const l of g.lineas) {
      if (!l.id_producto) continue;
      const s = suma.get(l.id_producto) ?? { delMes: 0, total: 0 };
      s.total += l.importe;
      if (mesDe(g.fecha) === mesDe(hoy)) s.delMes += l.importe;
      suma.set(l.id_producto, s);
    }
  }
  return [...suma].sort((a, b) => b[1].delMes - a[1].delMes || b[1].total - a[1].total).map(([id]) => id);
}

/** Como mucho tres grupos, de mas a menos gastado en el mes. */
export function loQueComprasSeguido(
  gastos: Gasto[],
  hoy: string,
  gruposPorProducto: Record<string, string[]>,
  zona: PreciosDeZona | null,
): GrupoDelMes[] {
  const compras = comprasConProductos(gastos, hoy);
  const mes = mesDe(hoy);
  const mesAnterior = sumarMeses(mes, -1);
  const hasta = Number(hoy.slice(8, 10));
  const reciente = sumarDias(hoy, -DIAS_DE_GRUPO);
  const importeDe = (lista: Gasto[]) => lista.reduce((s, g) => s + g.lineas.reduce((t, l) => t + l.importe, 0), 0);

  return Object.keys(GRUPOS)
    .flatMap((id) => {
      // Cada compra con solo las lineas del grupo.
      const delGrupo = compras.flatMap((g) => {
        const lineas = g.lineas.filter((l) => l.id_producto && gruposPorProducto[l.id_producto]?.includes(id));
        return lineas.length > 0 ? [{ ...g, lineas }] : [];
      });
      const tramo = (m: string) => delGrupo.filter((g) => mesDe(g.fecha) === m && Number(g.fecha.slice(8, 10)) <= hasta);
      const ahora = tramo(mes);
      const gastado = importeDe(ahora);
      if (gastado < MINIMO_GRUPO || delGrupo.filter((g) => g.fecha > reciente && g.fecha <= hoy).length < COMPRAS_DE_GRUPO) return [];
      return [{ id, gastado: Math.round(gastado), anterior: Math.round(importeDe(tramo(mesAnterior))), enOtra: dondeSaliaMenos(ahora, zona) }];
    })
    .sort((a, b) => b.gastado - a.gastado)
    .slice(0, MAXIMO_GRUPOS);
}

/** Todo lo del grupo en el mes, junto, en la cadena de la zona mas barata. */
function dondeSaliaMenos(compras: Gasto[], zona: PreciosDeZona | null): GrupoDelMes["enOtra"] {
  if (!zona) return null;
  // Con tickets de varias cadenas no hay "la misma" en la que ya se compro.
  const unaSola = new Set(compras.map((g) => g.cadena)).size === 1;
  const junto = {
    ...compras[0],
    cadena: unaSola ? compras[0].cadena : "",
    cadenas_sepa: unaSola ? compras[0].cadenas_sepa : [],
    lineas: compras.flatMap((g) => g.lineas),
  };
  const c = compararConPrecios(junto, zona.precios, zona.cadenas, zona.coberturaMinima);
  if (c.estado !== "ok" || c.esLaMisma || c.diferencia < MINIMO_DE_MAS_GRUPO) return null;
  return { cadena: c.cadena, total: Math.round(c.total) };
}

/* --- Socio fundador ------------------------------------------------------ */

export type Fundador = {
  /** "AAAA-MM" del primer gasto cargado. */
  desde: string;
  /** La cuenta en la que ya quedo guardado. */
  cuenta?: string;
};

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

export function leerFundador(): Fundador | null {
  try {
    const datos = JSON.parse(window.localStorage.getItem(CLAVE_FUNDADOR) ?? "null");
    return MES.test(datos?.desde) ? (datos as Fundador) : null;
  } catch {
    return null;
  }
}

export function guardarFundador(f: Fundador | null): void {
  try {
    if (f) window.localStorage.setItem(CLAVE_FUNDADOR, JSON.stringify(f));
    else window.localStorage.removeItem(CLAVE_FUNDADOR);
  } catch {
    /* sin almacenamiento, se vuelve a calcular con los gastos */
  }
}

/** "Socio fundador desde diciembre 2026". */
export function textoFundador(desde: string): string {
  return `Socio fundador desde ${mesEnPalabras(`${desde}-01`)} ${desde.slice(0, 4)}`;
}

/** El distintivo: el guardado o, la primera vez, el que sale del primer gasto. */
export function registrarFundador(propios: Gasto[], cierre: string | null = FECHA_CIERRE_FUNDADORES): Fundador | null {
  const guardado = leerFundador();
  if (guardado) return guardado;
  const [primero] = [...propios].sort((a, b) => a.creado - b.creado);
  if (!primero) return null;
  // El dia en que se cargo (no el de la compra); sin ese dato, el de la compra.
  const cargado = primero.creado > 0 ? hoyEnArgentina(new Date(primero.creado)) : primero.fecha;
  if (cierre !== null && cargado >= cierre) return null;
  const fundador = { desde: cargado.slice(0, 7) };
  guardarFundador(fundador);
  return fundador;
}

/* --- Compartir mi ahorro (openspec compartir-mi-ahorro) ------------------ */

/** Desde cuanto se ofrece compartir: vale para un ticket y para el total de un mes. */
export const AHORRO_MINIMO_PARA_COMPARTIR = 5000;
/** El cierre del mes se ofrece del dia 1 al 5 del mes siguiente. */
export const DIAS_DE_CIERRE = 5;

/** El ahorro de un mes ("AAAA-MM"): la suma del ahorro de sus gastos, sin ejemplos. */
export function ahorroDeUnMes(gastos: Gasto[], mes: string): number {
  return ahorroDelMes(gastos.filter((g) => !g.id.startsWith(PREFIJO_EJEMPLO) && mesDe(g.fecha) === mes)).total;
}

/** El mes anterior a "AAAA-MM". */
function mesAnterior(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}

/**
 * La oferta de compartir al cerrar el mes: del dia 1 al 5, el total del mes que
 * termino si llega al minimo y no se descarto. null si no corresponde.
 */
export function ofertaDeCierre(gastos: Gasto[], hoy: string, descartados: string[]): { mes: string; total: number } | null {
  if (Number(hoy.slice(8, 10)) > DIAS_DE_CIERRE) return null;
  const mes = mesAnterior(mesDe(hoy));
  if (descartados.includes(mes)) return null;
  const total = ahorroDeUnMes(gastos, mes);
  return total >= AHORRO_MINIMO_PARA_COMPARTIR ? { mes, total } : null;
}
