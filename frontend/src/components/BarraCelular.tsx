import { NavLink, Link, useLocation } from "react-router";
import { useBienvenida } from "../utils/bienvenida";
import { BARRA, esOfertas, esParteDe, RUTA_CARGAR_TICKET, type Seccion as DatosSeccion } from "../utils/secciones";
import { useBotonCentral } from "./useBotonCentral";
import LogoChango from "./LogoChango";
import { vibrar } from "../utils/app/vibrar";
import { Keyboard, Mic } from "lucide-react";
import Icono from "./Icono";

function Lugar({ activo, children }: { activo: boolean; children: React.ReactNode }) {
  return <span className={`relative grid h-7 w-11 place-items-center ${activo ? "[&>svg]:fill-current/20" : ""}`}>{children}</span>;
}

const CLASE_BOTON = "flex flex-col items-center justify-end gap-0.5 min-h-14 w-full pt-1.5 pb-2 text-xs font-bold whitespace-nowrap transition-[color,scale] duration-[140ms] ease-[var(--sale)] active:scale-95";
/** Para los botones que se mantienen apretados. */
const CLASE_APRETAR = "select-none [-webkit-touch-callout:none] touch-manipulation";

/*
  El fundido entre secciones, salvo saliendo de Ofertas: con sus estantes en dos
  columnas, WebKit cierra la pagina al volver (openspec ofertas-en-una-pantalla).
*/
const conFundido = (pathname: string) => !esOfertas(pathname);

function Seccion({ seccion }: { seccion: DatosSeccion }) {
  const { pathname } = useLocation();
  const parte = esParteDe(pathname, seccion.ruta);
  return (
    <li>
      <NavLink
        to={seccion.ruta}
        end={seccion.ruta === "/"}
        viewTransition={conFundido(pathname)}
        className={({ isActive }) => `${CLASE_BOTON} ${isActive || parte ? "text-marca" : "text-tinta-media"}`}
      >
        {({ isActive }) => (
          <>
            <Lugar activo={isActive || parte}>
              <Icono de={seccion.icono} />
            </Lugar>
            {seccion.corto}
          </>
        )}
      </NavLink>
    </li>
  );
}

/* Mi compra, con cuantos productos hay. Mantenerla apretada dicta. */
function MiCompra() {
  const { pathname } = useLocation();
  const { nombre, cuantos, toques } = useBotonCentral(true);
  const activo = pathname === "/lista" || esParteDe(pathname, "/lista");
  // El nombre se arma con lo que se ve ("Mi compra, 5 productos"), sin aria-label:
  // asi lo escrito siempre es parte del nombre. Va primero en el documento y debajo en la pantalla.
  return (
    <li>
      <Link
        to="/lista"
        viewTransition={conFundido(pathname)}
        draggable={false}
        aria-current={pathname === "/lista" ? "page" : undefined}
        className={`${CLASE_BOTON} ${CLASE_APRETAR} ${activo ? "text-marca" : "text-tinta-media"}`}
        {...toques}
      >
        <span className="order-last">{nombre}</span>
        <span className="sr-only">, </span>
        <span data-changuito className="relative grid h-7 w-11 place-items-center">
          <LogoChango tam={24} />
          {cuantos > 0 && (
            <span className="absolute -top-1.5 right-0 h-[19px] min-w-[19px] rounded-full bg-ahorro px-1 text-center text-[11px] leading-[19px] font-bold text-white numero ring-2 ring-papel">
              {cuantos}
            </span>
          )}
        </span>
        <span className="sr-only">{cuantos === 0 ? "sin productos" : cuantos === 1 ? " producto" : " productos"}</span>
      </Link>
    </li>
  );
}

const CLASE_CENTRO = "-mt-5 grid size-[58px] place-items-center rounded-[19px] fondo-marca text-white ring-[5px] ring-papel";

/* El centro: cargar un ticket; en Mi compra, dictar o anotar lo que falta. */
function Central({ ticket }: { ticket: DatosSeccion }) {
  const { pathname } = useLocation();
  const { modo, nombre, lectura, toques } = useBotonCentral();
  if (modo === "compra") {
    return (
      <li>
        <Link to={ticket.ruta} viewTransition={conFundido(pathname)} onClick={() => void vibrar()} className={`${CLASE_BOTON} text-tinta`}>
          <span className={CLASE_CENTRO}>
            <Icono de={ticket.icono} tam={28} />
          </span>
          {ticket.corto}
        </Link>
      </li>
    );
  }
  return (
    <li>
      <button type="button" aria-label={lectura} className={`${CLASE_BOTON} ${CLASE_APRETAR} text-marca`} {...toques}>
        <span className={CLASE_CENTRO}>
          <Icono de={modo === "dictar" ? Mic : Keyboard} tam={28} />
        </span>
        <span aria-hidden="true">{nombre}</span>
      </button>
    </li>
  );
}

/*
  En el celular, las secciones van en una barra fija abajo, como en una app
  (2026-10-14): dos secciones, Ticket en el centro y dos mas. "Mas" esta arriba a la derecha (MenuMas). Por encima del
  mapa: los controles de Leaflet llegan a z-index 1000.
*/
export default function BarraCelular() {
  const oculta = useBienvenida() === "tapa";
  return (
    <nav
      aria-label="Secciones"
      className={`sm:hidden fixed bottom-0 inset-x-0 z-[1300] bg-papel border-t border-linea pb-[env(safe-area-inset-bottom)] transition-[translate,visibility] duration-300 ease-[var(--sale)] motion-reduce:transition-none ${oculta ? "invisible translate-y-full" : ""}`}
    >
      <ul className="grid items-end grid-cols-[1fr_1fr_76px_1fr_1fr]">
        {BARRA.map((s) =>
          s.ruta === RUTA_CARGAR_TICKET ? <Central key={s.ruta} ticket={s} /> : s.ruta === "/lista" ? <MiCompra key={s.ruta} /> : <Seccion key={s.ruta} seccion={s} />,
        )}
      </ul>
    </nav>
  );
}
