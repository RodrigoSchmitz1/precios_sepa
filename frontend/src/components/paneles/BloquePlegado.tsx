/* Un bloque sin datos: una sola linea con lo que hay que hacer para llenarlo. */
export default function BloquePlegado({ titulo, accion, onAccion }: { titulo: string; accion: string; onAccion?: () => void }) {
  const contenido = (
    <>
      <span className="font-bold text-tinta">{titulo}</span>
      <span className={onAccion ? "text-marca font-semibold" : "text-tinta-media"}>{accion}</span>
    </>
  );
  const clases = "tarjeta w-full flex flex-wrap items-center justify-between gap-x-3 px-4 py-2 min-h-12 text-sm text-left";
  return (
    <section aria-label={titulo} data-plegado className="mb-2">
      {onAccion ? (
        <button type="button" onClick={onAccion} className={clases}>
          {contenido}
        </button>
      ) : (
        <div className={clases}>{contenido}</div>
      )}
    </section>
  );
}
