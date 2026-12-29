import { NavLink, Link, useLocation } from "react-router";
import { usePunto } from "../utils/punto";
import { useBienvenida } from "../utils/bienvenida";
import { barraCelular, esOfertas, esParteDe, RUTA_CARGAR_TICKET, type Seccion as DatosSeccion } from "../utils/secciones";
import { COMUNIDAD_VISIBLE } from "../utils/comunidad";
import { useBotonCentral } from "./useBotonCentral";
import LogoChango from "./LogoChango";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { vibrar } from "../utils/app/vibrar";
import { Keyboard, Mic, type LucideIcon } from "lucide-react";
import Icono from "./Icono";

/* Hay una oferta nueva de una marca seguida. */
function Punto() {
  if (!usePunto()) return null;
  return (
    <span className="absolute top-0 right-1 size-2.5 rounded-full bg-[#e0357a] ring-2 ring-papel">
      <span className="sr-only">Hay novedades</span>
    </span>
  );
}

function Lugar({ icono, activo, children }: { icono: LucideIcon; activo: boolean; children?: React.ReactNode }) {
  return (
    <span className="relative grid place-items-center w-11 h-7">
      <Icono de={icono} className={activo ? "fill-current/20" : undefined} />
      {children}
    </span>
  );
}

const CLASE_BOTON = "flex flex-col items-center justify-end gap-0.5 min-h-14 w-full pt-1.5 pb-2 text-xs font-bold transition-[color,scale] duration-[140ms] ease-[var(--sale)] active:scale-95";

/*
  El fundido entre secciones, salvo saliendo de Ofertas: con sus estantes en dos
  columnas, WebKit cierra la pagina al volver (openspec ofertas-en-una-pantalla).
*/
const conFundido = (pathname: string) => !esOfertas(pathname);

function Seccion({ seccion, barra }: { seccion: DatosSeccion; barra: DatosSeccion[] }) {
  const { pathname } = useLocation();
  const parte = esParteDe(pathname, seccion.ruta, barra);
  // Escanear abre una accion, no una pantalla: nunca queda marcado.
  if (seccion.ruta === RUTA_CARGAR_TICKET) {
    return (
      <li>
        <Link to={seccion.ruta} viewTransition={conFundido(pathname)} onClick={() => void vibrar()} className={`${CLASE_BOTON} text-tinta-media`}>
          <Lugar icono={seccion.icono} activo={false} />
          {seccion.corto}
        </Link>
      </li>
    );
  }
  return (
    <li>
      <NavLink
        to={seccion.ruta}
        end={seccion.ruta === "/"}
        viewTransition={conFundido(pathname)}
        className={({ isActive }) => `${CLASE_BOTON} ${isActive || parte ? "text-marca" : "text-tinta-media"}`}
      >
        {({ isActive: propia }) => {
          const isActive = propia || parte;
          return (
            <>
              <Lugar icono={seccion.icono} activo={isActive}>
                {seccion.ruta === "/comunidad" && <Punto />}
              </Lugar>
              {seccion.corto}
            </>
          );
        }}
      </NavLink>
    </li>
  );
}

/* El centro: el logo con cuantos productos hay; en Mi compra, dictar o anotar. */
function Central() {
  const { pathname } = useLocation();
  const { modo, nombre, lectura, cuantos, toques } = useBotonCentral();
  const activo = modo !== "compra" || esParteDe(pathname, "/lista");
  const clase = `${CLASE_BOTON} select-none [-webkit-touch-callout:none] touch-manipulation ${activo ? "text-marca" : "text-tinta"}`;
  // En "Mi compra" el nombre se arma con lo que se ve ("Mi compra, 5 productos"),
  // sin aria-label: asi lo escrito siempre es parte del nombre del boton. El texto
  // va primero en el documento y debajo en la pantalla.
  const dibujo = (
    <>
      <span className="order-last" aria-hidden={modo === "compra" ? undefined : true}>
        {nombre}
      </span>
      {modo === "compra" && <span className="sr-only">, </span>}
      <span data-changuito className="relative -mt-5 grid place-items-center size-[58px] rounded-[19px] fondo-marca text-white ring-[5px] ring-papel">
        {modo === "compra" ? <LogoChango tam={30} /> : <Icono de={modo === "dictar" ? Mic : Keyboard} tam={28} />}
        {modo === "compra" && cuantos > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-6 h-6 px-1 rounded-full bg-ahorro text-white text-xs font-bold leading-6 text-center numero ring-2 ring-papel">
            {cuantos}
          </span>
        )}
      </span>
      {modo === "compra" && <span className="sr-only">{cuantos === 0 ? "sin productos" : cuantos === 1 ? " producto" : " productos"}</span>}
    </>
  );
  return (
    <li>
      {modo === "compra" ? (
        <Link to="/lista" viewTransition={conFundido(pathname)} draggable={false} className={clase} {...toques}>
          {dibujo}
        </Link>
      ) : (
        <button type="button" aria-label={lectura} className={clase} {...toques}>
          {dibujo}
        </button>
      )}
    </li>
  );
}

/*
  En el celular, las secciones van en una barra fija abajo, como en una app
  (2026-10-14): dos secciones, Mi compra en el centro y dos mas (openspec
  terminar-la-compra). "Mas" esta arriba a la derecha (MenuMas). Por encima del
  mapa: los controles de Leaflet llegan a z-index 1000.
*/
export default function BarraCelular() {
  // Con la lectura de fotos apagada no se promete una camara (arreglos-del-consejo).
  const barra = barraCelular(COMUNIDAD_VISIBLE, useFotosActivas());
  const oculta = useBienvenida() === "tapa";
  return (
    <nav
      aria-label="Secciones"
      className={`sm:hidden fixed bottom-0 inset-x-0 z-[1300] bg-papel border-t border-linea pb-[env(safe-area-inset-bottom)] transition-[translate,visibility] duration-300 ease-[var(--sale)] motion-reduce:transition-none ${oculta ? "invisible translate-y-full" : ""}`}
    >
      <ul className="grid items-end grid-cols-[1fr_1fr_84px_1fr_1fr]">
        {barra.map((s) => (s.ruta === "/lista" ? <Central key={s.ruta} /> : <Seccion key={s.ruta} seccion={s} barra={barra} />))}
      </ul>
    </nav>
  );
}
