import { useCallback, useEffect, useRef, useState } from "react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import basicos from "../../assets/portada/basicos.webp";
import pasillo from "../../assets/portada/pasillo.webp";

/*
  La apertura de la portada en el celular: el changuito en el pasillo y, al
  deslizar, el recuadro con la compra crece. Adaptado de "Scroll media expansion
  hero" (21st.dev, arunachalam) con el scroll normal: el original lo bloquea y en
  Android se traba. El recuadro queda apaisado para no recortar la comparacion.
*/
export default function Apertura({ alCerrar }: { alCerrar: () => void }) {
  const quieto = useMovimientoReducido();
  const caja = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const fondo = useRef<HTMLImageElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const izquierda = useRef<HTMLSpanElement>(null);
  const derecha = useRef<HTMLSpanElement>(null);
  const final = useRef<HTMLDivElement>(null);
  const [abierta, setAbierta] = useState(false);

  const pintar = useCallback(() => {
    const c = caja.current;
    const m = media.current;
    if (!c || !m) return;
    const p = quieto ? 1 : Math.min(c.scrollTop / (c.clientHeight * 0.5 || 1), 1);
    m.style.width = `${58 + p * 42}%`;
    m.style.top = `${79 - p * 33}%`;
    m.style.borderRadius = `${22 * (1 - p)}px`;
    if (fondo.current) fondo.current.style.opacity = String(1 - p);
    if (titulo.current) titulo.current.style.opacity = String(1 - p * 1.6);
    if (izquierda.current) izquierda.current.style.transform = `translateX(${-p * c.clientWidth}px)`;
    if (derecha.current) derecha.current.style.transform = `translateX(${p * c.clientWidth}px)`;
    if (final.current) final.current.style.opacity = String(Math.max(0, (p - 0.65) / 0.35));
    // El boton del final no se toca hasta que se ve.
    setAbierta(p > 0.9);
  }, [quieto]);

  useEffect(() => {
    // La pagina de atras no se mueve mientras esta la apertura.
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pintar();
    window.addEventListener("resize", pintar);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("resize", pintar);
    };
  }, [pintar]);

  return (
    <div
      ref={caja}
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida a Changuito"
      onScroll={() => requestAnimationFrame(pintar)}
      className="fixed inset-0 z-[1500] overflow-y-auto overscroll-contain bg-[#141519] text-white [scrollbar-width:none]"
    >
      <div className="h-[155%]">
        <div className="sticky top-0 h-[64.5%] overflow-hidden">
          <img ref={fondo} src={pasillo} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div
            ref={media}
            className="absolute left-1/2 top-[79%] aspect-[4/3] w-[58%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[22px] shadow-[0_20px_60px_rgb(0_0_0/.65)]"
          >
            <img src={basicos} alt="Una compra chica al lado de una mucho más grande" className="h-full w-full object-cover" />
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] z-10 rounded-full bg-white/90 px-3.5 py-2.5 text-xs font-extrabold text-[#0b0b12]"
          >
            Saltar
          </button>
          <h1 ref={titulo} className="absolute inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] text-center text-[40px] font-extrabold leading-[.98] tracking-tighter [text-shadow:0_4px_24px_rgb(0_0_0/.8)]">
            <span ref={izquierda} className="block">Más changuito </span>
            <span ref={derecha} className="block text-[#c8ff4d]">por la misma plata</span>
          </h1>
          <div ref={final} className={`absolute inset-x-6 bottom-[8%] text-center opacity-0 ${abierta ? "" : "invisible"}`}>
            <p className="text-2xl font-extrabold leading-tight tracking-tight">Compará antes de ir y llevate más.</p>
            <button type="button" onClick={alCerrar} className="mt-4 w-full rounded-full bg-[#c8ff4d] p-4 font-extrabold text-[#0b0b12]">
              Ver las promos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
