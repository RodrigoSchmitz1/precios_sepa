import { Link, NavLink, useLocation } from "react-router";
import { Keyboard, Mic } from "lucide-react";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { barraCelular, esParteDe, RUTA_CARGAR_TICKET, type Seccion } from "../utils/secciones";
import { COMUNIDAD_VISIBLE } from "../utils/comunidad";
import { useBotonCentral } from "./useBotonCentral";
import LogoChango from "./LogoChango";
import Icono from "./Icono";

/*
  En la computadora, los mismos botones que la barra del celular y en el mismo
  orden (2026-12-23): antes el menu de arriba mostraba aparte secciones que en
  el celular ya estan juntas. El resto esta en "Mas" (MenuMas).
*/
const CLASE = "flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 lg:px-3 py-2 text-sm font-semibold transition-colors";
const QUIETO = "text-tinta-media hover:text-marca hover:bg-marca-tenue";

function Boton({ seccion, barra }: { seccion: Seccion; barra: Seccion[] }) {
  const { pathname } = useLocation();
  const parte = esParteDe(pathname, seccion.ruta, barra);
  const dibujo = (
    <>
      <span className="hidden md:inline">
        <Icono de={seccion.icono} />
      </span>
      {seccion.corto}
    </>
  );
  if (seccion.ruta === RUTA_CARGAR_TICKET) {
    return (
      <Link to={seccion.ruta} className={`${CLASE} ${QUIETO}`}>
        {dibujo}
      </Link>
    );
  }
  return (
    <NavLink
      to={seccion.ruta}
      end={seccion.ruta === "/"}
      className={({ isActive }) => `${CLASE} ${isActive || parte ? "bg-marca text-white shadow-[0_4px_12px_rgb(91_61_245/0.3)]" : QUIETO}`}
    >
      {dibujo}
    </NavLink>
  );
}

function Central() {
  const { modo, nombre, lectura, cuantos, toques } = useBotonCentral();
  const clase = `${CLASE} fondo-marca text-white select-none`;
  const dibujo = (
    <>
      {modo === "compra" ? <LogoChango tam={18} /> : <Icono de={modo === "dictar" ? Mic : Keyboard} />}
      <span aria-hidden={modo === "compra" ? undefined : true}>{nombre}</span>
      {modo === "compra" && cuantos > 0 && (
        <>
          <span className="sr-only">, </span>
          <span className="min-w-5 h-5 px-1 rounded-full bg-ahorro text-white text-[11px] font-bold leading-5 text-center numero">{cuantos}</span>
          <span className="sr-only">{cuantos === 1 ? " producto" : " productos"}</span>
        </>
      )}
    </>
  );
  return modo === "compra" ? (
    <Link to="/lista" draggable={false} className={clase} {...toques}>
      {dibujo}
    </Link>
  ) : (
    <button type="button" aria-label={lectura} className={clase} {...toques}>
      {dibujo}
    </button>
  );
}

export default function BarraEscritorio() {
  const barra = barraCelular(COMUNIDAD_VISIBLE, useFotosActivas());
  return (
    <nav className="hidden sm:flex items-center gap-0.5 overflow-x-auto -mx-1 px-1 min-w-0">
      {barra.map((s) => (s.ruta === "/lista" ? <Central key={s.ruta} /> : <Boton key={s.ruta} seccion={s} barra={barra} />))}
    </nav>
  );
}
