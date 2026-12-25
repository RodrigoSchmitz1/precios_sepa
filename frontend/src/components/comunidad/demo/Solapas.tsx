/* El contenido de las tres solapas. */
import { useEffect, useRef } from "react";
import { Bell, BellOff, Check, Plus } from "lucide-react";
import Icono from "../../Icono";
import { sinVer, useComunidad, type DesafioDeHoy } from "./contexto";
import { Dibujo } from "./Dibujos";
import { estiloDeMarca } from "./figura";
import { animar, SALE } from "../movimiento";
import { BotonSeguir, Llave, Logo, MiniaturaDeVideo, type Ir } from "./Piezas";
import { textoDeCierre } from "./reglas";

/** La tilde se dibuja sobre la miniatura recien publicada y se va. */
function Listo({ fin }: { fin: () => void }) {
  const caja = useRef<HTMLSpanElement>(null);
  const alTerminar = useRef(fin);
  useEffect(() => {
    alTerminar.current = fin;
  });
  useEffect(() => {
    animar(caja.current?.querySelector("path"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, delay: 220, easing: SALE, fill: "both" });
    animar(caja.current, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1500, fill: "both" });
    const reloj = setTimeout(() => alTerminar.current(), 1500);
    return () => clearTimeout(reloj);
  }, []);
  return (
    <span ref={caja} className="listo" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="m5 12.5 4.6 4.6L19.5 7" pathLength="1" />
      </svg>
    </span>
  );
}

export function ParaVos({ ir }: { ir: Ir }) {
  const { publicaciones, desafios, yo, recien, confirmado } = useComunidad();
  const yaSumo = publicaciones.some((p) => p.personaId === yo.id);
  const abiertos = desafios.filter((d) => d.abierto);
  const paraSumar = abiertos.find((d) => d.compra && !d.participa);
  const destino = paraSumar ? `/comunidad/demo/sumar/${paraSumar.id}` : abiertos[0] ? `/comunidad/demo/desafio/${abiertos[0].id}` : null;
  const invitar = !yaSumo && destino !== null;

  // Dos columnas parejas: cada publicacion va a la que viene mas corta.
  const columnas: [typeof publicaciones, typeof publicaciones] = [[], []];
  const altos = [0, invitar ? 172 : 0];
  for (const p of publicaciones) {
    const c = altos[0] <= altos[1] ? 0 : 1;
    columnas[c].push(p);
    altos[c] += p.dibujo.alto + 26;
  }

  return (
    <div className="galeria">
      {columnas.map((videos, c) => (
        <div key={c}>
          {c === 1 && invitar && (
            <button type="button" className="mio" onClick={(e) => ir(destino, e.currentTarget)}>
              <i aria-hidden="true">
                <Icono de={Plus} />
              </i>
              Sumá tu video
            </button>
          )}
          {videos.map((v) => (
            <div key={v.id} className="puesto">
              <MiniaturaDeVideo video={v} ir={ir} />
              {recien === v.id && <Listo fin={confirmado} />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Naipe({ desafio, indice, ir }: { desafio: DesafioDeHoy; indice: number; ir: Ir }) {
  const marca = useComunidad().marca(desafio.marcaId);
  return (
    <button
      type="button"
      className="naipe"
      style={{ ...estiloDeMarca(marca), "--n": indice } as React.CSSProperties}
      onClick={(e) => ir(`/comunidad/demo/desafio/${desafio.id}`, e.currentTarget)}
    >
      <span className="de">
        <Logo marca={marca} />
        {marca.nombre}
        <span className="ejemplo">Ejemplo</span>
      </span>
      <span className="premio">{desafio.premio}</span>
      <Dibujo piezas={desafio.dibujo} ancho={desafio.dibujo.length > 6 ? 214 : 268} />
      <span className="abajo">
        Eligen a {desafio.eligen}
        <br />
        {textoDeCierre(desafio.faltan)}
        <b>
          {desafio.participa && <Icono de={Check} tam={18} />}
          {desafio.participa ? "Participás" : "Ver el desafío"}
        </b>
      </span>
    </button>
  );
}

export function Desafios({ ir }: { ir: Ir }) {
  const abiertos = useComunidad().desafios.filter((d) => d.abierto);
  if (abiertos.length === 0) return <p className="nada">No hay desafíos abiertos. Seguí a las marcas que te gusten para enterarte cuando carguen uno.</p>;
  return (
    <div className="mazo">
      {abiertos.map((d, i) => (
        <Naipe key={d.id} desafio={d} indice={i} ir={ir} />
      ))}
    </div>
  );
}

export function Siguiendo({ ir }: { ir: Ir }) {
  const c = useComunidad();
  const abiertoDe = (marcaId: string) => c.desafios.find((d) => d.abierto && d.marcaId === marcaId);
  const seguidas = c.marcas.filter((m) => c.siguiendo.includes(m.id)).sort((a, b) => Number(!abiertoDe(a.id)) - Number(!abiertoDe(b.id)));
  const otras = c.marcas.filter((m) => !c.siguiendo.includes(m.id));
  const nuevos = sinVer(c).map((d) => d.id);

  return (
    <>
      <p className="dice">{seguidas.length ? "Te avisamos cuando una de tus marcas carga un desafío" : "Seguí una marca y te avisamos cuando cargue un desafío"}</p>
      <Llave encendida={c.avisos} titulo="Avisos" detalle={c.avisos ? "Los ves al entrar a Changuito" : "Apagados: los ves solo acá"} cambiar={c.cambiarAvisos} />
      <ul className="marcas" aria-label="Marcas que seguís">
        {seguidas.map((m) => {
          const d = abiertoDe(m.id);
          const muda = c.mudas.includes(m.id);
          return (
            <li key={m.id} className="sigue" style={estiloDeMarca(m)}>
              <button type="button" className="entera" onClick={(e) => ir(d ? `/comunidad/demo/desafio/${d.id}` : `/comunidad/demo/marca/${m.id}`, e.currentTarget)}>
                <b>{m.nombre}</b>
                <small>
                  {d && nuevos.includes(d.id) && <span className="nuevo">Nuevo</span>}
                  {d ? d.premio : "Sin desafíos por ahora"}
                </small>
              </button>
              {d && <Dibujo piezas={d.dibujo} ancho={118} />}
              <button type="button" className="campana" aria-pressed={!muda} aria-label={`Avisos de ${m.nombre}`} onClick={() => c.avisar(m.id)}>
                <Icono de={muda ? BellOff : Bell} tam={21} />
              </button>
            </li>
          );
        })}
      </ul>
      {otras.length > 0 && (
        <>
          <h2>{seguidas.length ? "Otras marcas" : "Marcas"}</h2>
          {otras.map((m) => (
            <div key={m.id} className="fila">
              <button type="button" onClick={(e) => ir(`/comunidad/demo/marca/${m.id}`, e.currentTarget)}>
                <Logo marca={m} />
                <span>
                  {m.nombre}
                  <small>{abiertoDe(m.id)?.premio ?? "Sin desafíos por ahora"}</small>
                </span>
              </button>
              <BotonSeguir marca={m} />
            </div>
          ))}
        </>
      )}
      <div className="demo">
        <span className="ejemplo">Ejemplo</span>
        <button type="button" className="boton claro" disabled={c.yaCargo} onClick={c.cargarDesafio}>
          {c.yaCargo ? "Lácteos ya lo cargó" : "Que Lácteos cargue un desafío"}
        </button>
      </div>
    </>
  );
}
