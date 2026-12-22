import { Suspense } from "react";
import { Outlet, NavLink, useLocation, useSearchParams } from "react-router";
import AvisoZona from "./AvisoZona";
import AvisoDeLaApp from "./AvisoDeLaApp";
import ProveedorZona from "./ProveedorZona";
import ProveedorLista from "./ProveedorLista";
import ProveedorCuenta from "./ProveedorCuenta";
import ProveedorSincronizar from "./ProveedorSincronizar";
import AvisoDelHogar from "./AvisoDelHogar";
import AccesoLista from "./AccesoLista";
import SelectorZona from "./SelectorZona";
import BarraCelular from "./BarraCelular";
import BotonMas from "./MenuMas";
import AvisoDeshacer from "./AvisoDeshacer";
import { HojaDatosAnonimos, LinkDatosAnonimos } from "./DatosAnonimos";
import { SECCIONES } from "../utils/secciones";
import { useEsCelular } from "../contexto/useEsCelular";
import { useBienvenida } from "../utils/bienvenida";

function Layout() {
  // Inicio (la portada del celular) lleva el encabezado sobre el violeta; el mapa es otra pantalla.
  const [parametros] = useSearchParams();
  const { pathname } = useLocation();
  const enInicio = pathname === "/" && parametros.get("mapa") !== "1";
  // Mi compra va de borde a borde; "En el super" (/lista?super=1), ademas, sin barra ni encabezado.
  const enCompra = pathname === "/lista";
  const enElSuper = enCompra && parametros.get("super") === "1";
  const celular = useEsCelular();
  const sobreCampo = enInicio && celular;
  const bienvenida = useBienvenida();
  return (
    <ProveedorZona>
    <ProveedorCuenta>
    <ProveedorLista>
    <ProveedorSincronizar>
    <div className="min-h-screen bg-lienzo">
      {/* Con la bienvenida a la vista, fuera de la pantalla, del teclado y de los lectores. */}
      <header className={`sticky top-0 z-20 ${enElSuper ? "max-sm:hidden " : ""}${bienvenida === "tapa" ? "invisible " : ""}${sobreCampo ? "bg-campo" : "bg-papel shadow-[0_1px_0_var(--color-linea)]"}`}>
        {/*
          El logo va pegado al borde izquierdo y no alineado con la columna de
          texto: un logo centrado en el contenedor del contenido se lee como un
          titulo mas de la pagina. La nav mantiene su propio ancho a la derecha.
        */}
        <div className="px-5 sm:px-7 h-16 sm:h-[4.5rem] flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
          <NavLink to="/" className="hidden sm:flex items-center gap-2.5 shrink-0" aria-label="Changuito, inicio">
            {/*
              El chango, dibujado y no una imagen: son cuatro trazos, pesa cero y
              toma el color del texto, asi que no hay que mantener un PNG por
              cada fondo. La canasta va en verde -el acento de ahorro del
              sistema- y la estructura en tinta.
            */}
            {/* 2026-10-14: el chango va en blanco sobre un cuadradito con el
                degrade de la marca, como el icono de una app. */}
            <span className="fondo-marca w-9 h-9 rounded-xl grid place-items-center shrink-0 shadow-[0_4px_12px_rgb(91_61_245/0.35)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z" stroke="white"
                      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M5.1 6.7h15.4l-2.9 8.3H7.4z" fill="white" fillOpacity="0.3" />
                <circle cx="9" cy="19.5" r="1.8" fill="white" />
                <circle cx="16.5" cy="19.5" r="1.8" fill="white" />
              </svg>
            </span>
            <span className="font-display text-xl sm:text-2xl leading-none text-tinta">Changuito</span>
          </NavLink>
          {/* La zona del usuario, en todas las paginas (zona compartida, 2026-11). */}
          <SelectorZona sobreCampo={sobreCampo} />
          </div>
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">

          {/*
            La nav scrollea en horizontal en pantallas chicas en vez de cortarse
            en dos lineas y empujar el contenido hacia abajo.
          */}
          {/* min-w-0: sin eso la nav no puede achicarse por debajo de su
              contenido y, con el logo mas grande, empujaba la barra hasta
              meter scroll horizontal en pantallas angostas. Con min-w-0 hace
              lo que dice el comentario de arriba: scrollea ella sola. */}
          <nav className="hidden sm:flex gap-0.5 overflow-x-auto -mx-1 px-1 min-w-0">
            {SECCIONES.map((seccion) => (
              <NavLink
                key={seccion.ruta}
                to={seccion.ruta}
                end={seccion.ruta === "/"}
                className={({ isActive }) =>
                  [
                    "whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-marca text-white shadow-[0_4px_12px_rgb(91_61_245/0.3)]"
                      : "text-tinta-media hover:text-marca hover:bg-marca-tenue",
                  ].join(" ")
                }
              >
                {seccion.nombre}
              </NavLink>
            ))}
          </nav>
          {/* Tu lista, en la computadora; en el celular esta en la barra (app-para-el-usuario). */}
          <AccesoLista />
          <BotonMas sobreCampo={sobreCampo} />
          </div>
        </div>
      </header>

      {/* Inicio va de borde a borde: el violeta sigue al encabezado. */}
      <main className={sobreCampo ? "pb-4" : enCompra ? "sm:px-5 sm:py-8" : "py-10 px-5"}>
        {bienvenida === "no" && !enElSuper && (
          <>
            <AvisoDeLaApp />
            <AvisoZona />
          </>
        )}
        <Suspense
          fallback={
            <p role="status" className="max-w-4xl mx-auto text-sm text-tinta-suave py-10 text-center">
              Cargando…
            </p>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      {!enElSuper && <BarraCelular />}
      <AvisoDeshacer />
      <AvisoDelHogar />
      <HojaDatosAnonimos />

      <footer className={`bg-papel ${enElSuper ? "hidden" : enCompra ? "pb-20 sm:mt-16 sm:pb-0" : "mt-16 pb-20 sm:pb-0"}`}>
        <div className="max-w-5xl mx-auto px-5 py-6 text-xs text-tinta-suave">
          Datos del{" "}
          <a
            href="https://datos.produccion.gob.ar/dataset/sepa-precios"
            target="_blank"
            rel="noreferrer"
            className="py-1 underline underline-offset-2 hover:text-tinta-media"
          >
            SEPA (Secretaría de Comercio)
          </a>
          . Precios de referencia, pueden diferir de la góndola.{" "}
          <NavLink to="/como-se-calcula" className="py-1 underline underline-offset-2 hover:text-tinta-media">
            Cómo se calcula cada número
          </NavLink>
          .{" "}
          <NavLink to="/privacidad" className="py-1 underline underline-offset-2 hover:text-tinta-media">
            Privacidad
          </NavLink>
          .
          <LinkDatosAnonimos />
        </div>
      </footer>
    </div>
    </ProveedorSincronizar>
    </ProveedorLista>
    </ProveedorCuenta>
    </ProveedorZona>
  );
}

export default Layout;
