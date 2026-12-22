import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
  Los super de la zona en fila, sobre el violeta, con una raya que se mueve hasta el elegido
  (openspec estilo-nuevo-e-inicio). La raya mide 100 px y se estira con scale:
  asi solo se anima transform.
*/
export default function SupersEnFila({ cadenas, actual, alElegir }: { cadenas: string[]; actual: string; alElegir: (cadena: string) => void }) {
  const fila = useRef<HTMLDivElement>(null);
  const [raya, setRaya] = useState<{ x: number; ancho: number } | null>(null);
  const [medida, setMedida] = useState(0);
  const firma = cadenas.join("|");

  // Con la letra ya cargada y al cambiar el ancho, los botones miden otra cosa.
  useEffect(() => {
    const medir = () => setMedida((m) => m + 1);
    void document.fonts?.ready.then(medir);
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  // Al volver con un super del final elegido, la fila arranca donde se ve.
  useLayoutEffect(() => {
    const caja = fila.current;
    const boton = caja?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (caja && boton) caja.scrollLeft = boton.offsetLeft - (caja.clientWidth - boton.offsetWidth) / 2;
  }, []);

  useLayoutEffect(() => {
    const boton = fila.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (boton) setRaya({ x: boton.offsetLeft, ancho: boton.offsetWidth });
  }, [actual, firma, medida]);

  return (
    <div ref={fila} role="group" aria-label="Supermercados" className="relative flex shrink-0 gap-[22px] overflow-x-auto px-5 [scrollbar-width:none]">
      {cadenas.map((cadena) => (
        <button
          key={cadena}
          type="button"
          aria-pressed={cadena === actual}
          onClick={(e) => {
            alElegir(cadena);
            e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "center" });
          }}
          className={`shrink-0 whitespace-nowrap min-h-12 text-[17px] font-extrabold transition-opacity focus-visible:outline-lima ${cadena === actual ? "" : "opacity-85"}`}
        >
          {cadena}
        </button>
      ))}
      {raya && (
        <span
          aria-hidden="true"
          className="absolute left-0 bottom-1 h-1 w-[100px] origin-left bg-current transition-transform duration-[280ms] ease-[var(--mueve)] motion-reduce:transition-none"
          style={{ transform: `translateX(${raya.x}px) scaleX(${raya.ancho / 100})` }}
        />
      )}
    </div>
  );
}
