import { useState, type Ref } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, Share } from "lucide-react";
import type { DatosParaCompartir } from "../../utils/compartir";
import { useFigurita } from "../../utils/figurita";
import { iconoDeGondola } from "../../utils/iconoDeGondola";
import BotonCompartir from "../BotonCompartir";
import Icono from "../Icono";

/* El producto grande sobre amarillo, con volver y compartir (openspec detalle-de-producto). */

/** Volver a la pantalla de la app de la que se vino; si se llego por un enlace, a Mi compra. */
function Volver() {
  const navegar = useNavigate();
  // React Router guarda en el historial cuantas pantallas de la app hay detras.
  const hayAtras = (window.history.state?.idx ?? 0) > 0;
  if (!hayAtras) {
    return (
      <Link to="/lista" className="volver">
        <Icono de={ArrowLeft} /> Mi compra
      </Link>
    );
  }
  return (
    <button type="button" className="volver" onClick={() => navegar(-1)}>
      <Icono de={ArrowLeft} /> Volver
    </button>
  );
}

export function Arriba({ compartir }: { compartir?: () => DatosParaCompartir }) {
  return (
    <div className="arriba">
      <Volver />
      {compartir && (
        <BotonCompartir datos={compartir} etiqueta={<Icono de={Share} />} nombre="Compartir" clase="comparte" claseAviso="aviso-link" />
      )}
    </div>
  );
}

/* La foto recortada; si no se puede recortar, entera en un marco blanco; sin foto, el de su gondola. */
function Foto({ id, categoria, referencia }: { id: string; categoria?: string | null; referencia?: Ref<HTMLImageElement> }) {
  const figurita = useFigurita(id, true);
  const [fallo, setFallo] = useState<string | null>(null);
  if (figurita === undefined) return null;
  if (figurita === "sin-foto" || fallo === id) {
    return (
      <span className="sin-foto" aria-hidden="true">
        <Icono de={iconoDeGondola(categoria)} tam={56} />
      </span>
    );
  }
  return (
    <img
      ref={referencia}
      src={figurita.src}
      alt=""
      className={figurita.recortada ? "foto" : "foto entera"}
      onError={() => setFallo(id)}
    />
  );
}

type DatosDePieza = { id: string; nombre: string; detalle: string; categoria?: string | null; referencia?: Ref<HTMLImageElement> };

export function Pieza({ id, nombre, detalle, categoria, referencia }: DatosDePieza) {
  // Un nombre largo se achica para que entre entero sin empujar el precio.
  // SEPA pega palabras con puntos ("x500g.suave"): ahi se puede cortar el renglon.
  const conCortes = nombre.replace(/([.&/])(?=\p{L}{2})/gu, "$1\u200b");
  const palabra = Math.max(...conCortes.split(/[\s\u200b]+/).map((x) => x.length));
  // Ni una palabra larga se parte al medio: la letra baja hasta que entra.
  const largo = nombre.length > 70 || palabra > 13 ? "muy-largo" : nombre.length > 38 || palabra > 10 ? "largo" : "";
  return (
    <div className="pieza">
      <div>
        <h1 className={largo}>{conCortes}</h1>
        {detalle && <p>{detalle}</p>}
      </div>
      <div className="marco">
        <Foto id={id} categoria={categoria} referencia={referencia} />
      </div>
    </div>
  );
}
