/*
  Comunidad (openspec comunidad-como-red-social): la pared de elegidos, tres
  solapas y las pantallas de adentro, cada una con su direccion. Todo es de
  ejemplo y solo se ve donde COMUNIDAD_VISIBLE (utils/comunidad).
*/
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router";
import ProveedorComunidad from "../components/comunidad/ProveedorComunidad";
import { sinVer, useComunidad, type Comunidad } from "../components/comunidad/contexto";
import type { Ejemplos } from "../components/comunidad/ejemplos";
import { Degradados } from "../components/comunidad/Dibujos";
import { animar, SALE } from "../components/comunidad/movimiento";
import { direccionDeSolapa, leerRuta, leerSolapa, siguientePila, solapaDe, type Entrada, type Ruta, type Solapa } from "../components/comunidad/navegacion";
import Pantalla from "../components/comunidad/Pantallas";
import Pared from "../components/comunidad/Pared";
import { Logo, type Ir } from "../components/comunidad/Piezas";
import { Desafios, ParaVos, Siguiendo } from "../components/comunidad/Solapas";
import "../components/comunidad/comunidad.css";

const SOLAPAS: [Solapa, string][] = [["todo", "Para vos"], ["desafios", "Desafíos"], ["siguiendo", "Siguiendo"]];

/* Lo ultimo que se toco: ahi vuelve el foco y desde ahi crece la pantalla. */
let tocado: HTMLElement | null = null;

/** Si la direccion lleva a algo que existe y se puede abrir ahora. */
function comprobar(c: Comunidad, { tipo, id }: Ruta): "si" | "nada" | "desafio" {
  if (tipo === "video") return c.publicaciones.some((p) => String(p.id) === id) ? "si" : "nada";
  if (tipo === "persona") return c.persona(Number(id)) ? "si" : "nada";
  if (tipo === "marca") return c.marcas.some((m) => m.id === id) ? "si" : "nada";
  const desafio = c.desafio(id);
  if (!desafio) return "nada";
  if (tipo === "desafio") return "si";
  return desafio.abierto && desafio.compra && !desafio.participa ? "si" : "desafio";
}

function Aviso({ ir }: { ir: Ir }) {
  const { aviso, cerrarAviso, marca } = useComunidad();
  useEffect(() => {
    if (!aviso) return;
    const reloj = setTimeout(cerrarAviso, 6500);
    return () => clearTimeout(reloj);
  }, [aviso, cerrarAviso]);
  const m = aviso ? marca(aviso.marcaId) : null;
  return createPortal(
    <div className="com com-aviso" aria-live="assertive">
      {aviso && m && (
        <button
          type="button"
          onClick={(e) => {
            cerrarAviso();
            ir(`/comunidad/desafio/${aviso.id}`, e.currentTarget);
          }}
        >
          <Logo marca={m} />
          <span>
            <b>{m.nombre} cargó un desafío</b>
            <small>{aviso.premio}. Tocá para verlo</small>
          </span>
        </button>
      )}
    </div>,
    document.body,
  );
}

function Principal() {
  const comunidad = useComunidad();
  const { "*": resto = "" } = useParams();
  const [parametros] = useSearchParams();
  const location = useLocation();
  const tipoDeCambio = useNavigationType();
  const navegar = useNavigate();
  const ruta = leerRuta(resto);

  // La pila y la solapa de abajo se ajustan al cambiar de direccion, durante el dibujo.
  const armar = (pila: Entrada[], primera: boolean) => {
    const valida = typeof ruta === "object" && comprobar(comunidad, ruta) === "si";
    return siguientePila(pila, {
      key: location.key,
      ruta: valida ? ruta : "principal",
      reemplaza: tipoDeCambio === "REPLACE",
      desde: primera ? null : tocado,
      primera,
    });
  };
  const [vista, setVista] = useState(() => ({
    key: location.key,
    pila: armar([], true),
    solapa: typeof ruta === "object" ? solapaDe(ruta) : leerSolapa(parametros.get("v")),
  }));
  if (vista.key !== location.key) {
    setVista({
      key: location.key,
      pila: armar(vista.pila, false),
      solapa: ruta === "principal" ? leerSolapa(parametros.get("v")) : vista.solapa,
    });
  }
  const { pila, solapa } = vista;
  const abiertas = pila.filter((e) => !e.saliendo);
  const hayCapas = pila.length > 0;

  const principal = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const volverA = useRef<HTMLElement | null>(null);
  const [dicho, setDicho] = useState("");
  const relojDeDicho = useRef<ReturnType<typeof setTimeout>>(undefined);

  const decir = useCallback((texto: string) => {
    setDicho(texto);
    clearTimeout(relojDeDicho.current);
    relojDeDicho.current = setTimeout(() => setDicho(""), 2600);
  }, []);
  useEffect(() => () => clearTimeout(relojDeDicho.current), []);

  const ir = useCallback<Ir>(
    (a, desde) => {
      tocado = desde;
      void navegar(a);
    },
    [navegar],
  );

  // Con una pantalla encima, lo de abajo (la app entera) no recibe foco ni se desliza.
  useEffect(() => {
    if (!hayCapas) return;
    const app = document.getElementById("root");
    const antes = document.documentElement.style.overflow;
    app?.setAttribute("inert", "");
    document.documentElement.style.overflow = "hidden";
    return () => {
      app?.removeAttribute("inert");
      document.documentElement.style.overflow = antes;
    };
  }, [hayCapas]);

  // El foco vuelve a lo que se habia tocado, cuando la pantalla ya se fue.
  useLayoutEffect(() => {
    const destino = volverA.current;
    if (!destino) return;
    volverA.current = null;
    const elegida = principal.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    // Despues de sacar el inert.
    queueMicrotask(() => (destino.isConnected && destino !== document.body ? destino : elegida)?.focus({ preventScroll: true }));
  }, [pila]);

  // Cambiar de solapa: fundido hacia arriba y, lejos del comienzo, volver a su comienzo.
  const anterior = useRef(solapa);
  useEffect(() => {
    if (anterior.current === solapa) return;
    anterior.current = solapa;
    animar(panel.current, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: SALE });
    const barra = hoja.current?.querySelector<HTMLElement>(".solapas");
    if (!barra || !hoja.current) return;
    const tope = hoja.current.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(barra).top || "0");
    if (window.scrollY > tope) window.scrollTo(0, Math.max(0, tope));
  }, [solapa]);

  if (ruta === "nada") return <Navigate to="/comunidad" replace />;
  if (typeof ruta === "object" && !abiertas.some((e) => e.key === location.key)) {
    const queda = comprobar(comunidad, ruta);
    if (queda !== "si") return <Navigate to={queda === "desafio" ? `/comunidad/desafio/${ruta.id}` : "/comunidad"} replace />;
  }

  const volver = () => {
    const arriba = abiertas.at(-1);
    if (arriba?.directa) void navegar(direccionDeSolapa(solapaDe(arriba.ruta)), { replace: true });
    else void navegar(-1);
  };
  const salio = (entrada: Entrada) => {
    volverA.current = entrada.desde ?? document.body;
    setVista((v) => ({ ...v, pila: v.pila.filter((e) => e !== entrada) }));
  };
  const publicado = () => {
    tocado = null;
    void navegar("/comunidad", { replace: true });
    decir("Tu video ya se ve en Para vos.");
  };
  const elegir = (s: Solapa) => {
    if (s !== solapa) void navegar(direccionDeSolapa(s));
  };
  const hayNovedades = sinVer(comunidad).length > 0;

  return (
    <>
      <Degradados />
      <div ref={principal} className="com com-principal" inert={hayCapas}>
        <Pared tapada={hayCapas} abrirPerfil={(id, desde) => ir(`/comunidad/persona/${id}`, desde)} />
        <div ref={hoja} className="com-hoja">
          <div
            className="solapas"
            role="tablist"
            aria-label="Qué ver"
            style={{ "--i": SOLAPAS.findIndex(([s]) => s === solapa) } as React.CSSProperties}
            onKeyDown={(e) => {
              const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!paso) return;
              e.preventDefault();
              const i = (SOLAPAS.findIndex(([s]) => s === solapa) + paso + SOLAPAS.length) % SOLAPAS.length;
              elegir(SOLAPAS[i][0]);
              e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[i].focus({ preventScroll: true });
            }}
          >
            <i className="marcador" aria-hidden="true" />
            {SOLAPAS.map(([s, nombre]) => (
              <button key={s} type="button" role="tab" id={`com-solapa-${s}`} aria-selected={s === solapa} aria-controls="com-panel" tabIndex={s === solapa ? 0 : -1} onClick={() => elegir(s)}>
                {nombre}
                {s === "siguiendo" && hayNovedades && (
                  <em>
                    <span className="sr-only">Hay novedades</span>
                  </em>
                )}
              </button>
            ))}
          </div>
          <div ref={panel} id="com-panel" className="panel" role="tabpanel" aria-labelledby={`com-solapa-${solapa}`}>
            {solapa === "todo" ? <ParaVos ir={ir} /> : solapa === "desafios" ? <Desafios ir={ir} /> : <Siguiendo ir={ir} />}
          </div>
        </div>
      </div>
      {pila.map((e) => (
        <Pantalla
          key={e.key}
          entrada={e}
          tapada={e !== pila.at(-1)}
          ir={ir}
          volver={volver}
          salio={() => salio(e)}
          publicado={publicado}
          decir={decir}
        />
      ))}
      <Aviso ir={ir} />
      {createPortal(
        <div className={dicho ? "com com-dicho si" : "com com-dicho"} role="status">
          {dicho}
        </div>,
        document.body,
      )}
    </>
  );
}

export default function ComunidadPage({ ejemplos }: { ejemplos?: Ejemplos }) {
  return (
    <ProveedorComunidad ejemplos={ejemplos}>
      <Principal />
    </ProveedorComunidad>
  );
}
