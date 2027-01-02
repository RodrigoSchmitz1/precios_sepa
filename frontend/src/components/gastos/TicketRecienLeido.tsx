import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Check, ChevronRight, Coins, Info, Salad, Wallet } from "lucide-react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { useNumeroQueCuenta } from "../../contexto/useNumeroQueCuenta";
import type { Gasto } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { ahorroDelTicket } from "../../utils/ahorroDelMes";
import { esCadenaDelTicket } from "../../utils/comparacionTicket";
import { nombreCadena } from "../../utils/nombres";
import { fechaLocal, leerDias } from "../../utils/comidasGuardadas";
import { idsComprados, loQueCompraste } from "../../utils/loQueCompraste";
import { useNutricionDeProductos } from "../../utils/nutricionDeProductos";
import { vibrar } from "../../utils/app/vibrar";
import { abrirSelectorDeZona } from "../../utils/eventoZona";
import {
  ESPERA_COMPARACION_MS,
  LINEAS_ANIMADAS,
  duracionDeLectura,
  filasDelGrafico,
  pasoDeLectura,
} from "../../utils/resultadoTicket";
import FotoProducto from "../FotoProducto";
import Icono from "../Icono";

/*
  El resultado del ticket a pantalla completa (openspec resultado-del-ticket):
  la lectura animada (2 s como maximo, se saltea con un toque), la espera corta
  de la comparacion y el resultado: ahorro, puntos, gastos y comidas. El unico
  festejo es el del ahorro: sube contando y brilla una vez.

  Con el estilo nuevo (openspec ticket-con-estilo-nuevo) hay dos zonas y un solo
  papel: arriba la cifra y las barras, abajo el papel, que durante la lectura
  esta arriba y despues baja a su lugar.
*/

export type PuntosDelTicket = { texto: string; suma: boolean };

const FONDO_DE_BARRA = { cara: "bg-barra-cara text-white", ticket: "bg-white text-sobre-lima", barata: "bg-lima text-sobre-lima" };

/** Lo que tarda el papel en bajar a su lugar al pasar de etapa. */
const BAJADA_MS = 560;

const FILA = "w-full min-h-[62px] flex items-center gap-3.5 py-2 text-left font-bold leading-tight border-b border-dashed border-[#cfccdc]";

function Barras({ gasto }: { gasto: Gasto }) {
  return (
    <>
      <ul className="grid gap-1.5 mt-4 mb-2">
        {filasDelGrafico(gasto).map((f, i) => (
          <li key={f.tono} data-barra={f.tono} className="relative h-[42px] [@media(max-height:760px)]:h-9" style={{ width: `${f.largo * 100}%`, minWidth: "fit-content" }}>
            <span
              aria-hidden="true"
              className={`barra-crece absolute inset-0 rounded-md ${FONDO_DE_BARRA[f.tono]}`}
              style={{ animationDelay: `${460 + i * 70}ms` }}
            />
            <span className={`relative h-full flex items-center justify-between gap-2 px-3 text-[15px] font-bold whitespace-nowrap ${f.tono === "cara" ? "text-white" : "text-sobre-lima"}`}>
              <span>
                {f.cadena}
                {f.tono === "ticket" ? ", tu ticket" : ""}
              </span>
              <span className="cifra text-[27px]">{formatearPesos(Math.round(f.total))}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-panel-suave">A precio de lista, sin promos</p>
    </>
  );
}

function ComoSeCalcula({ gasto }: { gasto: Gasto }) {
  const ahorro = ahorroDelTicket(gasto);
  const { comparacion } = gasto;
  const partes = [
    { rotulo: comparacion ? `Frente a ${nombreCadena(comparacion.cara.cadena)}, la más cara de tu zona` : "", monto: ahorro.zona },
    { rotulo: "Promos de góndola", monto: ahorro.gondola },
    { rotulo: "Tu banco o billetera", monto: ahorro.banco },
  ].filter((p) => p.monto > 0);
  if (!comparacion && partes.length === 0) return null;
  return (
    <details>
      <summary className="cursor-pointer list-none inline-flex items-center min-h-11 text-sm font-bold underline underline-offset-[3px]">
        ¿Cómo se calcula?
      </summary>
      {partes.length > 0 && (
        <dl className="grid gap-2 text-[15px] mb-3">
          {partes.map((p) => (
            <div key={p.rotulo} className="flex justify-between gap-4">
              <dt className="min-w-0 text-panel-suave">{p.rotulo}</dt>
              <dd className="shrink-0 font-bold numero">{formatearPesos(p.monto)}</dd>
            </div>
          ))}
        </dl>
      )}
      {comparacion && (
        <p className="text-sm text-panel-suave leading-relaxed">
          La diferencia sale de {comparacion.productos} de {comparacion.productos_del_ticket} productos del ticket, antes de descuentos,
          contra los precios de lista de hoy en los súper de tu zona. Esos precios son por cadena para todo el país, no de una sucursal.
        </p>
      )}
    </details>
  );
}

function fraseDeLaMasBarata(gasto: Gasto): string {
  const { barata, pagado } = gasto.comparacion!;
  const menos = Math.round(pagado - barata.total);
  if (esCadenaDelTicket(gasto, barata.cadena)) return "Compraste en la más barata de tu zona para estos productos.";
  return menos >= 1
    ? `En ${nombreCadena(barata.cadena)} este ticket te salía ${formatearPesos(menos)} menos`
    : "En tu zona no había un súper más barato para estos productos.";
}

/** La cifra grande entra en un renglon: una larga se achica segun sus caracteres. */
function tamanoDeCifra(texto: string, base: string) {
  return { fontSize: `min(${base}, calc((min(100vw, 420px) - 3rem) / ${(texto.length * 0.42).toFixed(2)}))` };
}

export default function TicketRecienLeido({
  gasto,
  sinZona = false,
  comparando = false,
  puntos = null,
  onPuntosVistos,
  onVerGasto,
  onCerrar,
}: {
  gasto: Gasto;
  /** Sin zona elegida no hay con que comparar. */
  sinZona?: boolean;
  /** La cotizacion de la zona todavia no llego. */
  comparando?: boolean;
  /** Lo que los puntos dijeron de ESTE ticket (openspec puntos-changuito); null con los puntos apagados. */
  puntos?: PuntosDelTicket | null;
  onPuntosVistos?: () => void;
  /** Cierra y lleva al movimiento de este ticket. */
  onVerGasto?: () => void;
  onCerrar: () => void;
}) {
  const reducido = useMovimientoReducido();
  const [terminado, setTerminado] = useState(false);
  const [esperaVencida, setEsperaVencida] = useState(false);
  const [mostrado, setMostrado] = useState(false);
  const lineas = gasto.lineas;
  const { comparacion } = gasto;

  const leyendo = !mostrado && !terminado && !reducido;
  const esperando = !mostrado && !leyendo && comparando && !sinZona && !comparacion && !esperaVencida;
  const etapa = leyendo ? "leyendo" : esperando ? "esperando" : "resultado";
  // Una vez en el resultado no se vuelve atras, aunque se vuelva a comparar.
  if (etapa === "resultado" && !mostrado) setMostrado(true);

  // El papel es el mismo en las tres etapas. Al cambiar de etapa baja desde donde
  // estaba hasta su lugar nuevo; la distancia se mide una vez, antes de pintar.
  const desplazable = useRef<HTMLDivElement>(null);
  const papel = useRef<HTMLDivElement>(null);
  const anterior = useRef<{ etapa: string; top: number } | null>(null);
  /** Donde se veia el papel al terminar la lectura, aunque todavia estuviera saliendo. */
  const salida = useRef<number | null>(null);
  const [fundiendo, setFundiendo] = useState(false);
  const terminarLectura = () => {
    if (papel.current && desplazable.current) {
      salida.current = papel.current.getBoundingClientRect().top - desplazable.current.getBoundingClientRect().top;
    }
    setFundiendo(true);
    setTerminado(true);
  };
  useLayoutEffect(() => {
    const hoja = papel.current;
    // En el resultado ya no hay mas etapas: no hace falta volver a medir.
    if (!hoja || (anterior.current?.etapa === "resultado" && etapa === "resultado")) return;
    const antes = anterior.current;
    const top = hoja.offsetTop;
    anterior.current = { etapa, top };
    if (reducido || !antes || antes.etapa === etapa) return;
    const desde = salida.current ?? antes.top;
    salida.current = null;
    if (desde === top) return;
    hoja.animate?.([{ transform: `translateY(${desde - top}px)` }, { transform: "none" }], {
      duration: BAJADA_MS,
      easing: "cubic-bezier(0.77, 0, 0.175, 1)",
    });
  });

  const terminar = useRef(terminarLectura);
  useEffect(() => {
    terminar.current = terminarLectura;
  });
  useEffect(() => {
    if (etapa !== "leyendo") return;
    const reloj = setTimeout(() => terminar.current(), duracionDeLectura(lineas.length));
    return () => clearTimeout(reloj);
  }, [etapa, lineas.length]);
  useEffect(() => {
    if (etapa !== "esperando") return;
    const reloj = setTimeout(() => setEsperaVencida(true), ESPERA_COMPARACION_MS);
    return () => clearTimeout(reloj);
  }, [etapa]);

  const ahorro = ahorroDelTicket(gasto);
  const cifra = useNumeroQueCuenta(etapa === "resultado" ? ahorro.total : 0, 900);

  // Un golpecito de exito, una sola vez, cuando aparece el ahorro (solo en la app de Android).
  const hayAhorro = etapa === "resultado" && ahorro.total > 0;
  const vibrado = useRef(false);
  useEffect(() => {
    if (!hayAhorro || vibrado.current) return;
    vibrado.current = true;
    void vibrar("exito");
  }, [hayAhorro]);

  const vePuntos = etapa === "resultado" && puntos !== null;
  useEffect(() => {
    if (vePuntos) onPuntosVistos?.();
  }, [vePuntos, onPuntosVistos]);

  // Cuantos de este ticket quedaron listos para anotar en Fitness (openspec del-ticket-al-plato).
  const hoy = fechaLocal();
  const productos = useNutricionDeProductos(idsComprados([gasto], hoy));
  const listos = loQueCompraste({ gastos: [gasto], productos, dias: leerDias(), yaNoTengo: {}, hoy }).filter((p) => p.tabla).length;
  const reconocidos = lineas.filter((l) => l.vinculo !== "ninguno").length;

  // Capa modal: el fondo queda quieto e inalcanzable, Escape cierra y el foco vuelve a donde estaba.
  const capa = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const app = document.getElementById("root");
    const desplazamiento = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    app?.setAttribute("inert", "");
    const tecla = (e: KeyboardEvent) => {
      // Con otro cuadro arriba (el selector de zona), Escape es de ese cuadro. Los que
      // quedaron tapados en la pagina (la pregunta de subir los gastos) no cuentan.
      const otro = [...document.querySelectorAll('[role="dialog"]')].some((d) => d !== capa.current && !d.closest("[inert]"));
      if (e.key === "Escape" && !otro) cerrar.current();
    };
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      document.documentElement.style.overflow = desplazamiento;
      app?.removeAttribute("inert");
      const destino = antes?.isConnected && antes !== document.body ? antes : document.querySelector<HTMLElement>("#cargar-gasto button");
      destino?.focus({ preventScroll: true });
    };
  }, []);
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
  }, [etapa]);

  // Memorizados: el contador de la cifra redibuja en cada cuadro y no tiene que rehacerlos.
  const enLectura = etapa === "leyendo";
  const renglones = useMemo(
    () => (
      <ul>
        {/* Al fundirse quedan solo los que entran en la pantalla. */}
        {(enLectura ? lineas : lineas.slice(0, LINEAS_ANIMADAS)).map((l, i) => (
          <li
            key={i}
            // La copia que se funde es solo adorno: ya no cuenta como renglon.
            data-linea={enLectura ? "" : undefined}
            className="aparece flex items-center gap-2.5 h-[42px] border-b border-dashed border-[#d8d6e2]"
            style={{ animationDelay: `${Math.min(i, LINEAS_ANIMADAS) * pasoDeLectura(lineas.length)}ms` }}
          >
            {l.vinculo !== "ninguno" ? <FotoProducto idProducto={l.id_producto} categoria={l.categoria} tam={32} /> : <span aria-hidden="true" className="w-8 shrink-0" />}
            <span className="flex-1 min-w-0 truncate text-sm font-semibold">{l.nombre ?? l.descripcion}</span>
            <span className="shrink-0 cifra text-[21px]">{formatearPesos(l.importe)}</span>
            <span className="w-[18px] shrink-0 text-boleta-si">
              {l.vinculo !== "ninguno" && (
                <span data-vinculado>
                  <Icono de={Check} tam={18} />
                  <span className="sr-only">reconocido</span>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    ),
    [lineas, enLectura],
  );

  return createPortal(
    <div
      ref={capa}
      role="dialog"
      aria-modal="true"
      aria-label="Ticket leído"
      className="resultado-del-ticket bg-panel text-white fixed inset-0 z-[1300] flex justify-center"
    >
      <div className="w-full max-w-[420px] min-h-0 flex flex-col">
        <div
          ref={desplazable}
          onClick={leyendo ? terminarLectura : undefined}
          className={`relative flex-1 min-h-0 flex flex-col overflow-x-hidden overscroll-contain ${leyendo ? "overflow-y-hidden cursor-pointer" : "overflow-y-auto"}`}
        >
          {etapa === "leyendo" ? (
            <div className="shrink-0 flex items-center justify-between gap-3 px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-5">
              <h2 ref={titulo} tabIndex={-1} className="text-[21px] font-extrabold tracking-tight outline-none">
                Leyendo tu ticket
              </h2>
              <button type="button" className="min-h-11 pl-4 text-sm font-bold underline underline-offset-[3px]">
                Saltear
              </button>
            </div>
          ) : (
            <div className="entra-parte shrink-0 px-6 pt-[calc(1.875rem+env(safe-area-inset-top))] pb-6 [animation-delay:150ms] [@media(max-height:760px)]:pt-[calc(1.25rem+env(safe-area-inset-top))] [@media(max-height:760px)]:pb-4">
              {etapa === "esperando" ? (
                <>
                  <h2 ref={titulo} tabIndex={-1} className="text-[21px] font-extrabold tracking-tight outline-none">
                    Tu ahorro
                  </h2>
                  <div aria-hidden="true" className="h-[106px] w-64 my-2 rounded-2xl bg-white/15 motion-safe:animate-pulse" />
                  <p role="status" className="text-sm text-panel-suave">
                    Comparando con los súper de tu zona…
                  </p>
                </>
              ) : (
                <>
                  {ahorro.total > 0 ? (
                    <>
                      <h2 ref={titulo} tabIndex={-1} className="text-[21px] font-extrabold tracking-tight outline-none">
                        Ahorraste
                      </h2>
                      <p data-ahorro style={tamanoDeCifra(formatearPesos(ahorro.total), "min(7.75rem, 16dvh)")} className="brilla-una-vez cifra text-lima mt-2.5 mb-3">
                        {formatearPesos(Math.round(cifra))}
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 ref={titulo} tabIndex={-1} className="text-[21px] font-extrabold tracking-tight outline-none">
                        Ticket guardado
                      </h2>
                      <p style={tamanoDeCifra(formatearPesos(gasto.total), "min(6.5rem, 14dvh)")} className="cifra mt-2.5 mb-3">
                        {formatearPesos(gasto.total)}
                      </p>
                    </>
                  )}
                  {comparacion ? (
                    <>
                      <p className="text-lg leading-snug font-semibold text-balance">{fraseDeLaMasBarata(gasto)}</p>
                      <Barras gasto={gasto} />
                    </>
                  ) : sinZona ? (
                    <>
                      <p className="text-lg leading-snug font-semibold text-balance">Falta comparar con los súper de tu zona</p>
                      <button type="button" onClick={abrirSelectorDeZona} className="w-full min-h-12 mt-4 mb-1 rounded-2xl bg-lima text-sobre-lima font-extrabold">
                        Elegir mi zona
                      </button>
                    </>
                  ) : (
                    comparando && (
                      <p role="status" className="text-sm text-panel-suave">
                        Comparando con los súper de tu zona…
                      </p>
                    )
                  )}
                  <ComoSeCalcula gasto={gasto} />
                </>
              )}
            </div>
          )}

          <div ref={papel} className={`papel-de-ticket relative z-10 flex-[1_0_auto] px-6 pt-4 pb-4 text-sobre-lima ${leyendo ? "ticket-sale" : ""}`}>
            {(etapa === "leyendo" || (fundiendo && !reducido)) && (
              <div
                aria-hidden={etapa === "leyendo" ? undefined : true}
                onAnimationEnd={(e) => e.target === e.currentTarget && setFundiendo(false)}
                className={etapa === "leyendo" ? "" : "renglones-se-van absolute inset-x-6 top-4 bottom-0 overflow-hidden pointer-events-none"}
              >
                <p className="text-xl font-extrabold pb-2.5 border-b-2 border-dashed border-[#d8d6e2] break-words">{gasto.cadena}</p>
                {renglones}
              </div>
            )}
            {etapa !== "leyendo" && (
              <>
                {etapa === "resultado" && puntos && (
                  <div data-fila="puntos" className="entra-parte [animation-delay:300ms] flex items-center gap-3.5 min-h-[62px] py-2 font-bold leading-tight border-b border-dashed border-[#cfccdc]">
                    <Icono de={puntos.suma ? Coins : Info} />
                    <p role="status" className="min-w-0">{puntos.texto}</p>
                  </div>
                )}
                <h3 className="entra-parte [animation-delay:355ms] pt-3 text-sm font-bold text-boleta-suave">
                  {listos > 0 ? "Con esta foto también quedaron tus gastos y tus comidas" : "Con esta foto quedó cargado tu gasto"}
                </h3>
                <button type="button" data-fila="gasto" onClick={onVerGasto ?? onCerrar} className={`entra-parte [animation-delay:410ms] ${FILA}`}>
                  <Icono de={Wallet} />
                  <span className="flex-1 min-w-0">
                    Ver el gasto
                    <span className="block text-sm font-medium text-boleta-suave break-words">
                      {gasto.cadena}, {formatearPesos(gasto.total)} · {reconocidos} de {lineas.length} productos reconocidos
                    </span>
                  </span>
                  <Icono de={ChevronRight} className="text-boleta-suave" />
                </button>
                {listos > 0 && (
                  <Link data-fila="fitness" to="/fitness?anotar=super" className={`entra-parte [animation-delay:465ms] ${FILA}`}>
                    <Icono de={Salad} />
                    <span className="flex-1 min-w-0">
                      Anotar {listos} {listos === 1 ? "producto" : "productos"} en Fitness
                    </span>
                    <Icono de={ChevronRight} className="text-boleta-suave" />
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
        {etapa !== "leyendo" && (
          <div className="pie-de-ticket relative z-20 bg-white px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={onCerrar} className="w-full min-h-[54px] rounded-[18px] bg-campo text-white text-[17px] font-extrabold">
              Listo
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
