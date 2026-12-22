import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Apple, ChevronLeft, ChevronRight, Drumstick, UtensilsCrossed } from "lucide-react";
import { formatearKcal, valoresPorGramos } from "../../utils/comidas";
import type { Anotacion } from "../../utils/comidasGuardadas";
import { urlFoto } from "../../utils/urlFoto";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import Icono from "../Icono";
import { colorDe, momentoDe } from "./comidaColor";

/*
  Lo que comiste, como un mazo (openspec fitness-con-estilo-nuevo): una carta por
  alimento, la ultima arriba; se desliza o se usan las flechas, y tocarla abre su
  detalle. Adaptado de "Fan Deck Card", de ham7a311 (21st.dev, licencia MIT):
  https://21st.dev/@ham7a311/components/fan-deck-card
*/

const VISIBLES = 4;
const DESLIZ = 50;

/** La foto del producto, o un icono del mismo tamaño si no la tiene. */
export function Foto({ a, tam = 96 }: { a: Anotacion; tam?: number }) {
  const id = a.producto ?? a.codigo;
  const [fallo, setFallo] = useState(false);
  if (!id || fallo) {
    return (
      <span className="fit-foto fit-sin">
        <Icono de={a.origen === "corte" ? Drumstick : a.origen === "fresco" ? Apple : UtensilsCrossed} tam={tam} />
      </span>
    );
  }
  return (
    <span className="fit-foto">
      <img src={urlFoto(id)} alt="" width={146} height={146} loading="lazy" decoding="async" draggable={false} onError={() => setFallo(true)} />
    </span>
  );
}

export default function Mazo({ anotaciones, onAbrir }: { anotaciones: Anotacion[]; onAbrir: (id: string) => void }) {
  // La ultima anotada, arriba.
  const cartas = [...anotaciones].reverse();
  const N = cartas.length;
  const [giro, setGiro] = useState({ n: N, arriba: 0 });
  // Al anotar o borrar se vuelve a empezar por la ultima.
  if (giro.n !== N) setGiro({ n: N, arriba: 0 });
  const arriba = giro.n === N ? giro.arriba : 0;
  const [dx, setDx] = useState(0);
  const desde = useRef<number | null>(null);
  const corrido = useRef(0);
  const reducido = useMovimientoReducido();

  const pasar = (d: number) => N > 1 && setGiro({ n: N, arriba: (arriba + d + N) % N });
  const apretar = (e: PointerEvent) => {
    desde.current = e.clientX;
    corrido.current = 0;
  };
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    if (desde.current === null) return;
    const d = e.clientX - desde.current;
    corrido.current = Math.max(corrido.current, Math.abs(d));
    // Capturar recien al arrastrar: antes, el click tiene que llegar a la carta.
    if (corrido.current > 8) e.currentTarget.setPointerCapture?.(e.pointerId);
    setDx(d);
  };
  const soltar = () => {
    if (desde.current === null) return;
    desde.current = null;
    if (Math.abs(dx) > DESLIZ) pasar(1);
    setDx(0);
  };
  const tecla = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") pasar(1);
    if (e.key === "ArrowLeft") pasar(-1);
  };

  return (
    <div className="fit-mazo" role="group" aria-label="Cartas de lo que comiste" onKeyDown={tecla} onPointerDown={apretar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onPointerLeave={soltar}>
      {cartas.map((a, i) => {
        const p = (i - arriba + N) % N;
        const q = Math.min(p, VISIBLES);
        const lado = p % 2 ? 1 : -1;
        const { color, tinta } = colorDe(momentoDe(a));
        const transform = p ? `rotate(${lado * Math.ceil(q / 2) * 11}deg) scale(${1 - q * 0.025})` : `translateX(${dx}px) rotate(${reducido ? 0 : dx * 0.06}deg)`;
        return (
          <button
            key={a.id}
            type="button"
            className="fit-carta"
            aria-hidden={p > 0}
            tabIndex={p > 0 ? -1 : 0}
            onClick={() => corrido.current <= 8 && onAbrir(a.id)}
            style={{ "--c": color, "--t": tinta, zIndex: N - p, transform, visibility: p > VISIBLES ? "hidden" : undefined, transition: p === 0 && dx !== 0 ? "none" : undefined } as CSSProperties}
          >
            <Foto a={a} />
            <span className="fit-texto">
              <b>{a.nombre}</b>
              <small>{a.porcion ? `${a.porcion}, ${a.gramos} g` : `${a.gramos} g`}</small>
              <span className="fit-n">
                {formatearKcal(valoresPorGramos(a.por100, a.gramos).kcal)} <em>kcal</em>
              </span>
            </span>
          </button>
        );
      })}
      <div className="fit-mando">
        <button type="button" aria-label="Carta anterior" disabled={N < 2} onClick={() => pasar(-1)}>
          <Icono de={ChevronLeft} />
        </button>
        <span aria-live="polite">
          {arriba + 1} de {N}
        </span>
        <button type="button" aria-label="Carta siguiente" disabled={N < 2} onClick={() => pasar(1)}>
          <Icono de={ChevronRight} />
        </button>
      </div>
    </div>
  );
}
