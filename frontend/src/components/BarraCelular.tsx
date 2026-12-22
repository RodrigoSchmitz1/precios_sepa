import { NavLink, Link, useLocation } from "react-router";
import { useLista } from "../contexto/lista";
import { useBienvenida } from "../utils/bienvenida";
import { BARRA_CELULAR, RUTA_CARGAR_TICKET } from "../utils/secciones";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { vibrar } from "../utils/app/vibrar";
import { ScanLine, type LucideIcon } from "lucide-react";
import Icono from "./Icono";

/** El numero de productos de la lista, sobre el icono de "Mi compra". */
function ContadorLista() {
  const { lista } = useLista();
  if (lista.length === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-ahorro text-white text-[11px] font-bold leading-5 text-center numero"
    >
      {lista.length}
    </span>
  );
}

function Lugar({ icono, activo, children }: { icono: LucideIcon; activo: boolean; children?: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="relative grid place-items-center w-11 h-7">
      <Icono de={icono} className={activo ? "fill-current/20" : undefined} />
      {children}
    </span>
  );
}

const CLASE_BOTON = "flex flex-col items-center justify-end gap-0.5 min-h-14 w-full pt-1.5 pb-2 text-xs font-bold transition-[color,scale] duration-[140ms] ease-[var(--sale)] active:scale-95";

function Seccion({ seccion }: { seccion: (typeof BARRA_CELULAR)[number] }) {
  // Ofertas es la segunda parte de Promos: deja marcada esa seccion.
  const { pathname } = useLocation();
  // Y Tarjetas es la otra pestaña de Gastos (openspec gastos-y-tarjetas-con-estilo-nuevo).
  // Y el detalle de un producto se abre desde Mi compra (openspec mi-compra-con-buscar).
  const enOfertas =
    (pathname === "/ofertas" && seccion.ruta === "/") ||
    (pathname === "/tarjeta" && seccion.ruta === "/gastos") ||
    (pathname === "/mismo-producto" && seccion.ruta === "/lista");
  return (
    <li>
      <NavLink
        to={seccion.ruta}
        end={seccion.ruta === "/"}
        viewTransition
        className={({ isActive }) => `${CLASE_BOTON} ${isActive || enOfertas ? "text-marca" : "text-tinta-media"}`}
      >
        {({ isActive: propia }) => {
          const isActive = propia || enOfertas;
          return (
            <>
              <Lugar icono={seccion.icono} activo={isActive}>
                {seccion.ruta === "/lista" && <ContadorLista />}
              </Lugar>
              {seccion.corto}
            </>
          );
        }}
      </NavLink>
    </li>
  );
}

/*
  En el celular, las secciones van en una barra fija abajo, como en una app
  (2026-10-14). Desde app-para-el-usuario: dos secciones, el boton de cargar un
  ticket en el centro y dos secciones mas. "Mas" esta arriba a la derecha
  (MenuMas). Por encima del mapa: los controles de Leaflet llegan a z-index 1000.
*/
export default function BarraCelular() {
  const izquierda = BARRA_CELULAR.slice(0, 2);
  const derecha = BARRA_CELULAR.slice(2);
  // Con la lectura de fotos apagada, el boton no promete una camara (arreglos-del-consejo).
  const fotos = useFotosActivas();
  const oculta = useBienvenida() === "tapa";
  return (
    <nav
      aria-label="Secciones"
      className={`sm:hidden fixed bottom-0 inset-x-0 z-[1300] bg-papel border-t border-linea pb-[env(safe-area-inset-bottom)] transition-[translate,visibility] duration-300 ease-[var(--sale)] motion-reduce:transition-none ${oculta ? "invisible translate-y-full" : ""}`}
    >
      <ul className={`grid items-end ${fotos ? "grid-cols-[1fr_1fr_84px_1fr_1fr]" : "grid-cols-4"}`}>
        {izquierda.map((s) => (
          <Seccion key={s.ruta} seccion={s} />
        ))}
        {/* El boton del medio es para escanear el ticket, que es lo principal. Anotar a mano vive en
            Mis gastos y en Fitness; sin lectura de fotos no hay nada que escanear y no se muestra. */}
        {fotos && (
          <li>
            <Link to={RUTA_CARGAR_TICKET} viewTransition onClick={() => void vibrar()} className={`${CLASE_BOTON} text-tinta`}>
              <span
                aria-hidden="true"
                className="-mt-5 grid place-items-center size-[62px] rounded-[20px] fondo-marca text-white ring-[5px] ring-papel"
              >
                <Icono de={ScanLine} tam={30} />
              </span>
              Escanear
            </Link>
          </li>
        )}
        {derecha.map((s) => (
          <Seccion key={s.ruta} seccion={s} />
        ))}
      </ul>
    </nav>
  );
}
