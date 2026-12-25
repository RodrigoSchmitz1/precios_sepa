/* Piezas que comparten las solapas y las pantallas de adentro. */
import { Play } from "lucide-react";
import Icono from "../../Icono";
import { useComunidad } from "./contexto";
import type { Marca, Publicacion } from "./ejemplos";
import { Cara, Escena } from "./Dibujos";

/** Adonde lleva un toque, con lo tocado (para devolverle el foco y crecer desde ahi). */
export type Ir = (ruta: string, desde: HTMLElement) => void;

/** La miniatura de una publicacion. `sola`: sin el pie con la persona. */
export function MiniaturaDeVideo({ video, ir, sola = false }: { video: Publicacion; ir: Ir; sola?: boolean }) {
  const persona = useComunidad().persona(video.personaId)!;
  return (
    <button type="button" className="pieza" data-video={video.id} aria-label={sola ? `${video.titulo}, de ${persona.nombre}` : undefined} onClick={(e) => ir(`/comunidad/demo/video/${video.id}`, e.currentTarget)}>
      <span className="com-lamina">
        <Escena personaId={video.personaId} dibujo={video.dibujo} />
        {video.elegida && <span className="sello">Ganó el premio</span>}
        <span className="play">
          <Icono de={Play} tam={16} className="fill-current" />
        </span>
      </span>
      {!sola && (
        <span className="pie">
          <Cara id={persona.id} />
          <span>
            <b>{video.titulo}</b>
            <small>
              {persona.nombre}, {persona.ciudad}
            </small>
          </span>
        </span>
      )}
    </button>
  );
}

export function Logo({ marca }: { marca: Marca }) {
  return (
    <span className="logo" style={{ background: marca.colores[1], color: marca.colores[2] }} aria-hidden="true">
      {marca.nombre[0]}
    </span>
  );
}

export function BotonSeguir({ marca }: { marca: Marca }) {
  const { siguiendo, seguir } = useComunidad();
  const sigue = siguiendo.includes(marca.id);
  return (
    <button type="button" className={sigue ? "boton corto claro" : "boton corto"} aria-pressed={sigue} aria-label={`${sigue ? "Siguiendo" : "Seguir"} a ${marca.nombre}`} data-seguir={marca.id} onClick={() => seguir(marca.id)}>
      {sigue ? "Siguiendo" : "Seguir"}
    </button>
  );
}

export function Llave({ encendida, titulo, detalle, cambiar }: { encendida: boolean; titulo: string; detalle: string; cambiar: () => void }) {
  return (
    <button type="button" className="llave" role="switch" aria-checked={encendida} onClick={cambiar}>
      <span>
        {titulo}
        <small>{detalle}</small>
      </span>
      <i aria-hidden="true" />
    </button>
  );
}
