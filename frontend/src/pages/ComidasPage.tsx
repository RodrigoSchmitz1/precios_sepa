import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { obtenerCortes, obtenerFrutasYVerduras } from "../api/client";
import Anotar from "../components/comidas/Anotar";
import Titular, { Resaltado } from "../components/Titular";
import type { AlimentoFresco, CortesRespuesta } from "../types";
import {
  formatearKcal,
  frasesDeMeta,
  fuenteDe,
  leerDecimal,
  leerGramos,
  MOTIVO_GRAMOS,
  totalDelDia,
  valoresPorGramos,
  type Metas,
} from "../utils/comidas";
import {
  borrarTodo,
  correrDia,
  fechaLocal,
  guardarDias,
  guardarMetas,
  guardarPropios,
  leerDias,
  leerMetas,
  leerPropios,
  type Anotacion,
} from "../utils/comidasGuardadas";
import { fechaEnPalabras } from "../utils/formato";
import { formatearValor } from "../utils/nutricion";

/*
  Mis comidas (openspec registro-de-comidas): lo que comiste, con sus gramos.
  Todo queda en el telefono (utils/comidasGuardadas.ts); la API solo sirve los
  cortes y las tablas.
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta";
const FLECHA = "w-11 h-11 shrink-0 grid place-items-center rounded-full border border-linea-fuerte text-lg text-tinta disabled:opacity-40";

function nombreDelDia(fecha: string, hoy: string): string {
  if (fecha === hoy) return "Hoy";
  if (fecha === correrDia(hoy, -1)) return "Ayer";
  return fechaEnPalabras(fecha);
}

function ComidasPage() {
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  const [propios, setPropios] = useState(leerPropios);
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

  useEffect(() => {
    let cancelado = false;
    obtenerCortes()
      .then((c) => !cancelado && setCortes(c))
      .catch((e) => !cancelado && setError(e.message));
    // Sin las frutas y verduras Mis comidas anda igual, solo con los cortes.
    obtenerFrutasYVerduras()
      .then((f) => !cancelado && setFrescos(f.alimentos))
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
  const total = totalDelDia(anotaciones);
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
        {frases.length > 0 && (
          <ul className="mt-3 pt-3 border-t border-linea text-sm font-semibold text-tinta">
            {frases.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </section>

      {sinGuardar && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
          El navegador no deja guardar: lo que anotes se pierde al cerrar la página.
        </p>
      )}
      {error && <p className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">{error}</p>}

      {anotaciones.length > 0 && (
        <ul className="tarjeta divide-y divide-linea mb-3">
          {anotaciones.map((a) => (
            <Renglon
              key={a.id}
              anotacion={a}
              onGramos={(gramos) => cambiarDia(anotaciones.map((otra) => (otra.id === a.id ? { ...otra, gramos, porcion: undefined } : otra)))}
              onBorrar={() => cambiarDia(anotaciones.filter((otra) => otra.id !== a.id))}
            />
          ))}
        </ul>
      )}

      {anotando && cortes ? (
        <Anotar
          cortes={cortes}
          frescos={frescos}
          inicial={desdeFrutas ? frescos.find((a) => a.clave === desdeFrutas) : undefined}
          propios={propios}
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
        key={`${metas.proteinas ?? ""}|${metas.kcal ?? ""}`}
        metas={metas}
        onGuardar={(nuevas) => {
          setMetas(nuevas);
          avisarSiNoGuardo(guardarMetas(nuevas));
        }}
      />

      <div className="mt-4 space-y-2">
        <p className="text-xs text-tinta-suave leading-relaxed">
          Cortes, frutas y verduras: USDA FoodData Central (dominio público). Son valores de referencia: la grasa real depende de cuánta grasa tenga la
          pieza. Productos del súper: Open Food Facts (ODbL). Tus productos: cargados por vos. Todo queda en este teléfono.
        </p>
        <p className="text-xs">
          <Link to="/como-se-calcula" className="text-marca underline underline-offset-2">
            Cómo se calcula
          </Link>
        </p>
        {borrando ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-tinta">Se borran tus comidas, metas y productos de este teléfono.</p>
            <button
              type="button"
              onClick={() => {
                borrarTodo();
                setDias({});
                setMetas({});
                setPropios([]);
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

type RenglonProps = { anotacion: Anotacion; onGramos: (gramos: number) => void; onBorrar: () => void };

function Renglon({ anotacion: a, onGramos, onBorrar }: RenglonProps) {
  // Lo que se esta escribiendo; fuera de rango no toca la anotacion.
  const [escrito, setEscrito] = useState<string | null>(null);
  const valores = valoresPorGramos(a.por100, a.gramos);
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
      <div className="flex items-start justify-between gap-3 mt-1">
        <p className="text-xs text-tinta-suave">
          {fuenteDe(a.origen, a.personas)}
          {a.nota && `. ${a.nota}`}
        </p>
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

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const nuevas: Metas = {};
    const p = leerDecimal(proteinas);
    const k = leerDecimal(kcal);
    if (p) nuevas.proteinas = p;
    if (k) nuevas.kcal = k;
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
        {metas.proteinas || metas.kcal ? "Cambiar mis metas" : "Poner una meta diaria"}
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
