import { useEffect, useState } from "react";
import { obtenerNutricionDelProducto } from "../api/client";
import type { NutricionProducto } from "../types";
import { fechaCorta, formatearPesos, formatearTamano } from "../utils/formato";
import { cada100, compararValores, entradaAlternativa, filasDeTabla, precioDelNutriente } from "../utils/nutricion";
import { nombreLegible } from "../utils/texto";

/* La tabla nutricional en el detalle de un producto, con su alternativa
   (openspec nutricion-por-peso). Se pide aparte del detalle: si falla, no se
   muestra nada y el resto de la pagina sigue igual. */

export function FuenteNutricion({ fecha }: { fecha: string | null }) {
  return (
    <p className="text-xs text-tinta-suave leading-relaxed">
      Datos nutricionales: Open Food Facts (ODbL){fecha ? `, al ${fechaCorta(fecha)}` : ""}. Pueden tener errores.
    </p>
  );
}

type Props = {
  idProducto: string;
  /** Las cadenas de la zona, con los nombres crudos. */
  cadenas?: string[];
  onElegir: (id: string) => void;
};

function NutricionDelProducto({ idProducto, cadenas, onElegir }: Props) {
  const clave = `${idProducto}|${(cadenas ?? []).join("|")}`;
  const [estado, setEstado] = useState<{ clave: string; datos: NutricionProducto } | null>(null);

  useEffect(() => {
    let cancelado = false;
    Promise.resolve()
      .then(() => obtenerNutricionDelProducto(idProducto, cadenas))
      .then((datos) => {
        if (!cancelado) setEstado({ clave, datos });
      })
      .catch(() => {
        /* sin el bloque: el detalle se ve igual */
      });
    return () => {
      cancelado = true;
    };
    // cadenas entra en la clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const datos = estado?.clave === clave ? estado.datos : null;
  if (!datos) return null;
  const proteina = datos.por_nutriente?.proteina;

  return (
    <section aria-labelledby="titulo-nutricion" className="mt-8">
      <h2 id="titulo-nutricion" className="font-display text-2xl text-tinta mb-2">Nutrición</h2>
      {!datos.tabla ? (
        <p className="text-sm text-tinta-media mb-2">Todavía no tenemos su tabla nutricional.</p>
      ) : (
        <>
          {proteina && datos.cadena && (
            <p className="text-base text-tinta mb-3">
              <span className="numero font-bold">{precioDelNutriente(proteina, "proteina")}</span> de proteína en{" "}
              {datos.cadena}.
            </p>
          )}
          <p className="text-sm font-bold text-tinta mb-2">Valores {cada100(datos.unidad_normalizada)}</p>
          <dl className="tarjeta divide-y divide-linea mb-3">
            {filasDeTabla(datos.tabla).map((f) => (
              <div key={f.nombre} className="flex justify-between gap-3 px-4 py-2 text-sm">
                <dt className="text-tinta-media">{f.nombre}</dt>
                <dd className="numero text-tinta">{f.valor}</dd>
              </div>
            ))}
          </dl>
          {datos.precio_por_kilo !== null && datos.alternativas.length > 0 && (
            <ul className="space-y-2 mb-3">
              {datos.alternativas.map((a) => {
                const tamano = formatearTamano(a.cantidad_normalizada, a.unidad_normalizada);
                return (
                  <li key={a.tipo}>
                    <button
                      type="button"
                      onClick={() => onElegir(a.id_producto)}
                      className="w-full text-left rounded-2xl border border-marca-borde bg-marca-tenue/40 px-4 py-3 hover:bg-marca-tenue transition-colors"
                    >
                      <span className="block text-sm text-tinta break-words">
                        {entradaAlternativa(a, datos.precio_por_kilo!)}:{" "}
                        <span className="font-semibold">{nombreLegible(a.nombre ?? a.descripcion, a.marca)}</span>, con{" "}
                        {compararValores(a.tipo, a.valor, a.valor_actual)}
                      </span>
                      <span className="block text-xs text-tinta-suave numero">
                        {tamano ? `${tamano} · ` : ""}
                        {formatearPesos(a.precio)} en {a.cadena} →
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      <FuenteNutricion fecha={datos.fecha} />
    </section>
  );
}

export default NutricionDelProducto;
