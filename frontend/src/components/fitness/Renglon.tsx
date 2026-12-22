import { useState } from "react";
import {
  costoDeAnotacion,
  detalleDePagados,
  formatearCosto,
  formatearKcal,
  fuenteDe,
  gramosComprados,
  leerGramos,
  leerPrecioKg,
  MOTIVO_GRAMOS,
  MOTIVO_PRECIO,
  textoDelCosto,
  valoresPorGramos,
} from "../../utils/comidas";
import { fechaLocal, type Anotacion } from "../../utils/comidasGuardadas";
import { formatearNumero, formatearPesos } from "../../utils/formato";
import { formatearValor } from "../../utils/nutricion";

/* Un alimento anotado: gramos, precio, fuente, copiar a hoy y borrar. */

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";

type RenglonProps = { anotacion: Anotacion; onGramos: (gramos: number) => void; onPrecio: (precio: number) => void; onBorrar: () => void; onCopiar?: () => void };

export default function Renglon({ anotacion: a, onGramos, onPrecio, onBorrar, onCopiar }: RenglonProps) {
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
