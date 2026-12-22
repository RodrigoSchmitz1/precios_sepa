import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { Metas } from "../../utils/comidas";
import type { Dias } from "../../utils/comidasGuardadas";
import { marcarVisto } from "../../utils/ayudante/almacen";
import { elegirConsejo } from "../../utils/ayudante/consejos";
import { EVENTO_ANOTADO, abrirPanelDelAyudante } from "../../utils/ayudante/desdeAlmacen";
import AyudanteAnimado from "../fitness/AyudanteAnimado";
import BarraSola from "../fitness/BarraSola";
import type { Escena, Placa } from "../fitness/marioneta/marioneta.js";
import CaraDelAyudante from "./CaraDelAyudante";
import { useCtx, useEstadoAyudante } from "./useAyudante";

/*
  El ayudante de Hoy, sosteniendo la barra del dia (openspec ayudante-fitness y
  fitness-con-estilo-nuevo). Dice una frase corta que se va sola; tocarlo lo
  hace moverse y vuelve a mostrarla, y tocar la frase abre el consejo completo y
  las preguntas. Arrastrarlo lo inclina. Sin mascota queda la barra sola.
*/

export const SEGUNDOS_DEL_GLOBO = 5;
const SEGUNDOS_DE_FESTEJO = 4;
/** Menos que esto entre apretar y soltar es un toque; mas, un arrastre. */
const PIXELES_DE_ARRASTRE = 8;

type Props = {
  dias: Dias;
  metas: Metas;
  /** El consejo es del dia: en otros dias el ayudante no dice nada. */
  esHoy: boolean;
  placas: Placa[];
  onGolpe: () => void;
  onEscena: (escena: Escena | null) => void;
  sostenido: boolean;
};

export default function PanelConAyudante({ dias, metas, esHoy, placas, onGolpe, onEscena, sostenido }: Props) {
  const ctx = useCtx({ dias, metas });
  const [estado, cambiar] = useEstadoAyudante();
  const quien = estado.mascota === "gorila" || estado.mascota === "coneja" ? estado.mascota : null;
  const consejo = ctx && esHoy ? elegirConsejo(ctx, estado) : null;
  const saludo = estado.apodo ? `¡Hola, ${estado.apodo}!` : "¡Hola!";
  const frase = consejo ? consejo.corto : ctx && esHoy ? saludo : null;

  const id = consejo?.id;
  const hoy = ctx?.hoy;
  useEffect(() => {
    if (quien && id && hoy) cambiar((e) => marcarVisto(e, id, hoy));
  }, [quien, id, hoy, cambiar]);

  const [callada, setCallada] = useState<string | null>(null);
  const [pedido, setPedido] = useState(0);
  const dicha = frase ?? (pedido ? "¿Te ayudo?" : null);
  useEffect(() => {
    if (!dicha) return;
    const reloj = window.setTimeout(() => {
      setCallada(dicha);
      setPedido(0);
    }, SEGUNDOS_DEL_GLOBO * 1000);
    return () => window.clearTimeout(reloj);
  }, [dicha, pedido]);

  const [festejos, setFestejos] = useState(0);
  const [festejando, setFestejando] = useState(false);
  useEffect(() => {
    const alAnotar = () => {
      setFestejos((n) => n + 1);
      setFestejando(true);
    };
    window.addEventListener(EVENTO_ANOTADO, alAnotar);
    return () => window.removeEventListener(EVENTO_ANOTADO, alAnotar);
  }, []);
  useEffect(() => {
    if (!festejando) return;
    const reloj = window.setTimeout(() => setFestejando(false), SEGUNDOS_DE_FESTEJO * 1000);
    return () => window.clearTimeout(reloj);
  }, [festejando, festejos]);

  const desde = useRef<number | null>(null);
  const corrido = useRef(0);
  const apretar = (e: PointerEvent) => {
    desde.current = e.clientX;
    corrido.current = 0;
  };
  const mover = (e: PointerEvent) => {
    if (desde.current !== null) corrido.current = Math.max(corrido.current, Math.abs(e.clientX - desde.current));
  };
  const tocar = (e: MouseEvent) => {
    desde.current = null;
    // El teclado no arrastra: detail es 0.
    if (e.detail > 0 && corrido.current >= PIXELES_DE_ARRASTRE) return;
    setCallada(null);
    setPedido((n) => n + 1);
  };

  if (!quien) {
    return (
      <div className="fit-lienzo">
        <BarraSola placas={placas} />
        {estado.mascota === "ninguna" && (
          <button type="button" onClick={() => abrirPanelDelAyudante()} className="fit-pildora absolute right-5 bottom-28">
            Preguntale a tu ayudante
          </button>
        )}
      </div>
    );
  }
  const visible = dicha !== null && callada !== dicha && !festejando;
  return (
    <div className="fit-lienzo">
      <div
        role="button"
        tabIndex={0}
        aria-label={quien === "gorila" ? "El gorila, tu ayudante, sostiene una barra con un disco por comida" : "La coneja, tu ayudante, sostiene una barra con un disco por comida"}
        className="absolute inset-0 touch-pan-y cursor-grab"
        onPointerDown={apretar}
        onPointerMove={mover}
        onClick={tocar}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          setCallada(null);
          setPedido((n) => n + 1);
        }}
      >
        <AyudanteAnimado
          quien={quien}
          placas={placas}
          onGolpe={onGolpe}
          onEscena={onEscena}
          sostenido={sostenido}
          dibujo={<CaraDelAyudante key={festejos} estado={estado} humor={festejando ? "festejando" : (consejo?.humor ?? "contenta")} tamano={300} />}
        />
      </div>
      {visible && (
        <button type="button" data-testid="globo" aria-label={`${dicha} Preguntale a tu ayudante`} onClick={() => abrirPanelDelAyudante()} className="fit-globo">
          {dicha}
        </button>
      )}
    </div>
  );
}
