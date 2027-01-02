import { Fragment, useEffect, useState } from "react";
import { obtenerPromosDeLista } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { useAusentesDeLaZona } from "../../contexto/useCadenasAusentes";
import { useTopeRestante } from "../../contexto/useTopeRestante";
import type { PromosDeLista, TotalCadenaLista } from "../../types";
import { fechaCorta, fechaEnPalabras, formatearPesos } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { nombreCadena } from "../../utils/nombres";
import { TEXTO_TIENDA_ONLINE } from "../../utils/origenPrecio";
import { conCadenasDePantalla, diaDeLaSemana, opcionesDelDia, promosDelDia } from "../../utils/promosBancarias";
import { lineaPromosDeLista } from "../../utils/promosDeLista";
import { useTarjetas } from "../../utils/tarjetas";
import { listarConY } from "../../utils/texto";
import Hoja from "../Hoja";
import MayoristasDeTuLista from "../MayoristasDeTuLista";
import MisTarjetas from "../MisTarjetas";
import AvisoPreciosViejos from "../preciosViejos/AvisoPreciosViejos";
import { delDia } from "../../utils/cadenasDeOtroDia";
import OtrasOpcionesHoy from "../OtrasOpcionesHoy";
import { nombreCorto } from "./nombres";
import type { Plan } from "./usePlan";

/*
  "¿Donde la compras?" (openspec mi-compra-con-buscar): todos los super de la
  zona, la compra en dos y lo que antes iba plegado en la pagina.
*/
export default function DondeComprar({ plan, onCerrar }: { plan: Plan; onCerrar: () => void }) {
  const { lista } = useLista();
  const [enDos, setEnDos] = useState(Boolean(plan.dos));
  const tiendaOnline = useCadenasTiendaOnline();
  const ausentes = useAusentesDeLaZona();
  const porId = new Map(lista.map((i) => [i.id_producto, i]));
  const orden = plan.cifra?.orden ?? [];
  const conviene = orden[0];
  const dos = plan.dos ?? plan.dosPosible;

  const sin = (faltan: string[]) =>
    faltan.length > 2 ? `Sin ${faltan.length} productos` : `Sin ${listarConY(faltan.map((id) => nombreCorto(porId.get(id))))}`;

  return (
    <Hoja titulo="¿Dónde la comprás?" onCerrar={onCerrar}>
      <div className="compra">
        {dos && (
          <div className="solapas" role="group" aria-label="En cuántos súper">
            <button type="button" aria-pressed={!enDos} onClick={() => setEnDos(false)}>
              En un súper
            </button>
            <button type="button" aria-pressed={enDos} onClick={() => setEnDos(true)}>
              En dos
            </button>
          </div>
        )}
        {!enDos || !dos ? (
          <>
            {orden.map((o) => {
              const nombre = o.cadena.cadena;
              const elegida = !plan.dos && !plan.viejo && plan.opcion?.cadena.cadena === nombre;
              const mas = o !== conviene && o.faltan.length === 0 && conviene.faltan.length === 0 ? o.costo - conviene.costo : 0;
              return (
                <button
                  key={nombre}
                  type="button"
                  className="tira"
                  aria-pressed={elegida}
                  onClick={() => {
                    plan.elegir(o === conviene ? null : [nombre]);
                    onCerrar();
                  }}
                >
                  <span>
                    {nombre}
                    {o.faltan.length > 0 ? <small>{sin(o.faltan)}</small> : mas >= 1 && <small>{formatearPesos(mas)} más</small>}
                    {tiendaOnline.has(nombre) && <small>{TEXTO_TIENDA_ONLINE}</small>}
                  </span>
                  <span className="cifra">{formatearPesos(o.cadena.total)}</span>
                </button>
              );
            })}
            {/* Despues de los que estan al dia: el que falta, con su total viejo si hay. */}
            {ausentes.map((a) => {
              const nombre = nombreCadena(a.cadena);
              const viejo = plan.viejos.find((v) => v.cadena === nombre);
              if (!viejo) {
                return (
                  <div key={a.cadena} className="tira text-tinta-media">
                    <span>
                      {nombre}
                      <small>{a.con_precios ? "No tiene nada de tu lista" : `No publica sus precios desde el ${fechaCorta(a.ultimo_precio)}`}</small>
                    </span>
                  </div>
                );
              }
              // Lo que solo tiene este no esta en los totales de arriba: sin decirlo, parece mas caro.
              const demas = (plan.r?.solo_viejos ?? []).map((s) => s.id_producto).filter((id) => viejo.precios[id] !== undefined);
              return (
                <Fragment key={a.cadena}>
                  <AvisoPreciosViejos cadena={nombre} fecha={viejo.fecha_precio} className="mt-3 mb-2" />
                  <button
                    type="button"
                    className="tira"
                    aria-pressed={plan.viejo?.cadena === nombre}
                    onClick={() => {
                      plan.elegir([nombre]);
                      onCerrar();
                    }}
                  >
                    <span>
                      {nombre}
                      <small>precios {delDia(viejo.fecha_precio)}</small>
                      {viejo.faltan.length > 0 && <small>{sin(viejo.faltan)}</small>}
                      {demas.length > 0 && <small>Incluye {demas.length > 2 ? `${demas.length} productos` : listarConY(demas.map((id) => nombreCorto(porId.get(id))))}, que los demás no informan</small>}
                    </span>
                    <span className="cifra">{formatearPesos(viejo.total)}</span>
                  </button>
                </Fragment>
              );
            })}
          </>
        ) : (
          <>
            {dos.partes.map((parte) => (
              <div key={parte.cadena} className="bolsa">
                <div className="fila">
                  <span>{parte.cadena}</span>
                  <span className="cifra">{formatearPesos(parte.total)}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{parte.ids.map((id) => porId.get(id)?.nombre ?? id).join(" · ")}</p>
              </div>
            ))}
            {dos.ahorro >= 1 && (
              <div className="gano">
                <span className="cifra">{formatearPesos(dos.ahorro)}</span>
                <span>menos que comprar todo en {conviene.cadena.cadena}</span>
              </div>
            )}
            <button
              type="button"
              className="boton mb-3"
              onClick={() => {
                plan.elegir([dos.partes[0].cadena, dos.partes[1].cadena]);
                onCerrar();
              }}
            >
              Comprar en los dos
            </button>
          </>
        )}
      </div>
      <Extras plan={plan} />
    </Hoja>
  );
}

/** Tarjetas, promos cerca, compra online, mayoristas y el resto del pais. */
function Extras({ plan }: { plan: Plan }) {
  const { zona } = useZona();
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  const topeRestante = useTopeRestante();
  const [eligiendo, setEligiendo] = useState(false);
  const { r, vista, opcion, conTarjeta } = plan;
  const completas = vista?.completas ?? [];
  const vigentes = estadoPromos && estadoPromos !== "error" && zona ? estadoPromos.promos : [];
  const deLaZona = zona ? conCadenasDePantalla(vigentes.filter((p) => p.cadenas.some((c) => zona.cadenas.includes(c)))) : [];
  const deHoy = zona ? conCadenasDePantalla(promosDelDia(vigentes, diaDeLaSemana(hoyEnArgentina()), zona.cadenas, null)) : [];
  const mias = deHoy.filter((p) => tarjetas.entidades.includes(p.entidad));
  const otras = opcionesDelDia(completas, mias, tarjetas, topeRestante).filter((o) => o.cadena.cadena !== opcion?.cadena.cadena);
  const ganadora = plan.cifra?.barata;

  return (
    <div className="mt-4">
      {conTarjeta?.conTarjeta && conTarjeta.mejor.promo && (
        <p className="mb-3 text-sm text-tinta">
          Con {conTarjeta.mejor.promo.entidad} en {conTarjeta.mejor.cadena.cadena} hoy te sale {formatearPesos(conTarjeta.mejor.final)}.
        </p>
      )}
      {vigentes.length > 0 && (
        <div className="mb-4">
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-papel-hundido px-3 py-2 text-sm text-tinta">
            <span>{tarjetas.entidades.length > 0 ? "Calculado con tus tarjetas" : "Marcá tus tarjetas y te decimos con qué pagar"}</span>
            <button type="button" onClick={() => setEligiendo((v) => !v)} className="min-h-8 text-xs font-bold text-marca underline underline-offset-2">
              {tarjetas.entidades.length > 0 ? "Cambiar" : "Marcar"}
            </button>
          </p>
          {eligiendo && (
            <div className="mt-2">
              <MisTarjetas promos={vigentes} onListo={() => setEligiendo(false)} />
            </div>
          )}
        </div>
      )}
      <OtrasOpcionesHoy opciones={otras} promosDeLaZona={deLaZona} tarjetas={tarjetas} />
      {ganadora && <ConPromos plan={plan} ganadora={ganadora} />}
      {zona && r?.mayoristas && <MayoristasDeTuLista filas={r.mayoristas} />}
      {vista && vista.otras.length > 0 && (
        <details className="mb-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-tinta-media">Otras cadenas del país ({vista.otras.length})</summary>
          <p className="mb-1 text-xs text-tinta-suave">No tienen sucursal en tu zona, así que no entran en la comparación.</p>
          <Totales filas={vista.otras} de={r?.productos.length ?? 0} />
        </details>
      )}
      <p className="text-xs leading-relaxed text-tinta-suave">
        Precio de lista de cada cadena, la mediana entre sus sucursales del país{r?.fecha_datos && `, del ${fechaEnPalabras(r.fecha_datos)}`}. En tu
        sucursal puede variar.
      </p>
    </div>
  );
}

export function Totales({ filas, de }: { filas: TotalCadenaLista[]; de: number }) {
  return (
    <ul className="divide-y divide-linea">
      {filas.map((c) => (
        <li key={c.cadena} className="flex items-baseline justify-between gap-3 py-1.5 text-sm text-tinta-media">
          <span className="min-w-0 truncate">{c.cadena}</span>
          <span className="numero shrink-0">
            {formatearPesos(c.total)}
            {!c.completa && <span className="text-xs text-tinta-suave"> por {c.productos_con_precio} de {de}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** El total con las promos cerca, aparte del de siempre (total-con-promos-cerca). */
function ConPromos({ plan, ganadora }: { plan: Plan; ganadora: TotalCadenaLista }) {
  const { lista } = useLista();
  const { zona } = useZona();
  const noEnZona = plan.vista?.noEnZona ?? [];
  const clave =
    zona && plan.alDia
      ? JSON.stringify([lista.filter((i) => !noEnZona.includes(i.id_producto)).map((i) => [i.id_producto, i.cantidad]), zona.cadenas, zona.latitud, zona.longitud])
      : "";
  const [datos, setDatos] = useState<PromosDeLista | null>(null);
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    const [pares, cadenas, latitud, longitud] = JSON.parse(clave) as [[string, number][], string[], number, number];
    obtenerPromosDeLista(pares.map(([id_producto, cantidad]) => ({ id_producto, cantidad })), { cadenas, latitud, longitud })
      .then((d) => !cancelado && setDatos(d))
      // Es un agregado: si falla, queda el total de siempre.
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [clave]);
  const linea = lineaPromosDeLista(datos, { cadena: ganadora.cadena, total: ganadora.total });
  if (!linea) return null;
  return (
    <div className="mb-4 border-l-2 border-ahorro pl-3 text-sm">
      <p className={linea.cambia ? "font-semibold text-tinta" : "text-tinta"}>{linea.texto}</p>
      {linea.aviso && <p className="mt-0.5 text-xs text-tinta-suave">{linea.aviso}</p>}
    </div>
  );
}

