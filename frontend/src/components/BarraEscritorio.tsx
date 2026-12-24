import { Link, NavLink, useLocation } from "react-router";
import { ScanLine } from "lucide-react";
import { useLista } from "../contexto/lista";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { BARRA_CELULAR, esParteDe, RUTA_CARGAR_TICKET, type Seccion } from "../utils/secciones";
import Icono from "./Icono";

/*
  En la computadora, los mismos botones que la barra del celular y en el mismo
  orden (2026-12-23): antes el menu de arriba mostraba aparte secciones que en
  el celular ya estan juntas. El resto esta en "Mas" (MenuMas).
*/
const CLASE = "flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 lg:px-3 py-2 text-sm font-semibold transition-colors";
const QUIETO = "text-tinta-media hover:text-marca hover:bg-marca-tenue";

function Boton({ seccion, cantidad }: { seccion: Seccion; cantidad: number }) {
  const { pathname } = useLocation();
  const parte = esParteDe(pathname, seccion.ruta);
  return (
    <NavLink
      to={seccion.ruta}
      end={seccion.ruta === "/"}
      className={({ isActive }) => `${CLASE} ${isActive || parte ? "bg-marca text-white shadow-[0_4px_12px_rgb(91_61_245/0.3)]" : QUIETO}`}
    >
      <span className="hidden md:inline">
        <Icono de={seccion.icono} />
      </span>
      {seccion.corto}
      {cantidad > 0 && (
        <span className="min-w-5 h-5 px-1 rounded-full bg-ahorro text-white text-[11px] font-bold leading-5 text-center numero">
          {" "}
          {cantidad}
          <span className="sr-only"> {cantidad === 1 ? "producto" : "productos"}</span>
        </span>
      )}
    </NavLink>
  );
}

export default function BarraEscritorio() {
  const { lista } = useLista();
  const fotos = useFotosActivas();
  const boton = (s: Seccion) => <Boton key={s.ruta} seccion={s} cantidad={s.ruta === "/lista" ? lista.length : 0} />;
  return (
    <nav className="hidden sm:flex items-center gap-0.5 overflow-x-auto -mx-1 px-1 min-w-0">
      {BARRA_CELULAR.slice(0, 2).map(boton)}
      {fotos && (
        <Link to={RUTA_CARGAR_TICKET} className={`${CLASE} fondo-marca text-white`}>
          <Icono de={ScanLine} />
          Escanear
        </Link>
      )}
      {BARRA_CELULAR.slice(2).map(boton)}
    </nav>
  );
}
