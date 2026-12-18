import { useState } from "react";
import { formatearCosto, formatearKcal, fuenteDe, GRAMOS_MAXIMOS, leerGramos, MOTIVO_GRAMOS, textoDelCosto, cuandoFue, valoresPorGramos } from "../../utils/comidas";
import type { Anotacion } from "../../utils/comidasGuardadas";
import { formatearValor } from "../../utils/nutricion";
import { anotacionDelTicket, FRACCIONES, textoDeLoQueQueda, textoDelTamano, type ProductoComprado } from "../../utils/loQueCompraste";

/*
  "Lo que compraste" en Anotar (openspec del-ticket-al-plato): la lista de lo que
  salio de tus tickets y, al tocar uno, cuanto del envase comiste.
*/

const BOTON = "rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11";

const deDonde = (p: ProductoComprado, hoy: string) => `${textoDelTamano(p.tamano, p.unidad)} · ${p.cadena} · ${cuandoFue(p.fecha, hoy)}`;

type ListaProps = {
  productos: ProductoComprado[];
  hoy: string;
  onElegir: (p: ProductoComprado) => void;
  onCargarTabla: (p: ProductoComprado) => void;
  onYaNoTengo: (p: ProductoComprado) => void;
};

export function ListaDeCompras({ productos, hoy, onElegir, onCargarTabla, onYaNoTengo }: ListaProps) {
  if (productos.length === 0) return null;
  return (
    <section aria-label="Lo que compraste">
      <h3 className="text-xs font-bold text-tinta-suave mb-1">Lo que compraste</h3>
      <ul className="rounded-2xl border border-linea divide-y divide-linea overflow-hidden">
        {productos.map((p) => {
          const envase = p.tabla ? valoresPorGramos(p.tabla, p.tamano) : null;
          const queda = textoDeLoQueQueda(p.quedan, p.envases);
          const datos = (
            <>
              <span className="block text-sm text-tinta break-words">{p.nombre}</span>
              <span className="block text-xs text-tinta-suave">{deDonde(p, hoy)}</span>
              {envase && (
                <span className="block text-xs text-tinta-media numero">
                  El envase: {formatearKcal(envase.kcal)} kcal y {formatearValor(envase.proteinas)} g de proteína
                </span>
              )}
              {queda && <span className="block text-xs font-semibold text-marca">{queda}</span>}
            </>
          );
          return (
            <li key={p.clave}>
              {p.tabla ? (
                <button type="button" onClick={() => onElegir(p)} className="w-full text-left px-3 pt-2.5 pb-1 min-h-11 hover:bg-marca-tenue transition-colors">
                  {datos}
                </button>
              ) : (
                <div className="px-3 pt-2.5 pb-1">
                  {datos}
                  <p className="text-xs text-tinta-suave">No tenemos su tabla.</p>
                </div>
              )}
              <div className="flex flex-wrap justify-end gap-x-4 px-3 pb-1">
                {!p.tabla && (
                  <button type="button" onClick={() => onCargarTabla(p)} className="text-xs font-bold text-marca underline underline-offset-2 py-1.5">
                    Cargarla desde el envase
                  </button>
                )}
                <button type="button" onClick={() => onYaNoTengo(p)} aria-label={`Ya no tengo ${p.nombre}`} className="text-xs text-tinta-suave underline underline-offset-2 py-1.5">
                  Ya no tengo
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type PorcionProps = {
  producto: ProductoComprado;
  hoy: string;
  onAnotar: (anotacion: Anotacion) => void;
  onVolver: () => void;
};

/** ¼, ½, ¾, el envase entero o los gramos a mano. */
export function PorcionDelEnvase({ producto: p, hoy, onAnotar, onVolver }: PorcionProps) {
  const [texto, setTexto] = useState("");
  const [fraccion, setFraccion] = useState<number | undefined>();
  const gramos = leerGramos(texto);
  const medida = p.unidad === "ml" ? "Mililitros" : "Gramos";
  const anotacion = gramos ? anotacionDelTicket(p, gramos, fraccion) : null;
  const valores = anotacion ? valoresPorGramos(anotacion.por100, anotacion.gramos) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (anotacion) onAnotar(anotacion);
      }}
      noValidate
      className="space-y-3"
    >
      <p className="text-base font-bold text-tinta break-words">
        {p.nombre}
        <span className="block text-xs font-normal text-tinta-suave">{deDonde(p, hoy)}</span>
      </p>
      <div className="grid grid-cols-4 gap-2" role="group" aria-label="Cuánto del envase">
        {FRACCIONES.map((f) => {
          const suyos = Math.round(p.tamano * f.valor);
          return (
            <button
              key={f.valor}
              type="button"
              aria-pressed={fraccion === f.valor}
              // Un envase enorme: esa parte no entra en una anotacion.
              disabled={suyos < 1 || suyos > GRAMOS_MAXIMOS}
              onClick={() => {
                setFraccion(f.valor);
                setTexto(String(suyos));
              }}
              className={`${BOTON} px-1 disabled:opacity-40 ${fraccion === f.valor ? "bg-marca-tenue border-marca" : ""}`}
            >
              {f.etiqueta}
            </button>
          );
        })}
      </div>
      <label className="block">
        <span className="block text-xs text-tinta-suave mb-1">{medida}</span>
        <input
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setFraccion(undefined);
          }}
          inputMode="numeric"
          name="gramos"
          className="w-full sm:w-40 rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta"
        />
      </label>
      {texto !== "" && !gramos && (
        <p role="alert" className="text-sm text-alerta">
          {MOTIVO_GRAMOS}
        </p>
      )}
      {anotacion && valores && (
        <p role="status" className="text-sm text-tinta">
          <span className="numero">
            {formatearValor(anotacion.gramos)} {p.unidad}:{" "}
          </span>
          <span className="numero font-bold text-base">{formatearKcal(valores.kcal)} kcal</span> y{" "}
          <span className="numero font-bold text-base">{formatearValor(valores.proteinas)} g de proteína</span>
          {anotacion.costo && (
            <span className="block text-xs text-tinta-media numero">
              {formatearCosto((anotacion.costo.precio_kg * anotacion.gramos) / 1000)} · {textoDelCosto(anotacion.costo, hoy)}
            </span>
          )}
        </p>
      )}
      <p className="text-xs text-tinta-suave">{fuenteDe(p.propio ? "propio" : "sepa")}</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!anotacion} className="rounded-xl fondo-marca text-white text-sm font-bold px-5 py-2.5 min-h-11 disabled:opacity-50">
          Anotar
        </button>
        <button type="button" onClick={onVolver} className={BOTON}>
          Volver
        </button>
      </div>
    </form>
  );
}
