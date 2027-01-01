import { Suspense, lazy, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { ChevronRight, CircleUser, UserRound, X } from "lucide-react";
import { menuMas, rutaDeMas } from "../utils/secciones";
import { InterruptorDatosAnonimos } from "./DatosAnonimos";
import { COMUNIDAD_VISIBLE } from "../utils/comunidad";
import { usePunto } from "../utils/punto";
import { useCuenta } from "../contexto/cuenta";
import { useEsCelular } from "../contexto/useEsCelular";
import { useHoja } from "../contexto/useHoja";
import Hoja from "./Hoja";
import Icono from "./Icono";
import Bloque, { CLASE_MES, type AlElegir } from "./mas/Bloque";
import "./mes/mes.css";

/*
  "Mas", arriba a la derecha (openspec app-para-el-usuario y
  tu-mes-con-calendario). En el celular es una hoja desde abajo; en la
  computadora, un panel debajo del boton, con lo mismo adentro. Lo que se usa va
  en bloques que ya dicen su dato; lo de consulta, en renglones.
*/
const cargarBloques = () => import("./mas/Bloques");
const Bloques = lazy(cargarBloques);

const RENGLONES: Record<string, string> = {
  "/comunidad": "Las ofertas de tus marcas",
  "/quien-gana": "La marca que menos sale de cada cosa",
  "/inflacion": "Cuánto subió el súper",
};

/* Hay una oferta nueva de una marca seguida. */
function Punto({ className }: { className: string }) {
  return (
    <span className={`size-2.5 rounded-full bg-[#e0357a] ${className}`}>
      <span className="sr-only">Hay novedades</span>
    </span>
  );
}

/** Lo de siempre, a la vista desde el primer momento mientras llegan los datos. */
function BloquesSinDatos({ elegir }: { elegir: AlElegir }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Bloque a="/mes" nombre="Tu mes" clase={CLASE_MES} elegir={elegir} />
    </div>
  );
}

function Contenido({ elegir }: { elegir: AlElegir }) {
  // La cuenta (gastos-compartidos) aparece solo con el interruptor prendido.
  const { activo, cuenta } = useCuenta();
  const secciones = menuMas(COMUNIDAD_VISIBLE);
  const punto = usePunto();
  const renglones = secciones.filter((s) => RENGLONES[s.ruta]);
  const alPie = secciones.filter((s) => s.ruta === "/como-se-calcula" || s.ruta === "/privacidad");
  const pie = "inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-tinta-media";
  return (
    <>
      <Suspense fallback={<BloquesSinDatos elegir={elegir} />}>
        <Bloques elegir={elegir} />
      </Suspense>
      <ul className="mt-2">
        {renglones.map((s) => (
          <li key={s.ruta}>
            <Link to={s.ruta} replace={elegir.replace} onClick={(e) => elegir.onClick(e, s.ruta)} className="ren !min-h-[58px] !border-0">
              <Icono de={s.icono} />
              <span className="min-w-0 flex-1">
                {s.nombre}
                {s.ruta === "/comunidad" && punto && <Punto className="ml-2 inline-block align-middle" />}
                <span className="block text-sm font-medium text-tinta-media">{RENGLONES[s.ruta]}</span>
              </span>
              <Icono de={ChevronRight} />
            </Link>
          </li>
        ))}
      </ul>
      {/* Las señales anonimas se apagan aca en un toque (openspec senales-anonimas). */}
      <div className="-mx-3">
        <InterruptorDatosAnonimos />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-5 border-t border-linea pt-1">
        {activo && (
          <Link to="/gastos#cuenta" replace={elegir.replace} onClick={(e) => elegir.onClick(e, "/gastos#cuenta")} className={pie}>
            <Icono de={CircleUser} tam={20} />
            {cuenta ? `Tu cuenta · ${cuenta.nombre}` : "Tu cuenta"}
          </Link>
        )}
        {alPie.map((s) => (
          <Link key={s.ruta} to={s.ruta} replace={elegir.replace} onClick={(e) => elegir.onClick(e, s.ruta)} className={pie}>
            {s.nombre}
          </Link>
        ))}
      </div>
    </>
  );
}

/** El panel de la computadora: se cierra con la cruz, Escape o afuera, y devuelve el foco. */
function Panel({ onCerrar, children }: { onCerrar: () => void; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const alCerrar = useRef(onCerrar);
  useEffect(() => {
    alCerrar.current = onCerrar;
  });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && alCerrar.current();
    window.addEventListener("keydown", alTeclear);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      if (antes?.isConnected) antes.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[1250]">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 h-full w-full" onClick={onCerrar} />
      <div
        ref={panel}
        role="dialog"
        aria-label="Más"
        tabIndex={-1}
        className="absolute top-[4.5rem] right-5 max-h-[calc(100dvh-6rem)] w-[22rem] overflow-y-auto rounded-3xl bg-papel px-4 pt-2 pb-4 text-tinta shadow-[0_8px_30px_rgb(20_20_80/0.2)] outline-none"
      >
        <div className="flex items-center justify-between">
          <h2 className="pl-1 text-[19px] font-extrabold tracking-[-0.02em]">Más</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-11 place-items-center">
            <Icono de={X} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function BotonMas({ sobreCampo = false, heredaColor = false }: {
  sobreCampo?: boolean;
  /** Sobre un fondo de color propio (la cabecera de Tu mes): toma el color del texto de alrededor. */
  heredaColor?: boolean;
}) {
  const { pathname } = useLocation();
  const celular = useEsCelular();
  // Abierta vive en el historial: "atras" la cierra.
  const { hoja, abrir, cerrar } = useHoja();
  const abierta = hoja === "mas";
  const enMas = rutaDeMas(pathname);
  const punto = usePunto();
  const { consultar } = useCuenta();
  useEffect(() => {
    if (abierta) consultar();
  }, [abierta, consultar]);

  // Elegir reemplaza la entrada del menu en el historial: "atras" vuelve a la pagina, no al menu.
  // La pagina en la que ya se esta solo lo cierra.
  const elegir: AlElegir = {
    replace: true,
    onClick: (e, ruta) => {
      if (ruta !== pathname) return;
      e.preventDefault();
      cerrar();
    },
  };

  return (
    <>
      <button
        type="button"
        aria-label="Más secciones"
        aria-expanded={abierta}
        aria-haspopup="dialog"
        aria-controls="hoja-mas"
        aria-current={enMas ? "page" : undefined}
        onPointerDown={() => void cargarBloques()}
        onClick={(e) => {
          // Safari no enfoca un boton al tocarlo: sin esto el foco no tendria adonde volver.
          e.currentTarget.focus();
          if (abierta) cerrar();
          else abrir("mas");
        }}
        className={`relative shrink-0 grid place-items-center w-11 h-11 rounded-full ${
          heredaColor ? "bg-current/10" : sobreCampo ? "bg-white/15 text-white focus-visible:outline-lima" : enMas || abierta ? "bg-marca-tenue text-marca" : "bg-papel-hundido text-tinta"
        }`}
      >
        <Icono de={UserRound} />
        {punto && <Punto className="absolute top-0.5 right-0.5" />}
      </button>
      {abierta &&
        (celular ? (
          <Hoja titulo="Más" onCerrar={cerrar}>
            <div id="hoja-mas">
              <Contenido elegir={elegir} />
            </div>
          </Hoja>
        ) : (
          <Panel onCerrar={cerrar}>
            <div id="hoja-mas">
              <Contenido elegir={elegir} />
            </div>
          </Panel>
        ))}
    </>
  );
}
