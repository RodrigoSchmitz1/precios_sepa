/*
  Una barra que crece desde cero. Se anima con transform (no con width) para que
  no trabe en un telefono modesto. `visible` sale de un useAlVerse de la lista
  entera: todas las barras de un grafico crecen juntas.
*/
export default function BarraAnimada({
  fraccion,
  color,
  visible,
  desde = "izquierda",
  className = "h-2 bg-papel-hundido rounded-full",
}: {
  fraccion: number;
  color: string;
  visible: boolean;
  /** "abajo": una columna que sube. */
  desde?: "izquierda" | "abajo";
  className?: string;
}) {
  const parte = visible ? Math.max(0, Math.min(1, fraccion)) : 0;
  return (
    <span aria-hidden="true" className={`block overflow-hidden ${className}`}>
      <span
        data-barra={fraccion}
        className={`block h-full w-full transition-transform duration-700 ease-out motion-reduce:transition-none ${desde === "abajo" ? "origin-bottom" : "origin-left"}`}
        style={{ transform: desde === "abajo" ? `scaleY(${parte})` : `scaleX(${parte})`, background: color }}
      />
    </span>
  );
}
