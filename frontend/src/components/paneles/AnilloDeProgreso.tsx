import { useAlVerse } from "../../contexto/useAlVerse";

/*
  Un anillo que se llena. El radio da una circunferencia de 100, asi el trazo se
  escribe directo en porcentaje. El numero lo dice el texto de al lado.
*/
export default function AnilloDeProgreso({ fraccion, color, clave }: { fraccion: number; color: string; clave: string }) {
  const { ref, visible } = useAlVerse(clave);
  const porcentaje = Math.max(0, Math.min(1, fraccion)) * 100;
  return (
    <span ref={ref} className="shrink-0">
      <svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true" className="-rotate-90">
        <circle cx="18" cy="18" r="15.9155" fill="none" stroke="rgb(255 255 255 / 0.16)" strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r="15.9155"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={visible ? 100 - porcentaje : 100}
          className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
    </span>
  );
}
