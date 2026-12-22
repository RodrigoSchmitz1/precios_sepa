import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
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

/*
  El resultado del ticket a pantalla completa (openspec resultado-del-ticket):
  la lectura animada (2 s como maximo, se saltea con un toque), la espera corta
  de la comparacion y el resultado: ahorro, puntos, gastos y comidas. El unico
  festejo es el del ahorro: sube contando y brilla una vez.
*/

export type PuntosDelTicket = { texto: string; suma: boolean };

const FONDO_DE_BARRA = { cara: "bg-sobre-oscuro-caro", ticket: "bg-white", barata: "bg-sobre-oscuro-barato" };

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className="w-6 h-6 shrink-0"
    >
      {children}
    </svg>
  );
}

const Flecha = () => (
  <Icono>
    <path d="M9 5l7 7-7 7" />
  </Icono>
);

const FILA = "w-full min-h-13 flex items-center gap-3 text-left text-[15px] font-bold";

/** El ticket como papel: en la lectura entero, arriba del resultado solo un talon. */
const PAPEL = "papel-de-ticket bg-white text-[#0f1530]";

function Barras({ gasto }: { gasto: Gasto }) {
  return (
    <>
      <ul className="grid gap-1.5 mt-4 mb-1.5">
        {filasDelGrafico(gasto).map((f, i) => (
          <li key={f.tono} data-barra={f.tono} className="relative h-[42px]" style={{ width: `${f.largo * 100}%`, minWidth: "fit-content" }}>
            <span
              aria-hidden="true"
              className={`barra-crece absolute inset-0 rounded-r-xl rounded-l ${FONDO_DE_BARRA[f.tono]}`}
              style={{ animationDelay: `${300 + i * 100}ms` }}
            />
            <span className="relative h-full flex items-center justify-between gap-2 px-3 text-[15px] font-bold text-[#0f1530] whitespace-nowrap numero">
              <span>
                {f.cadena}
                {f.tono === "ticket" ? ", tu ticket" : ""}
              </span>
              <span className="font-extrabold">{formatearPesos(Math.round(f.total))}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-panel-suave">A precio de lista, sin promos</p>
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
  return { fontSize: `min(${base}, calc((min(100vw, 420px) - 2.5rem) / ${(texto.length * 0.53).toFixed(2)}))` };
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

  useEffect(() => {
    if (etapa !== "leyendo") return;
    const reloj = setTimeout(() => setTerminado(true), duracionDeLectura(lineas.length));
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

  const talon = (
    <div className={`${PAPEL} mx-3.5 px-4 pt-[calc(0.875rem+env(safe-area-inset-top))] pb-5 flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1`}>
      <p className="text-[17px] font-extrabold min-w-0 break-words">{gasto.cadena}</p>
      <p className="text-[17px] font-extrabold numero">{formatearPesos(gasto.total)}</p>
      <p className="w-full text-[13px] text-[#4a5272]">
        {reconocidos} de {lineas.length} productos reconocidos
      </p>
    </div>
  );

  return createPortal(
    <div
      ref={capa}
      role="dialog"
      aria-modal="true"
      aria-label="Ticket leído"
      className="resultado-del-ticket panel-oscuro !border-0 fixed inset-0 z-[1300] flex justify-center"
    >
      <div className="w-full max-w-[420px] min-h-0 flex flex-col">
        {etapa === "leyendo" ? (
          <div onClick={() => setTerminado(true)} className="relative flex-1 min-h-0 overflow-hidden px-8 pt-[calc(1.5rem+env(safe-area-inset-top))] cursor-pointer">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 ref={titulo} tabIndex={-1} className="text-[22px] font-extrabold outline-none">
                Leyendo tu ticket
              </h2>
              <button type="button" className="min-h-11 text-sm font-bold underline underline-offset-[3px]">
                Saltear
              </button>
            </div>
            <div className={`${PAPEL} ticket-sale px-4 pt-5 pb-7`}>
              <p className="text-xl font-extrabold pb-2.5 mb-2 border-b-2 border-dashed border-[#d2d6e8]">{gasto.cadena}</p>
              <ul>
                {lineas.map((l, i) => (
                  <li
                    key={i}
                    data-linea
                    className="aparece flex items-center gap-2.5 py-1"
                    style={{ animationDelay: `${Math.min(i, LINEAS_ANIMADAS) * pasoDeLectura(lineas.length)}ms` }}
                  >
                    {l.vinculo !== "ninguno" ? <FotoProducto idProducto={l.id_producto} tam={24} /> : <span aria-hidden="true" className="w-6 shrink-0" />}
                    <span className="flex-1 min-w-0 truncate text-sm">{l.nombre ?? l.descripcion}</span>
                    <span className="shrink-0 text-sm numero">{formatearPesos(l.importe)}</span>
                    <span className="w-4 shrink-0 font-bold text-[#087f5b]">
                      {l.vinculo !== "ninguno" && (
                        <span data-vinculado>
                          ✓<span className="sr-only"> reconocido</span>
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-5">
              <div className="entra-parte">{talon}</div>
              <div className="px-5">
                <div className="entra-parte relative pt-5 [animation-delay:150ms]">
                  {etapa === "esperando" ? (
                    <>
                      <h2 ref={titulo} tabIndex={-1} className="text-lg font-bold outline-none">
                        Tu ahorro
                      </h2>
                      <div aria-hidden="true" className="h-[70px] w-56 my-1 rounded-2xl bg-white/15 motion-safe:animate-pulse" />
                      <p role="status" className="text-sm text-panel-suave">
                        Comparando con los súper de tu zona…
                      </p>
                    </>
                  ) : (
                    <>
                      {ahorro.total > 0 ? (
                        <>
                          <h2 ref={titulo} tabIndex={-1} className="text-lg font-bold outline-none">
                            Ahorraste
                          </h2>
                          <span aria-hidden="true" className="luz-de-ahorro" />
                          <p data-ahorro style={tamanoDeCifra(formatearPesos(ahorro.total), "clamp(3.5rem, 19vw, 4.5rem)")} className="relative leading-none font-extrabold tracking-tight text-sobre-oscuro-barato whitespace-nowrap numero">
                            {formatearPesos(Math.round(cifra))}
                          </p>
                        </>
                      ) : (
                        <>
                          <h2 ref={titulo} tabIndex={-1} className="text-lg font-bold outline-none">
                            Ticket guardado
                          </h2>
                          <p style={tamanoDeCifra(formatearPesos(gasto.total), "clamp(3rem, 16vw, 4rem)")} className="leading-none font-extrabold tracking-tight whitespace-nowrap numero">
                            {formatearPesos(gasto.total)}
                          </p>
                        </>
                      )}
                      {comparacion ? (
                        <>
                          <p className="mt-2 text-lg leading-snug font-bold text-balance">{fraseDeLaMasBarata(gasto)}</p>
                          <Barras gasto={gasto} />
                        </>
                      ) : sinZona ? (
                        <>
                          <p className="mt-2 text-lg leading-snug font-bold text-balance">Falta comparar con los súper de tu zona</p>
                          <button type="button" onClick={abrirSelectorDeZona} className="w-full min-h-12 mt-4 mb-2 rounded-2xl border-[1.5px] border-white/50 font-bold">
                            Elegir mi zona
                          </button>
                        </>
                      ) : (
                        comparando && (
                          <p role="status" className="mt-2 text-sm text-panel-suave">
                            Comparando con los súper de tu zona…
                          </p>
                        )
                      )}
                      <ComoSeCalcula gasto={gasto} />
                    </>
                  )}
                </div>
                {etapa === "resultado" && (
                  <>
                    {puntos && (
                      <div className={`entra-parte [animation-delay:300ms] mt-2 py-4 border-t border-white/15 flex items-center gap-3 ${puntos.suma ? "text-lg font-extrabold" : "text-[15px] text-panel-suave"}`}>
                        <Icono>
                          <circle cx="12" cy="12" r="9" />
                          {puntos.suma ? <path d="M12 8v8M8 12h8" /> : <path d="M12 11v5M12 8v.01" />}
                        </Icono>
                        <p role="status" className="min-w-0">{puntos.texto}</p>
                      </div>
                    )}
                    <div className="entra-parte [animation-delay:450ms] mt-2 pt-4 border-t border-white/15">
                      <h3 className="text-base font-bold">
                        {listos > 0 ? "Con esta foto también quedaron tus gastos y tus comidas" : "Con esta foto quedó cargado tu gasto"}
                      </h3>
                      <button type="button" onClick={onVerGasto ?? onCerrar} className={FILA}>
                        <Icono>
                          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5" />
                        </Icono>
                        <span className="flex-1">Ver el gasto</span>
                        <Flecha />
                      </button>
                      {listos > 0 && (
                        <Link to="/fitness?anotar=super" className={`${FILA} border-t border-white/10`}>
                          <Icono>
                            <path d="M7 3v7M4 3v4a3 3 0 006 0V3M7 10v11M17 3c-2 1-3 4-3 7 0 2 1 3 3 3zm0 10v8" />
                          </Icono>
                          <span className="flex-1">
                            Anotar {listos} {listos === 1 ? "producto" : "productos"} en Fitness
                          </span>
                          <Flecha />
                        </Link>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10">
              <button type="button" onClick={onCerrar} className="w-full min-h-[54px] rounded-[18px] bg-white text-panel text-[17px] font-extrabold">
                Listo
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
