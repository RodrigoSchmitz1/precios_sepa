/*
  La pared de marcas: 16 reales con un producto y su nombre. Empieza con nombre y
  color, y cada tarjeta se rehace cuando llega su foto. La lista para lectores y
  teclado esta al lado.
*/
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { Marca } from "../../api/marcas";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { colorDeRespaldo, pintura } from "../../utils/colorDeMarca";
import { pedirFigurita, type Figurita } from "../../utils/figurita";
import { crearPared, type Pared, type Tarjeta } from "../comunidad/motorDeLaPared";
import Icono from "../Icono";

const TOQUE_PX = 10;

type Foto = { imagen: HTMLImageElement; color?: [number, number, number] | null };

function tarjetas(marcas: Marca[], fotos: (Foto | undefined)[]): Tarjeta {
  return async (i, ancho, alto) => {
    const marca = marcas[i];
    const foto = fotos[i];
    const p = pintura(foto?.color ?? colorDeRespaldo(marca.id));
    return (x) => {
      const fondo = x.createLinearGradient(0, 0, 0, alto);
      fondo.addColorStop(0, p.luz);
      fondo.addColorStop(1, p.c);
      x.fillStyle = fondo;
      x.fillRect(0, 0, ancho, alto);
      if (foto) {
        const g = foto.imagen;
        const e = Math.min((ancho - 40) / g.width, (alto - 74) / g.height);
        const w = g.width * e;
        const h = g.height * e;
        x.shadowColor = "rgb(0 0 0/.3)";
        x.shadowBlur = 14;
        x.shadowOffsetY = 8;
        x.drawImage(g, (ancho - w) / 2, 62 + (alto - 74 - h) / 2, w, h);
        x.shadowColor = "transparent";
      }
      x.fillStyle = p.t;
      x.textAlign = "center";
      x.font = "800 34px Manrope,sans-serif";
      x.fillText(marca.nombre, ancho / 2, 45, ancho - 24);
    };
  };
}

export default function ParedDeMarcas({ marcas, tapada, abrir }: { marcas: Marca[]; tapada: boolean; abrir: (id: string, desde: HTMLElement) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pared = useRef<Pared | null>(null);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const reducido = useMovimientoReducido();
  const [frenada, setFrenada] = useState(false);
  const [aLaVista, setALaVista] = useState(true);
  const [activa, setActiva] = useState(() => !document.hidden);

  useEffect(() => {
    const fotos: (Foto | undefined)[] = [];
    const nueva = crearPared(lienzo.current!, marcas.length, tarjetas(marcas, fotos));
    pared.current = nueva;
    let viva = true;
    const bajas = marcas.map((m, i) =>
      pedirFigurita(
        m.producto,
        (f: Figurita) => {
          if (f === "sin-foto") return;
          const imagen = new Image();
          // Con la foto entera (sin recorte) la direccion es la de la API: sin esto el lienzo no la puede subir.
          imagen.crossOrigin = "anonymous";
          imagen.onload = () => {
            if (!viva) return;
            fotos[i] = { imagen, color: f.color };
            nueva.repintar(i);
          };
          imagen.src = f.src;
        },
        false,
        "marca",
      ),
    );
    const alCambiar = () => setActiva(!document.hidden);
    document.addEventListener("visibilitychange", alCambiar);
    const vista = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => setALaVista(e.isIntersecting)) : null;
    vista?.observe(lienzo.current!);
    const medida = typeof ResizeObserver === "function" ? new ResizeObserver(() => nueva.pintar()) : null;
    medida?.observe(lienzo.current!);
    return () => {
      viva = false;
      bajas.forEach((baja) => baja());
      document.removeEventListener("visibilitychange", alCambiar);
      vista?.disconnect();
      medida?.disconnect();
      nueva.destruir();
    };
  }, [marcas]);

  const andando = !frenada && !reducido && aLaVista && activa && !tapada;
  useEffect(() => {
    pared.current?.andar(andando);
  }, [andando, marcas]);

  return (
    <>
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
          if (i != null && marcas[i]) abrir(marcas[i].id, e.currentTarget);
        }}
      />
      {!reducido && (
        <button type="button" className="pausa" aria-label={frenada ? "Mover la pared" : "Frenar la pared"} onClick={() => setFrenada(!frenada)}>
          <Icono de={frenada ? Play : Pause} tam={20} />
        </button>
      )}
      <ul className="lista">
        {marcas.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={(e) => abrir(m.id, e.currentTarget)}>
              {m.nombre}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
