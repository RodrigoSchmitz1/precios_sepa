/*
  "Bajar a Excel" en Mis gastos (openspec mis-gastos-y-barra-nueva). Un .xlsx y
  no un CSV: Excel en es-AR espera ";" y coma decimal, y un CSV mal abierto
  rompe los montos. SheetJS se carga con import() recien al tocar el boton,
  asi no pesa en la carga de la pagina.
*/
import type { Gasto } from "../types";
import { esApp } from "./plataforma";
import { nombreCategoria } from "./nombres";
import { esDelSuper, tituloDelGasto } from "./gastos";
import { partesDelGasto, repartoPorDefecto, type Miembro, type PagoEntreMiembros } from "./saldoHogar";
import { nombreDe } from "./reparto";

/** Con un hogar, el Excel suma quien pago, la parte de cada miembro y la hoja de pagos (gastos-compartidos). */
export type HogarExcel = { miembros: Miembro[]; pagos: PagoEntreMiembros[] };

type XLSX = typeof import("xlsx");

/** "2026-11-20" -> "20/11/2026", armado a mano (sin new Date). */
export function fechaDeExcel(iso: string): string {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio}`;
}

export function filasGastos(gastos: Gasto[], hogar?: HogarExcel): (string | number)[][] {
  const ordenados = [...gastos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado);
  const miembros = hogar?.miembros ?? [];
  const delHogar = (g: Gasto): (string | number)[] => {
    if (!hogar) return [];
    if (!g.pago_de) return ["", ...miembros.map(() => "")];
    const reparto = g.reparto && Object.keys(g.reparto).length > 0 ? g.reparto : repartoPorDefecto(miembros);
    const partes = partesDelGasto(Math.round(g.total * 100), reparto, g.pago_de);
    return [nombreDe(miembros, g.pago_de), ...miembros.map((m) => (partes.get(m.uid) ?? 0) / 100)];
  };
  return [
    ["Fecha", "Súper o rubro", "Total", "Ahorro en promos", "Origen", ...(hogar ? ["Pagó", ...miembros.map((m) => `Parte de ${m.nombre}`)] : [])],
    ...ordenados.map((g) => [
      fechaDeExcel(g.fecha),
      tituloDelGasto(g),
      g.total,
      g.descuentos.reduce((s, d) => s + d.importe, 0),
      g.origen === "foto" ? "Foto del ticket" : g.origen === "online" ? "Compra online" : esDelSuper(g) ? "Anotado a mano" : "Anotado a mano (no es del súper)",
      ...delHogar(g),
    ]),
  ];
}

export function filasPagos(hogar: HogarExcel): (string | number)[][] {
  const ordenados = [...hogar.pagos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado);
  return [["Fecha", "De", "A", "Monto"], ...ordenados.map((p) => [fechaDeExcel(p.fecha), nombreDe(hogar.miembros, p.de), nombreDe(hogar.miembros, p.a), p.monto])];
}

export function filasLineas(gastos: Gasto[]): (string | number)[][] {
  const ordenados = [...gastos].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado);
  return [
    ["Fecha", "Súper", "Descripción del ticket", "Producto", "Categoría", "Cantidad", "Precio", "Importe"],
    ...ordenados.flatMap((g) =>
      g.lineas.map((l) => [
        fechaDeExcel(g.fecha),
        g.cadena,
        l.descripcion,
        l.nombre ?? "",
        nombreCategoria(l.categoria),
        l.cantidad,
        l.precio_unitario,
        l.importe,
      ]),
    ),
  ];
}

export function armarLibro(xlsx: XLSX, gastos: Gasto[], hogar?: HogarExcel) {
  const libro = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(libro, xlsx.utils.aoa_to_sheet(filasGastos(gastos, hogar)), "Gastos");
  xlsx.utils.book_append_sheet(libro, xlsx.utils.aoa_to_sheet(filasLineas(gastos)), "Líneas");
  if (hogar) xlsx.utils.book_append_sheet(libro, xlsx.utils.aoa_to_sheet(filasPagos(hogar)), "Pagos");
  return libro;
}

export async function bajarExcel(gastos: Gasto[], hoy: string, hogar?: HogarExcel): Promise<void> {
  const xlsx = await import("xlsx");
  const libro = armarLibro(xlsx, gastos, hogar);
  const nombre = `mis-gastos-changuito-${hoy}.xlsx`;
  if (!esApp()) return xlsx.writeFile(libro, nombre);
  const { guardarTemporal } = await import("./app/arrancar");
  const { Share } = await import("@capacitor/share");
  const uri = await guardarTemporal(nombre, xlsx.write(libro, { type: "base64", bookType: "xlsx" }));
  await Share.share({ title: nombre, files: [uri] }).catch(() => {});
}
