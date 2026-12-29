import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Link } from "react-router";
import { Check, ChevronLeft, ChevronRight, Plus, Store } from "lucide-react";
import { useLista } from "../../contexto/lista";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import type { PromoVidriera } from "../../types";
import { vibrar } from "../../utils/app/vibrar";
import { useFigurita } from "../../utils/figurita";
import { fechaCorta, formatearPesos } from "../../utils/formato";
import { puedeTenerFoto } from "../../utils/repartoDeInicio";
import { nombreLegible } from "../../utils/texto";
import Icono from "../Icono";
import NumeroQueGira from "./NumeroQueGira";

/*
  Las promos destacadas de Inicio (openspec inicio-con-promos-destacadas): de a
  una, el producto delante de su descuento. Se pasan con el dedo, y la posicion
  sigue al dedo con un resorte que escribe solo transform. Al llegar y al cambiar
  de super caen y rebotan.
*/
type Props = {
  cadena: string;
  promos: PromoVidriera[];
  aclaraciones: (p: PromoVidriera) => string[];
  /** La primera vez de la visita: caen. Al volver a Inicio aparecen en su lugar. */
  caer: boolean;
  /** Todavia no se ven (bienvenida): la caida espera. */
  esperar: boolean;
  alCaer: () => void;
  alTocar: () => void;
};

/** Cuantas caen: la que se ve y las que asoman. */
const CAEN = 3;
/** Si la foto no llego en este tiempo, cae la tarjeta blanca con el icono. */
const ESPERA_DE_FOTO = 1500;
const CAIDA = 760;

/* El rebote de la maqueta, con curvas comunes: linear() falla en Safari anterior al 17.2. */
const rebote = (giro: number): Keyframe[] => [
  { offset: 0, transform: `translateY(-130%) rotate(${giro}deg)`, easing: "cubic-bezier(.4,0,1,1)" },
  { offset: 0.36, transform: "none", easing: "cubic-bezier(0,0,.4,1)" },
  { offset: 0.52, transform: "translateY(-23%)", easing: "cubic-bezier(.6,0,1,1)" },
  { offset: 0.7, transform: "none", easing: "cubic-bezier(0,0,.4,1)" },
  { offset: 0.78, transform: "translateY(-4%)", easing: "cubic-bezier(.6,0,1,1)" },
  { offset: 1, transform: "none" },
];

const nombreDe = (p: PromoVidriera) => nombreLegible(p.nombre ?? p.descripcion, p.marca);

function Icono404() {
  return (
    <span className="absolute inset-[8%] grid place-items-center rounded-[22px] bg-white shadow-[0_14px_30px_rgb(20_10_60/0.3)]">
      <Icono de={Store} tam={72} className="text-sobre-lima/40" />
    </span>
  );
}

function Foto({ id, urgente, vencio, alEstar }: { id: string | null; urgente: boolean; vencio: boolean; alEstar: () => void }) {
  const figurita = useFigurita(id, urgente);
  const [fallo, setFallo] = useState<string | null>(null);
  const hay = figurita !== undefined;
  useEffect(() => {
    if (hay) alEstar();
  }, [hay, alEstar]);

  if (figurita === undefined) return vencio ? <Icono404 /> : null;
  if (figurita === "sin-foto" || fallo === figurita.src) return <Icono404 />;
  const imagen = (
    <img
      src={figurita.src}
      alt=""
      draggable={false}
      decoding="async"
      onError={() => setFallo(figurita.src)}
      className={figurita.recortada ? "absolute inset-0 size-full object-contain" : "size-full object-contain"}
    />
  );
  if (figurita.recortada) return imagen;
  return <span className="absolute inset-[8%] overflow-hidden rounded-[22px] bg-white p-3 shadow-[0_14px_30px_rgb(20_10_60/0.3)]">{imagen}</span>;
}

type PropsFigura = {
  promo: PromoVidriera;
  orden: number;
  actual: boolean;
  cae: boolean;
  esperar: boolean;
  alCaer: () => void;
  alTocar: () => void;
};

function Figura({ promo, orden, actual, cae, esperar, alCaer, alTocar }: PropsFigura) {
  const caja = useRef<HTMLSpanElement>(null);
  const id = promo.id_producto;
  const [vencio, setVencio] = useState(false);
  const [llego, setLlego] = useState(false);
  const alEstar = useCallback(() => setLlego(true), []);
  // Fuera del estado: mostrarla y animarla pasan en el mismo cuadro, sin volver a pintar.
  const cayo = useRef(!cae);

  useEffect(() => {
    if (esperar) return;
    const espera = window.setTimeout(() => setVencio(true), ESPERA_DE_FOTO);
    return () => window.clearTimeout(espera);
  }, [esperar]);

  const puede = !esperar && (llego || vencio);
  useLayoutEffect(() => {
    if (!puede || cayo.current || !caja.current) return;
    cayo.current = true;
    caja.current.style.opacity = "1";
    caja.current.animate?.(rebote(orden % 2 ? 26 : -26), { duration: CAIDA, delay: 60 + orden * 90, fill: "backwards" });
    alCaer();
  }, [puede, orden, alCaer]);

  const contenido = (
    <span ref={caja} className={`absolute inset-0 ${cae ? "opacity-0" : ""}`}>
      <Foto id={puedeTenerFoto(promo) ? id : null} urgente={actual} vencio={vencio} alEstar={alEstar} />
    </span>
  );
  const clase = "pointer-events-auto relative block aspect-square w-[min(80cqh,74cqw,300px)] [-webkit-touch-callout:none]";
  if (!id) {
    return (
      <span className={clase} data-figurita>
        {contenido}
      </span>
    );
  }
  return (
    <Link
      to={`?ver=${encodeURIComponent(id)}`}
      state={{ desdeInicio: true, cadena: promo.cadena }}
      onClick={alTocar}
      preventScrollReset
      draggable={false}
      data-figurita
      tabIndex={actual ? 0 : -1}
      aria-hidden={actual ? undefined : true}
      aria-label={`Ver ${nombreDe(promo)}`}
      className={`${clase} rounded-[22px] focus-visible:outline-lima`}
    >
      {contenido}
    </Link>
  );
}

function Carrusel({ cadena, promos, aclaraciones, caer, esperar, alCaer, alTocar }: Props) {
  const quieto = useMovimientoReducido();
  const area = useRef<HTMLDivElement>(null);
  const figuras = useRef<(HTMLDivElement | null)[]>([]);
  const resorte = useRef({ pos: 0, vel: 0, meta: 0, agarrada: false, cuadro: 0, antes: 0 });
  const dedo = useRef({ abajo: false, movio: false, x0: 0, p0: 0, ux: 0, ut: 0, v: 0 });
  const [elegida, setElegida] = useState(0);
  const actual = Math.min(elegida, promos.length - 1);
  const [anuncia, setAnuncia] = useState(false);
  const conFoco = useRef(false);
  const ultima = promos.length - 1;

  const ubicar = useCallback(() => {
    const { pos, vel } = resorte.current;
    figuras.current.forEach((f, i) => {
      if (!f) return;
      const d = i - pos;
      const a = Math.abs(d);
      f.style.visibility = a > 2.2 ? "hidden" : "";
      if (a > 2.2) return;
      f.style.zIndex = String(10 - Math.round(a * 2));
      f.style.transform = `translate3d(${d * 60}cqw, ${a * a * 26}px, 0) rotate(${d * 17 + vel * 1.6}deg) scale(${1 - Math.min(a, 1) * 0.36})`;
    });
  }, []);
  useLayoutEffect(ubicar, [ubicar, promos]);

  const llegar = useCallback(
    (n: number) => {
      setElegida(Math.max(0, Math.min(ultima, n)));
      setAnuncia(true);
    },
    [ultima],
  );

  function andar() {
    const r = resorte.current;
    if (quieto) {
      r.pos = r.meta;
      r.vel = 0;
      llegar(Math.round(r.pos));
      ubicar();
      return;
    }
    if (r.cuadro) return;
    r.antes = performance.now();
    let visto = Math.round(r.pos);
    const correr = (t: number) => {
      const dt = Math.min(Math.max(t - r.antes, 0) / 1000, 0.032) || 0.016;
      r.antes = t;
      if (!r.agarrada) {
        for (let k = 0; k < 2; k++) {
          r.vel += (((r.meta - r.pos) * 210 - r.vel * 17) * dt) / 2;
          r.pos += (r.vel * dt) / 2;
        }
      }
      const n = Math.max(0, Math.min(ultima, Math.round(r.pos)));
      if (n !== visto) {
        visto = n;
        llegar(n);
      }
      const fin = !r.agarrada && Math.abs(r.meta - r.pos) < 0.001 && Math.abs(r.vel) < 0.01;
      if (fin) {
        r.pos = r.meta;
        r.vel = 0;
      }
      ubicar();
      r.cuadro = fin ? 0 : requestAnimationFrame(correr);
    };
    r.cuadro = requestAnimationFrame(correr);
  }

  useEffect(() => {
    const r = resorte.current;
    return () => cancelAnimationFrame(r.cuadro);
  }, []);

  function irA(n: number) {
    const meta = Math.max(0, Math.min(ultima, n));
    resorte.current.meta = meta;
    llegar(meta);
    andar();
  }

  // Pasando con el teclado, el foco acompaña a la promo que se ve.
  useEffect(() => {
    if (!conFoco.current) return;
    conFoco.current = false;
    figuras.current[actual]?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
  }, [actual]);

  function alTeclear(e: KeyboardEvent) {
    dedo.current.movio = false;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    conFoco.current = true;
    irA(actual + (e.key === "ArrowRight" ? 1 : -1));
  }

  function alBajar(e: PointerEvent) {
    if (e.button) return;
    Object.assign(dedo.current, { abajo: true, movio: false, x0: e.clientX, ux: e.clientX, ut: e.timeStamp, p0: resorte.current.pos, v: 0 });
  }

  function alMover(e: PointerEvent) {
    const d = dedo.current;
    const r = resorte.current;
    if (!d.abajo) return;
    const dx = e.clientX - d.x0;
    if (!d.movio) {
      if (Math.abs(dx) < 7) return;
      d.movio = r.agarrada = true;
      d.x0 = e.clientX;
      area.current?.setPointerCapture?.(e.pointerId);
      andar();
      return;
    }
    const ancho = (area.current?.clientWidth || 1) * 0.6;
    let q = d.p0 - dx / ancho;
    // En los extremos, resiste.
    if (q < 0) q *= 0.3;
    if (q > ultima) q = ultima + (q - ultima) * 0.3;
    if (e.timeStamp > d.ut) d.v = d.v * 0.4 + ((0.6 * -(e.clientX - d.ux)) / ancho / (e.timeStamp - d.ut)) * 1000;
    d.ux = e.clientX;
    d.ut = e.timeStamp;
    r.pos = q;
    r.vel = Math.max(-9, Math.min(9, d.v));
    if (quieto) ubicar();
  }

  function alSoltar(e: PointerEvent) {
    const d = dedo.current;
    if (!d.abajo) return;
    d.abajo = false;
    if (!d.movio) return;
    resorte.current.agarrada = false;
    const desde = Math.round(d.p0);
    const impulso = e.timeStamp - d.ut > 90 ? 0 : d.v;
    irA(Math.max(desde - 2, Math.min(desde + 2, Math.round(resorte.current.pos + impulso * 0.16))));
  }

  /* Antes que el enlace: arrastrar no abre, y tocar una de los costados la trae al frente. */
  function alTocarArea(e: MouseEvent) {
    const frenar = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (dedo.current.movio) {
      dedo.current.movio = false;
      frenar();
      return;
    }
    const figura = (e.target as Element).closest("[data-orden]");
    if (figura) {
      const i = Number(figura.getAttribute("data-orden"));
      if (i !== actual) {
        frenar();
        irA(i);
      }
      return;
    }
    const caja = area.current?.getBoundingClientRect();
    if (!caja?.width || (e.target as Element).closest("button")) return;
    const lugar = (e.clientX - caja.left) / caja.width;
    if (lugar < 0.2) irA(actual - 1);
    else if (lugar > 0.8) irA(actual + 1);
  }

  const promo = promos[actual];
  if (!promo) return null;
  const nombre = nombreDe(promo);
  const pct = Math.round(promo.descuento_pct);
  return (
    <>
      <div
        ref={area}
        role="group"
        aria-roledescription="carrusel"
        aria-label={`Mejores promos de ${cadena}`}
        onKeyDown={alTeclear}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onClickCapture={alTocarArea}
        className="relative min-h-0 flex-1 touch-pan-y select-none overflow-hidden [container-type:size]"
      >
        <NumeroQueGira texto={`−${pct}%`} className="pointer-events-none absolute inset-x-0 top-1.5 text-[min(66cqh,50cqw)] text-lima" />
        {promos.map((p, i) => (
          <div
            key={`${p.id_producto}-${i}`}
            ref={(el) => {
              figuras.current[i] = el;
            }}
            data-orden={i}
            className="pointer-events-none absolute inset-x-0 -bottom-1 flex justify-center will-change-transform"
          >
            <Figura promo={p} orden={i} actual={i === actual} cae={caer && i < CAEN} esperar={esperar} alCaer={alCaer} alTocar={alTocar} />
          </div>
        ))}
        {promos.length > 1 &&
          (
            [
              ["Anterior", -1, ChevronLeft, "left-2"],
              ["Siguiente", 1, ChevronRight, "right-2"],
            ] as const
          ).map(([texto, paso, icono, lado]) => (
            <button
              key={texto}
              type="button"
              onClick={() => irA(actual + paso)}
              aria-disabled={paso < 0 ? actual === 0 : actual === ultima}
              className={`sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-1/2 focus-visible:z-20 focus-visible:grid focus-visible:size-12 focus-visible:place-items-center focus-visible:rounded-full focus-visible:bg-white focus-visible:text-sobre-lima focus-visible:outline-lima ${lado}`}
            >
              <span className="sr-only">{texto}</span>
              <Icono de={icono} />
            </button>
          ))}
      </div>
      <Datos promo={promo} aclaraciones={aclaraciones(promo)} total={promos.length} actual={actual} />
      <p aria-live="polite" className="sr-only">
        {anuncia ? `${nombre}, ${pct}% de descuento, ${formatearPesos(promo.precio_promo)}. ${actual + 1} de ${promos.length}.` : ""}
      </p>
    </>
  );
}

function Datos({ promo, aclaraciones, total, actual }: { promo: PromoVidriera; aclaraciones: string[]; total: number; actual: number }) {
  const { agregar, quitar, enLista } = useLista();
  const id = promo.id_producto;
  const nombre = nombreDe(promo);
  const puesto = !!id && enLista(id);

  function alternar() {
    if (!id) return;
    if (puesto) quitar(id);
    else agregar({ id_producto: id, nombre, cantidad: 1, categoria: promo.categoria });
    void vibrar();
  }

  return (
    <div className="shrink-0 px-5 pb-3.5">
      <div aria-hidden="true" className="mb-3 flex h-1 gap-[5px]">
        {total > 1 &&
          Array.from({ length: total }, (_, i) => (
            <span key={i} className={`bg-current transition-[flex-grow,opacity] duration-300 motion-reduce:transition-none ${i === actual ? "grow-[2.4] opacity-100" : "grow opacity-30"} basis-0`} />
          ))}
      </div>
      <p className="truncate text-lg font-extrabold tracking-[-0.02em]">{nombre}</p>
      <p className="mt-px mb-2 line-clamp-2 min-h-[1.4em] text-[13px] font-semibold leading-[1.4]">
        <span className="sr-only">{Math.round(promo.descuento_pct)}% de descuento. </span>
        Antes <s>{formatearPesos(promo.precio_lista)}</s>
        {[promo.vigente_hasta ? `hasta el ${fechaCorta(promo.vigente_hasta)}` : null, ...aclaraciones].filter(Boolean).map((t) => ` · ${t}`)}
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="cifra text-[66px] max-[370px]:text-[56px] [@media(max-height:700px)]:text-[56px]">{formatearPesos(promo.precio_promo)}</span>
        {id && (
          <button
            type="button"
            onClick={alternar}
            className="flex min-h-[54px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-sobre-lima pl-4 pr-5 text-base font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] focus-visible:outline-lima active:scale-[0.96]"
          >
            <Icono de={puesto ? Check : Plus} />
            {puesto ? "Agregada" : "Agregar"}
          </button>
        )}
      </div>
    </div>
  );
}

/*
  Al cambiar de super, las que estan caen hacia afuera y despues entran las
  nuevas. Tocar otro mientras caen cancela lo pendiente y manda el ultimo.
*/
function Destacadas(props: Props) {
  const { cadena, promos } = props;
  const quieto = useMovimientoReducido();
  const caja = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState({ cadena, promos, cambio: 0 });
  // La misma cadena con datos nuevos (otra zona) se cambia en el momento.
  if (vista.cadena === cadena && vista.promos !== promos) setVista({ ...vista, promos });

  useEffect(() => {
    if (vista.cadena === cadena) return;
    const poner = () => setVista((v) => ({ cadena, promos, cambio: v.cambio + 1 }));
    const fotos = [...(caja.current?.querySelectorAll<HTMLElement>("[data-figurita]") ?? [])].slice(0, CAEN);
    if (quieto || !fotos[0]?.animate) {
      poner();
      return;
    }
    const salidas = fotos.map((f, i) =>
      f.animate([{ transform: "none" }, { transform: `translateY(190%) rotate(${i % 2 ? -50 : 42}deg)` }], {
        duration: 300,
        delay: i * 35,
        easing: "cubic-bezier(.5,0,.9,.5)",
        fill: "forwards",
      }),
    );
    let cancelado = false;
    Promise.all(salidas.map((s) => s.finished))
      .then(() => !cancelado && poner())
      .catch(() => undefined);
    return () => {
      cancelado = true;
      salidas.forEach((s) => s.cancel());
    };
  }, [cadena, promos, vista.cadena, quieto]);

  return (
    <div ref={caja} className="flex min-h-0 flex-1 flex-col">
      <Carrusel
        {...props}
        key={`${vista.cadena}-${vista.cambio}`}
        cadena={vista.cadena}
        promos={vista.promos}
        caer={!quieto && (vista.cambio > 0 || props.caer)}
      />
    </div>
  );
}

export default memo(Destacadas);
