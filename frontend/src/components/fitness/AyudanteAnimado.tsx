import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import type { Escena, Placa } from "./marioneta/marioneta.js";
import { EVENTO_FELICITAR } from "../../utils/ayudante/aliento";

/*
  El ayudante animado sosteniendo la barra (openspec fitness-con-estilo-nuevo).
  marioneta.js y las piezas del ayudante elegido se bajan recien aca. Mientras
  bajan, si no hay WebGL 2 o si algo falla, se ve el dibujo de siempre.
  La idea de la barra que se carga: "3D Barbell Loader Hero", Emirhan Albayrak
  (21st.dev, licencia MIT).
*/

type Props = {
  quien: "gorila" | "coneja";
  placas: Placa[];
  /** El dibujo quieto de siempre. */
  dibujo: ReactNode;
  /** Un disco llego a la barra. */
  onGolpe: () => void;
  /** La escena, cuando esta lista (null al soltarla o si no se pudo). */
  onEscena: (escena: Escena | null) => void;
  /** true mientras la persona lo tiene levantado con el boton. */
  sostenido: boolean;
};

export default function AyudanteAnimado({ quien, placas, dibujo, onGolpe, onEscena, sostenido }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [escena, setEscena] = useState<Escena | null>(null);
  const reducido = useMovimientoReducido();
  const ahora = useRef({ placas, onGolpe, onEscena, sostenido });
  const relojes = useRef<number[]>([]);
  const cargado = useRef(0);
  const entrada = useRef(false);

  useEffect(() => {
    ahora.current = { placas, onGolpe, onEscena, sostenido };
  });

  const luego = (ms: number, hacer: () => void) => relojes.current.push(window.setTimeout(hacer, ms));
  const frenar = () => {
    relojes.current.forEach((r) => window.clearTimeout(r));
    relojes.current = [];
  };
  const festejar = (g: Escena, espera: number, felicita = false) =>
    luego(espera, () => {
      g.levantar(true);
      luego(1900, () => {
        if (ahora.current.sostenido) return;
        g.levantar(false);
        luego(900, () => (felicita ? g.felicitar() : g.alAzar()));
      });
    });

  useEffect(() => {
    let vivo = true;
    let nueva: Escena | null = null;
    // Una caja nueva por escena: los listeners de marioneta se van con ella.
    const suya = document.createElement("div");
    suya.className = "absolute inset-0";
    caja.current!.appendChild(suya);
    import("./marioneta/marioneta.js")
      .then((m) => (vivo ? m.crearAyudante(suya, { quien, alto: suya.clientHeight < 330 ? 2000 : suya.clientHeight < 400 ? 1640 : 1580, alTocar: () => ahora.current.onGolpe() }) : null))
      .then((g) => {
        if (!vivo) return g?.soltar();
        if (!g) return;
        nueva = g;
        setEscena(g);
        ahora.current.onEscena(g);
      })
      .catch((e) => console.warn("El ayudante animado no anda:", e));
    return () => {
      vivo = false;
      frenar();
      entrada.current = false;
      nueva?.soltar();
      suya.remove();
      setEscena(null);
      ahora.current.onEscena(null);
    };
    // La entrada y los cambios de discos van en sus efectos.
  }, [quien]);

  // La entrada: los discos llegan de a uno y el ayudante levanta.
  useEffect(() => {
    if (!escena) return;
    const P = ahora.current.placas;
    cargado.current = P.reduce((s, p) => s + p.kcal, 0);
    entrada.current = true;
    escena.cargar([]);
    if (reducido) escena.cargar(P);
    else {
      P.forEach((_, i) => luego(350 + i * 260, () => escena.cargar(P.slice(0, i + 1))));
      if (P.length) festejar(escena, 700 + P.length * 260);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escena]);

  // Anotar una caminata o una corrida tambien se festeja.
  useEffect(() => {
    if (!escena) return;
    const felicitar = () => escena.felicitar();
    window.addEventListener(EVENTO_FELICITAR, felicitar);
    return () => window.removeEventListener(EVENTO_FELICITAR, felicitar);
  }, [escena]);

  // Anotar tiene prioridad sobre cualquier movimiento.
  const firma = placas.map((p) => p.id).join("|");
  const firmaPuesta = useRef(firma);
  useEffect(() => {
    const antes = firmaPuesta.current;
    firmaPuesta.current = firma;
    if (!escena || !entrada.current || antes === firma) return;
    const P = ahora.current.placas;
    const total = P.reduce((s, p) => s + p.kcal, 0);
    const subio = total > cargado.current;
    cargado.current = total;
    frenar();
    if (reducido) return escena.cargar(P);
    luego(260, () => escena.cargar(P));
    if (subio) festejar(escena, 1300, true);
    else if (!ahora.current.sostenido) escena.levantar(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firma, escena]);

  return (
    <div ref={caja} className="absolute inset-0" data-testid="lienzo" data-animado={escena ? "si" : "no"}>
      {!escena && <div className="fit-dibujo">{dibujo}</div>}
    </div>
  );
}
