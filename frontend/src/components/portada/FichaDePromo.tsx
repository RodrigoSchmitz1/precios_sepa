import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";
import { AnimatePresence, LazyMotion, domAnimation, useIsPresent } from "motion/react";
import * as m from "motion/react-m";
import { ArrowLeft, Check, Plus } from "lucide-react";
import { obtenerProducto } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { useZona } from "../../contexto/zona";
import type { PrecioEnCadena, PromoVidriera } from "../../types";
import { EVIDENCIA } from "../../utils/evidencia";
import { fechaCorta, formatearPesos } from "../../utils/formato";
import { iconoDeGondola } from "../../utils/iconoDeGondola";
import { nombreLegible } from "../../utils/texto";
import { urlFoto } from "../../utils/urlFoto";
import { cadenasVisibles } from "../../utils/zona";
import Icono from "../Icono";

/*
  La ficha de una promo de Inicio (openspec estilo-nuevo-e-inicio): una capa que
  crece desde la tarjeta tocada. Lo que ya trae la vidriera se ve al instante; el
  precio en otras cadenas entra despues, debajo, sin mover lo de arriba.
*/
type Props = { promo: PromoVidriera | null; aclaraciones: string[]; crece: boolean };

const HOJA = [0.32, 0.72, 0, 1] as const;
const SALE = [0.23, 1, 0.32, 1] as const;
/** Alto de la zona de la foto y lado de la foto grande, en px (ver las clases). */
const ALTO_FOTO = 292;
const LADO_FOTO = 204;

const selectorDeTarjeta = (id: string) => `a[href="/?ver=${encodeURIComponent(id)}"]`;

/**
 * Desde donde crece, medido en la pantalla: el recuadro de la tarjeta y su foto, o
 * el producto recortado de una destacada.
 */
function origenDe(id: string) {
  const enlace = document.querySelector(selectorDeTarjeta(id));
  const figurita = enlace?.matches("[data-figurita]") ? enlace : null;
  const plato = (figurita ?? enlace?.querySelector("[data-plato]"))?.getBoundingClientRect();
  if (!plato || plato.width === 0) return null;
  const ancho = document.documentElement.clientWidth;
  const alto = window.innerHeight;
  return {
    capa: { clipPath: `inset(${plato.top}px ${ancho - plato.right}px ${alto - plato.bottom}px ${plato.left}px round ${figurita ? 22 : 18}px)` },
    foto: { x: plato.left + plato.width / 2 - ancho / 2, y: plato.top + plato.height / 2 - ALTO_FOTO / 2, scale: (figurita ? plato.width : 136) / LADO_FOTO },
  };
}

function useOtrasCadenas(promo: PromoVidriera): PrecioEnCadena[] | "cargando" {
  const { zona } = useZona();
  const [estado, setEstado] = useState<PrecioEnCadena[] | "cargando">("cargando");
  const id = promo.id_producto!;
  useEffect(() => {
    let cancelado = false;
    obtenerProducto(id)
      .then((p) => {
        if (cancelado) return;
        // Las fechas viejas se aclaran en cada fila; aca solo se compara el precio de lista.
        setEstado(p.precios.map((x) => (x.fecha_precio === p.fecha_datos ? { ...x, fecha_precio: undefined } : x)));
      })
      // Sin comparacion la ficha sirve igual: no se muestra un error.
      .catch(() => !cancelado && setEstado([]));
    return () => {
      cancelado = true;
    };
  }, [id]);

  if (estado === "cargando") return estado;
  const cerca = zona ? cadenasVisibles(zona) : null;
  return estado
    .filter((p) => p.cadena !== promo.cadena && p.precio_creible && !p.farmacia && (!cerca || cerca.has(p.cadena)))
    .sort((a, b) => a.precio_mediano - b.precio_mediano);
}

function OtrosSuper({ promo }: { promo: PromoVidriera }) {
  const otras = useOtrasCadenas(promo);
  if (otras === "cargando") return <p role="status" className="mt-6 text-sm text-tinta-media">Buscando en otros súper…</p>;
  if (otras.length === 0) return null;
  return (
    <section aria-labelledby="titulo-otros" className="mt-6">
      <h3 id="titulo-otros" className="mb-2 text-base font-bold text-tinta">En otros súper</h3>
      <ul>
        {otras.map((p) => (
          <li key={p.cadena} className="flex min-h-11 items-center justify-between gap-3 border-t border-linea font-semibold text-tinta">
            <span>
              {p.cadena}
              {p.fecha_precio && <span className="ml-1.5 text-xs font-medium text-tinta-media">del {fechaCorta(p.fecha_precio)}</span>}
            </span>
            <span className="cifra text-[27px]">{formatearPesos(p.precio_mediano)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[13px] text-tinta-media">Precio de lista, sin promos: por cadena para todo el país, no de una sucursal.</p>
    </section>
  );
}

function Capa({ promo, aclaraciones, crece }: { promo: PromoVidriera; aclaraciones: string[]; crece: boolean }) {
  const id = promo.id_producto!;
  const nombre = nombreLegible(promo.nombre ?? promo.descripcion, promo.marca);
  const presente = useIsPresent();
  const navegar = useNavigate();
  const desdeInicio = (useLocation().state as { desdeInicio?: boolean } | null)?.desdeInicio === true;
  const { agregar, enLista } = useLista();
  const [origen] = useState(() => (crece ? origenDe(id) : null));
  const [sinFoto, setSinFoto] = useState(false);
  const volver = useRef<HTMLButtonElement>(null);
  const puesto = enLista(id);

  const cerrar = () => (desdeInicio ? navegar(-1) : navegar("/", { replace: true }));
  const alCerrar = useRef(cerrar);
  useEffect(() => {
    alCerrar.current = cerrar;
  });

  // Mientras la ficha esta abierta, lo de atras queda quieto. Al empezar a cerrarse
  // ya se puede tocar, y el foco vuelve a la tarjeta.
  useEffect(() => {
    if (!presente) return;
    const app = document.getElementById("root");
    const raiz = document.documentElement;
    const antes = raiz.style.overflow;
    app?.setAttribute("inert", "");
    raiz.style.overflow = "hidden";
    volver.current?.focus({ preventScroll: true });
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && alCerrar.current();
    window.addEventListener("keydown", alTeclear);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      app?.removeAttribute("inert");
      raiz.style.overflow = antes;
      document.querySelector<HTMLElement>(selectorDeTarjeta(id))?.focus({ preventScroll: true });
    };
  }, [presente, id]);

  const vaYVuelve = { duration: 0.42, ease: HOJA };
  const salida = origen ? { duration: 0.3, ease: HOJA } : { duration: 0 };
  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={nombre}
      className={`fixed inset-0 z-[1300] flex flex-col bg-papel ${presente ? "" : "pointer-events-none"}`}
      initial={origen ? origen.capa : false}
      animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)" }}
      exit={origen ? { ...origen.capa, transition: salida } : { opacity: 0, transition: salida }}
      transition={vaYVuelve}
    >
      <button
        ref={volver}
        type="button"
        onClick={cerrar}
        aria-label="Volver a Inicio"
        className="absolute left-3.5 top-[calc(1rem+env(safe-area-inset-top))] z-10 grid size-12 place-items-center rounded-full bg-white text-sobre-lima"
      >
        <Icono de={ArrowLeft} />
      </button>
      <div className="relative grid h-[292px] shrink-0 place-items-center bg-plato">
        <m.div
          className="grid size-[204px] place-items-center mix-blend-multiply"
          initial={origen ? origen.foto : false}
          animate={{ x: 0, y: 0, scale: 1 }}
          exit={origen ? { ...origen.foto, transition: salida } : undefined}
          transition={vaYVuelve}
        >
          {sinFoto ? (
            <Icono de={iconoDeGondola(promo.categoria)} tam={84} className="text-sobre-lima/40" />
          ) : (
            <img src={urlFoto(id)} alt="" width={LADO_FOTO} height={LADO_FOTO} onError={() => setSinFoto(true)} className="size-[204px] object-contain" />
          )}
        </m.div>
        <span className="cifra absolute left-0 bottom-[22px] rounded-r-lg bg-lima text-sobre-lima text-[44px] pt-2.5 pr-4 pb-[7px] pl-5">
          −{Math.round(promo.descuento_pct)}%
        </span>
      </div>
      <m.div
        className="flex min-h-0 flex-1 flex-col"
        initial={origen ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.14, duration: 0.3, ease: SALE } }}
        exit={{ opacity: 0, transition: { duration: origen ? 0.15 : 0 } }}
      >
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-3">
          <h2 className="mb-3.5 text-[21px] font-extrabold leading-tight tracking-[-0.02em] text-balance text-tinta">{nombre}</h2>
          <p className="flex items-end gap-2">
            <span className="cifra text-[76px] text-tinta">{formatearPesos(promo.precio_promo)}</span>
            <s className="text-base leading-[1.1] text-tinta-media">{formatearPesos(promo.precio_lista)}</s>
          </p>
          <p className="mt-2.5 text-[13px] text-tinta-media">
            {[`Promo de ${promo.cadena}`, ...aclaraciones, EVIDENCIA[promo.nivel_evidencia].texto, promo.vigente_hasta ? `hasta el ${fechaCorta(promo.vigente_hasta)}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <Link to={`/mismo-producto?p=${encodeURIComponent(id)}`} className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-marca">
            Ver el producto completo
          </Link>
          <OtrosSuper promo={promo} />
        </div>
        <div className="px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            aria-disabled={puesto}
            onClick={() => {
              if (!puesto) agregar({ id_producto: id, nombre, cantidad: 1, categoria: promo.categoria });
            }}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-[14px] fondo-marca text-[17px] font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97]"
          >
            <Icono de={puesto ? Check : Plus} />
            <span aria-live="polite">{puesto ? "En tu compra" : "Agregar a mi compra"}</span>
          </button>
        </div>
      </m.div>
    </m.div>
  );
}

export default function FichaDePromo({ promo, aclaraciones, crece }: Props) {
  const quieto = useMovimientoReducido();
  return createPortal(
    <LazyMotion features={domAnimation} strict>
      <AnimatePresence>
        {promo && <Capa key={promo.id_producto} promo={promo} aclaraciones={aclaraciones} crece={crece && !quieto} />}
      </AnimatePresence>
    </LazyMotion>,
    document.body,
  );
}
