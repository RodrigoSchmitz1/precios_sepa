import { Link, NavLink, useLocation } from "react-router";
import { Keyboard, Mic } from "lucide-react";
import { BARRA, esParteDe, RUTA_CARGAR_TICKET, type Seccion } from "../utils/secciones";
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
const ACTIVO = "bg-marca text-white shadow-[0_4px_12px_rgb(91_61_245/0.3)]";

function Boton({ seccion }: { seccion: Seccion }) {
  const { pathname } = useLocation();
  const parte = esParteDe(pathname, seccion.ruta);
  const dibujo = (
    <>
      <span className="hidden md:inline">
        <Icono de={seccion.icono} />
      </span>
      {seccion.corto}
    </>
  );
  return (
    <NavLink
      to={seccion.ruta}
      end={seccion.ruta === "/"}
      className={({ isActive }) => `${CLASE} ${isActive || parte ? ACTIVO : QUIETO}`}
    >
      {dibujo}
    </NavLink>
  );
}

function MiCompra() {
  const { pathname } = useLocation();
  const { nombre, cuantos, toques } = useBotonCentral(true);
  const activo = pathname === "/lista" || esParteDe(pathname, "/lista");
  return (
    <Link to="/lista" draggable={false} aria-current={pathname === "/lista" ? "page" : undefined} className={`${CLASE} select-none ${activo ? ACTIVO : QUIETO}`} {...toques}>
      <span className="hidden md:inline">
        <LogoChango tam={20} />
      </span>
      {nombre}
      {cuantos > 0 && (
        <>
          <span className="sr-only">, </span>
          <span className="min-w-5 h-5 px-1 rounded-full bg-ahorro text-white text-[11px] font-bold leading-5 text-center numero">{cuantos}</span>
          <span className="sr-only">{cuantos === 1 ? " producto" : " productos"}</span>
        </>
      )}
    </Link>
  );
}

function Central({ ticket }: { ticket: Seccion }) {
  const { modo, nombre, lectura, toques } = useBotonCentral();
  const clase = `${CLASE} fondo-marca text-white select-none`;
  return modo === "compra" ? (
    <Link to={ticket.ruta} className={clase}>
      <Icono de={ticket.icono} />
      {ticket.corto}
    </Link>
  ) : (
    <button type="button" aria-label={lectura} className={clase} {...toques}>
      <Icono de={modo === "dictar" ? Mic : Keyboard} />
      <span aria-hidden="true">{nombre}</span>
    </button>
  );
}

export default function BarraEscritorio() {
  return (
    <nav className="hidden sm:flex items-center gap-0.5 overflow-x-auto -mx-1 px-1 min-w-0">
      {BARRA.map((s) => (s.ruta === RUTA_CARGAR_TICKET ? <Central key={s.ruta} ticket={s} /> : s.ruta === "/lista" ? <MiCompra key={s.ruta} /> : <Boton key={s.ruta} seccion={s} />))}
    </nav>
  );
}
