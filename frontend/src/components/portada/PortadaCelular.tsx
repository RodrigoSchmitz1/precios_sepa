import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { ChevronRight, Search } from "lucide-react";
import AvisoCadenasDeOtroDia from "../AvisoCadenasDeOtroDia";
import BloqueAvisos from "../BloqueAvisos";
import Hoja from "../Hoja";
import Icono from "../Icono";
import PromosBancariasHoy from "../PromosBancariasHoy";
import SuperAusenteEnInicio from "../preciosViejos/SuperAusenteEnInicio";
import BancoDeHoy from "../ofertas/BancoDeHoy";
import LineaDeAviso from "../avisos/LineaDeAviso";
import Apertura from "./Apertura";
import Destacadas from "./Destacadas";
import FraseDeAhorro from "./FraseDeAhorro";
import PromoDeInicio from "./PromoDeInicio";
import SupersEnFila from "./SupersEnFila";
import { cargarFicha, fichaCargada, FichaDePromo } from "./cargarFicha";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { useAusentesDeLaZona } from "../../contexto/useCadenasAusentes";
import { useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { useHoja } from "../../contexto/useHoja";
import { useZona } from "../../contexto/zona";
import type { PromoVidriera } from "../../types";
import type { EstadoVidriera } from "../../contexto/useVidriera";
import { aclaracionesDeCompra } from "../../utils/aclaracionesDePromo";
import { textoDeAusente, type CadenaAusente } from "../../utils/cadenasDeOtroDia";
import { recordarApertura } from "../../utils/apertura";
import { pedirFigurita } from "../../utils/figurita";
import { nombreCadena } from "../../utils/nombres";
import { nombreCorto } from "../../utils/ofertas";
import { repartoDeInicio } from "../../utils/repartoDeInicio";
import { recordarSuper, superElegido } from "../../utils/superElegido";
import { slugRubro } from "../../utils/rubros";

const CARRUSEL = "flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pt-3 pb-1 [scrollbar-width:none]";

/* Las destacadas ya cayeron en esta visita: al volver a Inicio aparecen en su lugar. */
const CLAVE_CAYERON = "changuito.inicio.cayeron";
function yaCayeron(): boolean {
  try {
    return sessionStorage.getItem(CLAVE_CAYERON) === "1";
  } catch {
    return false;
  }
}
function recordarCaida() {
  try {
    sessionStorage.setItem(CLAVE_CAYERON, "1");
  } catch {
    // Sin almacenamiento, vuelven a caer.
  }
}

/* La zona violeta de arriba. En 360 x 640 todavia entran la promo, con que pagar hoy y el buscador. */
const ESCENA =
  "relative flex h-[clamp(364px,calc(100svh-314px-env(safe-area-inset-bottom)),540px)] flex-col overflow-hidden bg-campo pt-1 text-white";

function Fila({ a, children }: { a: string; children: React.ReactNode }) {
  return (
    <Link to={a} className="mx-5 mt-3 flex min-h-12 items-center justify-between gap-3 border-t border-linea font-bold text-tinta">
      <span>{children}</span>
      <Icono de={ChevronRight} />
    </Link>
  );
}

/* La forma de lo que viene, para que al llegar las promos nada salte. */
function Cargando() {
  return (
    <div role="status" className={ESCENA}>
      <span className="sr-only">Cargando promos…</span>
      <div aria-hidden="true" className="flex h-full flex-col">
        <div className="flex h-12 items-center gap-[22px] px-5">
          {[72, 40, 84].map((w) => (
            <span key={w} className="h-4 rounded bg-white/25" style={{ width: w }} />
          ))}
        </div>
        <div className="grid flex-1 place-items-center">
          <span className="size-48 rounded-[22px] bg-white/10" />
        </div>
        <div className="px-5 pb-3.5">
          <div className="mb-3 h-1 bg-white/25" />
          <div className="h-[26px] w-3/4 rounded bg-white/25" />
          <div className="mt-px mb-2 h-[18px] w-1/3 rounded bg-white/15" />
          <div className="flex items-center justify-between">
            <span className="h-[57px] w-32 rounded bg-white/25" />
            <span className="h-[54px] w-32 rounded-2xl bg-white/25" />
          </div>
        </div>
      </div>
    </div>
  );
}

type Props = EstadoVidriera & {
  /** La primera vez en el telefono: la pagina empieza con la bienvenida. */
  bienvenida?: boolean;
  alPasarBienvenida?: () => void;
};

/*
  Inicio, la portada del celular (openspec inicio-con-promos-destacadas): arriba,
  sobre el violeta, los super en fila y las mejores promos del elegido de a una;
  abajo el buscador, el ahorro, mas promos en tarjetas y los enlaces. Los datos
  son los de la vidriera (useVidriera).
*/
export default function PortadaCelular({ vidriera, error, bienvenida = false, alPasarBienvenida }: Props) {
  const { zona } = useZona();
  const tiendaOnline = useCadenasTiendaOnline();
  const navegar = useNavigate();
  const { hoja, abrir, cerrar } = useHoja();
  const [texto, setTexto] = useState("");
  const [elegida, setElegida] = useState(superElegido);
  const ausentes = useAusentesDeLaZona();
  const aviso = useAvisoDePromo();
  // Si la linea del aviso ya dice la promo de hoy, "con que pagar hoy" no la repite.
  const deHoyEnLaLinea = (aviso.estado?.activo || aviso.aviso.activo) && aviso.zona && aviso.proximo?.esHoy ? aviso.proximo.elegida?.promo.id : undefined;
  // Al final de la fila van los de la zona que no publican: se ven y dicen por que no tienen promos.
  const cadenas = useMemo(
    () => [
      ...(vidriera?.cadenas ?? []).map((fila) => ({ cadena: fila.cadena, ausente: null as CadenaAusente | null, ...repartoDeInicio(fila) })),
      ...(vidriera?.cadenas.length ? ausentes : [])
        .filter((a) => !vidriera?.cadenas.some((c) => c.cadena === nombreCadena(a.cadena)))
        .map((a) => ({ cadena: nombreCadena(a.cadena), ausente: a as CadenaAusente | null, arriba: [] as PromoVidriera[], abajo: [] as PromoVidriera[] })),
    ],
    [vidriera, ausentes],
  );
  // Al cambiar de zona puede no estar mas la elegida: se muestra la primera.
  const actual = cadenas.find((c) => c.cadena === elegida) ?? cadenas[0];
  // Lo de abajo se pinta despues de responder al toque: en un telefono lento, todo junto traba la caida.
  const deAbajo = useDeferredValue(actual);
  const aclaraciones = useCallback((p: PromoVidriera) => aclaracionesDeCompra(p, tiendaOnline), [tiendaOnline]);

  const inicio = useRef<HTMLDivElement>(null);
  const [promoALaVista, setPromoALaVista] = useState(false);
  const alLlegar = useCallback(() => {
    recordarApertura();
    setPromoALaVista(true);
  }, []);
  const [cayeron] = useState(yaCayeron);

  // La ficha abierta va en la direccion (/?ver=<id>), asi "atras" la cierra.
  const ver = useSearchParams()[0].get("ver");
  const tocada = (useLocation().state as { cadena?: string } | null)?.cadena;
  // Primero la del super desde el que se toco: el mismo producto puede estar en promo en varios.
  const enOrden = [...cadenas].sort((a, b) => Number(b.cadena === (tocada ?? actual?.cadena)) - Number(a.cadena === (tocada ?? actual?.cadena)));
  const abierta = ver ? (enOrden.flatMap((c) => [...c.arriba, ...c.abajo]).find((p) => p.id_producto === ver) ?? null) : null;

  // Motion se baja cuando el navegador queda libre, despues de pintar Inicio.
  const [precargada, setPrecargada] = useState(false);
  // Crece solo si se toco una promo con la ficha ya bajada; con un link directo, no.
  const [crece, setCrece] = useState(false);
  const alTocar = useCallback(() => setCrece(fichaCargada()), []);
  useEffect(() => {
    const bajar = () => void cargarFicha().then(() => setPrecargada(true));
    if (typeof window.requestIdleCallback === "function") {
      const pedido = window.requestIdleCallback(bajar, { timeout: 4000 });
      return () => window.cancelIdleCallback(pedido);
    }
    const espera = window.setTimeout(bajar, 1500);
    return () => window.clearTimeout(espera);
  }, []);

  // Las fotos de los otros super, cuando el navegador queda libre y sin ahorro de datos.
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const adelantar = () => {
      for (const c of cadenas) for (const p of c.arriba.slice(0, 3)) if (p.id_producto) pedirFigurita(p.id_producto, () => {});
    };
    if (typeof window.requestIdleCallback !== "function") return;
    const pedido = window.requestIdleCallback(adelantar, { timeout: 8000 });
    return () => window.cancelIdleCallback(pedido);
  }, [cadenas]);

  function elegir(cadena: string) {
    recordarSuper(cadena);
    setElegida(cadena);
  }

  function buscar(e: FormEvent) {
    e.preventDefault();
    const consulta = texto.trim();
    if (consulta.length >= 2) navegar(`/lista?buscar=${encodeURIComponent(consulta)}`);
  }

  /* La bienvenida se retira y se descuenta su alto en el mismo cuadro, para que nada salte. */
  function retirarBienvenida() {
    const antes = inicio.current?.getBoundingClientRect().top ?? 0;
    flushSync(() => alPasarBienvenida?.());
    const corrido = (inicio.current?.getBoundingClientRect().top ?? 0) - antes;
    if (corrido !== 0) window.scrollBy(0, corrido);
  }

  // Un link directo a una promo que ya no esta: el producto completo la reemplaza.
  if (ver && !abierta && (vidriera || error)) return <Navigate to={`/mismo-producto?p=${encodeURIComponent(ver)}`} replace />;

  const sinPromos = !!vidriera && !actual;
  return (
    <>
      {bienvenida && <Apertura inicio={inicio} alLlegar={alLlegar} alTerminar={retirarBienvenida} />}
      <div ref={inicio} className="relative z-[1] bg-lienzo">
        {!vidriera && !error && <Cargando />}
        {(sinPromos || (error && !actual)) && (
          <div className="bg-campo px-5 py-8 text-lg font-bold text-white">
            {error ? <p role="alert">No se pudieron cargar las promos: {error}</p> : <p>No encontramos promos vigentes. Probá con otra zona.</p>}
          </div>
        )}
        {actual?.ausente?.con_precios && (
          <section aria-label="Promos por supermercado" className="bg-campo pt-1 pb-4 text-white">
            <SupersEnFila cadenas={cadenas.map((c) => c.cadena)} actual={actual.cadena} alElegir={elegir} />
            <p role="status" className="mt-3 px-5 text-xl font-extrabold leading-tight tracking-[-0.02em] text-balance">{textoDeAusente(actual.ausente)}</p>
          </section>
        )}
        {actual && !actual.ausente?.con_precios && (
          <section aria-label="Promos por supermercado" className={ESCENA}>
            <SupersEnFila cadenas={cadenas.map((c) => c.cadena)} actual={actual.cadena} alElegir={elegir} />
            {actual.ausente ? (
              <p role="status" className="my-auto px-5 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-balance">{textoDeAusente(actual.ausente)}</p>
            ) : (
            <Destacadas
              cadena={actual.cadena}
              promos={actual.arriba}
              aclaraciones={aclaraciones}
              caer={!cayeron}
              esperar={bienvenida && !promoALaVista}
              alCaer={recordarCaida}
              alTocar={alTocar}
            />
            )}
          </section>
        )}

        <LineaDeAviso datos={aviso} />
        {deAbajo && <BancoDeHoy cadena={deAbajo.cadena} alTocar={() => abrir("banco")} omitir={deHoyEnLaLinea} />}

        <form
          role="search"
          onSubmit={buscar}
          className="mx-5 my-3.5 flex h-[52px] items-center gap-2.5 rounded-[14px] bg-papel-hundido px-3.5 text-tinta focus-within:outline-3 focus-within:outline-marca"
        >
          <Icono de={Search} />
          <input
            type="search"
            enterKeyHint="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscá yerba, aceite, leche…"
            aria-label="Buscar un producto"
            className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold placeholder:text-tinta-media focus:outline-none"
          />
        </form>

        {actual?.ausente?.con_precios && zona && (
          <SuperAusenteEnInicio cadena={actual.cadena} latitud={zona.latitud} longitud={zona.longitud} hoja={hoja} abrir={abrir} cerrar={cerrar} />
        )}

        <FraseDeAhorro />
        {/* El ahorro y las promos se comparan sin la cadena que falta: se dice al lado. */}
        <AvisoCadenasDeOtroDia className="mx-5 mt-3" />

        <div className="px-5 pt-4 empty:hidden">
          <BloqueAvisos zona={zona} />
        </div>

        {deAbajo && deAbajo.abajo.length > 0 && (
          <>
            <h2 className="mx-5 mt-5 text-[19px] font-extrabold tracking-[-0.02em] text-tinta">Más promos de {deAbajo.cadena}</h2>
            {/* La clave es la cadena: al cambiar, la fila arranca desde la primera. */}
            <ul key={deAbajo.cadena} aria-label={`Más promos de ${deAbajo.cadena}`} className={`${CARRUSEL}${elegida ? " entra-fila" : ""}`}>
              {deAbajo.abajo.map((p, i) => (
                <PromoDeInicio
                  key={`${p.id_producto}-${i}`}
                  promo={p}
                  aclaraciones={aclaraciones(p)}
                  enlace={
                    p.id_producto
                      ? { to: `?ver=${encodeURIComponent(p.id_producto)}`, state: { desdeInicio: true, cadena: p.cadena }, onClick: alTocar, preventScrollReset: true }
                      : undefined
                  }
                />
              ))}
            </ul>
          </>
        )}
        {/* Sin transicion, ni aca ni en otro link a Ofertas: entrando a las tarjetas en dos columnas, WebKit cierra la pagina. */}
        {actual && !actual.ausente && <Fila a={`/promos/super/${slugRubro(actual.cadena)}`}>Ver todo lo de {actual.cadena}</Fila>}

        <Fila a="/ofertas">Todas las ofertas</Fila>
      </div>

      {hoja === "banco" && actual && (
        <Hoja titulo={`Con qué pagar en ${nombreCorto(actual.cadena)}`} onCerrar={cerrar}>
          <PromosBancariasHoy cadena={actual.cadena} />
        </Hoja>
      )}

      {(precargada || abierta) && (
        <Suspense fallback={null}>
          <FichaDePromo promo={abierta} aclaraciones={abierta ? aclaraciones(abierta) : []} crece={crece} />
        </Suspense>
      )}
    </>
  );
}
