import { useState, type FormEvent } from "react";
import { leerDecimal, type Metas } from "../../utils/comidas";
import { anotarPeso, fechaLocal, guardarMetas, guardarPerfil, leerPerfil, leerPesos } from "../../utils/comidasGuardadas";
import { formatearNumero } from "../../utils/formato";
import {
  AJUSTE_POR_OBJETIVO,
  ALTURA_MAXIMA,
  ALTURA_MINIMA,
  ANIO_MINIMO,
  EDAD_MINIMA,
  FACTORES_DE_ACTIVIDAD,
  FRACCION_DE_GRASAS,
  MINIMO_KCAL,
  DETALLE_DE_ACTIVIDAD, NOMBRES_DE_ACTIVIDAD,
  PROTEINA_POR_KILO,
  PESO_MAXIMO,
  PESO_MINIMO,
  comoMetas,
  leerPeso,
  metasSugeridas,
  ultimaFecha,
  type Objetivo,
  type Perfil,
  type Sexo,
  type Sugerencia,
} from "../../utils/objetivo";

/*
  Objetivo y perfil (openspec objetivo-y-progreso): con sexo, edad, altura, peso,
  actividad y objetivo, la app sugiere metas con la cuenta a la vista. Es una
  estimacion y no se aplica sola: "Aceptar" la guarda, "Editar" la deja cambiar
  antes. Para menores de 18, embarazo y lactancia no calcula nada (ni guarda
  el perfil) y recomienda un profesional.
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";
const NOMBRE_DE_OBJETIVO: Record<Objetivo, string> = { bajar: "Bajar de peso", mantener: "Mantener mi peso", subir: "Subir de peso" };

type Resultado = { perfil: Perfil; peso: number; sugerencia: Sugerencia };

type Props = {
  /** Despues de guardar el perfil, las metas o el peso. */
  onGuardado: () => void;
  onCerrar: () => void;
};

const kcal = (n: number) => formatearNumero(Math.round(n));
const porcentaje = (f: number) => `${formatearNumero(Math.round(Math.abs(f - 1) * 100))}%`;

export function CuentaDeMetas({ perfil, peso, sugerencia }: { perfil: Perfil; peso: number; sugerencia: Extract<Sugerencia, { motivo: null }> }) {
  const factor = AJUSTE_POR_OBJETIVO[perfil.objetivo];
  const actividad = FACTORES_DE_ACTIVIDAD[perfil.actividad];
  return (
    <ul className="text-xs text-tinta-media space-y-1 leading-relaxed" aria-label="La cuenta">
      <li>
        Gasto estimado: <b className="numero">{kcal(sugerencia.gasto)} kcal</b> por día (Mifflin-St Jeor × {formatearNumero(actividad)} de actividad).
      </li>
      <li>
        Calorías: {factor === 1 ? "el mismo gasto" : `${kcal(sugerencia.gasto)} ${factor < 1 ? "−" : "+"} ${porcentaje(factor)}`}
        {sugerencia.limitada ? `, sin bajar del mínimo (${kcal(MINIMO_KCAL[perfil.sexo])} kcal) ni de la baja de 1% del peso por semana` : ""} ={" "}
        <b className="numero">{kcal(sugerencia.kcal)} kcal</b>.
      </li>
      <li>
        Proteínas: {formatearNumero(PROTEINA_POR_KILO)} g × {formatearNumero(peso)} kg = <b className="numero">{formatearNumero(sugerencia.proteinas)} g</b>.
      </li>
      <li>
        Grasas: {formatearNumero(FRACCION_DE_GRASAS * 100)}% de las calorías = <b className="numero">{formatearNumero(sugerencia.grasas)} g</b>. Hidratos: el resto,{" "}
        <b className="numero">{formatearNumero(sugerencia.hidratos)} g</b>.
      </li>
    </ul>
  );
}

export default function ObjetivoYPerfil({ onGuardado, onCerrar }: Props) {
  const previo = leerPerfil();
  const pesos = leerPesos();
  const ultimo = ultimaFecha(pesos);
  const [sexo, setSexo] = useState<Sexo | "">(previo?.sexo ?? "");
  const [nacimiento, setNacimiento] = useState(previo ? String(previo.nacimiento) : "");
  const [altura, setAltura] = useState(previo ? String(previo.altura) : "");
  const [peso, setPeso] = useState(ultimo ? String(pesos[ultimo]).replace(".", ",") : "");
  const [actividad, setActividad] = useState(String(previo?.actividad ?? 1));
  const [objetivo, setObjetivo] = useState<Objetivo>(previo?.objetivo ?? "bajar");
  const [pesoMeta, setPesoMeta] = useState(previo?.peso_meta ? String(previo.peso_meta).replace(".", ",") : "");
  const [embarazo, setEmbarazo] = useState(previo?.embarazo_lactancia ?? false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [editando, setEditando] = useState<Record<keyof Metas, string> | null>(null);
  const anio = new Date().getFullYear();

  const calcular = (e: FormEvent) => {
    e.preventDefault();
    const nac = Number(nacimiento);
    const alt = leerDecimal(altura);
    const kg = leerPeso(peso);
    const meta = pesoMeta.trim() === "" ? undefined : leerPeso(pesoMeta);
    if (!sexo) return setError("Elegí tu sexo: la fórmula lo usa.");
    if (!/^\d{4}$/.test(nacimiento) || nac < ANIO_MINIMO || nac > anio) return setError(`Poné el año en que naciste, de ${ANIO_MINIMO} a ${anio}.`);
    if (alt === null || alt < ALTURA_MINIMA || alt > ALTURA_MAXIMA) return setError(`La altura va de ${ALTURA_MINIMA} a ${ALTURA_MAXIMA} cm.`);
    if (kg === null) return setError(`El peso va de ${PESO_MINIMO} a ${PESO_MAXIMO} kg, con un decimal.`);
    if (meta === null) return setError(`El peso meta va de ${PESO_MINIMO} a ${PESO_MAXIMO} kg, con un decimal.`);
    setError(null);
    const perfil: Perfil = { sexo, nacimiento: nac, altura: alt, actividad: Number(actividad), objetivo, ...(meta !== undefined ? { peso_meta: meta } : {}), ...(embarazo ? { embarazo_lactancia: true } : {}) };
    setResultado({ perfil, peso: kg, sugerencia: metasSugeridas(perfil, kg, anio) });
    setEditando(null);
  };

  const guardarTodo = (metas: Metas) => {
    if (!resultado) return;
    guardarPerfil(resultado.perfil);
    // El peso con el que se calculo se anota hoy, salvo que ya sea el de hoy.
    const hoy = fechaLocal();
    if (leerPesos()[hoy] !== resultado.peso) anotarPeso(hoy, resultado.peso);
    guardarMetas(metas);
    onGuardado();
    onCerrar();
  };

  const aceptar = () => {
    if (resultado?.sugerencia.motivo === null) guardarTodo(comoMetas(resultado.sugerencia));
  };

  const guardarEditadas = () => {
    if (!editando) return;
    const nuevas: Metas = {};
    for (const campo of ["kcal", "proteinas", "hidratos", "grasas"] as const) {
      const v = leerDecimal(editando[campo]);
      if (v) nuevas[campo] = v;
    }
    guardarTodo(nuevas);
  };

  return (
    <form onSubmit={calcular} noValidate aria-label="Objetivo y perfil" className="tarjeta p-4 mt-2 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Sexo</span>
          <select name="sexo" value={sexo} onChange={(e) => setSexo(e.target.value as Sexo | "")} className={`${CAMPO} w-full`}>
            <option value="">Elegí</option>
            <option value="mujer">Mujer</option>
            <option value="hombre">Hombre</option>
          </select>
        </label>
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Año de nacimiento</span>
          <input name="nacimiento" value={nacimiento} onChange={(e) => setNacimiento(e.target.value)} inputMode="numeric" placeholder="1990" className={`${CAMPO} w-full`} />
        </label>
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Altura (cm)</span>
          <input name="altura" value={altura} onChange={(e) => setAltura(e.target.value)} inputMode="numeric" placeholder="170" className={`${CAMPO} w-full`} />
        </label>
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Peso (kg)</span>
          <input name="peso-perfil" value={peso} onChange={(e) => setPeso(e.target.value)} inputMode="decimal" placeholder="75,5" className={`${CAMPO} w-full`} />
        </label>
      </div>
      <label className="block min-w-0">
        <span className="block text-xs text-tinta-suave mb-1">Actividad</span>
        <select name="actividad" value={actividad} onChange={(e) => setActividad(e.target.value)} className={`${CAMPO} w-full`}>
          {NOMBRES_DE_ACTIVIDAD.map((nombre, i) => (
            <option key={nombre} value={i}>
              {nombre} · {DETALLE_DE_ACTIVIDAD[i]}
            </option>
          ))}
        </select>
        <span className="block text-xs text-tinta-suave mt-1">Contá todo el ejercicio: pesas, caminar, correr o deporte.</span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Mi objetivo</span>
          <select name="objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value as Objetivo)} className={`${CAMPO} w-full`}>
            {(Object.keys(NOMBRE_DE_OBJETIVO) as Objetivo[]).map((o) => (
              <option key={o} value={o}>
                {NOMBRE_DE_OBJETIVO[o]}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="block text-xs text-tinta-suave mb-1">Peso meta (opcional)</span>
          <input name="peso-meta" value={pesoMeta} onChange={(e) => setPesoMeta(e.target.value)} inputMode="decimal" placeholder="70" className={`${CAMPO} w-full`} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-tinta">
        <input type="checkbox" name="embarazo" checked={embarazo} onChange={(e) => setEmbarazo(e.target.checked)} className="size-6 shrink-0" />
        <span>Estoy embarazada o en lactancia</span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
          Ver mis metas sugeridas
        </button>
        <button type="button" onClick={onCerrar} className="text-sm font-bold text-tinta underline underline-offset-2 py-1.5">
          Ahora no
        </button>
      </div>

      {resultado && resultado.sugerencia.motivo !== null && (
        <div role="status" className="rounded-xl bg-alerta-tenue border border-alerta/20 px-3 py-2 text-sm text-tinta">
          {resultado.sugerencia.motivo === "menor"
            ? `Con menos de ${EDAD_MINIMA} años no calculamos metas: conviene consultar a un médico o a un nutricionista. No se guardó nada.`
            : "Durante el embarazo y la lactancia no calculamos metas: conviene consultar a tu médico o a un nutricionista. No se guardó nada."}
        </div>
      )}

      {resultado && resultado.sugerencia.motivo === null && !editando && (
        <section aria-label="Metas sugeridas" className="rounded-xl bg-marca-tenue border border-marca-borde px-3 py-3 space-y-2">
          <p className="text-sm font-bold text-tinta">
            Estimación: <span className="numero">{kcal(resultado.sugerencia.kcal)} kcal</span> por día, con <span className="numero">{formatearNumero(resultado.sugerencia.proteinas)} g</span> de proteína
          </p>
          <CuentaDeMetas perfil={resultado.perfil} peso={resultado.peso} sugerencia={resultado.sugerencia} />
          <p className="text-xs text-tinta-suave">Es una estimación con una fórmula conocida, no un consejo médico. Tus metas no cambian hasta que las aceptes.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={aceptar} className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
              Aceptar
            </button>
            <button
              type="button"
              onClick={() => {
                const s = resultado.sugerencia;
                if (s.motivo === null) setEditando({ kcal: String(s.kcal), proteinas: String(s.proteinas), hidratos: String(s.hidratos), grasas: String(s.grasas) });
              }}
              className="rounded-xl border border-marca text-marca text-sm font-bold px-4 py-2.5 min-h-11"
            >
              Editar
            </button>
          </div>
        </section>
      )}

      {resultado && editando && (
        <div aria-label="Editar metas sugeridas" className="rounded-xl bg-marca-tenue border border-marca-borde px-3 py-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["kcal", "Calorías por día"],
                ["proteinas", "Proteínas por día (g)"],
                ["hidratos", "Hidratos por día (g)"],
                ["grasas", "Grasas por día (g)"],
              ] as const
            ).map(([campo, nombre]) => (
              <label key={campo} className="block min-w-0">
                <span className="block text-xs text-tinta-suave mb-1">{nombre}</span>
                <input name={`sugerida-${campo}`} value={editando[campo]} onChange={(e) => setEditando({ ...editando, [campo]: e.target.value })} inputMode="numeric" className={`${CAMPO} w-full`} />
              </label>
            ))}
          </div>
          <button type="button" onClick={guardarEditadas} className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
            Guardar mis metas
          </button>
        </div>
      )}
    </form>
  );
}
