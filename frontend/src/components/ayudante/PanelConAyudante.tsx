import { useEffect, useState, type ReactNode } from "react";
import type { Metas } from "../../utils/comidas";
import type { Dias } from "../../utils/comidasGuardadas";
import { marcarVisto } from "../../utils/ayudante/almacen";
import { elegirConsejo } from "../../utils/ayudante/consejos";
import { EVENTO_ANOTADO, abrirPanelDelAyudante } from "../../utils/ayudante/desdeAlmacen";
import CaraDelAyudante from "./CaraDelAyudante";
import { useCtx, useEstadoAyudante } from "./useAyudante";

/*
  El ayudante flota al costado del panel de Hoy (openspec ayudante-fitness), sin
  fondo propio. Dice una frase corta que se va sola; el consejo completo y las
  preguntas se despliegan al tocarlo. Sin mascota el panel queda igual.
*/

export const SEGUNDOS_DEL_GLOBO = 5;
const SEGUNDOS_DE_FESTEJO = 4;

type Props = {
  dias: Dias;
  metas: Metas;
  /** El consejo es del dia: en otros dias el ayudante no dice nada. */
  esHoy: boolean;
  children: (conAyudante: boolean) => ReactNode;
};

export default function PanelConAyudante({ dias, metas, esHoy, children }: Props) {
  const ctx = useCtx({ dias, metas });
  const [estado, cambiar] = useEstadoAyudante();
  const conMascota = estado.mascota === "gorila" || estado.mascota === "coneja";
  const consejo = ctx && esHoy ? elegirConsejo(ctx, estado) : null;
  const frase = consejo ? consejo.corto : ctx && esHoy ? (estado.apodo ? `¡Hola, ${estado.apodo}!` : "¡Hola!") : null;

  const id = consejo?.id;
  const hoy = ctx?.hoy;
  useEffect(() => {
    if (conMascota && id && hoy) cambiar((e) => marcarVisto(e, id, hoy));
  }, [conMascota, id, hoy, cambiar]);

  const [callada, setCallada] = useState<string | null>(null);
  useEffect(() => {
    if (!frase) return;
    const reloj = window.setTimeout(() => setCallada(frase), SEGUNDOS_DEL_GLOBO * 1000);
    return () => window.clearTimeout(reloj);
  }, [frase]);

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

  if (!conMascota) return <>{children(false)}</>;
  const coneja = estado.mascota === "coneja";
  return (
    <div className="relative mt-10">
      {children(true)}
      <button
        type="button"
        onClick={() => abrirPanelDelAyudante()}
        aria-label="Preguntale a tu ayudante"
        className={`absolute z-10 -top-9 ${coneja ? "right-0" : "-right-3"} ayudante-flota drop-shadow-xl`}
      >
        <CaraDelAyudante key={festejos} estado={estado} humor={festejando ? "festejando" : (consejo?.humor ?? "contenta")} tamano={coneja ? 236 : 208} />
      </button>
      {frase && callada !== frase && !festejando && (
        <p
          data-testid="globo"
          className="absolute z-20 -top-7 right-[132px] max-w-[190px] rounded-2xl rounded-br-sm bg-white border border-linea px-3 py-2 text-sm font-bold text-tinta leading-snug shadow-flotante pointer-events-none"
        >
          {frase}
        </p>
      )}
    </div>
  );
}
