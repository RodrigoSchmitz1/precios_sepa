import { useEffect, useState } from "react";
import { Link } from "react-router";
import { obtenerRankingNutricional } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import type { FilaNutricional, Nutriente, RankingNutricional } from "../../types";
import { formatearNumero, formatearPesos, formatearTamano, tamanoQueFalta } from "../../utils/formato";
import { nombreCategoria } from "../../utils/nombres";
import { NUTRIENTES, cada100, formatearValor, precioDelNutriente } from "../../utils/nutricion";
import { nombreLegible } from "../../utils/texto";
import { FuenteNutricion } from "../NutricionDelProducto";
import Plato from "./Plato";

/*
  Los rankings de Alimentos (openspec nutricion-por-peso y seccion-fitness):
  proteina barata, proteina liviana y fibra barata. El orden, los minimos y la
  validacion de las tablas los decide la API (api/nutricion.py).
*/

type Estado = { clave: string; ranking?: RankingNutricional; error?: string };

/** El nombre con el tamano entre parentesis si la descripcion no lo dice: el que
 *  se guarda en Mi compra. */
function nombreConTamano(f: FilaNutricional): string {
  const tamano = tamanoQueFalta(f.descripcion, f.cantidad_normalizada, f.unidad_normalizada);
  const legible = nombreLegible(f.nombre ?? f.descripcion, f.marca);
  return tamano ? `${legible} (${tamano})` : legible;
}

type Props = { nutriente: Nutriente; categoria: string; onCategoria: (categoria: string) => void };

export default function RankingDeProductos({ nutriente, categoria, onCategoria }: Props) {
  const { zona, lista: zonaResuelta } = useZona();
  const conZona = zona !== null && zona.cadenas.length > 0;
  const cadenas = conZona ? zona.cadenas : undefined;
  const clave = `${nutriente}|${categoria}|${(cadenas ?? []).join("|")}`;
  const [guardado, setEstado] = useState<Estado | null>(null);
  const estado = guardado?.clave === clave ? guardado : null;
  const { agregar, enLista } = useLista();

  useEffect(() => {
    // Sin saber si hay zona se pediria primero el pais y despues la zona.
    if (!zonaResuelta) return;
    let cancelado = false;
    obtenerRankingNutricional(nutriente, categoria || undefined, cadenas)
      .then((ranking) => {
        if (!cancelado) setEstado({ clave, ranking });
      })
      .catch((err: Error) => {
        if (!cancelado) setEstado({ clave, error: err.message });
      });
    return () => {
      cancelado = true;
    };
    // nutriente, categoria y cadenas entran en la clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, zonaResuelta]);

  const ranking = estado?.ranking;
  const primero = ranking?.filas[0];
  const textos = NUTRIENTES[nutriente];
  const liviana = nutriente === "proteina_liviana";
  const donde = conZona ? "de tu zona" : "en todo el país";

  const precio = primero && !liviana ? primero.precio_nutriente : null;
  return (
    <div className="contents">
      {/* La cifra del primero, en grande, sigue el rosa del buscador. */}
      <div className={`fit-escena fit-alim fit-cifra order-2${primero ? " fit-con-primero" : ""}`}>
        {primero && (
          <>
            <p className="fit-n fit-precio">{precio !== null ? formatearPesos(precio) : formatearValor(primero.por_100)}</p>
            <p className="px-5 mt-2 font-bold">{precio !== null ? textos.cada : textos.trae}</p>
          </>
        )}
        <p className="fit-frase" data-testid="frase-del-ranking">
          {primero ? (
            <>
              {textos.titular} {donde}: {nombreConTamano(primero)} en {primero.cadena},{" "}
              <span>
                {liviana || primero.precio_nutriente === null
                  ? `${formatearValor(primero.por_100)} ${textos.trae}`
                  : precioDelNutriente(primero.precio_nutriente, nutriente as Exclude<Nutriente, "proteina_liviana">)}
              </span>
            </>
          ) : (
            <>
              {textos.titular} {donde}
            </>
          )}
        </p>
        {primero && (
          <div className="fit-premio">
            <Plato key={primero.id_producto} id={primero.id_producto} />
          </div>
        )}
      </div>

      <div className="order-4 px-5 sm:px-1">
      <label className="block mb-4">
        <span className="block text-xs text-tinta-suave mb-1">Categoría</span>
        <select
          value={categoria}
          onChange={(e) => onCategoria(e.target.value)}
          className="w-full sm:w-72 rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta"
        >
          <option value="">Todas</option>
          {categoria && !ranking?.categorias.includes(categoria) && <option value={categoria}>{nombreCategoria(categoria)}</option>}
          {(ranking?.categorias ?? []).map((c) => (
            <option key={c} value={c}>
              {nombreCategoria(c)}
            </option>
          ))}
        </select>
      </label>

      {!estado && <p className="text-sm text-tinta-suave">Cargando…</p>}
      {estado?.error && (
        <p className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2">{estado.error}</p>
      )}
      {ranking && ranking.filas.length === 0 && (
        <p className="text-sm text-tinta-media">{ranking.motivo ?? "No hay productos con tabla para mostrar."}</p>
      )}

      {ranking && ranking.filas.length > 0 && (
        <ol>
          {ranking.filas.map((f) => {
            const tamano = formatearTamano(f.cantidad_normalizada, f.unidad_normalizada);
            return (
              <li key={f.id_producto} className="py-3 border-b border-linea">
                <div className="flex items-center justify-between gap-3">
                  <Plato id={f.id_producto} />
                  <Link to={`/mismo-producto?p=${encodeURIComponent(f.id_producto)}`} className="min-w-0 flex-1 py-0.5">
                    <span className="block text-sm font-semibold text-tinta break-words">
                      {nombreLegible(f.nombre ?? f.descripcion, f.marca)}
                    </span>
                    <span className="block text-xs text-tinta-suave numero">
                      {tamano ? `${tamano} · ` : ""}
                      {formatearPesos(f.precio)} en {f.cadena}
                    </span>
                    <span className="block text-xs text-tinta-media">
                      {liviana
                        ? `${formatearValor(f.por_100)} ${textos.trae}`
                        : `${formatearValor(f.por_100)} ${textos.trae} ${cada100(f.unidad_normalizada)}`}
                    </span>
                  </Link>
                  <span className="shrink-0 text-right">
                    {f.precio_nutriente !== null && (
                      <>
                        <span className="block fit-n text-2xl text-tinta">{formatearPesos(f.precio_nutriente)}</span>
                        <span className="block text-xs text-tinta-suave mb-1.5">{textos.cada}</span>
                      </>
                    )}
                    {enLista(f.id_producto) ? (
                      <span className="inline-block text-xs text-marca py-1">✓ En la lista</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          agregar({ id_producto: f.id_producto, nombre: nombreConTamano(f), cantidad: 1, categoria: f.categoria ?? undefined })
                        }
                        className="min-h-9 rounded-full border border-marca-borde text-marca text-xs font-bold px-3 py-1.5 hover:bg-marca-tenue transition-colors"
                      >
                        Sumar
                      </button>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {ranking && (
        <div className="mt-3 space-y-1">
          <p className="text-xs text-tinta-suave leading-relaxed">
            Se compararon {formatearNumero(ranking.comparados)} productos con tabla
            {ranking.umbrales.minimo_por_100 > 0 && ` y al menos ${ranking.umbrales.minimo_por_100} g de ${liviana ? "proteína" : textos.trae.replace(/^g de /, "")} cada 100 g o 100 ml`}
            {ranking.umbrales.minimo_de_calorias != null &&
              `, donde la proteína aporta al menos el ${Math.round(ranking.umbrales.minimo_de_calorias * 100)}% de las calorías`}
            . Cada precio es el de la cadena en todo el país, no el de una sucursal.
          </p>
          <FuenteNutricion fecha={ranking.fecha} />
          <p className="text-xs">
            <Link to="/como-se-calcula" className="inline-block py-1.5 text-marca underline underline-offset-2">
              Cómo se calcula
            </Link>
          </p>
        </div>
      )}
      </div>
    </div>
  );
}
