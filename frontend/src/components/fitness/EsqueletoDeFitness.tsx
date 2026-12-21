/*
  Lo que se ve mientras baja una pestaña de Fitness (guia del rediseño): la
  forma de lo que viene, latiendo despacio, en vez de un "Cargando…" suelto.
  Con "reducir movimiento" del sistema queda quieto.
*/
const BLOQUE = "rounded-2xl bg-linea animate-pulse motion-reduce:animate-none";

export default function EsqueletoDeFitness() {
  return (
    <div role="status" aria-label="Cargando" className="space-y-3">
      <div className={`${BLOQUE} h-44`} />
      <div className={`${BLOQUE} h-14`} />
      <div className="grid grid-cols-3 gap-2">
        <div className={`${BLOQUE} h-[68px]`} />
        <div className={`${BLOQUE} h-[68px]`} />
        <div className={`${BLOQUE} h-[68px]`} />
      </div>
      <div className={`${BLOQUE} h-16`} />
      <div className={`${BLOQUE} h-16`} />
    </div>
  );
}
