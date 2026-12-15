import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos } from "../api/client";
import Anotar from "../components/comidas/Anotar";
import { GuardarComida } from "../components/comidas/ComidasGuardadas";
import SemanaDeComidas from "../components/comidas/Semana";
import Titular, { Resaltado } from "../components/Titular";
import type { AlimentoFresco, CortesRespuesta } from "../types";
import {
  claveDeAlimento,
  conversionDeCocido,
  copiarAnotaciones,
  costoDeAnotacion,
  costoDeLaSemana,
  formatearCosto,
  fraseDeCostoSemanal,
  fraseDelCosto,
  gramosComprados,
  leerPrecioKg,
  MOTIVO_PRECIO,
  formatearKcal,
  frasesDeMeta,
  fuenteDe,
  leerDecimal,
  leerGramos,
  MOMENTOS,
  MOTIVO_GRAMOS,
  NOMBRE_DE_MOMENTO,
  recientesYFrecuentes,
  semana as calcularSemana,
  totalDelDia,
  valoresPorGramos,
  type Metas,
  type Nutriente,
} from "../utils/comidas";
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
} from "../utils/comidasGuardadas";
import { useCuenta } from "../contexto/cuenta";
import { EVENTO_COMIDAS_REMOTAS, leerPendientesComidas } from "../utils/comidasPendientes";
import { fechaEnPalabras, formatearNumero, formatearPesos } from "../utils/formato";
import { formatearValor } from "../utils/nutricion";

/*
  Mis comidas (openspec registro-de-comidas): lo que comiste, con sus gramos.
  Todo queda en el telefono (utils/comidasGuardadas.ts); la API solo sirve los
  cortes y las tablas. Con una sesion iniciada se copia ademas a la cuenta
  (openspec comidas-en-la-cuenta, utils/sincronizarComidas.ts).
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta";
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

function ComidasPage() {
  const { cuenta } = useCuenta();
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  const [propios, setPropios] = useState(leerPropios);
  const [guardadas, setGuardadas] = useState(leerComidasGuardadas);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [nutriente, setNutriente] = useState<Nutriente>("proteinas");
  const [cortes, setCortes] = useState<CortesRespuesta | null>(null);
  const [frescos, setFrescos] = useState<AlimentoFresco[]>([]);
  // "Anotar en Mis comidas" de Frutas y verduras llega con ?alimento=clave.
  const [params, setParams] = useSearchParams();
  const [desdeFrutas, setDesdeFrutas] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  const [anotando, setAnotando] = useState(false);
  // null: el dia de hoy, tambien si pasa la medianoche con la pagina abierta.
  const [elegida, setElegida] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);
  const hoy = fechaLocal();
  const fecha = elegida ?? hoy;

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

  const pedido = params.get("alimento");
  useEffect(() => {
    if (!pedido || !cortes || !frescos.some((a) => a.clave === pedido)) return;
    setDesdeFrutas(pedido);
    setAnotando(true);
    setParams({}, { replace: true });
  }, [pedido, cortes, frescos, setParams]);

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
  const { recientes, frecuentes } = useMemo(() => recientesYFrecuentes(dias, hoy), [dias, hoy]);
  const lasemana = calcularSemana(dias, fecha, nutriente);

  /** Copia a un dia, suma sin reemplazar y deja deshacer. */
  const repetir = (origen: Anotacion[], destino: string, momento: Momento | undefined, texto: string) => {
    const { anotaciones: nuevas, ids } = copiarAnotaciones(origen, dias[destino] ?? [], momento);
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

  const grupos = [...MOMENTOS, "sin" as const]
    .map((m) => ({ momento: m, lista: anotaciones.filter((a) => (m === "sin" ? !a.momento || !MOMENTOS.includes(a.momento) : a.momento === m)) }))
    .filter((g) => g.lista.length > 0);
  const total = totalDelDia(anotaciones);
  const fraseDeCosto = fraseDelCosto(anotaciones, cuandoDecimos(fecha, hoy));
  const costoSemanal = fraseDeCostoSemanal(costoDeLaSemana(dias, fecha));
  const frases = frasesDeMeta(total, metas);
  const dia = nombreDelDia(fecha, hoy);
  const cuando = dia === "Hoy" || dia === "Ayer" ? dia : `El ${dia}`;

  return (
    <div className="max-w-2xl mx-auto">
      <Titular antetitulo="Mis comidas" compacto>
        {anotaciones.length === 0 ? (
          <>Anotá lo que comés y mirá cuánta proteína sumás</>
        ) : (
          <>
            {cuando} sumás {formatearKcal(total.kcal)} kcal y <Resaltado tono="barato">{formatearValor(total.proteinas)} g de proteína</Resaltado>
          </>
        )}
      </Titular>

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

      <section aria-label="Total del día" className="tarjeta p-4 mb-3">
        <dl className="grid grid-cols-2 gap-3">
          {[
            ["Calorías", `${formatearKcal(total.kcal)} kcal`],
            ["Proteínas", `${formatearValor(total.proteinas)} g`],
          ].map(([nombre, valor]) => (
            <div key={nombre}>
              <dt className="text-xs text-tinta-suave">{nombre}</dt>
              <dd className="numero text-2xl font-bold text-tinta">{valor}</dd>
            </div>
          ))}
          {[
            ["Hidratos", `${formatearValor(total.hidratos)} g`],
            ["Grasas", `${formatearValor(total.grasas)} g`],
          ].map(([nombre, valor]) => (
            <div key={nombre}>
              <dt className="text-xs text-tinta-suave">{nombre}</dt>
              <dd className="numero text-base text-tinta-media">{valor}</dd>
            </div>
          ))}
        </dl>
        {fraseDeCosto && <p className="mt-3 pt-3 border-t border-linea text-sm font-semibold text-tinta">{fraseDeCosto}</p>}
        {frases.length > 0 && (
          <ul className="mt-3 pt-3 border-t border-linea text-sm font-semibold text-tinta">
            {frases.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </section>

      <EstadoDelRespaldo />

      <SemanaDeComidas costo={costoSemanal} semana={lasemana} nutriente={nutriente} meta={metas[nutriente]} onNutriente={setNutriente} />

      {sinGuardar && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
          El navegador no deja guardar: lo que anotes se pierde al cerrar la página.
        </p>
      )}
      {error && <p className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">{error}</p>}

      {anterior.length > 0 && (
        <div className="flex flex-col gap-2 mb-3" aria-label="Repetir">
          {anotaciones.length === 0 && (
            <button
              type="button"
              onClick={() => repetir(anterior, fecha, undefined, `Repetiste lo ${deAyer}`)}
              className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-3 min-h-11"
            >
              Repetir lo {deAyer}
            </button>
          )}
          {MOMENTOS.filter((m) => anterior.some((a) => a.momento === m) && !anotaciones.some((a) => a.momento === m)).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => repetir(anterior, fecha, m, `Repetiste ${CON_ARTICULO[m]} ${deAyer}`)}
              className={BOTON_DE_REPETIR}
            >
              Repetir {CON_ARTICULO[m]} {deAyer}
            </button>
          ))}
        </div>
      )}

      {aviso && aviso.desde === fecha && (
        <p role="status" className="flex items-center justify-between gap-3 text-sm text-tinta bg-marca-tenue border border-linea rounded-lg px-3 py-2 mb-3">
          <span>{aviso.texto}</span>
          <button type="button" onClick={deshacer} className="shrink-0 font-bold text-marca underline underline-offset-2 py-1.5">
            Deshacer
          </button>
        </p>
      )}

      {grupos.map(({ momento, lista }) => {
        const subtotal = totalDelDia(lista);
        const titulo = momento === "sin" ? "Sin momento" : NOMBRE_DE_MOMENTO[momento];
        return (
          <section key={momento} aria-label={titulo} className="mb-3">
            <div className="flex items-baseline justify-between gap-3 mb-1 px-1">
              <h3 className="text-sm font-bold text-tinta">{titulo}</h3>
              <p className="text-xs text-tinta-suave numero">
                {formatearKcal(subtotal.kcal)} kcal · {formatearValor(subtotal.proteinas)} g de proteína
              </p>
            </div>
            <ul className="tarjeta divide-y divide-linea">
              {lista.map((a) => (
                <Renglon
                  key={a.id}
                  anotacion={a}
                  onGramos={(gramos) => cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...otra, gramos, porcion: undefined } : otra)))}
                  onPrecio={(precio) => {
                    avisarSiNoGuardo(guardarTuPrecio(claveDeAlimento(a), precio));
                    cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...otra, costo: { precio_kg: precio, fuente: "tuyo" } } : otra)));
                  }}
                  onBorrar={() => cambiarDia(anotaciones.filter((otra) => otra.id !== a.id))}
                  onCopiar={fecha < hoy ? () => repetir([a], hoy, undefined, `Copiaste ${a.nombre} a hoy`) : undefined}
                />
              ))}
            </ul>
            {momento !== "sin" && <GuardarComida sugerido={`Mi ${NOMBRE_DE_MOMENTO[momento].toLowerCase()}`} onGuardar={(nombre) => guardarMomento(momento, nombre)} />}
          </section>
        );
      })}

      {anotando && cortes ? (
        <Anotar
          cortes={cortes}
          frescos={frescos}
          inicial={desdeFrutas ? frescos.find((a) => a.clave === desdeFrutas) : undefined}
          propios={propios}
          recientes={recientes}
          frecuentes={frecuentes}
          comidasGuardadas={guardadas}
          onAnotarVarias={(partes, momento) => {
            cambiarDia([...anotaciones, ...partes.map((p) => ({ ...p, id: nuevoId(), momento }))]);
            setAnotando(false);
          }}
          onRenombrarComida={(id, nombre) => cambiarGuardadas(guardadas.map((c) => (c.id === id ? { ...c, nombre } : c)))}
          onBorrarComida={(id) => cambiarGuardadas(guardadas.filter((c) => c.id !== id))}
          onCerrar={() => {
            setAnotando(false);
            setDesdeFrutas(null);
          }}
          onAnotar={(anotacion) => {
            setDesdeFrutas(null);
            cambiarDia([...anotaciones, anotacion]);
            setAnotando(false);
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
      ) : (
        <button
          type="button"
          disabled={!cortes}
          onClick={() => setAnotando(true)}
          className="w-full rounded-xl fondo-marca text-white text-sm font-bold px-4 py-3 min-h-11 disabled:opacity-50"
        >
          {cortes || error ? "Anotar una comida" : "Cargando…"}
        </button>
      )}

      <FormularioMetas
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
            <p className="text-sm text-tinta">{cuenta ? "Se borran tus comidas, comidas guardadas, metas y productos de este teléfono y de tu cuenta." : "Se borran tus comidas, comidas guardadas, metas y productos de este teléfono."}</p>
            <button
              type="button"
              onClick={() => {
                borrarTodo();
                setDias({});
                setMetas({});
                setPropios([]);
                setGuardadas([]);
                setAviso(null);
                setElegida(null);
                setAnotando(false);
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
    <li className="px-4 py-3">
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
                {pagados !== a.gramos && `${formatearNumero(pagados)} g pagados${conversionDeCocido(a) ? " (crudo, según la proteína)" : " (con cáscara)"} · `}
                {a.costo.fuente === "sepa"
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

/** Las metas las pone la persona: la pagina no calcula ni recomienda. */
function FormularioMetas({ metas, onGuardar }: { metas: Metas; onGuardar: (metas: Metas) => void }) {
  const [abierto, setAbierto] = useState(false);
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

export default ComidasPage;
