import { Suspense } from "react";
import { esOfertas } from "../utils/secciones";
import { Outlet, NavLink, useLocation, useSearchParams } from "react-router";
import AvisoZona from "./AvisoZona";
import AvisoDeLaApp from "./AvisoDeLaApp";
import AvisoDePromoEnLaApp from "./avisos/AvisoDePromoEnLaApp";
import ProveedorZona from "./ProveedorZona";
import ProveedorLista from "./ProveedorLista";
import ProveedorCuenta from "./ProveedorCuenta";
import ProveedorSincronizar from "./ProveedorSincronizar";
import ProveedorAnotador from "./ProveedorAnotador";
import LogoChango from "./LogoChango";
import AvisoDelHogar from "./AvisoDelHogar";
import BarraEscritorio from "./BarraEscritorio";
import SelectorZona from "./SelectorZona";
import BarraCelular from "./BarraCelular";
import PuntoDeComunidad from "./PuntoDeComunidad";
import BotonMas from "./MenuMas";
import AvisoDeshacer from "./AvisoDeshacer";
import { HojaDatosAnonimos, LinkDatosAnonimos } from "./DatosAnonimos";
import { COMUNIDAD_DEMO, COMUNIDAD_VISIBLE } from "../utils/comunidad";
import { useEsCelular } from "../contexto/useEsCelular";
import { useBienvenida } from "../utils/bienvenida";
import { useHayPantallaSola } from "../utils/pantallaSola";

function Layout() {
  // Inicio (la portada del celular) lleva el encabezado sobre el violeta; el mapa es otra pantalla.
  const [parametros] = useSearchParams();
  const { pathname } = useLocation();
  const enInicio = pathname === "/" && parametros.get("mapa") !== "1";
  // Comunidad tambien empieza sobre el violeta y va de borde a borde en el celular.
  const enComunidad = (COMUNIDAD_VISIBLE || COMUNIDAD_DEMO) && /^\/comunidad(\/|$)/.test(pathname);
  // Mi compra va de borde a borde; "En el super" (/lista?super=1), ademas, sin barra ni encabezado.
  const enCompra = pathname === "/lista";
  const enElSuper = enCompra && parametros.get("super") === "1";
  // El detalle de un producto trae su propio encabezado en el celular (openspec detalle-de-producto).
  const enDetalle = pathname === "/mismo-producto";
  // Un gasto especial y el hogar traen su propio encabezado en el celular; los pasos cortos,
  // ademas, van sin barra ni pie (openspec cuentas-compartidas-con-estilo-nuevo).
  const enCuentas = /^\/(especial\/|gastos\/(unirse|hogar)$)/.test(pathname);
  const sola = useHayPantallaSola();
  const conEncabezadoPropio = enElSuper || enDetalle || enCuentas;
  const celular = useEsCelular();
  // Tu mes tambien, con su flecha y su "Más" (openspec tu-mes-con-calendario).
  const enMes = pathname === "/mes";
  const sobreCampo = (enInicio || enComunidad) && celular;
  const bienvenida = useBienvenida();
  // Ofertas en el celular trae su propia cabecera (openspec ofertas-en-una-pantalla).
  const enOfertas = celular && esOfertas(pathname);
  return (
    <ProveedorZona>
    <ProveedorCuenta>
    <ProveedorLista>
    <ProveedorSincronizar>
    <ProveedorAnotador>
    <div className="min-h-screen bg-lienzo">
      {/* Con la bienvenida a la vista, fuera de la pantalla, del teclado y de los lectores. */}
      <header className={`sticky top-0 z-20 ${conEncabezadoPropio || enOfertas || enMes ? "max-sm:hidden " : ""}${bienvenida === "tapa" ? "invisible " : ""}${sobreCampo ? "bg-campo" : "bg-papel shadow-[0_1px_0_var(--color-linea)]"}`}>
        {/*
          El logo va pegado al borde izquierdo y no alineado con la columna de
          texto: un logo centrado en el contenedor del contenido se lee como un
          titulo mas de la pagina. La nav mantiene su propio ancho a la derecha.
        */}
        <div className="px-5 sm:px-7 h-16 sm:h-[4.5rem] flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
          <NavLink to="/" className="hidden sm:flex items-center gap-2.5 shrink-0" aria-label="Changuito, inicio">
            {/* El chango en blanco sobre un cuadradito con el degrade de la marca (2026-10-14). */}
            <span className="fondo-marca w-9 h-9 rounded-xl grid place-items-center shrink-0 text-white shadow-[0_4px_12px_rgb(91_61_245/0.35)]">
              <LogoChango />
            </span>
            <span className="hidden md:inline font-display text-2xl leading-none text-tinta">Changuito</span>
          </NavLink>
          {/* La zona del usuario, en todas las paginas (zona compartida, 2026-11). */}
          <SelectorZona sobreCampo={sobreCampo} />
          </div>
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">

          <BarraEscritorio />
          {/* En Tu mes, en el celular, el boton es el de la pagina: dos abririan dos hojas. */}
          {!(enMes && celular) && <BotonMas sobreCampo={sobreCampo} />}
          </div>
        </div>
      </header>

      {/* Inicio va de borde a borde: el violeta sigue al encabezado. */}
      <main className={sobreCampo ? "pb-4" : enOfertas ? "" : enCompra || enDetalle || enMes || enCuentas ? "sm:px-5 sm:py-8" : "py-10 px-5"}>
        {bienvenida === "no" && !enElSuper && !enCuentas && (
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

      {!enElSuper && (
        <div className={sola ? "max-sm:hidden" : undefined}>
          <BarraCelular />
        </div>
      )}
      {COMUNIDAD_VISIBLE && <PuntoDeComunidad />}
      <AvisoDeshacer />
      <AvisoDelHogar />
      <AvisoDePromoEnLaApp />
      <HojaDatosAnonimos />

      <footer className={`bg-papel ${enElSuper ? "hidden" : enCompra || enOfertas || enDetalle || enMes || enCuentas ? "pb-20 sm:mt-16 sm:pb-0" : "mt-16 pb-20 sm:pb-0"} ${sola ? "max-sm:hidden" : ""}`}>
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
    </ProveedorAnotador>
    </ProveedorSincronizar>
    </ProveedorLista>
    </ProveedorCuenta>
    </ProveedorZona>
  );
}

export default Layout;
