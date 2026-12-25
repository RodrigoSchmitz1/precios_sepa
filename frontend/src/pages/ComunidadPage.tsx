/*
  Comunidad (openspec comunidad-con-marcas-reales), como la maqueta marcas.html:
  la pared de marcas reales, tres solapas y la pagina de cada marca, cada una con
  su direccion. Solo datos de los precios: nada inventado (eso es la
  demostracion, components/comunidad/demo).
*/
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router";
import { listadoYa, obtenerMarcas, type Listado } from "../api/marcas";
import { animar, SALE } from "../components/comunidad/movimiento";
import { siguientePila, type Entrada } from "../components/comunidad/navegacion";
import { ContextoAcciones, type Acciones } from "../components/marcas/comun";
import { useCuantas } from "../components/marcas/ofertas";
import PaginaMarca from "../components/marcas/PaginaMarca";
import ParedDeMarcas from "../components/marcas/ParedDeMarcas";
import SolapaDesafios from "../components/marcas/SolapaDesafios";
import SolapaMarcas from "../components/marcas/SolapaMarcas";
import SolapaSiguiendo from "../components/marcas/SolapaSiguiendo";
import { useZona } from "../contexto/zona";
import { programarPedidos } from "../utils/pedidosDeMarca";
import { usePunto } from "../utils/punto";
import "../components/marcas/marcas.css";

type Solapa = "marcas" | "desafios" | "siguiendo";
const SOLAPAS: [Solapa, string][] = [["marcas", "Marcas"], ["desafios", "Desafíos"], ["siguiendo", "Siguiendo"]];
const leerSolapa = (v: string | null): Solapa => (v === "desafios" || v === "siguiendo" ? v : "marcas");
const direccionDeSolapa = (s: Solapa) => (s === "marcas" ? "/comunidad" : `/comunidad?v=${s}`);

/* Lo ultimo que se toco: ahi vuelve el foco. */
let tocado: HTMLElement | null = null;

function Principal({ listado }: { listado: Listado }) {
  const { "*": resto = "" } = useParams();
  const [parametros] = useSearchParams();
  const location = useLocation();
  const tipoDeCambio = useNavigationType();
  const navegar = useNavigate();
  const { zona } = useZona();
  const cuantas = useCuantas(zona);
  const hayNovedades = usePunto();

  const [tipo, id, ...demas] = resto.split("/");
  const ruta = !resto ? "principal" : tipo === "marca" && demas.length === 0 && listado.porId.has(id) ? id : null;

  // La pila y la solapa de abajo se ajustan al cambiar de direccion, durante el dibujo.
  const armar = (pila: Entrada<string>[], primera: boolean) =>
    siguientePila(pila, { key: location.key, ruta: ruta ?? "principal", reemplaza: tipoDeCambio === "REPLACE", desde: primera ? null : tocado, primera });
  const [vista, setVista] = useState(() => ({ key: location.key, pila: armar([], true), solapa: leerSolapa(parametros.get("v")) }));
  if (vista.key !== location.key) {
    setVista({ key: location.key, pila: armar(vista.pila, false), solapa: ruta === "principal" ? leerSolapa(parametros.get("v")) : vista.solapa });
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
  // Lo que quedo sin mandar de otra visita.
  useEffect(programarPedidos, []);

  const ir = useCallback<Acciones["ir"]>(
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
    animar(panel.current, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: SALE });
    const barra = hoja.current?.querySelector<HTMLElement>(".solapas");
    if (!barra || !hoja.current) return;
    const tope = hoja.current.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(barra).top || "0");
    if (window.scrollY > tope) window.scrollTo(0, Math.max(0, tope));
  }, [solapa]);

  // Una marca que no esta (o cualquier otra cosa) lleva a Marcas.
  if (ruta === null) return <Navigate to="/comunidad" replace />;

  const volver = () => {
    if (abiertas.at(-1)?.directa) void navegar(direccionDeSolapa(solapa), { replace: true });
    else void navegar(-1);
  };
  const salio = (entrada: Entrada<string>) => {
    volverA.current = entrada.desde ?? document.body;
    setVista((v) => ({ ...v, pila: v.pila.filter((e) => e !== entrada) }));
  };
  const elegir = (s: Solapa) => {
    if (s !== solapa) void navegar(direccionDeSolapa(s));
  };
  const indice = SOLAPAS.findIndex(([s]) => s === solapa);
  const pared = listado.pared.flatMap((i) => listado.porId.get(i) ?? []);

  return (
    <ContextoAcciones.Provider value={{ ir, decir }}>
      <div ref={principal} className="mar mar-principal" inert={hayCapas}>
        <section className="mar-pared" aria-label="Marcas">
          <h1>¿Cuáles son tus marcas?</h1>
          <ParedDeMarcas marcas={pared} tapada={hayCapas} abrir={(m, desde) => ir(`/comunidad/marca/${m}`, desde)} />
        </section>
        <div ref={hoja} className="mar-hoja">
          <div
            className="solapas"
            role="tablist"
            aria-label="Qué ver"
            style={{ "--i": indice } as React.CSSProperties}
            onKeyDown={(e) => {
              const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!paso) return;
              e.preventDefault();
              const i = (indice + paso + SOLAPAS.length) % SOLAPAS.length;
              elegir(SOLAPAS[i][0]);
              e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[i].focus({ preventScroll: true });
            }}
          >
            <i className="marcador" aria-hidden="true" />
            {SOLAPAS.map(([s, nombre]) => (
              <button key={s} type="button" role="tab" id={`mar-solapa-${s}`} aria-selected={s === solapa} aria-controls="mar-panel" tabIndex={s === solapa ? 0 : -1} onClick={() => elegir(s)}>
                {nombre}
                {s === "siguiendo" && hayNovedades && (
                  <em>
                    <span className="sr-only">Hay novedades</span>
                  </em>
                )}
              </button>
            ))}
          </div>
          {/* Uno nuevo por solapa: despues de abrir y cerrar una marca, Chrome de Android dejaba este
              panel marcado como inerte y sus botones no recibian el toque. */}
          <div key={solapa} ref={panel} id="mar-panel" className="panel" role="tabpanel" aria-labelledby={`mar-solapa-${solapa}`}>
            {solapa === "marcas" ? <SolapaMarcas listado={listado} cuantas={cuantas} /> : solapa === "desafios" ? <SolapaDesafios listado={listado} /> : <SolapaSiguiendo listado={listado} />}
          </div>
        </div>
      </div>
      {pila.map((e) => (
        <PaginaMarca key={e.key} id={e.ruta} listado={listado} saliendo={e.saliendo} tapada={e !== pila.at(-1)} volver={volver} salio={() => salio(e)} />
      ))}
      {createPortal(
        <div className={dicho ? "mar mar-dicho si" : "mar mar-dicho"} role="status">
          {dicho}
        </div>,
        document.body,
      )}
    </ContextoAcciones.Provider>
  );
}

export default function ComunidadPage() {
  const [listado, setListado] = useState<Listado | "error" | null>(listadoYa);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    obtenerMarcas()
      .then((l) => vigente && setListado(l))
      .catch(() => vigente && setListado("error"));
    return () => {
      vigente = false;
    };
  }, [intento]);
  if (listado && listado !== "error") return <Principal listado={listado} />;
  return (
    <div className="mar mar-principal">
      <section className="mar-pared" aria-label="Marcas">
        <h1>¿Cuáles son tus marcas?</h1>
        <div className="mar-hueco" />
      </section>
      <div className="mar-hoja">
        {listado === "error" ? (
          <p className="nada">
            No pudimos traer las marcas.{" "}
            <button
              type="button"
              className="link"
              onClick={() => {
                setListado(null);
                setIntento((n) => n + 1);
              }}
            >
              Reintentar
            </button>
          </p>
        ) : (
          <p className="nada" role="status">
            Cargando…
          </p>
        )}
      </div>
    </div>
  );
}
