import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { marcarBienvenida } from "../../utils/bienvenida";
import basicos from "../../assets/portada/basicos.webp";
import pasillo from "../../assets/portada/pasillo.webp";

/*
  La bienvenida es el comienzo de la pagina (openspec inicio-con-promos-destacadas):
  el changuito en el pasillo y, al deslizar, el recuadro con la compra crece.
  Inicio empieza encima de su ultimo tramo y sube con el dedo; cuando la promo
  quedo en su lugar y el desplazamiento termino, se retira. Adaptado de "Scroll
  media expansion hero" (21st.dev, arunachalam) con el scroll normal.
*/
type Props = {
  /** El Inicio que sube por encima. */
  inicio: RefObject<HTMLElement | null>;
  /** La promo ya ocupa la pantalla: la bienvenida cuenta como vista. */
  alLlegar: () => void;
  /** Ya se puede sacar de la pagina. */
  alTerminar: () => void;
};

/** Cuanto sin desplazamiento para darlo por terminado. */
const QUIETO_MS = 140;

/** Cuanto hay que desplazarse para que Inicio quede debajo del encabezado. */
function destinoDe(inicio: HTMLElement | null): number {
  const encabezado = document.querySelector("header")?.offsetHeight ?? 0;
  return (inicio?.getBoundingClientRect().top ?? 0) + window.scrollY - encabezado;
}

export default function Apertura({ inicio, alLlegar, alTerminar }: Props) {
  const quieto = useMovimientoReducido();
  const escenario = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const fondo = useRef<HTMLImageElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const izquierda = useRef<HTMLSpanElement>(null);
  const derecha = useRef<HTMLSpanElement>(null);
  const final = useRef<HTMLParagraphElement>(null);
  const espera = useRef(0);
  const tocando = useRef(false);
  const salto = useRef(0);
  const programarRef = useRef<() => void>(() => {});
  const avisos = useRef({ alLlegar, alTerminar });
  useEffect(() => {
    avisos.current = { alLlegar, alTerminar };
  });

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const antes = raiz.style.overflowAnchor;
    // El navegador no tiene que acomodar solo el desplazamiento al sacarla.
    raiz.style.overflowAnchor = "none";
    marcarBienvenida("tapa");
    if (window.scrollY > 0) window.scrollTo(0, 0);
    return () => {
      raiz.style.overflowAnchor = antes;
      marcarBienvenida("no");
    };
  }, []);

  // Un solo efecto y sin rearmarse: volver a pintar React no corta la espera en curso.
  useEffect(() => {
    let cuadro = 0;
    const pintar = () => {
      const c = escenario.current;
      const m = media.current;
      if (!c || !m) return;
      const alto = c.clientHeight;
      const ancho = c.clientWidth;
      const p = quieto ? 1 : Math.min(window.scrollY / (alto * 0.5 || 1), 1);
      const escala = 0.58 + p * 0.42;
      const altoMedia = ancho * 0.75;
      m.style.transform = `translate(${(ancho * (1 - escala)) / 2}px, ${alto * (0.79 - p * 0.33) - (altoMedia * escala) / 2}px) scale(${escala})`;
      m.style.borderRadius = `${(22 * (1 - p)) / escala}px`;
      if (fondo.current) fondo.current.style.opacity = String(1 - p);
      if (titulo.current) titulo.current.style.opacity = String(Math.max(0, 1 - p * 1.6));
      if (izquierda.current) izquierda.current.style.transform = `translateX(${-p * ancho}px)`;
      if (derecha.current) derecha.current.style.transform = `translateX(${p * ancho}px)`;
      if (final.current) final.current.style.opacity = String(Math.max(0, (p - 0.65) / 0.35));
    };
    const programar = () => {
      window.clearTimeout(espera.current);
      espera.current = window.setTimeout(() => {
        if (tocando.current || window.scrollY < destinoDe(inicio.current) - 2) return;
        avisos.current.alTerminar();
      }, QUIETO_MS);
    };
    const alDesplazar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(pintar);
      const destino = destinoDe(inicio.current);
      const llego = destino > 0 && window.scrollY >= destino * 0.82;
      marcarBienvenida(llego ? "puesta" : "tapa");
      if (llego) avisos.current.alLlegar();
      programar();
    };
    const alApoyar = () => (tocando.current = true);
    const alLevantar = () => {
      tocando.current = false;
      programar();
    };
    programarRef.current = programar;
    pintar();
    window.addEventListener("scroll", alDesplazar, { passive: true });
    window.addEventListener("resize", pintar);
    window.addEventListener("touchstart", alApoyar, { passive: true });
    window.addEventListener("touchend", alLevantar, { passive: true });
    window.addEventListener("touchcancel", alLevantar, { passive: true });
    return () => {
      cancelAnimationFrame(cuadro);
      window.clearTimeout(espera.current);
      window.clearTimeout(salto.current);
      window.removeEventListener("scroll", alDesplazar);
      window.removeEventListener("resize", pintar);
      window.removeEventListener("touchstart", alApoyar);
      window.removeEventListener("touchend", alLevantar);
      window.removeEventListener("touchcancel", alLevantar);
    };
  }, [quieto, inicio]);

  function saltar() {
    avisos.current.alLlegar();
    const top = destinoDe(inicio.current);
    window.scrollTo({ top, behavior: quieto ? "auto" : "smooth" });
    programarRef.current();
    // Donde el desplazamiento suave no anda, se llega de un salto.
    salto.current = window.setTimeout(() => {
      if (window.scrollY < top - 2) window.scrollTo(0, top);
      programarRef.current();
    }, 900);
  }

  return (
    <section
      aria-label="Bienvenida a Changuito"
      // Sube hasta el borde (el encabezado esta oculto) y deja a Inicio encima de su ultimo tramo.
      className={`relative -mt-16 -mb-[100svh] text-white ${quieto ? "h-[200svh]" : "h-[260svh]"}`}
    >
      <div ref={escenario} className="sticky top-0 h-[100svh] overflow-hidden bg-[#141519]">
        <img ref={fondo} src={pasillo} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div ref={media} className="absolute left-0 top-0 aspect-[4/3] w-full origin-top-left overflow-hidden rounded-[22px] shadow-[0_20px_60px_rgb(0_0_0/.65)] will-change-transform">
          <img src={basicos} alt="Una compra chica al lado de una mucho más grande" className="h-full w-full object-cover" />
        </div>
        <button
          type="button"
          onClick={saltar}
          className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] z-10 min-h-11 rounded-full bg-white px-4 text-[13px] font-extrabold text-[#14122b] focus-visible:outline-lima"
        >
          Saltar
        </button>
        <h1 ref={titulo} className="absolute inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] text-center text-[40px] font-extrabold leading-[.98] tracking-tighter [text-shadow:0_4px_24px_rgb(0_0_0/.8)]">
          <span ref={izquierda} className="block">Más changuito </span>
          <span ref={derecha} className="block text-[#c8ff4d]">por la misma plata</span>
        </h1>
        <p ref={final} className="absolute inset-x-6 top-[15%] text-center text-[30px] font-extrabold leading-[1.1] tracking-[-0.03em] text-balance opacity-0">
          Compará antes de ir y llevate más.
        </p>
      </div>
    </section>
  );
}
