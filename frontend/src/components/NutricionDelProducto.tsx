import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { obtenerNutricionDelProducto } from "../api/client";
import type { NutricionProducto, TablaNutricional } from "../types";
import { fechaCorta, formatearPesos, formatearTamano } from "../utils/formato";
import { cada100, compararValores, entradaAlternativa, filasDeTabla, formatearValor, precioDelNutriente } from "../utils/nutricion";
import { nombreLegible } from "../utils/texto";
import FotoProducto from "./FotoProducto";
import Icono from "./Icono";
import { Plegado } from "./producto/Supers";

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

const A_LA_VISTA: [keyof TablaNutricional, string, string][] = [
  ["kcal", "Calorías", ""],
  ["proteinas", "Proteína", " g"],
  ["azucares", "Azúcar", " g"],
  ["grasas", "Grasas", " g"],
];
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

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
  const tabla = datos.tabla;
  const proteina = datos.por_nutriente?.proteina;
  // A la vista, los cuatro que la tabla traiga; lo que falta no se muestra en cero.
  const cuatro = tabla ? A_LA_VISTA.flatMap(([campo, nombre, unidad]) => (tabla[campo] === undefined ? [] : [{ nombre, valor: tabla[campo], unidad }])) : [];
  const resto = tabla ? filasDeTabla(tabla).filter((f) => !["Calorías", "Proteínas", "Azúcares", "Grasas"].includes(f.nombre)) : [];

  return (
    <section aria-labelledby="titulo-nutricion" className="seccion">
      <h2 id="titulo-nutricion">{tabla ? mayuscula(cada100(datos.unidad_normalizada)) : "Nutrición"}</h2>
      {!tabla ? (
        <p className="nota">Todavía no tenemos su tabla nutricional.</p>
      ) : (
        <>
          <dl className="cuatro">
            {cuatro.map((c) => (
              <div key={c.nombre}>
                <dt>{c.nombre}</dt>
                <dd className="cifra">
                  {formatearValor(c.valor)}
                  {c.unidad}
                </dd>
              </div>
            ))}
          </dl>
          {(resto.length > 0 || (proteina && datos.cadena)) && (
            <Plegado titulo="Ver la tabla completa">
              <dl>
                {resto.map((f) => (
                  <div key={f.nombre} className="fila">
                    <dt>{f.nombre}</dt>
                    <dd>{f.valor}</dd>
                  </div>
                ))}
              </dl>
              {proteina && datos.cadena && (
                <p className="nota">
                  <b>{precioDelNutriente(proteina, "proteina")}</b> de proteína en {datos.cadena}.
                </p>
              )}
            </Plegado>
          )}
          {datos.precio_por_kilo !== null &&
            datos.alternativas.map((a) => {
              const tamano = formatearTamano(a.cantidad_normalizada, a.unidad_normalizada);
              return (
                <button key={a.tipo} type="button" className="otra" onClick={() => onElegir(a.id_producto)}>
                  <FotoProducto idProducto={a.id_producto} categoria={a.categoria} tam={64} />
                  <span>
                    {entradaAlternativa(a, datos.precio_por_kilo!)}: {nombreLegible(a.nombre ?? a.descripcion, a.marca)}, con{" "}
                    {compararValores(a.tipo, a.valor, a.valor_actual)}
                    <small>
                      {tamano ? `${tamano} · ` : ""}
                      {formatearPesos(a.precio)} en {a.cadena}
                    </small>
                  </span>
                  <Icono de={ChevronRight} />
                </button>
              );
            })}
        </>
      )}
      <FuenteNutricion fecha={datos.fecha} />
    </section>
  );
}

export default NutricionDelProducto;
