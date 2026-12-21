import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import type { Desafio } from "../../utils/comunidad";
import { FOTOS } from "./fotos";

/*
  El desafio: la foto crece mientras se desliza y el titulo se abre hacia los
  costados. Adaptado de "Scroll media expansion hero" (21st.dev, arunachalam),
  pero con el scroll normal de la pagina: el original lo bloquea y lo maneja por
  su cuenta, que en Android se traba. Con "reducir movimiento" la foto ya esta
  entera. Los estilos que cambian con el scroll se escriben directo, sin volver
  a dibujar.
*/
export default function DesafioExpandido({ desafio }: { desafio: Desafio }) {
  const quieto = useMovimientoReducido();
  const caja = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const fondo = useRef<HTMLDivElement>(null);
  const izquierda = useRef<HTMLSpanElement>(null);
  const derecha = useRef<HTMLSpanElement>(null);
  const pie = useRef<HTMLParagraphElement>(null);
  const [aviso, setAviso] = useState("");

  const pintar = useCallback(() => {
    const c = caja.current;
    const m = media.current;
    if (!c || !m) return;
    const alto = c.clientHeight;
    const p = quieto ? 1 : Math.min(c.scrollTop / (alto * 0.85 || 1), 1);
    m.style.width = `${66 + p * 34}%`;
    m.style.height = `${46 + p * 54}%`;
    m.style.borderRadius = `${28 * (1 - p)}px`;
    if (fondo.current) fondo.current.style.opacity = String(1 - p);
    if (pie.current) pie.current.style.opacity = String(1 - p * 3);
    for (const [ref, lado] of [[izquierda, -1], [derecha, 1]] as const) {
      if (!ref.current) continue;
      ref.current.style.transform = `translateX(${lado * p * c.clientWidth}px)`;
      ref.current.style.opacity = String(1 - p * 1.5);
    }
  }, [quieto]);

  useEffect(() => {
    pintar();
    window.addEventListener("resize", pintar);
    return () => window.removeEventListener("resize", pintar);
  }, [pintar]);

  const foto = FOTOS[desafio.id];
  return (
    <div ref={caja} onScroll={() => requestAnimationFrame(pintar)} className="fixed inset-0 z-[1400] overflow-y-auto bg-[#0b0b12] text-[#f4f2ff]">
      <div className="sticky top-0 z-10 h-0">
        <Link
          to="/comunidad"
          viewTransition
          className="absolute left-4 top-[calc(1rem+env(safe-area-inset-top))] rounded-full bg-white/90 px-3.5 py-2.5 text-[13px] font-extrabold text-[#0b0b12]"
        >
          ← Comunidad
        </Link>
      </div>
      <div className="relative h-[200%]">
        <div className="sticky top-0 h-1/2 overflow-hidden">
          <div ref={fondo} aria-hidden="true" className="absolute inset-0">
            <img src={foto} alt="" className="h-full w-full scale-[1.15] object-cover blur-[28px] brightness-50" />
          </div>
          <div ref={media} className="absolute left-1/2 top-1/2 h-[46%] w-[66%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] shadow-[0_0_60px_rgb(0_0_0/.45)]">
            <img src={foto} alt="" className="h-full w-full object-cover" />
          </div>
          <h1 className="pointer-events-none absolute inset-x-0 top-[74px] text-center text-5xl font-extrabold leading-[.95] tracking-tighter text-white [text-shadow:0_4px_24px_rgb(0_0_0/.7)]">
            <span ref={izquierda} className="block">{desafio.titulo[0]} </span>
            <span ref={derecha} className="block">{desafio.titulo[1]}</span>
          </h1>
          <p ref={pie} className="absolute inset-x-0 bottom-7 text-center text-[13px] font-bold text-white">Deslizá para ver el desafío ↓</p>
        </div>
      </div>
      <div className="mx-auto max-w-md px-6 pt-7 pb-16">
        <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#9d9ab5]">Ejemplo · {desafio.marca}</p>
        <p className="mt-2 text-[92px] font-extrabold leading-[.9] tracking-tighter text-[#c8ff4d] numero">{desafio.cupos}</p>
        <p className="text-[15px] leading-relaxed text-[#9d9ab5]">
          cupos para ganar {desafio.premio.toLowerCase()}. Cierra el {desafio.cierra} y ya participan {desafio.participan} personas.
        </p>
        <h2 className="mt-8 mb-2 text-[22px] font-bold tracking-tight">Cómo se gana</h2>
        <ol>
          {[
            "Comprá el producto. Tu ticket en Changuito lo comprueba.",
            "Publicá un video corto en Instagram o TikTok, mencionando a @changuito y a la marca.",
            "Pegá el link. La marca elige a quienes ganan.",
          ].map((paso, i) => (
            <li key={paso} className="flex gap-4 border-t border-white/10 py-4">
              <span aria-hidden="true" className="min-w-8 text-3xl font-extrabold leading-none tracking-tighter text-[#7c63ff]">{i + 1}</span>
              <span className="text-[15px] leading-relaxed text-[#9d9ab5]">{paso}</span>
            </li>
          ))}
        </ol>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAviso("Es un ejemplo: todavía no se pueden enviar videos.");
          }}
        >
          <input
            type="url"
            aria-label="Link de tu video"
            placeholder="https://www.instagram.com/reel/…"
            className="mt-2 w-full rounded-2xl border border-[#2b2a3a] bg-[#17161f] p-4 text-base"
          />
          <button type="submit" className="mt-3 w-full rounded-full bg-[#c8ff4d] p-4 text-base font-extrabold text-[#0b0b12]">
            Enviar mi video
          </button>
          <p role="status" className="mt-3 text-center text-sm text-[#9d9ab5]">{aviso}</p>
        </form>
      </div>
    </div>
  );
}
