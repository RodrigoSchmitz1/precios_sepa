import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos } from "../../api/client";
import Anotar from "../comidas/Anotar";
import { GuardarComida } from "../comidas/ComidasGuardadas";
import AccionesRapidas, { type AccionRapida } from "./AccionesRapidas";
import AnotarPeso from "./AnotarPeso";
import PanelConAyudante from "../ayudante/PanelConAyudante";
import { useDictado } from "../../contexto/useDictado";
import { entenderPedido } from "../../utils/ayudante/voz";
import { abrirPanelDelAyudante, avisarAnotado } from "../../utils/ayudante/desdeAlmacen";
import ObjetivoYPerfil from "./ObjetivoYPerfil";
import ResumenDelDia from "./ResumenDelDia";
import type { AlimentoFresco, CortesRespuesta } from "../../types";
import {
  claveDeAlimento,
  conHueso,
  detalleDePagados,
  copiarAnotaciones,
  costoDeAnotacion,
  formatearCosto,
  fraseDelCosto,
  gramosComprados,
  leerPrecioKg,
  MOTIVO_PRECIO,
  formatearKcal,
  fuenteDe,
  leerDecimal,
  leerGramos,
  MOMENTOS,
  MOTIVO_GRAMOS,
  NOMBRE_DE_MOMENTO,
  recientesYFrecuentes,
  textoDelCosto,
  totalDelDia,
  valoresPorGramos,
  type Metas,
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
import { fechaEnPalabras, formatearNumero, formatearPesos } from "../../utils/formato";
import { formatearValor } from "../../utils/nutricion";
import { AL_TOCAR } from "./toque";

/*
  Mis comidas (openspec registro-de-comidas): lo que comiste, con sus gramos.
  Todo queda en el telefono (utils/comidasGuardadas.ts); la API solo sirve los
  cortes y las tablas. Con una sesion iniciada se copia ademas a la cuenta
  (openspec comidas-en-la-cuenta, utils/sincronizarComidas.ts).
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";
const FLECHA = "w-11 h-11 shrink-0 grid place-items-center rounded-full border border-linea-fuerte text-lg text-tinta disabled:opacity-40";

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

/** "al desayuno", "a la merienda": para el boton "+" de cada tarjeta. */
const A_ARTICULO: Record<Momento, string> = {
  desayuno: "al desayuno",
  almuerzo: "al almuerzo",
  merienda: "a la merienda",
  cena: "a la cena",
  colacion: "a la colación",
};

const BOTON_DE_REPETIR = "rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11 text-left";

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
  // Anotar abierto: con el momento del "+" que se toco o la accion rapida que lo abrio.
  const [anotando, setAnotando] = useState<{ momento?: Momento; abrirEn?: "super" | "escanear" | "palabras"; texto?: string } | null>(null);
  const dictado = useDictado((dicho) => {
    const pedido = entenderPedido(dicho);
    if (pedido.tipo === "preguntar") abrirPanelDelAyudante(pedido.pregunta);
    else setAnotando({ abrirEn: "palabras", texto: pedido.texto });
  });
  const [metasAbiertas, setMetasAbiertas] = useState(false);
  // Objetivo y perfil (openspec objetivo-y-progreso) y el peso: se vuelve a montar al cambiar lo que dicen.
  const [objetivoAbierto, setObjetivoAbierto] = useState(false);
  const [versionDePeso, setVersionDePeso] = useState(0);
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
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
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

  // Los cinco momentos se ven siempre (vacios, compactos, con su "+"); "sin momento" solo si hay algo.
  const grupos = [...MOMENTOS, "sin" as const]
    .map((m) => ({ momento: m, lista: anotaciones.filter((a) => (m === "sin" ? !a.momento || !MOMENTOS.includes(a.momento) : a.momento === m)) }))
    .filter((g) => g.momento !== "sin" || g.lista.length > 0);
  const total = totalDelDia(anotaciones);
  const fraseDeCosto = fraseDelCosto(anotaciones, cuandoDecimos(fecha, hoy));
  const dia = nombreDelDia(fecha, hoy);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-3">
        <button type="button" aria-label="Día anterior" onClick={() => setElegida(correrDia(fecha, -1))} className={FLECHA}>
          ‹
        </button>
        <h2 className="text-base font-bold text-tinta">{dia}</h2>
        <button
          type="button"
          aria-label="Día siguiente"
          disabled={fecha >= hoy}
          onClick={() => {
            const siguiente = correrDia(fecha, 1);
            setElegida(siguiente >= hoy ? null : siguiente);
          }}
          className={FLECHA}
        >
          ›
        </button>
      </div>

      <PanelConAyudante dias={dias} metas={metas} esHoy={fecha === hoy}>
        {(conAyudante) => <ResumenDelDia grande={conAyudante} total={total} metas={metas} frase={fraseDeCosto} onPonerMeta={() => setMetasAbiertas(true)} />}
      </PanelConAyudante>

      <AnotarPeso key={`peso-${versionDePeso}`} plegado />

      <EstadoDelRespaldo />

      {sinGuardar && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
          El navegador no deja guardar: lo que anotes se pierde al cerrar la página.
        </p>
      )}
      {error && <p className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">{error}</p>}

      <AccionesRapidas
        conSuper={comprados.some((p) => p.tabla)}
        conAyer={anterior.length > 0}
        conVoz={dictado.disponible}
        escuchando={dictado.estado === "escuchando"}
        deshabilitado={!cortes}
        onElegir={(accion: AccionRapida) => {
          if (accion === "hablar") {
            if (dictado.estado === "escuchando") dictado.terminar();
            else dictado.empezar();
          } else if (accion === "repetir") repetir(anterior, fecha, undefined, `Repetiste lo ${deAyer}`);
          else setAnotando(accion === "buscar" ? {} : { abrirEn: accion });
        }}
      />

      {dictado.estado === "escuchando" && (
        <p role="status" className="text-sm text-tinta bg-marca-tenue border border-linea rounded-lg px-3 py-2 mb-3">
          {dictado.parcial || "Te escucho… probá «anotá dos huevos» o «¿qué ceno?»"}
        </p>
      )}
      {dictado.error && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
          No pudimos escuchar. Revisá el permiso del micrófono o usá Buscar.
        </p>
      )}

      {aviso && aviso.desde === fecha && (
        <p role="status" className="flex items-center justify-between gap-3 text-sm text-tinta bg-marca-tenue border border-linea rounded-lg px-3 py-2 mb-3">
          <span>{aviso.texto}</span>
          <button type="button" onClick={deshacer} className="shrink-0 font-bold text-marca underline underline-offset-2 py-1.5">
            Deshacer
          </button>
        </p>
      )}

      {anterior.length > 0 && MOMENTOS.some((m) => anterior.some((a) => a.momento === m) && !anotaciones.some((a) => a.momento === m)) && (
        <div className="flex flex-col gap-2 mb-3" aria-label="Repetir">
          {MOMENTOS.filter((m) => anterior.some((a) => a.momento === m) && !anotaciones.some((a) => a.momento === m)).map((m) => (
            <button key={m} type="button" onClick={() => repetir(anterior, fecha, m, `Repetiste ${CON_ARTICULO[m]} ${deAyer}`)} className={BOTON_DE_REPETIR}>
              Repetir {CON_ARTICULO[m]} {deAyer}
            </button>
          ))}
        </div>
      )}

      {anotando && cortes && (
        <Anotar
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
          onAnotarVarias={(partes, momento) => {
            cambiarDia([...anotaciones, ...partes.map((p) => ({ ...conHueso(p, cortes?.cortes ?? []), id: nuevoId(), momento }))]);
            setAnotando(null);
            if (fecha === hoy) avisarAnotado(momento);
          }}
          onRenombrarComida={(id, nombre) => cambiarGuardadas(guardadas.map((c) => (c.id === id ? { ...c, nombre } : c)))}
          onBorrarComida={(id) => cambiarGuardadas(guardadas.filter((c) => c.id !== id))}
          onCerrar={() => {
            setAnotando(null);
            setDesdeFicha(null);
          }}
          onAnotar={(anotacion) => {
            setDesdeFicha(null);
            cambiarDia([...anotaciones, anotacion]);
            setAnotando(null);
            if (fecha === hoy) avisarAnotado(anotacion.momento);
          }}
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
      )}

      <div className="flex items-baseline justify-between gap-3 mt-5 mb-2 px-0.5">
        <h2 className="text-base font-bold text-tinta">Comidas del día</h2>
      </div>

      {grupos.map(({ momento, lista }) => {
        const subtotal = totalDelDia(lista);
        const titulo = momento === "sin" ? "Sin momento" : NOMBRE_DE_MOMENTO[momento];
        const vacio = lista.length === 0;
        return (
          <section key={momento} aria-label={titulo} className="mb-2">
            <div className={`tarjeta flex items-center gap-3 px-4 ${vacio ? "py-2 border-dashed" : "py-3"}`}>
              <div className="min-w-0 flex-1">
                <h3 className={`text-sm ${vacio ? "font-medium text-tinta-media" : "font-bold text-tinta"}`}>{titulo}</h3>
                {!vacio && <p className="text-xs text-tinta-suave numero">{formatearValor(subtotal.proteinas)} g de proteína</p>}
              </div>
              {!vacio && (
                <p className="numero text-sm font-bold text-tinta">
                  {formatearKcal(subtotal.kcal)} <span className="text-[11px] font-medium text-tinta-suave">kcal</span>
                </p>
              )}
              {momento !== "sin" && (
                <button
                  type="button"
                  disabled={!cortes}
                  aria-label={`Sumar ${A_ARTICULO[momento]}`}
                  onClick={() => setAnotando({ momento })}
                  className={`w-11 h-11 shrink-0 grid place-items-center rounded-xl bg-marca-tenue text-marca text-xl disabled:opacity-50 ${AL_TOCAR}`}
                >
                  +
                </button>
              )}
            </div>
            {!vacio && (
              <>
                <ul className="tarjeta divide-y divide-linea mt-1">
                  {lista.map((a) => (
                    <Renglon
                      key={a.id}
                      anotacion={a}
                      onGramos={(gramos) => cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...otra, gramos, porcion: undefined } : otra)))}
                      onPrecio={(precio) => {
                        avisarSiNoGuardo(guardarTuPrecio(claveDeAlimento(a), precio));
                        cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...conHueso(otra, cortes?.cortes ?? []), costo: { precio_kg: precio, fuente: "tuyo" } } : otra)));
                      }}
                      onBorrar={() => cambiarDia(anotaciones.filter((otra) => otra.id !== a.id))}
                      onCopiar={fecha < hoy ? () => repetir([a], hoy, undefined, `Copiaste ${a.nombre} a hoy`) : undefined}
                    />
                  ))}
                </ul>
                {momento !== "sin" && <GuardarComida sugerido={`Mi ${NOMBRE_DE_MOMENTO[momento].toLowerCase()}`} onGuardar={(nombre) => guardarMomento(momento, nombre)} />}
              </>
            )}
          </section>
        );
      })}

      <div className="mt-4">
        <button type="button" aria-expanded={objetivoAbierto} onClick={() => setObjetivoAbierto(!objetivoAbierto)} className="text-sm font-bold text-marca underline underline-offset-2 py-1">
          Sugerime metas según mi objetivo
        </button>
        {objetivoAbierto && (
          <ObjetivoYPerfil
            onGuardado={() => {
              setMetas(leerMetas());
              setVersionDePeso((v) => v + 1);
            }}
            onCerrar={() => setObjetivoAbierto(false)}
          />
        )}
      </div>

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

      <div className="mt-4 space-y-2">
        <p className="text-xs text-tinta-suave leading-relaxed">
          Cortes, frutas y verduras: USDA FoodData Central (dominio público). Son valores de referencia: la grasa real depende de cuánta grasa tenga la
          pieza. Productos del súper: Open Food Facts (ODbL). Tus productos: cargados por vos. {cuenta ? "Con tu sesión iniciada, se copia a tu cuenta; no lo ve nadie más." : "Todo queda en este teléfono."}
        </p>
        <p className="text-xs">
          <Link to="/como-se-calcula" className="text-marca underline underline-offset-2">
            Cómo se calcula
          </Link>
        </p>
        {borrando ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-tinta">{cuenta ? "Se borran tus comidas, comidas guardadas, metas, productos, peso y objetivo de este teléfono y de tu cuenta." : "Se borran tus comidas, comidas guardadas, metas, productos, peso y objetivo de este teléfono."}</p>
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
  );
}

type RenglonProps = { anotacion: Anotacion; onGramos: (gramos: number) => void; onPrecio: (precio: number) => void; onBorrar: () => void; onCopiar?: () => void };

function Renglon({ anotacion: a, onGramos, onPrecio, onBorrar, onCopiar }: RenglonProps) {
  // Lo que se esta escribiendo; fuera de rango no toca la anotacion.
  const [escrito, setEscrito] = useState<string | null>(null);
  const [editandoPrecio, setEditandoPrecio] = useState(false);
  const [precioEscrito, setPrecioEscrito] = useState("");
  const valores = valoresPorGramos(a.por100, a.gramos);
  const costo = costoDeAnotacion(a);
  const pagados = Math.round(gramosComprados(a));
  // "Tu precio" se carga para lo que no esta en SEPA: cortes, frutas, verduras y productos propios.
  const aceptaTuPrecio = a.origen === "corte" || a.origen === "fresco" || a.origen === "propio";
  const guardarPrecio = () => {
    const precio = leerPrecioKg(precioEscrito);
    if (precio === null) return;
    onPrecio(precio);
    setEditandoPrecio(false);
  };
  return (
    <li className="aparece px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-tinta break-words">{a.nombre}</p>
          {a.porcion && <p className="text-xs text-tinta-suave">{a.porcion}</p>}
          {a.estado && (
            <p className="text-xs text-tinta-suave">{a.estado === "crudo" ? "Crudo" : `Cocido ${a.como ?? ""}`}</p>
          )}
          <p className="text-sm text-tinta-media numero">
            {formatearKcal(valores.kcal)} kcal · {formatearValor(valores.proteinas)} g de proteína
          </p>
          {costo !== null && a.costo && (
            <p className="text-sm text-tinta-media numero">
              {formatearCosto(costo)}
              <span className="block text-xs text-tinta-suave">
                {pagados !== a.gramos && `${formatearNumero(pagados)} g pagados (${detalleDePagados(a)}) · `}
                {a.costo.fuente === "ticket"
                  ? textoDelCosto(a.costo, fechaLocal())
                  : a.costo.fuente === "sepa"
                    ? `${formatearPesos(a.costo.precio_kg)} el kilo${a.costo.cadena ? `, precio de ${a.costo.cadena} en tu zona` : ""}`
                    : `${formatearPesos(a.costo.precio_kg)} el kilo, tu precio`}
              </span>
            </p>
          )}
        </div>
        <label className="shrink-0 flex items-center gap-1 text-sm text-tinta-media">
          <input
            value={escrito ?? String(a.gramos)}
            onChange={(e) => {
              setEscrito(e.target.value);
              const gramos = leerGramos(e.target.value);
              if (gramos) onGramos(gramos);
            }}
            onBlur={() => setEscrito(null)}
            inputMode="numeric"
            aria-label={`Gramos de ${a.nombre}`}
            className={`${CAMPO} w-20 text-right`}
          />
          g
        </label>
      </div>
      {escrito !== null && !leerGramos(escrito) && (
        <p role="alert" className="text-xs text-alerta mt-1">
          {MOTIVO_GRAMOS}
        </p>
      )}
      {aceptaTuPrecio && !editandoPrecio && (
        <button
          type="button"
          onClick={() => {
            setPrecioEscrito(a.costo ? String(a.costo.precio_kg) : "");
            setEditandoPrecio(true);
          }}
          className="text-xs text-marca underline underline-offset-2 py-1.5"
        >
          {a.costo ? "Cambiar tu precio del kilo" : "¿Cuánto pagaste el kilo?"}
        </button>
      )}
      {editandoPrecio && (
        <div className="mt-1">
          <label className="flex items-center gap-2 text-sm text-tinta-media">
            Pagué $
            <input
              value={precioEscrito}
              onChange={(e) => setPrecioEscrito(e.target.value)}
              inputMode="numeric"
              aria-label={`Cuánto pagaste el kilo de ${a.nombre}`}
              className={`${CAMPO} w-28 text-right`}
            />
            el kilo
          </label>
          {precioEscrito !== "" && leerPrecioKg(precioEscrito) === null && (
            <p role="alert" className="text-xs text-alerta mt-1">
              {MOTIVO_PRECIO}
            </p>
          )}
          <div className="flex gap-3 mt-1">
            <button type="button" onClick={guardarPrecio} disabled={leerPrecioKg(precioEscrito) === null} className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2 min-h-11 disabled:opacity-50">
              Guardar mi precio
            </button>
            <button type="button" onClick={() => setEditandoPrecio(false)} className="text-sm font-bold text-tinta underline underline-offset-2 py-1">
              Cancelar
            </button>
          </div>
          <p className="text-xs text-tinta-suave mt-1">Es el precio que pusiste vos; se recuerda para las próximas anotaciones.</p>
        </div>
      )}
      <div className="flex items-start justify-between gap-3 mt-1">
        <p className="text-xs text-tinta-suave">
          {fuenteDe(a.origen, a.personas)}
          {a.nota && `. ${a.nota}`}
        </p>
        {onCopiar && (
          <button type="button" onClick={onCopiar} aria-label={`Copiar ${a.nombre} a hoy`} className="shrink-0 text-xs text-marca underline underline-offset-2 py-1.5">
            Copiar a hoy
          </button>
        )}
        <button type="button" onClick={onBorrar} aria-label={`Borrar ${a.nombre}`} className="shrink-0 text-xs text-tinta-suave underline underline-offset-2 py-1.5">
          Borrar
        </button>
      </div>
    </li>
  );
}

/** Las metas a mano. Las sugeridas (ObjetivoYPerfil) solo se aplican si la persona las acepta. */
function FormularioMetas({ metas, onGuardar, abierto, onAbierto: setAbierto }: { metas: Metas; onGuardar: (metas: Metas) => void; abierto: boolean; onAbierto: (v: boolean) => void }) {
  const [proteinas, setProteinas] = useState(String(metas.proteinas ?? ""));
  const [kcal, setKcal] = useState(String(metas.kcal ?? ""));
  const [hidratos, setHidratos] = useState(String(metas.hidratos ?? ""));
  const [grasas, setGrasas] = useState(String(metas.grasas ?? ""));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const nuevas: Metas = {};
    const p = leerDecimal(proteinas);
    const k = leerDecimal(kcal);
    if (p) nuevas.proteinas = p;
    if (k) nuevas.kcal = k;
    const h = leerDecimal(hidratos);
    const g = leerDecimal(grasas);
    if (h) nuevas.hidratos = h;
    if (g) nuevas.grasas = g;
    onGuardar(nuevas);
    setAbierto(false);
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
        className="text-sm font-bold text-marca underline underline-offset-2 py-1"
      >
        {metas.proteinas || metas.kcal || metas.hidratos || metas.grasas ? "Cambiar mis metas" : "Poner una meta diaria"}
      </button>
      {abierto && (
        <form onSubmit={guardar} noValidate aria-label="Metas diarias" className="tarjeta p-4 mt-2 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Proteínas por día (g)</span>
              <input value={proteinas} onChange={(e) => setProteinas(e.target.value)} inputMode="numeric" name="meta-proteinas" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Calorías por día</span>
              <input value={kcal} onChange={(e) => setKcal(e.target.value)} inputMode="numeric" name="meta-kcal" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Hidratos por día (g)</span>
              <input value={hidratos} onChange={(e) => setHidratos(e.target.value)} inputMode="numeric" name="meta-hidratos" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Grasas por día (g)</span>
              <input value={grasas} onChange={(e) => setGrasas(e.target.value)} inputMode="numeric" name="meta-grasas" className={`${CAMPO} w-full`} />
            </label>
          </div>
          <p className="text-xs text-tinta-suave">Dejá un campo vacío para no usar esa meta.</p>
          <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
            Guardar metas
          </button>
        </form>
      )}
    </div>
  );
}

export default Hoy;
