import { useContext, useState } from "react";
import { useZona } from "../contexto/zona";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { useTopeRestante } from "../contexto/useTopeRestante";
import { esPeriodo, sumarDias, textoPeriodo } from "../utils/topes";
import type { PromoBancaria } from "../types";
import { formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import { nombreCadena } from "../utils/nombres";
import {
  condicionesDePromo,
  conCadenasDePantalla,
  diaDeLaSemana,
  fechaCorta,
  nombreDia,
  promosDelDia,
  proximoDiaConPromos,
  textoTopeRestante,
  type Tarjetas,
} from "../utils/promosBancarias";
import { useTarjetas } from "../utils/tarjetas";
import { ContextoLista } from "../contexto/lista";
import { claveDeCotizacion, useCotizacionLista } from "../contexto/useCotizacionLista";
import { cifraDeVista, conTusTarjetas, vistaDeLista } from "../utils/listaEnZona";
import { cadenasVisibles } from "../utils/zona";
import MisTarjetas from "./MisTarjetas";

/*
  "Con que pagar esta semana" en la portada (openspec diseno-v2; antes
  "Promos bancarias de hoy"): chips por dia, tu mejor opcion de ese dia (super,
  tarjeta y total de tu lista) y las promos de las cadenas de tu zona. Las que
  no podes usar por segmento van atenuadas. Cada una dice de que pagina sale y
  cuando se reviso. Va debajo de las promos del dia.
*/

function nombreFuente(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.split(".")[0] === "diaonline" ? "Día" : host.split(".")[0].replace(/^./, (c) => c.toUpperCase());
  } catch {
    return "la cadena";
  }
}

function TarjetaPromoBancaria({
  promo,
  cadenasZona,
  tarjetas,
  queda,
}: {
  promo: PromoBancaria;
  cadenasZona: string[] | null;
  tarjetas: Tarjetas;
  /** Lo que queda del tope del periodo, si la entidad es tuya (tope-restante-y-reintegro-esperado). */
  queda: number | null;
}) {
  const cadenas = cadenasZona ? promo.cadenas.filter((c) => cadenasZona.includes(c)) : promo.cadenas;
  // Una promo de un segmento que no marcaste: se ve, pero atenuada.
  // Sin opacity: baja el contraste de todo el texto y no llega a AA. Se apaga
  // con fondo gris, borde punteado y sin color, con texto que se sigue leyendo.
  const otroSegmento = !!promo.segmento && !tarjetas.segmentos.includes(promo.segmento);
  const textoSuave = otroSegmento ? "text-tinta-media" : "text-tinta-suave";
  return (
    <li data-atenuada={otroSegmento || undefined} className={`rounded-2xl border p-3 flex flex-col gap-1 min-w-0 ${otroSegmento ? "border-dashed border-linea-fuerte bg-papel-hundido" : "border-linea bg-papel"}`}>
      <p className="text-xs font-bold text-tinta-media truncate">{cadenas.map(nombreCadena).join(", ")}</p>
      <p className="flex items-baseline gap-2">
        <span className={`text-2xl font-extrabold numero ${otroSegmento ? "text-tinta-media" : "text-ahorro"}`}>{promo.porcentaje}%</span>
        <span className={`text-sm font-bold min-w-0 truncate ${otroSegmento ? "text-tinta-media" : "text-tinta"}`}>{promo.entidad}</span>
      </p>
      <p className="text-xs text-tinta-media">{condicionesDePromo(promo, formatearPesos)}</p>
      {queda !== null && promo.tope && esPeriodo(promo.tope_periodo) && (
        <p className={`text-xs font-semibold ${queda > 0 && !otroSegmento ? "text-ahorro" : "text-tinta-media"}`}>
          {queda > 0
            ? `Te quedan ${formatearPesos(queda)} de ${formatearPesos(promo.tope)} ${textoPeriodo(promo.tope_periodo)}`
            : `Ya usaste el tope de ${textoPeriodo(promo.tope_periodo)}`}
          <span className={`block font-normal ${textoSuave}`}>según los gastos que anotaste en Changuito</span>
        </p>
      )}
      {promo.nota && <p className={`text-xs ${textoSuave}`}>{promo.nota}</p>}
      <p className={`text-[11px] mt-auto pt-1 ${textoSuave}`}>
        Fuente:{" "}
        <a href={promo.fuente} target="_blank" rel="noreferrer" className="py-[5px] underline underline-offset-2">
          página de {nombreFuente(promo.fuente)}
        </a>{" "}
        · revisada el {fechaCorta(promo.revisada)}
      </p>
    </li>
  );
}

const DIAS_CORTOS: Record<string, string> = {
  domingo: "Dom", lunes: "Lun", martes: "Mar", miercoles: "Mié", jueves: "Jue", viernes: "Vie", sabado: "Sáb",
};

/** `cadena`: solo las de ese super, dentro de una hoja que ya lo nombra. */
export default function PromosBancariasHoy({ cadena }: { cadena?: string } = {}) {
  const estado = usePromosBancarias();
  const { zona, lista: zonaLista } = useZona();
  const tarjetas = useTarjetas();
  // Sin lista (o fuera del proveedor de la lista) no hay mejor opcion: solo las promos.
  const lista = useContext(ContextoLista)?.lista ?? [];
  const [desplazamiento, setDesplazamiento] = useState(0);
  const [verTodas, setVerTodas] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  // El tope que queda el dia elegido, con tus gastos anotados.
  const topeRestante = useTopeRestante(sumarDias(hoyEnArgentina(), desplazamiento));
  // La misma cotizacion que la tarjeta de tu compra: un solo pedido (diseno-v2).
  const clave = zona && zonaLista ? claveDeCotizacion(lista, zona.cadenas) : "";
  const cotizacion = useCotizacionLista(clave);
  if (!zonaLista || !estado || estado === "error" || estado.promos.length === 0) return null;

  const hoy = hoyEnArgentina();
  const dia = diaDeLaSemana(hoy, desplazamiento);
  const cadenasZona = cadena ? [nombreCadena(cadena)] : zona ? zona.cadenas : null;
  const promos = cadena ? conCadenasDePantalla(estado.promos) : estado.promos;
  // La API manda las vigentes hoy: para otro dia, se sacan las que ya vencieron.
  const fecha = sumarDias(hoy, desplazamiento);
  const vigentes = promos.filter((p) => fecha <= p.vigente_hasta);
  const conTarjetas = tarjetas.entidades.length > 0;
  const promosDelDiaElegido = promosDelDia(vigentes, dia, cadenasZona, tarjetas, !verTodas);
  const proximo = promosDelDiaElegido.length === 0 ? proximoDiaConPromos(promos, hoy, cadenasZona, verTodas ? null : tarjetas) : null;
  // Tu mejor opcion de ese dia: tu lista en la cadena y con la tarjeta que mas conviene.
  const vista = cotizacion && zona ? vistaDeLista(cotizacion, cadenasVisibles(zona)) : null;
  const cifra = cotizacion && vista?.alcance === "zona" ? cifraDeVista(cotizacion, vista) : null;
  const mejor =
    !cadena && conTarjetas && cifra
      ? (conTusTarjetas(cifra, conCadenasDePantalla(promosDelDia(vigentes, dia, cadenasZona, null)), tarjetas, topeRestante)?.con ?? null)
      : null;
  const etiquetaDia = desplazamiento === 0 ? "hoy" : desplazamiento === 1 ? "mañana" : `el ${nombreDia(dia)}`;

  return (
    <section aria-label="Con qué pagar esta semana" className={cadena ? "mt-2" : "mt-10"}>
      {!cadena && <h2 className="font-display text-2xl text-tinta mb-3">Con qué pagar esta semana</h2>}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-3" role="group" aria-label="Día">
        {Array.from({ length: 7 }, (_, i) => {
          const d = diaDeLaSemana(hoy, i);
          return (
            <button
              key={i}
              type="button"
              aria-pressed={desplazamiento === i}
              onClick={() => setDesplazamiento(i)}
              className={`shrink-0 rounded-full min-h-10 px-4 text-sm font-semibold border ${
                desplazamiento === i ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta-media border-linea"
              }`}
            >
              {i === 0 ? `${DIAS_CORTOS[d]} · hoy` : i === 1 ? "Mañana" : DIAS_CORTOS[d]}
            </button>
          );
        })}
      </div>
      {mejor?.conTarjeta && mejor.mejor.promo && mejor.mejor.pago && (
        <div className="rounded-2xl bg-ahorro-tenue p-4 mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ahorro">Tu mejor opción {etiquetaDia}</p>
          <p className="text-base text-tinta mt-1">
            Tu compra en <strong>{mejor.mejor.cadena.cadena}</strong> con <strong>{mejor.mejor.promo.entidad}</strong>:{" "}
            <strong className="text-ahorro numero">{formatearPesos(mejor.mejor.pago.pagaEnCaja)}</strong>
            {mejor.mejor.pago.teDevuelven > 0 && <> y te devuelven <strong className="numero">{formatearPesos(mejor.mejor.pago.teDevuelven)}</strong></>}
            {(() => {
              const queda = textoTopeRestante(mejor.mejor.promo, mejor.mejor.pago, formatearPesos);
              return queda ? ` (${queda})` : null;
            })()}
          </p>
          <p className="text-sm text-tinta-media">
            Ahorrás {formatearPesos(mejor.mejor.pago.ahorro)} contra pagar sin promo en {mejor.mejor.cadena.cadena}.
          </p>
        </div>
      )}
      <p className="text-sm text-tinta-media mb-3">
        {cadena ? "" : zona ? `Promos de ${etiquetaDia} en los súper cerca de tu zona.` : "Elegí tu zona arriba para ver las de los súper que tenés cerca."}{" "}
        {conTarjetas ? (
          <button type="button" onClick={() => setVerTodas((v) => !v)} className="py-1 font-semibold text-marca underline underline-offset-2">
            {verTodas ? "Ver solo las de mis tarjetas" : "Ver todas"}
          </button>
        ) : null}{" "}
        <button type="button" onClick={() => setEligiendo((v) => !v)} className="py-1 font-semibold text-marca underline underline-offset-2">
          {conTarjetas ? "Cambiar mis tarjetas" : "Marcá tus tarjetas"}
        </button>
      </p>
      {eligiendo && (
        <div className="mb-4">
          <MisTarjetas promos={estado.promos} onListo={() => setEligiendo(false)} />
        </div>
      )}
      {promosDelDiaElegido.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {promosDelDiaElegido.map((p) => (
            <TarjetaPromoBancaria key={p.id} promo={p} cadenasZona={cadenasZona} tarjetas={tarjetas} queda={tarjetas.entidades.includes(p.entidad) ? topeRestante(p) : null} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-tinta-media">
          {conTarjetas && !verTodas ? "Con tus tarjetas no hay promos ese día" : "No hay promos cargadas ese día"}
          {proximo ? `: la próxima es el ${nombreDia(proximo.dia)}.` : "."}
        </p>
      )}
      <p className="text-xs text-tinta-suave mt-3">
        Las promos cambian seguido: confirmá en la app de tu banco o billetera antes de pagar.
      </p>
    </section>
  );
}
