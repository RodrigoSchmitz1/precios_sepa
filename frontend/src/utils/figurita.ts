/*
  Las fotos de las destacadas (openspec inicio-con-promos-destacadas): se piden de
  a una, primero la que se ve, se recortan en un Web Worker y quedan en memoria
  mientras dura la visita. Un navegador que no puede recortar muestra la foto
  entera.
*/
import { useEffect, useState } from "react";
import type { PedidoDeRecorte, RespuestaDeRecorte } from "./recorte.worker";
import { urlFoto } from "./urlFoto";

export type Figurita =
  | { src: string; recortada: boolean; color?: [number, number, number] | null; ancho?: number; alto?: number }
  | "sin-foto";

const listas = new Map<string, Figurita>();
const esperando = new Map<string, Set<(f: Figurita) => void>>();
let cola: string[] = [];
let enCurso: string | null = null;
let obrero: Worker | null = null;
let sinRecorte = false;

const puedeRecortar = () =>
  !sinRecorte && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap === "function";

/*
  La misma foto se pide en dos tamanos: la de 480 para las destacadas y la
  miniatura de 160 para el changuito (openspec mi-compra-con-buscar). Cada
  pedido se anota con su tamano.
*/
export type LadoDeFigurita = 480 | 160 | "marca";
const clave = (id: string, lado: LadoDeFigurita) => (lado === 480 ? id : `${id}@${lado}`);
const direccion = (pedido: string) => {
  const [id, lado] = pedido.split("@");
  return urlFoto(id, lado === "160" ? undefined : 480);
};
const entera = (pedido: string): Figurita => ({ src: direccion(pedido), recortada: false });

function avisar(id: string, figurita: Figurita) {
  esperando.get(id)?.forEach((ver) => ver(figurita));
  esperando.delete(id);
}

function recibir({ data }: MessageEvent<RespuestaDeRecorte>) {
  const figurita: Figurita = data.foto
    ? { src: URL.createObjectURL(data.foto), recortada: data.recortada, color: data.color, ancho: data.ancho, alto: data.alto }
    : "sin-foto";
  // Sin red no se anota: se vuelve a pedir la proxima vez que haga falta.
  if (data.foto || !data.hayQueReintentar) listas.set(data.id, figurita);
  avisar(data.id, figurita);
  enCurso = null;
  seguir();
}

/** El worker no arranco (navegador viejo, politica del sitio): desde ahora, fotos enteras. */
function rendirse() {
  sinRecorte = true;
  obrero?.terminate();
  obrero = null;
  enCurso = null;
  cola = [];
  for (const id of [...esperando.keys()]) avisar(id, entera(id));
}

function seguir() {
  if (enCurso !== null) return;
  const id = cola.shift();
  if (id === undefined) return;
  try {
    if (!obrero) {
      obrero = new Worker(new URL("./recorte.worker.ts", import.meta.url), { type: "module" });
      obrero.onmessage = recibir;
      obrero.onerror = rendirse;
    }
    enCurso = id;
    obrero.postMessage({ id, url: direccion(id), deMarca: id.endsWith("@marca") } satisfies PedidoDeRecorte);
  } catch {
    rendirse();
  }
}

/** Pide la figurita de un producto. urgente: es la que se esta mirando y va primero. */
export function pedirFigurita(idProducto: string, ver: (f: Figurita) => void, urgente = false, lado: LadoDeFigurita = 480): () => void {
  const id = clave(idProducto, lado);
  const lista = listas.get(id);
  if (lista || !puedeRecortar()) {
    ver(lista ?? entera(id));
    return () => {};
  }
  const quienes = esperando.get(id) ?? new Set();
  quienes.add(ver);
  esperando.set(id, quienes);
  if (enCurso !== id) {
    const estaba = cola.includes(id);
    if (urgente) cola = [id, ...cola.filter((x) => x !== id)];
    else if (!estaba) cola.push(id);
  }
  seguir();
  return () => {
    quienes.delete(ver);
    // Si ya nadie la espera (salio de la pantalla), deja la cola.
    if (quienes.size === 0 && esperando.get(id) === quienes) {
      esperando.delete(id);
      cola = cola.filter((x) => x !== id);
    }
  };
}

export const figuritaLista = (id: string): Figurita | undefined => listas.get(id) ?? (puedeRecortar() ? undefined : entera(id));

/** La figurita de un producto; undefined mientras llega. */
export function useFigurita(id: string | null, urgente: boolean, lado: LadoDeFigurita = 480): Figurita | undefined {
  const [llego, setLlego] = useState<{ id: string; figurita: Figurita } | null>(null);
  useEffect(() => {
    if (!id) return;
    return pedirFigurita(id, (figurita) => setLlego({ id: clave(id, lado), figurita }), urgente, lado);
  }, [id, urgente, lado]);
  if (!id) return "sin-foto";
  const pedido = clave(id, lado);
  return llego?.id === pedido ? llego.figurita : figuritaLista(pedido);
}
