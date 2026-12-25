import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Icono from "../../Icono";
import { useMovimientoReducido } from "../../../contexto/useMovimientoReducido";
import { useComunidad } from "./contexto";
import { Cara } from "./Dibujos";
import { tarjetasDePersonas } from "./figurasEnPared";
import { crearPared, type Pared as LaPared } from "../motorDeLaPared";

/** Cuanto se puede correr el dedo para que siga siendo un toque. */
const TOQUE_PX = 10;

/**
 * La pared de elegidos. Pasa sola; no se desliza. `tapada`: hay una pantalla
 * encima, asi que no dibuja. La lista para lectores y teclado esta al lado.
 */
export default function Pared({ tapada, abrirPerfil }: { tapada: boolean; abrirPerfil: (id: number, desde: HTMLElement) => void }) {
  const { personas, yo } = useComunidad();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pared = useRef<LaPared | null>(null);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const reducido = useMovimientoReducido();
  const [frenada, setFrenada] = useState(false);
  const [aLaVista, setALaVista] = useState(true);
  const [activa, setActiva] = useState(() => !document.hidden);

  useEffect(() => {
    const elegidos = personas.filter((p) => p.gano);
    const nueva = crearPared(lienzo.current!, elegidos.length, tarjetasDePersonas(elegidos));
    pared.current = nueva;
    const alCambiar = () => setActiva(!document.hidden);
    document.addEventListener("visibilitychange", alCambiar);
    const vista = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => setALaVista(e.isIntersecting)) : null;
    vista?.observe(lienzo.current!);
    const medida = typeof ResizeObserver === "function" ? new ResizeObserver(() => nueva.pintar()) : null;
    medida?.observe(lienzo.current!);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      vista?.disconnect();
      medida?.disconnect();
      nueva.destruir();
    };
  }, [personas]);

  const andando = !frenada && !reducido && aLaVista && activa && !tapada;
  useEffect(() => {
    pared.current?.andar(andando);
  }, [andando, personas]);

  const elegidos = personas.filter((p) => p.gano);

  return (
    <section className="com-pared" aria-label="Personas elegidas por las marcas">
      <div className="arriba">
        <span className="ejemplo">Ejemplo</span>
        <button type="button" className="yo" aria-label="Tu perfil" onClick={(e) => abrirPerfil(yo.id, e.currentTarget)}>
          <Cara id={yo.id} />
        </button>
      </div>
      <h1>Las marcas te eligen</h1>
      <canvas
        ref={lienzo}
        aria-hidden="true"
        onPointerDown={(e) => {
          inicio.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          const desde = inicio.current;
          if (desde && Math.hypot(e.clientX - desde.x, e.clientY - desde.y) > TOQUE_PX) return;
          const i = pared.current?.tocar(e.clientX, e.clientY);
          if (i != null && elegidos[i]) abrirPerfil(elegidos[i].id, e.currentTarget);
        }}
      />
      {!reducido && (
        <button type="button" className="pausa" aria-label={frenada ? "Mover la pared" : "Frenar la pared"} onClick={() => setFrenada(!frenada)}>
          <Icono de={frenada ? Play : Pause} tam={20} />
        </button>
      )}
      <ul className="lista">
        {elegidos.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={(e) => abrirPerfil(p.id, e.currentTarget)}>
              {p.nombre}, de {p.ciudad}. Ganó {p.gano!.premio}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
