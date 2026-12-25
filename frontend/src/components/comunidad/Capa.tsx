/*
  Una pantalla de adentro. Publicaciones y desafios crecen desde la tarjeta
  tocada (transform y recorte: no se anima el alto ni el ancho); el resto entra
  de costado. Primero se arma la cabecera, que es lo que se anima, y el cuerpo en
  el cuadro siguiente.
*/
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import Icono from "../Icono";
import { HOJA, hayMovimiento } from "./movimiento";

type Props = {
  nombre: string;
  /** Prefijo de las clases: "com" la demostracion, "mar" la seccion real. */
  clase?: string;
  saliendo: boolean;
  /** Si no es la de arriba, no recibe toques. */
  tapada: boolean;
  /** La tarjeta desde la que crece, si crece. */
  desde: HTMLElement | null;
  volver: () => void;
  salio: () => void;
  cabecera?: ReactNode;
  children: ReactNode;
};

/* La miniatura o la tarjeta de desafio desde la que crece la pantalla. */
function tarjetaDe(desde: HTMLElement | null): HTMLElement | null {
  if (!desde?.isConnected) return null;
  return desde.querySelector<HTMLElement>(".com-lamina") ?? (desde.matches(".naipe") ? desde : null);
}

/* Mientras la pantalla esta abierta, la tarjeta no se ve: es la misma cosa. */
function esconder(el: HTMLElement | null, si: boolean) {
  if (el) el.style.visibility = si ? "hidden" : "";
}

const COSTADO: Keyframe[] = [{ transform: "translateX(100%)" }, { transform: "none" }];

export default function Capa({ nombre, clase = "com", saliendo, tapada, desde, volver, salio, cabecera, children }: Props) {
  const capa = useRef<HTMLDivElement>(null);
  const rueda = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const animaciones = useRef<Animation[]>([]);
  const origen = useRef<HTMLElement | null>(null);
  const [completa, setCompleta] = useState(() => !hayMovimiento());
  const [creciendo, setCreciendo] = useState(false);

  useLayoutEffect(() => {
    boton.current?.focus({ preventScroll: true });
    const c = capa.current!;
    if (!hayMovimiento()) return;
    const tarjeta = tarjetaDe(desde);
    const heroe = c.querySelector<HTMLElement>(".heroe");
    const partes: [Element, Keyframe[]][] = [];
    if (tarjeta && heroe) {
      const o = tarjeta.getBoundingClientRect();
      const h = heroe.getBoundingClientRect();
      const escala = o.width / h.width;
      const corte = Math.max(0, h.height - o.height / escala);
      const radio = parseFloat(getComputedStyle(tarjeta).borderRadius) / escala || 0;
      partes.push([heroe, [{ transform: `translate(${o.left - h.left}px,${o.top - h.top}px) scale(${escala})`, clipPath: `inset(0 0 ${corte}px 0 round ${radio}px)` }, { transform: "none", clipPath: "inset(0 0 0px 0 round 0px)" }]]);
      partes.push([c.querySelector(".cuerpo")!, [{ transform: "translateY(100%)" }, { transform: "none" }]]);
      partes.push([boton.current!, [{ opacity: 0 }, { opacity: 1 }]]);
      for (const q of c.querySelectorAll(".vidrio,.encab .de")) partes.push([q, [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }]]);
      origen.current = tarjeta;
      esconder(tarjeta, true);
      setCreciendo(true);
    } else partes.push([c, COSTADO]);
    const actuales = partes.map(([q, k]) => q.animate(k, { duration: 340, easing: HOJA, fill: "both" }));
    animaciones.current = actuales;
    const cuadro = requestAnimationFrame(() => setCompleta(true));
    void Promise.all(actuales.map((a) => a.finished))
      .then(() => {
        setCreciendo(false);
        // Lo que ya llego se suelta, para que no quede recortado ni transformado.
        for (const a of actuales) if (a.playState === "finished" && a.playbackRate > 0) a.cancel();
      })
      .catch(() => {});
    return () => {
      cancelAnimationFrame(cuadro);
      esconder(origen.current, false);
    };
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!saliendo) return;
    const fin = () => {
      esconder(origen.current, false);
      salio();
    };
    if (!hayMovimiento()) {
      fin();
      return;
    }
    const enMarcha = animaciones.current.filter((a) => a.playState === "running");
    let regreso: Animation[];
    if (enMarcha.length > 0) {
      // "Volver" a mitad de camino: se invierte desde donde esta.
      for (const a of enMarcha) a.reverse();
      regreso = enMarcha;
    } else {
      if (rueda.current) rueda.current.scrollTop = 0;
      const heroe = capa.current!.querySelector<HTMLElement>(".heroe");
      const tarjeta = origen.current;
      if (tarjeta?.isConnected && heroe) {
        setCreciendo(true);
        const o = tarjeta.getBoundingClientRect();
        const h = heroe.getBoundingClientRect();
        const escala = o.width / h.width;
        const corte = Math.max(0, h.height - o.height / escala);
        const radio = parseFloat(getComputedStyle(tarjeta).borderRadius) / escala || 0;
        regreso = [
          heroe.animate([{ transform: "none", clipPath: "inset(0 0 0px 0 round 0px)" }, { transform: `translate(${o.left - h.left}px,${o.top - h.top}px) scale(${escala})`, clipPath: `inset(0 0 ${corte}px 0 round ${radio}px)` }], { duration: 240, easing: HOJA, fill: "both" }),
          capa.current!.querySelector(".cuerpo")!.animate([{ transform: "none" }, { transform: "translateY(100%)" }], { duration: 240, easing: HOJA, fill: "both" }),
          boton.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "both" }),
        ];
      } else regreso = [capa.current!.animate([...COSTADO].reverse(), { duration: 240, easing: HOJA, fill: "both" })];
    }
    void Promise.all(regreso.map((a) => a.finished)).then(fin, fin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saliendo]);

  return createPortal(
    <div
      ref={capa}
      className={`${clase} ${clase}-capa${creciendo ? " crece" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={nombre}
      inert={tapada || saliendo}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          volver();
        }
      }}
    >
      <div ref={rueda} className="rueda">
        {cabecera}
        <div className="cuerpo">{completa && children}</div>
      </div>
      <button ref={boton} type="button" className="volver" aria-label="Volver" onClick={volver}>
        <Icono de={ArrowLeft} />
      </button>
    </div>,
    document.body,
  );
}
