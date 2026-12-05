/*
  El saldo de un hogar compartido (openspec gastos-compartidos, decision 5).

  Una funcion pura: no lee ni guarda nada. Las cuentas van en centavos enteros
  para que el reparto cierre siempre: el redondeo de las partes lo absorbe quien
  pago (o, si no tiene parte, el de la parte mas grande). Asi la suma de los
  netos da exactamente cero y "Estan a mano" no depende de un decimal.

  - Acumulado: todos los gastos del hogar y los pagos entre miembros. Es el que
    se salda con "Saldamos".
  - Del mes: la misma funcion con los gastos del mes y sin pagos; saldar no lo
    cambia y dice como se repartio ese mes.
*/
import type { Gasto } from "../types";
import { formatearPesos } from "./formato";

export type Miembro = {
  uid: string;
  nombre: string;
  /** Borro su cuenta o salio: no entra en los repartos nuevos, pero su saldo sigue. */
  ex?: boolean;
};

export type PagoEntreMiembros = {
  id: string;
  de: string;
  a: string;
  monto: number;
  fecha: string;
  creado: number;
  actualizado?: number;
};

export type CuentaDeMiembro = {
  uid: string;
  nombre: string;
  /** Lo que pago de los gastos, en pesos. */
  puso: number;
  /** Su parte de los gastos, en pesos. */
  leTocaba: number;
  /** Positivo: le deben. Negativo: debe. Incluye los pagos entre miembros. */
  neto: number;
};

export type PagoSugerido = { de: string; a: string; monto: number };

export type Saldo = {
  miembros: CuentaDeMiembro[];
  /** La menor cantidad de pagos que deja a todos en cero (a lo sumo n - 1). */
  pagos: PagoSugerido[];
  aMano: boolean;
};

const aCentavos = (pesos: number) => Math.round(pesos * 100);

/** La parte de cada miembro en centavos; el redondeo va a quien pago. */
export function partesDelGasto(totalCentavos: number, reparto: Record<string, number>, pagoDe: string): Map<string, number> {
  const uids = Object.keys(reparto).filter((u) => reparto[u] > 0);
  const partes = new Map<string, number>();
  if (uids.length === 0) return partes;
  const suma = uids.reduce((s, u) => s + reparto[u], 0);
  let asignado = 0;
  for (const u of uids) {
    const parte = Math.floor((totalCentavos * reparto[u]) / suma);
    partes.set(u, parte);
    asignado += parte;
  }
  const resto = totalCentavos - asignado;
  if (resto !== 0) {
    const quien = partes.has(pagoDe) ? pagoDe : uids.reduce((a, b) => (partes.get(b)! > partes.get(a)! ? b : a));
    partes.set(quien, partes.get(quien)! + resto);
  }
  return partes;
}

export function repartoPorDefecto(miembros: Miembro[]): Record<string, number> {
  const activos = miembros.filter((m) => !m.ex);
  return Object.fromEntries(activos.map((m) => [m.uid, 1]));
}

/** Los pagos para quedar en cero: el que mas debe le paga al que mas le deben. */
function simplificar(netos: Map<string, number>, orden: string[]): PagoSugerido[] {
  const pos = (u: string) => orden.indexOf(u);
  const acreedores = orden.filter((u) => netos.get(u)! > 0).map((u) => ({ u, c: netos.get(u)! }));
  const deudores = orden.filter((u) => netos.get(u)! < 0).map((u) => ({ u, c: -netos.get(u)! }));
  const pagos: PagoSugerido[] = [];
  const porMonto = (a: { u: string; c: number }, b: { u: string; c: number }) => b.c - a.c || pos(a.u) - pos(b.u);
  while (acreedores.length > 0 && deudores.length > 0) {
    acreedores.sort(porMonto);
    deudores.sort(porMonto);
    const acreedor = acreedores[0];
    const deudor = deudores[0];
    const monto = Math.min(acreedor.c, deudor.c);
    pagos.push({ de: deudor.u, a: acreedor.u, monto: monto / 100 });
    acreedor.c -= monto;
    deudor.c -= monto;
    if (acreedor.c === 0) acreedores.shift();
    if (deudor.c === 0) deudores.shift();
  }
  return pagos;
}

export function saldoDelHogar(gastos: Gasto[], pagos: PagoEntreMiembros[], miembros: Miembro[]): Saldo {
  const orden = miembros.map((m) => m.uid);
  const puso = new Map(orden.map((u) => [u, 0]));
  const leTocaba = new Map(orden.map((u) => [u, 0]));
  const netos = new Map(orden.map((u) => [u, 0]));
  const conocer = (u: string) => {
    if (!netos.has(u)) {
      // Un uid que ya no esta en la lista (no deberia pasar: los ex miembros quedan
      // como registro): se suma igual para que las cuentas cierren.
      orden.push(u);
      puso.set(u, 0);
      leTocaba.set(u, 0);
      netos.set(u, 0);
    }
  };

  for (const g of gastos) {
    // Sin quien pago, el gasto no es del hogar (gastos personales anteriores).
    if (!g.pago_de) continue;
    const total = aCentavos(g.total);
    const reparto = g.reparto && Object.keys(g.reparto).length > 0 ? g.reparto : repartoPorDefecto(miembros);
    const partes = partesDelGasto(total, reparto, g.pago_de);
    if (partes.size === 0) continue;
    conocer(g.pago_de);
    puso.set(g.pago_de, puso.get(g.pago_de)! + total);
    netos.set(g.pago_de, netos.get(g.pago_de)! + total);
    for (const [u, parte] of partes) {
      conocer(u);
      leTocaba.set(u, leTocaba.get(u)! + parte);
      netos.set(u, netos.get(u)! - parte);
    }
  }

  for (const p of pagos) {
    const monto = aCentavos(p.monto);
    if (monto <= 0 || p.de === p.a) continue;
    conocer(p.de);
    conocer(p.a);
    netos.set(p.de, netos.get(p.de)! + monto);
    netos.set(p.a, netos.get(p.a)! - monto);
  }

  const nombres = new Map(miembros.map((m) => [m.uid, m.nombre]));
  const sugeridos = simplificar(netos, orden);
  return {
    miembros: orden.map((u) => ({
      uid: u,
      nombre: nombres.get(u) ?? "Ex miembro",
      puso: puso.get(u)! / 100,
      leTocaba: leTocaba.get(u)! / 100,
      neto: netos.get(u)! / 100,
    })),
    pagos: sugeridos,
    aMano: sugeridos.length === 0,
  };
}

/** El saldo de un mes ("AAAA-MM"): solo sus gastos y sin los pagos entre miembros. */
export function saldoDelMes(gastos: Gasto[], miembros: Miembro[], mes: string): Saldo {
  return saldoDelHogar(
    gastos.filter((g) => g.fecha.startsWith(mes)),
    [],
    miembros,
  );
}

/** "Sofía le debe $ 12.300 a Rodrigo" con dos; "Beto le paga $ 10.000 a Ana" con más; "Están a mano". */
export function frasesDelSaldo(saldo: Saldo): string[] {
  if (saldo.aMano) return ["Están a mano"];
  const nombre = new Map(saldo.miembros.map((m) => [m.uid, m.nombre]));
  const verbo = saldo.miembros.length <= 2 ? "le debe" : "le paga";
  return saldo.pagos.map((p) => `${nombre.get(p.de)} ${verbo} ${formatearPesos(p.monto)} a ${nombre.get(p.a)}`);
}

/** "Rodrigo puso $ 40.000 y Sofía $ 15.400; a cada uno le tocaba $ 27.700". */
export function fraseDeLoQuePuso(saldo: Saldo): string {
  const lista = (partes: string[]) => (partes.length <= 1 ? partes.join("") : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`);
  const ms = saldo.miembros.filter((m) => m.puso > 0 || m.leTocaba > 0);
  if (ms.length === 0) return "";
  const puso = lista(ms.map((m, i) => (i === 0 ? `${m.nombre} puso ${formatearPesos(m.puso)}` : `${m.nombre} ${formatearPesos(m.puso)}`)));
  // Con uno solo, "a cada uno" no tiene sentido: si le tocaba lo mismo que puso, no hay mas que decir.
  if (ms.length === 1) return Math.abs(ms[0].puso - ms[0].leTocaba) < 1 ? puso : `${puso}; le tocaba ${formatearPesos(ms[0].leTocaba)}`;
  const iguales = ms.every((m) => Math.abs(m.leTocaba - ms[0].leTocaba) < 1);
  const toca = iguales
    ? `a cada uno le tocaba ${formatearPesos(ms[0].leTocaba)}`
    : `le tocaba ${lista(ms.map((m) => `${formatearPesos(m.leTocaba)} a ${m.nombre}`))}`;
  return `${puso}; ${toca}`;
}
