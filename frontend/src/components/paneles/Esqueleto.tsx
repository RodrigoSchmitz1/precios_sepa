/* La forma del contenido mientras llega (spec paneles-personales), en vez de "Cargando". */
export default function Esqueleto({ renglones = 3, className = "" }: { renglones?: number; className?: string }) {
  return (
    <div role="status" aria-label="Buscando precios" className={`grid gap-2 animate-pulse motion-reduce:animate-none ${className}`}>
      {Array.from({ length: renglones }, (_, i) => (
        <span key={i} className={`block h-4 rounded-full bg-linea ${i === renglones - 1 && renglones > 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
