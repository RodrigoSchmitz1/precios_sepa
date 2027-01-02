import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { cotizarLista, obtenerPromosDeProductos } from "../../api/client";
import { useZona } from "../../contexto/zona";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { useTopeRestante } from "../../contexto/useTopeRestante";
import type { ItemLista, PromoCerca, ResultadoLista } from "../../types";
import { compraEnDos, type CompraEnDos } from "../../utils/compraEnDos";
import { guardarEleccion, leerEleccion, olvidarEleccion, type Eleccion } from "../../utils/compraElegida";
import { hoyEnArgentina } from "../../utils/gastos";
import { cifraDeVista, conLosMismos, conTusTarjetas, vistaDeLista, type CifraDeLista, type OpcionDeCompra, type VistaLista } from "../../utils/listaEnZona";
import { promosQueConvienen } from "../../utils/promosCerca";
import { conCadenasDePantalla, diaDeLaSemana, promosDelDia, type CifraConTarjeta } from "../../utils/promosBancarias";
import { useTarjetas } from "../../utils/tarjetas";
import { cadenasVisibles, rotuloZona } from "../../utils/zona";

/*
  Todo lo que Mi compra sabe de la lista (openspec mi-compra-con-buscar): la
  cotizacion, el super que conviene, el que la persona eligio y los precios que
  se muestran. Las tres vistas (anotar, donde comprar y en el super) leen de aca.
*/
type TotalViejo = NonNullable<ResultadoLista["viejos"]>[number];

type Estado = { clave: string; resultado?: ResultadoLista; error?: boolean };

export type Plan = {
  cargando: boolean;
  error: boolean;
  reintentar: () => void;
  r: ResultadoLista | undefined;
  /** La cotizacion corresponde a la lista y la zona de ahora. */
  alDia: boolean;
  vista: VistaLista | null;
  sinZona: boolean;
  nadaEnZona: boolean;
  cifra: CifraDeLista | null;
  conTarjeta: CifraConTarjeta | null;
  /** La eleccion de la persona, si sigue valiendo. */
  eleccion: Eleccion | null;
  elegir: (cadenas: Eleccion["cadenas"] | null) => void;
  /** En un super: la opcion que se muestra (la elegida o la que conviene). */
  opcion: OpcionDeCompra | null;
  /** En dos: las partes elegidas. */
  dos: CompraEnDos | null;
  /** La compra en dos que se puede ofrecer. */
  dosPosible: CompraEnDos | null;
  /** Los super de la zona que no publican, con lo que sale la lista en sus
   *  ultimos precios. Nunca compiten por "Te conviene". */
  viejos: TotalViejo[];
  /** El elegido de esos, si la persona arma la compra ahi. */
  viejo: TotalViejo | null;
  /** "Maxi" o "Maxi y Coto"; vacio sin zona. */
  nombre: string;
  total: number | null;
  superDe: (id: string) => string | null;
  /** El precio por unidad donde se compra; undefined si ahi no esta. */
  precioDe: (id: string) => number | undefined;
  categoriaDe: (item: ItemLista) => string | null;
  envaseDe: (id: string) => number | null;
  promoDe: (id: string) => PromoCerca | undefined;
};

export function usePlan(lista: ItemLista[]): Plan {
  const { zona, lista: zonaLista } = useZona();
  const clave =
    lista.length > 0 && zonaLista
      ? JSON.stringify([lista.map((i) => [i.id_producto, i.cantidad]), zona?.cadenas ?? [], zona?.mayoristas ?? []])
      : "";
  const [estado, setEstado] = useState<Estado | null>(null);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    // Se espera un momento: tocar "+" varias veces no dispara una cotizacion por toque.
    const espera = setTimeout(() => {
      const [pares, cadenas, mayoristas] = JSON.parse(clave) as [[string, number][], string[], string[]];
      cotizarLista(pares.map(([id_producto, cantidad]) => ({ id_producto, cantidad })), cadenas, mayoristas)
        .then((resultado) => !cancelado && startTransition(() => setEstado({ clave, resultado })))
        .catch(() => !cancelado && setEstado((previo) => ({ clave, resultado: previo?.resultado, error: true })));
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [clave, intento]);

  const clavePromos = lista.length > 0 && zona ? JSON.stringify([lista.map((i) => i.id_producto), zona.latitud, zona.longitud]) : "";
  const [promos, setPromos] = useState<{ clave: string; promos: Record<string, PromoCerca[]> } | null>(null);
  useEffect(() => {
    if (!clavePromos) return;
    let cancelado = false;
    const espera = setTimeout(() => {
      const [ids, latitud, longitud] = JSON.parse(clavePromos) as [string[], number, number];
      obtenerPromosDeProductos(ids, { latitud, longitud })
        .then((r) => !cancelado && startTransition(() => setPromos({ clave: clavePromos, promos: r })))
        // Las promos son un agregado: si fallan, la lista se ve igual.
        .catch(() => !cancelado && setPromos({ clave: clavePromos, promos: {} }));
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [clavePromos]);

  // Mientras llega la cotizacion nueva se muestra la anterior: los numeros cambian en el lugar.
  const r = lista.length > 0 ? estado?.resultado : undefined;
  const alDia = estado?.clave === clave && !estado.error;
  const vista = useMemo(() => (r ? vistaDeLista(r, zona ? cadenasVisibles(zona) : null) : null), [r, zona]);
  const sinZona = Boolean(zonaLista) && !zona;
  const enZona = vista?.alcance === "zona";
  const cifra = useMemo(() => (r && vista && enZona ? cifraDeVista(r, vista) : null), [r, vista, enZona]);

  const rotulo = zona ? rotuloZona(zona) : "";
  const [version, setVersion] = useState(0);
  // Se vuelve a leer al elegir (version) y al vaciarse la lista, que la olvida.
  const vacia = lista.length === 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const guardada = useMemo(() => (rotulo ? leerEleccion(rotulo) : null), [rotulo, version, vacia]);
  const elegir = useCallback(
    (cadenas: Eleccion["cadenas"] | null) => {
      if (cadenas && rotulo) guardarEleccion(rotulo, { cadenas });
      else olvidarEleccion();
      setVersion((v) => v + 1);
    },
    [rotulo],
  );

  const productos = useMemo(
    () => (r?.productos ?? []).filter((p) => !vista?.noEnZona.includes(p.id_producto)),
    [r, vista],
  );
  const enLaZona = useMemo(() => (cifra ? cifra.orden.map((o) => o.cadena.cadena) : []), [cifra]);
  const contra = cifra?.orden[0]?.costo ?? 0;
  const dosPosible = useMemo(() => (cifra ? compraEnDos(productos, enLaZona, contra) : null), [cifra, productos, enLaZona, contra]);

  let dos: CompraEnDos | null = null;
  let opcion: OpcionDeCompra | null = cifra?.orden[0] ?? null;
  let eleccion: Eleccion | null = null;
  if (cifra && guardada) {
    if (guardada.cadenas.length === 2 && guardada.cadenas.every((c) => enLaZona.includes(c))) {
      // Elegida, se respeta aunque ya no convenga: la cuenta dice cuanto queda.
      dos = compraEnDos(productos, [...guardada.cadenas], Number.MAX_SAFE_INTEGER);
      if (dos) {
        dos = { ...dos, ahorro: contra - dos.total };
        eleccion = guardada;
      }
    } else if (guardada.cadenas.length === 1) {
      const elegida = cifra.orden.find((o) => o.cadena.cadena === guardada.cadenas[0]);
      if (elegida) {
        opcion = elegida;
        eleccion = guardada;
      }
    }
  }

  const viejos = useMemo(() => {
    const enZonaVisibles = zona ? cadenasVisibles(zona) : null;
    return enZonaVisibles ? (r?.viejos ?? []).filter((v) => enZonaVisibles.has(v.cadena)) : [];
  }, [r, zona]);
  // Elegido a mano un super que falta: su total sale de sus ultimos precios.
  let viejo: TotalViejo | null = null;
  if (!eleccion && guardada?.cadenas.length === 1) {
    viejo = viejos.find((v) => v.cadena === guardada.cadenas[0]) ?? null;
    if (viejo) {
      opcion = { cadena: viejo, faltan: viejo.faltan, relleno: 0, costo: viejo.total, fuera: false };
      eleccion = guardada;
    }
  }

  // Con tus tarjetas: la mejor promo bancaria de hoy, entre las cadenas que compiten.
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  const topeRestante = useTopeRestante();
  let conTarjeta: CifraConTarjeta | null = null;
  if (cifra && zona && !eleccion && estadoPromos && estadoPromos !== "error") {
    const deHoy = conCadenasDePantalla(promosDelDia(estadoPromos.promos, diaDeLaSemana(hoyEnArgentina()), zona.cadenas, null));
    const mejor = conTusTarjetas(cifra, deHoy, tarjetas, topeRestante);
    if (mejor) {
      conTarjeta = mejor.con;
      opcion = mejor.opcion;
    }
  }

  const porId = useMemo(() => new Map((r?.productos ?? []).map((p) => [p.id_producto, p])), [r]);
  const soloViejos = useMemo(() => new Map((r?.solo_viejos ?? []).map((p) => [p.id_producto, p])), [r]);
  const superDe = (id: string) => {
    if (viejo) return viejo.cadena;
    if (!cifra) return null;
    if (dos) return (dos.partes.find((p) => p.ids.includes(id)) ?? dos.partes[0]).cadena;
    return opcion?.cadena.cadena ?? null;
  };
  const precioDe = (id: string) => {
    const s = superDe(id);
    if (viejo) return viejo.precios[id];
    return s ? porId.get(id)?.precios?.[s] : undefined;
  };
  const promoDe = (id: string) => {
    if (!zona || !alDia || !r?.zona || promos?.clave !== clavePromos) return undefined;
    const referencia = r.zona.mas_barato[id]?.precio;
    if (referencia === undefined) return undefined;
    // "Llevando dos" no es un precio que se pague llevando uno: va en la ficha.
    return promosQueConvienen(promos.promos[id], referencia).filter((p) => !p.requiere_compra_multiple).sort((a, b) => a.precio_promo - b.precio_promo)[0];
  };

  return {
    cargando: lista.length > 0 && (!zonaLista || estado?.clave !== clave),
    error: Boolean(estado?.error && estado.clave === clave),
    reintentar: () => {
      setEstado((e) => (e ? { ...e, clave: "" } : e));
      setIntento((n) => n + 1);
    },
    r,
    alDia,
    vista,
    sinZona,
    nadaEnZona: Boolean(vista?.nadaEnZona),
    cifra,
    conTarjeta,
    eleccion,
    elegir,
    opcion,
    dos,
    dosPosible,
    viejos,
    viejo,
    nombre: dos ? dos.partes.map((p) => p.cadena).join(" y ") : (opcion?.cadena.cadena ?? ""),
    total: dos ? dos.total : conTarjeta ? conTarjeta.mejor.final : (opcion?.cadena.total ?? null),
    superDe,
    precioDe,
    categoriaDe: (item) => porId.get(item.id_producto)?.categoria ?? soloViejos.get(item.id_producto)?.categoria ?? item.categoria ?? null,
    envaseDe: (id) => porId.get(id)?.cantidad_normalizada ?? soloViejos.get(id)?.cantidad_normalizada ?? null,
    promoDe,
  };
}

/** Cuanto menos sale `base` que la siguiente con los mismos productos. */
export function contraLaSiguiente(plan: Plan): { cadena: string; diferencia: number } | null {
  if (!plan.cifra || !plan.opcion) return null;
  const datos = plan.r ? { productos: plan.r.productos, noEnZona: plan.vista?.noEnZona ?? [] } : undefined;
  const siguiente = conLosMismos(plan.opcion, plan.cifra.orden, datos).find((o) => o.total >= plan.opcion!.cadena.total);
  return siguiente ? { cadena: siguiente.cadena, diferencia: siguiente.total - plan.opcion.cadena.total } : null;
}
