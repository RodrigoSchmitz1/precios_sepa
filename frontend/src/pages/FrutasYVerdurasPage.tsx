import { useEffect, useState } from "react";
import { Link } from "react-router";
import { obtenerFrutasYVerduras } from "../api/client";
import Titular, { Resaltado } from "../components/Titular";
import type { AlimentoFresco, FrescosRespuesta } from "../types";
import { conMasFibra, fraseDeDesperdicio, gramosConDesperdicio, kcalDeUnidad } from "../utils/frescos";
import { formatearValor } from "../utils/nutricion";

/*
  Frutas y verduras (openspec frutas-y-verduras): que tiene cada una y cuanto
  pesa lo que se compra. Los valores y las unidades son de la base del USDA
  (api/nutricion_frescos.py). No hay precios: las cadenas no autorizaron leerlos.
*/

const GRUPOS = ["Frutas", "Verduras"] as const;

type Carga = FrescosRespuesta | { error: string } | null;

function FrutasYVerdurasPage() {
  const [carga, setCarga] = useState<Carga>(null);
  const [grupo, setGrupo] = useState<(typeof GRUPOS)[number]>("Frutas");
  const [abierto, setAbierto] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    obtenerFrutasYVerduras()
      .then((c) => !cancelado && setCarga(c))
      .catch((e) => !cancelado && setCarga({ error: e.message }));
    return () => {
      cancelado = true;
    };
  }, []);

  const alimentos = carga && "alimentos" in carga ? carga.alimentos : [];
  const delGrupo = alimentos.filter((a) => a.grupo === grupo);
  const fibrosa = conMasFibra(alimentos, grupo);

  return (
    <div className="max-w-2xl mx-auto">
      <Titular antetitulo="Frutas y verduras" compacto>
        {fibrosa ? (
          <>
            {grupo === "Frutas" ? "La fruta" : "La verdura"} con más fibra: {fibrosa.nombre.replace(/\s*\(.*\)/, "").toLowerCase()}, con{" "}
            <Resaltado tono="barato">{formatearValor(fibrosa.crudo.fibra ?? 0)} g cada 100 g</Resaltado>
          </>
        ) : (
          <>Qué tiene cada fruta y verdura, y cuánto pesa lo que comprás</>
        )}
      </Titular>

      <div role="tablist" aria-label="Grupo" className="flex gap-2 mb-3">
        {GRUPOS.map((g) => (
          <button
            key={g}
            type="button"
            role="tab"
            aria-selected={g === grupo}
            onClick={() => {
              setGrupo(g);
              setAbierto(null);
            }}
            className={`rounded-full border px-4 py-2 min-h-11 text-sm ${
              g === grupo ? "border-marca bg-marca-tenue text-marca font-semibold" : "border-linea-fuerte text-tinta-media"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {!carga && <p className="text-sm text-tinta-suave">Cargando…</p>}
      {carga && "error" in carga && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2">
          {carga.error}
        </p>
      )}

      {delGrupo.length > 0 && (
        <ul className="tarjeta divide-y divide-linea">
          {delGrupo.map((a) => (
            <Fila key={a.clave} alimento={a} abierto={abierto === a.clave} onAbrir={() => setAbierto(abierto === a.clave ? null : a.clave)} />
          ))}
        </ul>
      )}

      <div className="mt-4 space-y-2 text-xs text-tinta-suave leading-relaxed">
        <p>
          Valores cada 100 g de la parte que se come: USDA FoodData Central (dominio público). Las unidades pesan lo comestible: una banana
          mediana son 118 g sin cáscara.
        </p>
        <p>
          <Link to="/como-se-calcula" className="text-marca underline underline-offset-2">
            Cómo se calcula
          </Link>
        </p>
      </div>
    </div>
  );
}

function Fila({ alimento: a, abierto, onAbrir }: { alimento: AlimentoFresco; abierto: boolean; onAbrir: () => void }) {
  const unidad = kcalDeUnidad(a);
  return (
    <li>
      <button type="button" onClick={onAbrir} aria-expanded={abierto} className="w-full text-left px-4 py-3 min-h-11">
        <span className="block text-sm font-semibold text-tinta break-words">{a.nombre}</span>
        <span className="block text-xs text-tinta-suave numero">
          {unidad ? `${unidad.nombre.replace(/^1\s+/, "una ")}: ${unidad.kcal} kcal` : `${formatearValor(a.crudo.kcal)} kcal cada 100 g`}
        </span>
      </button>
      {abierto && <Detalle alimento={a} />}
    </li>
  );
}

function Detalle({ alimento: a }: { alimento: AlimentoFresco }) {
  const unidades = a.crudo.unidades ?? [];
  const primera = unidades[0];
  const conCascara = primera ? gramosConDesperdicio(primera.gramos, a.desperdicio) : null;
  return (
    <div className="px-4 pb-4 space-y-3 text-sm text-tinta">
      <div>
        <h3 className="text-xs font-bold text-tinta-suave mb-1">Cada 100 g{a.cocido ? " (crudo)" : ""}</h3>
        <p className="numero">
          {formatearValor(a.crudo.kcal)} kcal · {formatearValor(a.crudo.proteinas)} g de proteína · {formatearValor(a.crudo.hidratos ?? 0)} g de hidratos ·{" "}
          {formatearValor(a.crudo.grasas ?? 0)} g de grasas
          {a.crudo.fibra !== undefined && ` · ${formatearValor(a.crudo.fibra)} g de fibra`}
        </p>
        {a.cocido && (
          <p className="numero text-xs text-tinta-media">
            {a.cocido.como}: {formatearValor(a.cocido.kcal)} kcal · {formatearValor(a.cocido.proteinas)} g de proteína
          </p>
        )}
      </div>
      {unidades.length > 0 && (
        <p className="text-xs text-tinta-media numero">{unidades.map((u) => `${u.nombre} = ${u.gramos} g`).join(" · ")}</p>
      )}
      {a.desperdicio && (
        <p className="text-xs text-tinta-media numero">
          {fraseDeDesperdicio(a.desperdicio)}.
          {primera && conCascara !== null && ` ${primera.nombre.replace(/^1\s+/, "Una ")} pesa unos ${conCascara} g con lo que se tira.`}
        </p>
      )}
      {a.nota && <p className="text-xs text-tinta-suave">{a.nota}</p>}
      <Link
        to={`/comidas?alimento=${encodeURIComponent(a.clave)}`}
        className="inline-flex items-center rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11"
      >
        Anotar en Mis comidas
      </Link>
    </div>
  );
}

export default FrutasYVerdurasPage;
