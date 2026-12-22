import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { correrDia } from "../../utils/comidasGuardadas";
import { formatearNumero } from "../../utils/formato";
import { diasEntre, tendencia, type Pesos } from "../../utils/objetivo";

/*
  Los pesos (puntos) y la tendencia (linea) de los ultimos 60 dias, para recorrer
  con el dedo (openspec fitness-con-estilo-nuevo). La estructura sale de "Peak
  Chart", de louisstudios (21st.dev).
*/

const ANCHO = 390;
const ALTO = 220;
const DIAS_DEL_GRAFICO = 60;

export default function CurvaDelPeso({ pesos, hoy }: { pesos: Pesos; hoy: string }) {
  const [elegido, setElegido] = useState<number | null>(null);
  const tend = tendencia(pesos);
  const desde = correrDia(hoy, -(DIAS_DEL_GRAFICO - 1));
  const fechas = Object.keys(pesos).filter((f) => f >= desde && f <= hoy).sort();
  if (fechas.length === 0) return null;
  const valores = fechas.flatMap((f) => [pesos[f], tend[f]]);
  const minimo = Math.floor(Math.min(...valores) - 0.5);
  const maximo = Math.ceil(Math.max(...valores) + 0.5);
  const span = Math.max(diasEntre(fechas[0], hoy), 1);
  const x = (f: string) => 14 + (diasEntre(fechas[0], f) / span) * (ANCHO - 28);
  const y = (v: number) => 44 + (1 - (v - minimo) / Math.max(maximo - minimo, 1)) * (ALTO - 74);

  const i = Math.min(elegido ?? fechas.length - 1, fechas.length - 1);
  const fecha = fechas[i];
  const hace = diasEntre(fecha, hoy);
  const linea = fechas.map((f) => `${x(f)},${y(tend[f])}`).join(" ");

  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect();
    const en = ((e.clientX - caja.left) / Math.max(caja.width, 1)) * ANCHO;
    let cerca = 0;
    fechas.forEach((f, n) => {
      if (Math.abs(x(f) - en) < Math.abs(x(fechas[cerca]) - en)) cerca = n;
    });
    setElegido(cerca);
  };
  const tecla = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setElegido(Math.max(0, Math.min(fechas.length - 1, i + (e.key === "ArrowLeft" ? -1 : 1))));
  };

  return (
    <div className="fit-curva">
      <p className="fit-globo-peso" role="status">
        {formatearNumero(pesos[fecha])} kg · {hace === 0 ? "hoy" : `hace ${hace} ${hace === 1 ? "día" : "días"}`}
      </p>
      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        preserveAspectRatio="none"
        role="img"
        tabIndex={0}
        aria-label={`Tu peso: ${fechas.length} ${fechas.length === 1 ? "día anotado" : "días anotados"}, de ${formatearNumero(minimo)} a ${formatearNumero(maximo)} kg`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          mover(e);
        }}
        onPointerMove={(e) => (e.buttons || e.pointerType === "mouse") && mover(e)}
        onKeyDown={tecla}
      >
        <defs>
          <linearGradient id="fit-luz" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#7c63ff" stopOpacity=".95" />
            <stop offset="1" stopColor="#7c63ff" stopOpacity=".25" />
          </linearGradient>
        </defs>
        {fechas.length > 1 && (
          <>
            <polygon points={`${x(fechas[0])},${ALTO} ${linea} ${x(fecha === hoy ? hoy : fechas.at(-1)!)},${ALTO}`} fill="url(#fit-luz)" />
            <polyline fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" points={linea} data-testid="linea-de-tendencia" />
          </>
        )}
        {fechas.map((f) => (
          <circle key={f} cx={x(f)} cy={y(pesos[f])} r="2.5" fill="#c6c1e0" data-testid="punto-de-peso" />
        ))}
        <circle cx={x(fecha)} cy={y(pesos[fecha])} r="9" fill="#ffc62e" stroke="#17142e" strokeWidth="4" />
      </svg>
    </div>
  );
}
