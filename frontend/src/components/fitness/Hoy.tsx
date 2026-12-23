import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, History, X } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos } from "../../api/client";
import Anotar from "../comidas/Anotar";
import { GuardarComida } from "../comidas/ComidasGuardadas";
import AnotarPeso from "./AnotarPeso";
import CaminatasYCorridas from "./CaminatasYCorridas";
import Hoja from "../HojaDeFitness";
import Icono from "../Icono";
import { useDictado } from "../../contexto/useDictado";
import { entenderPedido } from "../../utils/ayudante/voz";
import { abrirPanelDelAyudante, avisarAnotado } from "../../utils/ayudante/desdeAlmacen";
import ObjetivoYPerfil from "./ObjetivoYPerfil";
import Arcos from "./Arcos";
import Escenario from "./Escenario";
import Mazo from "./Mazo";
import { colorDe, momentoDe } from "./comidaColor";
import Renglon from "./Renglon";
import FormularioMetas from "./FormularioMetas";
import type { AlimentoFresco, CortesRespuesta } from "../../types";
import {
  claveDeAlimento,
  conHueso,
  costoDeAnotacion,
  formatearCosto,
  copiarAnotaciones,
  fraseDelCosto,
  formatearKcal,
  MOMENTOS,
  NOMBRE_DE_MOMENTO,
  recientesYFrecuentes,
  totalDelDia,
} from "../../utils/comidas";
import {
  borrarTodo,
  correrDia,
  fechaLocal,
  guardarComidasGuardadas,
  guardarDias,
  guardarMetas,
  guardarPropios,
  guardarTuPrecio,
  leerComidasGuardadas,
  leerDias,
  leerMetas,
  leerPropios,
  nuevoId,
  sumarComidaGuardada,
  type Anotacion,
  type Momento,
} from "../../utils/comidasGuardadas";
import { useCuenta } from "../../contexto/cuenta";
import { leerGastos } from "../../utils/gastos";
import { idsComprados, leerYaNoTengo, loQueCompraste, sacarDeLoQueTengo } from "../../utils/loQueCompraste";
import { useNutricionDeProductos } from "../../utils/nutricionDeProductos";
import { EVENTO_COMIDAS_REMOTAS, leerPendientesComidas } from "../../utils/comidasPendientes";
import { fechaEnPalabras } from "../../utils/formato";
import { formatearValor } from "../../utils/nutricion";

/*
  Mis comidas (openspec registro-de-comidas): lo que comiste, con sus gramos.
  Todo queda en el telefono (utils/comidasGuardadas.ts); la API solo sirve los
  cortes y las tablas. Con una sesion iniciada se copia ademas a la cuenta
  (openspec comidas-en-la-cuenta, utils/sincronizarComidas.ts).
*/


function nombreDelDia(fecha: string, hoy: string): string {
  if (fecha === hoy) return "Hoy";
  if (fecha === correrDia(hoy, -1)) return "Ayer";
  return fechaEnPalabras(fecha);
}

/** "hoy", "ayer" o "ese día", para la frase del costo. */
function cuandoDecimos(fecha: string, hoy: string): string {
  if (fecha === hoy) return "hoy";
  if (fecha === correrDia(hoy, -1)) return "ayer";
  return "ese día";
}

/** "el desayuno", "la merienda": como se dice para repetirlo. */
const CON_ARTICULO: Record<Momento, string> = {
  desayuno: "el desayuno",
  almuerzo: "el almuerzo",
  merienda: "la merienda",
  cena: "la cena",
  colacion: "la colación",
};

const SEGUNDOS_DEL_AVISO = 8;

/** `desde` es el dia que se miraba al hacerlo: el aviso se ve solo ahi. */
type Aviso = { texto: string; fecha: string; ids: string[]; desde: string };

/** Donde esta lo que anotaste: solo con las cuentas prendidas. */
function EstadoDelRespaldo() {
  const { activo, cuenta, revision, consultar } = useCuenta();
  useEffect(() => consultar(), [consultar]);
  // revision sube cada vez que se sincroniza: ahi se vuelve a mirar si falta subir algo.
  const faltaSubir = useMemo(() => (revision >= 0 ? leerPendientesComidas().length : 0), [revision]);
  if (activo !== true) return null;
  return (
    <p className="text-xs text-tinta-suave mb-3" role="status">
      {cuenta ? (
        faltaSubir > 0 ? (
          "Respaldando en tu cuenta…"
        ) : (
          "Respaldado en tu cuenta"
        )
      ) : (
        <>
          Solo en este teléfono.{" "}
          <Link to="/gastos#cuenta" className="text-marca underline underline-offset-2">
            Iniciá sesión para no perderlo
          </Link>
        </>
      )}
    </p>
  );
}

function Hoy() {
  const { cuenta } = useCuenta();
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  const [propios, setPropios] = useState(leerPropios);
  const [guardadas, setGuardadas] = useState(leerComidasGuardadas);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [cortes, setCortes] = useState<CortesRespuesta | null>(null);
  const [frescos, setFrescos] = useState<AlimentoFresco[]>([]);
  // "Anotar" de la ficha de un alimento llega con ?alimento=clave.
  const [params, setParams] = useSearchParams();
  const [desdeFicha, setDesdeFicha] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  // Anotar abierto: con el momento del disco que se toco. "n" lo vuelve a armar al dictar.
  const [anotando, setAnotando] = useState<{ momento?: Momento; abrirEn?: "super" | "palabras"; texto?: string; n?: number } | null>(null);
  const momentoDictado = useRef<Momento | undefined>(undefined);
  const dictado = useDictado((dicho) => {
    const pedido = entenderPedido(dicho);
    if (pedido.tipo === "preguntar") {
      setAnotando(null);
      abrirPanelDelAyudante(pedido.pregunta);
    } else setAnotando((a) => ({ momento: momentoDictado.current, abrirEn: "palabras", texto: pedido.texto, n: (a?.n ?? 0) + 1 }));
  });
  // El alimento abierto (su detalle) y si lo comido se ve como lista.
  const [detalle, setDetalle] = useState<string | null>(null);
  const [comoLista, setComoLista] = useState(false);
  const escenario = useRef<HTMLDivElement>(null);
  const metasRef = useRef<HTMLDivElement>(null);
  const [metasAbiertas, setMetasAbiertas] = useState(false);
  // Objetivo y perfil (openspec objetivo-y-progreso) y el peso: se vuelve a montar al cambiar lo que dicen.
  const [objetivoAbierto, setObjetivoAbierto] = useState(false);
  const [versionDePeso, setVersionDePeso] = useState(0);
  // Para volver a dibujar las calorias de caminatas y corridas al anotar el peso.
  const [, setPesoAnotado] = useState(0);
  // null: el dia de hoy, tambien si pasa la medianoche con la pagina abierta.
  const [elegida, setElegida] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const hoy = fechaLocal();
  const fecha = elegida ?? hoy;
  // Lo que salio de tus tickets (openspec del-ticket-al-plato).
  const [gastos] = useState(leerGastos);
  const [yaNoTengo, setYaNoTengo] = useState(leerYaNoTengo);
  const productos = useNutricionDeProductos(idsComprados(gastos, hoy));
  const comprados = loQueCompraste({ gastos, productos, dias, yaNoTengo, propios, hoy });

  // Lo que llego de la cuenta (otro telefono) se vuelve a leer.
  useEffect(() => {
    const releer = () => {
      setDias(leerDias());
      setMetas(leerMetas());
      setPropios(leerPropios());
      setGuardadas(leerComidasGuardadas());
    };
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  useEffect(() => {
    let cancelado = false;
    obtenerCortes()
      .then((c) => !cancelado && setCortes(c))
      .catch((e) => !cancelado && setError(e.message));
    // Sin las frutas y verduras Mis comidas anda igual, solo con los cortes.
    obtenerFrutasYVerduras()
      .then((f) => !cancelado && setFrescos((antes) => [...f.alimentos, ...antes.filter((a) => a.grupo === "Platos")]))
      .catch(() => undefined);
    // Lo mismo con los platos (openspec foto-del-plato).
    obtenerPlatos()
      .then((platos) => !cancelado && setFrescos((antes) => [...antes.filter((a) => a.grupo !== "Platos"), ...platos]))
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, []);

  // La ficha de Alimentos manda ?alimento=clave (corte, fruta, verdura o plato) o ?propio=id.
  const pedido = params.get("alimento");
  const pedidoPropio = params.get("propio");
  const alimentoPedido = pedido ? (frescos.find((a) => a.clave === pedido) ?? cortes?.cortes.find((c) => c.clave === pedido)) : undefined;
  const propioPedido = pedidoPropio ? propios.find((p) => p.id === pedidoPropio) : undefined;
  useEffect(() => {
    if (!cortes || (!alimentoPedido && !propioPedido)) return;
    // Consume el pedido de la URL una sola vez y lo borra; no se re-dispara.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDesdeFicha(pedido ?? `propio:${pedidoPropio}`);
    setAnotando({});
    setParams({}, { replace: true });
    // alimentoPedido y propioPedido salen de pedido, cortes, frescos y propios.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, pedidoPropio, cortes, frescos, propios, setParams]);

  // "N productos quedaron listos" de Mis gastos llega con ?anotar=super.
  const pedidoDeCompras = params.get("anotar") === "super";
  useEffect(() => {
    if (!cortes || !pedidoDeCompras) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnotando({ abrirEn: "super" });
    setParams({}, { replace: true });
  }, [cortes, pedidoDeCompras, setParams]);

  const avisarSiNoGuardo = (guardado: boolean) => !guardado && setSinGuardar(true);

  const cambiarDia = (anotaciones: Anotacion[]) => {
    const nuevos = { ...dias, [fecha]: anotaciones };
    setDias(nuevos);
    avisarSiNoGuardo(guardarDias(nuevos));
  };

  const anotaciones = dias[fecha] ?? [];
  const anteriorFecha = correrDia(fecha, -1);
  const anterior = dias[anteriorFecha] ?? [];
  const deAyer = fecha === hoy ? "de ayer" : "del día anterior";
  // El build no usa el React Compiler: el useMemo es el que evita recalcular.
  const { recientes, frecuentes } = useMemo(() => recientesYFrecuentes(dias, hoy), [dias, hoy]);

  /** Copia a un dia, suma sin reemplazar y deja deshacer. */
  const repetir = (origen: Anotacion[], destino: string, momento: Momento | undefined, texto: string) => {
    const { anotaciones: nuevas, ids } = copiarAnotaciones(origen.map((a) => conHueso(a, cortes?.cortes ?? [])), dias[destino] ?? [], momento);
    if (ids.length === 0) return;
    const nuevos = { ...dias, [destino]: nuevas };
    setDias(nuevos);
    avisarSiNoGuardo(guardarDias(nuevos));
    setAviso({ texto, fecha: destino, ids, desde: fecha });
  };

  // El aviso se va solo; mientras esta, la frase del ayudante va mas arriba.
  useEffect(() => {
    if (!aviso) return;
    const raiz = document.documentElement;
    raiz.style.setProperty("--alto-del-aviso", "64px");
    const reloj = window.setTimeout(() => setAviso(null), SEGUNDOS_DEL_AVISO * 1000);
    return () => {
      window.clearTimeout(reloj);
      raiz.style.removeProperty("--alto-del-aviso");
    };
  }, [aviso]);

  const deshacer = () => {
    if (!aviso) return;
    const nuevos = { ...dias, [aviso.fecha]: (dias[aviso.fecha] ?? []).filter((a) => !aviso.ids.includes(a.id)) };
    setDias(nuevos);
    avisarSiNoGuardo(guardarDias(nuevos));
    setAviso(null);
  };

  const cambiarGuardadas = (nuevas: typeof guardadas) => {
    setGuardadas(nuevas);
    avisarSiNoGuardo(guardarComidasGuardadas(nuevas));
  };

  const guardarMomento = (momento: Momento, nombre: string): string | null => {
    const resultado = sumarComidaGuardada(guardadas, nombre, anotaciones.filter((a) => a.momento === momento));
    if ("motivo" in resultado) return resultado.motivo;
    cambiarGuardadas(resultado.comidas);
    return null;
  };

  // En la lista, los momentos con algo; "sin momento" al final.
  const grupos = [...MOMENTOS, "sin" as const]
    .map((m) => ({ momento: m, lista: anotaciones.filter((a) => (m === "sin" ? !momentoDe(a) : a.momento === m)) }))
    .filter((g) => g.lista.length > 0);
  const total = totalDelDia(anotaciones);
  const fraseDeCosto = fraseDelCosto(anotaciones, cuandoDecimos(fecha, hoy));
  const costos = anotaciones.map(costoDeAnotacion).filter((c) => c !== null);
  const sinPrecio = anotaciones.length - costos.length;
  const dia = nombreDelDia(fecha, hoy);
  const abierta = anotaciones.find((a) => a.id === detalle);
  const momentoAbierto = abierta ? momentoDe(abierta) : undefined;

  const cerrarAnotar = () => {
    if (dictado.estado === "escuchando") dictado.terminar();
    setAnotando(null);
    setDesdeFicha(null);
  };

  /** Lo anotado se guarda antes de cualquier movimiento; despues, el aviso. */
  const anotar = (nuevas: Anotacion[], momento: Momento | undefined) => {
    cambiarDia([...anotaciones, ...nuevas]);
    cerrarAnotar();
    const donde = momento ? ` en ${NOMBRE_DE_MOMENTO[momento]}` : "";
    setAviso({ texto: `Anotado${donde}`, fecha, ids: nuevas.map((a) => a.id), desde: fecha });
    if (fecha === hoy) avisarAnotado(momento);
    escenario.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };

  const renglon = (a: Anotacion, alSalir?: () => void) => (
    <Renglon
      key={a.id}
      anotacion={a}
      onGramos={(gramos) => cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...otra, gramos, porcion: undefined } : otra)))}
      onPrecio={(precio) => {
        avisarSiNoGuardo(guardarTuPrecio(claveDeAlimento(a), precio));
        cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...conHueso(otra, cortes?.cortes ?? []), costo: { precio_kg: precio, fuente: "tuyo" } } : otra)));
      }}
      onBorrar={() => {
        cambiarDia(anotaciones.filter((otra) => otra.id !== a.id));
        alSalir?.();
      }}
      onCopiar={
        fecha < hoy
          ? () => {
              repetir([a], hoy, undefined, `Copiaste ${a.nombre} a hoy`);
              alSalir?.();
            }
          : undefined
      }
    />
  );

  return (
    <div>
      <div ref={escenario} className="scroll-mt-16">
        <Escenario
          anotaciones={anotaciones}
          fecha={fecha}
          dias={dias}
          metas={metas}
          esHoy={fecha === hoy}
          listo={Boolean(cortes)}
          onSumar={(momento) => setAnotando({ momento })}
          onPonerMeta={() => {
            setMetasAbiertas(true);
            metasRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
          }}
        >
          <div className="fit-navdia">
            <button type="button" aria-label="Día anterior" onClick={() => setElegida(correrDia(fecha, -1))}>
              <Icono de={ChevronLeft} />
            </button>
            <h2>{dia}</h2>
            <button
              type="button"
              aria-label="Día siguiente"
              disabled={fecha >= hoy}
              onClick={() => {
                const siguiente = correrDia(fecha, 1);
                setElegida(siguiente >= hoy ? null : siguiente);
              }}
            >
              <Icono de={ChevronRight} />
            </button>
          </div>
        </Escenario>
      </div>

      <div className="fit-abajo">
        {sinGuardar && (
          <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
            El navegador no deja guardar: lo que anotes se pierde al cerrar la página.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">{error}</p>}

        {anterior.length > 0 && (
          <button type="button" onClick={() => repetir(anterior, fecha, undefined, `Repetiste lo ${deAyer}`)} className="fit-linea mb-5">
            Repetir ayer
            <Icono de={History} />
          </button>
        )}

        {anotaciones.length === 0 ? (
          <>
            <h2 className="fit-titulo text-tinta">Cargá el primer disco</h2>
            <p className="mt-2 font-semibold text-tinta-media">Tocá una comida y elegí qué comiste.</p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="fit-titulo text-tinta">Lo que comiste</h2>
              <button type="button" onClick={() => setComoLista(!comoLista)} className="min-h-11 text-sm font-bold text-marca underline underline-offset-4">
                {comoLista ? "Ver cartas" : "Ver todo"}
              </button>
            </div>
            {comoLista ? (
              grupos.map(({ momento, lista }) => {
                const subtotal = totalDelDia(lista);
                const titulo = momento === "sin" ? "Sin momento" : NOMBRE_DE_MOMENTO[momento];
                return (
                  <section key={momento} aria-label={titulo} className="mt-3">
                    <div className="flex items-baseline justify-between gap-3 border-b-4 pb-1" style={{ borderColor: colorDe(momento === "sin" ? undefined : momento).color }}>
                      <h3 className="text-base font-extrabold text-tinta">{titulo}</h3>
                      <p className="numero text-sm font-bold text-tinta">
                        {formatearKcal(subtotal.kcal)} kcal · {formatearValor(subtotal.proteinas)} g de proteína
                      </p>
                    </div>
                    <ul className="divide-y divide-linea">{lista.map((a) => renglon(a))}</ul>
                    {momento !== "sin" && <GuardarComida sugerido={`Mi ${NOMBRE_DE_MOMENTO[momento].toLowerCase()}`} onGuardar={(nombre) => guardarMomento(momento, nombre)} />}
                  </section>
                );
              })
            ) : (
              <Mazo anotaciones={anotaciones} onAbrir={setDetalle} />
            )}

            <Arcos total={total} metas={metas} />

            {fraseDeCosto && (
              <div className="fit-plata">
                <div>
                  <span className="fit-n text-tinta">{formatearCosto(costos.reduce((s, c) => s + c, 0))}</span>
                  <p className="text-right text-sm font-bold text-tinta">
                    te costó comer {cuandoDecimos(fecha, hoy)}
                    {sinPrecio > 0 && <span className="block font-medium text-tinta-media">sin contar {sinPrecio}</span>}
                  </p>
                </div>
                <p className="mt-3 text-sm text-tinta-media">{fraseDeCosto}</p>
              </div>
            )}
          </>
        )}

        <div className="mt-6">
          <CaminatasYCorridas key={`actividad-${versionDePeso}`} fecha={fecha} />
          <AnotarPeso key={`peso-${versionDePeso}`} plegado alCambiar={() => setPesoAnotado((n) => n + 1)} />
          <EstadoDelRespaldo />
        </div>

        <div ref={metasRef}>
          <FormularioMetas
            abierto={metasAbiertas}
            onAbierto={setMetasAbiertas}
            // Al borrar todo, los campos vuelven a quedar vacios.
            key={`${metas.proteinas ?? ""}|${metas.kcal ?? ""}|${metas.hidratos ?? ""}|${metas.grasas ?? ""}`}
            metas={metas}
            onGuardar={(nuevas) => {
              setMetas(nuevas);
              avisarSiNoGuardo(guardarMetas(nuevas));
            }}
          />
        </div>

        <button type="button" aria-expanded={objetivoAbierto} onClick={() => setObjetivoAbierto(!objetivoAbierto)} className="fit-linea">
          Sugerime metas según mi objetivo
          <Icono de={ChevronRight} />
        </button>
        {objetivoAbierto && (
          <div className="mt-3">
            <ObjetivoYPerfil
              onGuardado={() => {
                setMetas(leerMetas());
                setVersionDePeso((v) => v + 1);
              }}
              onCerrar={() => setObjetivoAbierto(false)}
            />
          </div>
        )}

        <details>
          <summary className="fit-linea">
            De dónde salen los datos
            <Icono de={ChevronRight} />
          </summary>
          <div className="py-3 space-y-2">
            <p className="text-xs text-tinta-suave leading-relaxed">
              Cortes, frutas y verduras: USDA FoodData Central (dominio público). Son valores de referencia: la grasa real depende de cuánta grasa tenga la
              pieza. Productos del súper: Open Food Facts (ODbL). Tus productos: cargados por vos. {cuenta ? "Con tu sesión iniciada, se copia a tu cuenta; no lo ve nadie más." : "Todo queda en este teléfono."}
            </p>
            <p className="text-xs">
              <Link to="/como-se-calcula" className="inline-block py-1.5 text-marca underline underline-offset-2">
                Cómo se calcula
              </Link>
            </p>
          </div>
        </details>

        <div className="mt-4">
        {borrando ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-tinta">{cuenta ? "Se borran tus comidas, comidas guardadas, metas, productos, caminatas, corridas, peso y objetivo de este teléfono y de tu cuenta." : "Se borran tus comidas, comidas guardadas, metas, productos, caminatas, corridas, peso y objetivo de este teléfono."}</p>
            <button
              type="button"
              onClick={() => {
                borrarTodo();
                setDias({});
                setMetas({});
                setVersionDePeso((v) => v + 1);
                setPropios([]);
                setGuardadas([]);
                setAviso(null);
                setElegida(null);
                setAnotando(null);
                setBorrando(false);
              }}
              className="rounded-xl bg-alerta text-white text-sm font-bold px-4 py-2 min-h-11"
            >
              Sí, borrar todo
            </button>
            <button type="button" onClick={() => setBorrando(false)} className="text-sm font-bold text-tinta underline underline-offset-2 py-1">
              Cancelar
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setBorrando(true)} className="text-xs text-tinta-suave underline underline-offset-2 py-1.5">
            Borrar todo lo de Mis comidas
          </button>
        )}
        </div>
      </div>

      {aviso && aviso.desde === fecha && (
        <div role="status" className="fit-aviso">
          <span className="min-w-0 break-words">{aviso.texto}</span>
          <button type="button" onClick={deshacer}>
            Deshacer
          </button>
        </div>
      )}

      {abierta && (
        <Hoja etiqueta={abierta.nombre} onCerrar={() => setDetalle(null)}>
          <div className="fit-cabeza" style={{ "--c": colorDe(momentoAbierto).color, "--t": colorDe(momentoAbierto).tinta } as CSSProperties}>
            <p className="font-extrabold">{momentoAbierto ? NOMBRE_DE_MOMENTO[momentoAbierto] : "Sin momento"}</p>
            <button type="button" aria-label="Cerrar" onClick={() => setDetalle(null)}>
              <Icono de={X} />
            </button>
          </div>
          <ul className="px-1 py-2">{renglon(abierta, () => setDetalle(null))}</ul>
        </Hoja>
      )}

      {anotando && cortes && (
        <Hoja etiqueta="Anotar" onCerrar={cerrarAnotar}>
          <Anotar
            key={anotando.n ?? 0}
            cortes={cortes}
            frescos={frescos}
            momentoInicial={anotando.momento}
            abrirEn={anotando.abrirEn}
            textoInicial={anotando.texto}
            comprados={comprados}
            onYaNoTengo={(p) => setYaNoTengo(sacarDeLoQueTengo(p, yaNoTengo, hoy))}
            inicial={desdeFicha ? frescos.find((a) => a.clave === desdeFicha) : undefined}
            inicialCorte={desdeFicha ? cortes.cortes.find((c) => c.clave === desdeFicha) : undefined}
            inicialPropio={desdeFicha?.startsWith("propio:") ? propios.find((p) => `propio:${p.id}` === desdeFicha) : undefined}
            propios={propios}
            recientes={recientes}
            frecuentes={frecuentes}
            comidasGuardadas={guardadas}
            voz={
              dictado.disponible
                ? {
                    escuchando: dictado.estado === "escuchando",
                    parcial: dictado.parcial,
                    error: Boolean(dictado.error),
                    onTocar: (momento) => {
                      momentoDictado.current = momento;
                      if (dictado.estado === "escuchando") dictado.terminar();
                      else dictado.empezar();
                    },
                  }
                : undefined
            }
            repetirMomento={(m) =>
              anterior.some((a) => a.momento === m) && !anotaciones.some((a) => a.momento === m)
                ? {
                    texto: `Repetir ${CON_ARTICULO[m]} ${deAyer}`,
                    hacer: () => {
                      repetir(anterior, fecha, m, `Repetiste ${CON_ARTICULO[m]} ${deAyer}`);
                      cerrarAnotar();
                    },
                  }
                : null
            }
            onAnotarVarias={(partes, momento) => anotar(partes.map((p) => ({ ...conHueso(p, cortes.cortes), id: nuevoId(), momento })), momento)}
            onRenombrarComida={(id, nombre) => cambiarGuardadas(guardadas.map((c) => (c.id === id ? { ...c, nombre } : c)))}
            onBorrarComida={(id) => cambiarGuardadas(guardadas.filter((c) => c.id !== id))}
            onCerrar={cerrarAnotar}
            onAnotar={(anotacion) => anotar([anotacion], anotacion.momento)}
            onProducto={(producto) => {
              const nuevos = [...propios, producto];
              setPropios(nuevos);
              avisarSiNoGuardo(guardarPropios(nuevos));
            }}
            onBorrarProducto={(id) => {
              const nuevos = propios.filter((p) => p.id !== id);
              setPropios(nuevos);
              avisarSiNoGuardo(guardarPropios(nuevos));
            }}
          />
        </Hoja>
      )}
    </div>
  );
}

export default Hoy;
