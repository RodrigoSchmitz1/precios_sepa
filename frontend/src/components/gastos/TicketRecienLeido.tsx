import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { useNumeroQueCuenta } from "../../contexto/useNumeroQueCuenta";
import type { Gasto } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { ahorroDelTicket } from "../../utils/ahorroDelMes";
import { compartirAhorroDelMes } from "../../utils/ahorroImagen";
import { ahorroDeUnMes, AHORRO_MINIMO_PARA_COMPARTIR } from "../../utils/tuMes";
import { descartarTicket, ticketDescartado } from "../../utils/ofertasDescartadas";
import { mesDe } from "../../utils/resumenGastos";
import { esCadenaDelTicket } from "../../utils/comparacionTicket";
import { nombreCadena } from "../../utils/nombres";
import { fechaLocal, leerDias } from "../../utils/comidasGuardadas";
import { idsComprados, loQueCompraste } from "../../utils/loQueCompraste";
import { useNutricionDeProductos } from "../../utils/nutricionDeProductos";
import { vibrar } from "../../utils/app/vibrar";
import FotoProducto from "../FotoProducto";

/*
  "Ticket leido" (openspec gastos-y-tarjeta-con-otra-cara): al guardar un ticket
  con foto, las lineas aparecen una a una con una marca en las que se vincularon
  con SEPA, y queda el resumen. Se saltea con un toque; con "Reducir movimiento"
  se muestra directo el resumen.

  El resumen dice cuanto ahorraste con el ticket y donde salia menos (openspec
  ahorro-por-ticket). El unico festejo es corto: el ahorro cuenta hacia arriba y brilla una vez.
*/
const LINEAS_ANIMADAS = 40;
const PASO_MS = 90;

function Parte({ rotulo, monto }: { rotulo: string; monto: number }) {
  if (monto <= 0) return null;
  return (
    <div className="flex justify-between gap-3">
      <dt className="min-w-0 text-panel-suave">{rotulo}</dt>
      <dd className="shrink-0 font-bold numero">{formatearPesos(monto)}</dd>
    </div>
  );
}

function DondeSaliaMenos({ gasto }: { gasto: Gasto }) {
  const { barata, pagado, productos, productos_del_ticket } = gasto.comparacion!;
  const menos = Math.round(pagado - barata.total);
  return (
    <>
      <p className="mt-3 text-base font-bold">
        {esCadenaDelTicket(gasto, barata.cadena)
          ? "Compraste en la más barata de tu zona para estos productos."
          : menos >= 1
            ? `En ${nombreCadena(barata.cadena)} este ticket te salía ${formatearPesos(menos)} menos`
            : "En tu zona no había un súper más barato para estos productos."}
      </p>
      <p className="text-xs text-panel-suave">A precio de lista, sin promos</p>
      <details className="mt-1">
        <summary className="cursor-pointer list-none inline-flex items-center min-h-8 text-xs font-semibold text-panel-suave underline underline-offset-2">
          ¿Cómo se calcula?
        </summary>
        <p className="text-xs text-panel-suave leading-relaxed">
          Sale de {productos} de {productos_del_ticket} productos del ticket, antes de descuentos, contra los precios de lista de hoy en
          los súper de tu zona. Esos precios son por cadena para todo el país, no de una sucursal.
        </p>
      </details>
    </>
  );
}

export default function TicketRecienLeido({
  gasto,
  sinZona = false,
  comparando = false,
  gastos = [],
  onCerrar,
}: {
  gasto: Gasto;
  /** Sin zona elegida no hay con que comparar. */
  sinZona?: boolean;
  /** La cotizacion de la zona todavia no llego. */
  comparando?: boolean;
  /** Todos los gastos: el total del mes para compartir (openspec compartir-mi-ahorro). */
  gastos?: Gasto[];
  onCerrar: () => void;
}) {
  const reducido = useMovimientoReducido();
  const [terminado, setTerminado] = useState(false);
  const caja = useRef<HTMLElement>(null);
  const resumen = terminado || reducido;
  const lineas = gasto.lineas;
  const reconocidos = lineas.filter((l) => l.vinculo !== "ninguno").length;

  // Cuantos de este ticket quedaron listos para anotar en Fitness (openspec del-ticket-al-plato).
  const hoy = fechaLocal();
  const productos = useNutricionDeProductos(idsComprados([gasto], hoy));
  const listos = loQueCompraste({ gastos: [gasto], productos, dias: leerDias(), yaNoTengo: {}, hoy }).filter((p) => p.tabla).length;

  const ahorro = ahorroDelTicket(gasto);
  // El unico momento de festejo de la app (guia del rediseño): al mostrarse el resumen, el ahorro sube
  // contando y brilla una vez, en menos de un segundo y medio.
  const ahorroQueCuenta = useNumeroQueCuenta(resumen ? ahorro.total : 0, 900);
  const { comparacion } = gasto;
  const [oferta, setOferta] = useState(() => !ticketDescartado(gasto.id));
  const [aviso, setAviso] = useState("");
  const mes = mesDe(gasto.fecha);
  const totalDelMes = ahorroDeUnMes(gastos.some((g) => g.id === gasto.id) ? gastos : [...gastos, gasto], mes);
  const puedeCompartir = oferta && ahorro.total >= AHORRO_MINIMO_PARA_COMPARTIR;
  async function compartir() {
    const r = await compartirAhorroDelMes(totalDelMes, mes);
    setAviso(r === "descargada" ? "Imagen descargada" : r === "fallo" ? "No se pudo armar la imagen en este navegador" : "");
  }

  // Un golpecito de exito cuando aparece el ahorro (solo en la app de Android).
  const hayAhorro = resumen && ahorro.total > 0;
  useEffect(() => {
    if (hayAhorro) void vibrar("exito");
  }, [hayAhorro]);
  useEffect(() => {
    caja.current?.scrollIntoView?.({ block: "nearest" });
  }, []);
  useEffect(() => {
    if (resumen) return;
    const reloj = setTimeout(() => setTerminado(true), Math.min(lineas.length, LINEAS_ANIMADAS) * PASO_MS + 1200);
    return () => clearTimeout(reloj);
  }, [resumen, lineas.length]);

  return (
    <section ref={caja} aria-label="Ticket leído" className="panel-oscuro rounded-3xl p-5 mb-4 shadow-flotante">
      <h2 className="text-base font-bold">{resumen ? "Ticket guardado" : "Ticket leído"}</h2>
      {resumen ? (
        <>
          <p className="mt-1 text-2xl font-extrabold numero break-words">
            {gasto.cadena} · {formatearPesos(gasto.total)}
          </p>
          <p className="mt-1 text-sm font-semibold text-sobre-oscuro-barato">
            {reconocidos} de {lineas.length} productos reconocidos
          </p>
          {ahorro.total > 0 && (
            <div className="mt-4">
              <p className="text-base font-bold">
                Ahorraste <span className="brillo-de-ahorro block text-3xl font-extrabold text-sobre-oscuro-barato numero">{formatearPesos(Math.round(ahorroQueCuenta))}</span>
              </p>
              <dl className="mt-1 grid gap-1 text-sm">
                {comparacion && (
                  <Parte rotulo={`Frente a ${nombreCadena(comparacion.cara.cadena)}, la más cara de tu zona`} monto={ahorro.zona} />
                )}
                <Parte rotulo="Promos de góndola" monto={ahorro.gondola} />
                <Parte rotulo="Tu banco o billetera" monto={ahorro.banco} />
              </dl>
            </div>
          )}
          {puedeCompartir && (
            <div className="mt-3">
              <p className="text-sm">Este mes ya ahorraste {formatearPesos(totalDelMes)}. ¿Se lo contás a alguien?</p>
              <div className="flex gap-4">
                <button type="button" onClick={compartir} className="min-h-11 text-sm font-bold underline underline-offset-2">
                  Compartir mi ahorro
                </button>
                <button
                  type="button"
                  onClick={() => {
                    descartarTicket(gasto.id);
                    setOferta(false);
                  }}
                  className="min-h-11 text-sm text-panel-suave"
                >
                  Ahora no
                </button>
              </div>
              <p role="status" className="text-sm text-panel-suave">{aviso}</p>
            </div>
          )}
          {comparacion ? (
            <DondeSaliaMenos gasto={gasto} />
          ) : sinZona ? (
            <p className="mt-3 text-sm">Elegí tu zona arriba y te decimos cuánto ahorraste frente a sus súper.</p>
          ) : (
            comparando && (
              <p role="status" className="mt-3 text-sm text-panel-suave">
                Comparando con los súper de tu zona…
              </p>
            )
          )}
          <div className="mt-4">
            <p className="text-sm">
              {listos > 0 ? "Con esta foto también quedaron tus gastos y tus comidas." : "Con esta foto quedó cargado tu gasto."}
            </p>
            {listos > 0 && (
              <>
                <p role="status" className="text-sm">
                  {listos === 1 ? "1 producto quedó listo" : `${listos} productos quedaron listos`} para anotar en Fitness.
                </p>
                <Link to="/fitness?anotar=super" className="inline-flex items-center min-h-11 text-sm font-bold underline underline-offset-2">
                  Ver lo que compraste
                </Link>
              </>
            )}
          </div>
          <button type="button" onClick={onCerrar} className="mt-3 rounded-2xl bg-white/15 border border-white/20 font-bold min-h-11 px-5">
            Listo
          </button>
        </>
      ) : (
        <div onClick={() => setTerminado(true)}>
          <span className="relative block max-h-80 overflow-hidden mt-2">
            {lineas.map((l, i) => (
              <span
                key={i}
                data-linea
                className="aparece flex items-center gap-2.5 py-1"
                style={{ animationDelay: `${Math.min(i, LINEAS_ANIMADAS) * PASO_MS}ms` }}
                onAnimationStart={(e) => {
                  // La lista sigue a la linea que aparece, sin mover la pagina.
                  const linea = e.currentTarget;
                  const lista = linea.parentElement!;
                  lista.scrollTop = linea.offsetTop + linea.offsetHeight - lista.clientHeight;
                }}
              >
                {l.vinculo !== "ninguno" ? <FotoProducto idProducto={l.id_producto} tam={28} /> : <span aria-hidden="true" className="w-7 shrink-0" />}
                <span className="flex-1 min-w-0 truncate text-sm">{l.nombre ?? l.descripcion}</span>
                {l.vinculo !== "ninguno" && (
                  <span data-vinculado className="shrink-0 text-sobre-oscuro-barato font-bold">
                    ✓<span className="sr-only"> reconocido</span>
                  </span>
                )}
              </span>
            ))}
          </span>
          <button type="button" className="mt-2 text-xs font-semibold text-panel-suave underline underline-offset-2 min-h-8">
            Saltear
          </button>
        </div>
      )}
    </section>
  );
}
