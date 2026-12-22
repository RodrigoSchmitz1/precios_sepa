import { NavLink, Link, useLocation } from "react-router";
import { useLista } from "../contexto/lista";
import { BARRA_CELULAR, RUTA_CARGAR_TICKET } from "../utils/secciones";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { vibrar } from "../utils/app/vibrar";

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

function Icono({ icono, activo, children }: { icono: string; activo: boolean; children?: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`relative grid place-items-center w-11 h-7 rounded-full text-lg ${activo ? "bg-marca-tenue" : ""}`}
    >
      {icono}
      {children}
    </span>
  );
}

const CLASE_BOTON = "flex flex-col items-center justify-center gap-0.5 min-h-[52px] w-full pt-2 pb-1.5 text-[11px] font-semibold transition-colors";

function Seccion({ seccion }: { seccion: (typeof BARRA_CELULAR)[number] }) {
  // Ofertas es la segunda parte de Promos: deja marcada esa seccion.
  const enOfertas = useLocation().pathname === "/ofertas" && seccion.ruta === "/";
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
              <Icono icono={seccion.icono} activo={isActive}>
                {seccion.ruta === "/lista" && <ContadorLista />}
              </Icono>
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
  (MenuMas). Vidrio esmerilado solo aca (guia del rediseño): sin soporte de blur queda el fondo solido. Por encima del mapa: los controles de Leaflet llegan a z-index 1000.
*/
export default function BarraCelular() {
  const izquierda = BARRA_CELULAR.slice(0, 2);
  const derecha = BARRA_CELULAR.slice(2);
  // Con la lectura de fotos apagada, el boton no promete una camara (arreglos-del-consejo).
  const fotos = useFotosActivas();
  return (
    <nav
      aria-label="Secciones"
      className="sm:hidden fixed bottom-0 inset-x-0 z-[1300] bg-papel supports-[backdrop-filter]:bg-papel/80 supports-[backdrop-filter]:backdrop-blur-xl border-t border-linea/60 shadow-[0_-4px_20px_rgb(20_20_80/0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <ul className={`grid items-end ${fotos ? "grid-cols-[1fr_1fr_76px_1fr_1fr]" : "grid-cols-4"}`}>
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
                className="-mt-7 grid place-items-center w-14 h-14 rounded-2xl fondo-marca text-white text-2xl border-4 border-papel shadow-[0_10px_20px_-8px_rgb(74_47_224/0.7),inset_0_2px_3px_rgb(255_255_255/0.55),inset_0_-3px_6px_rgb(20_10_90/0.45)]"
              >
                📷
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
