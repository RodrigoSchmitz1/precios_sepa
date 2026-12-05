import { useId, useState } from "react";
import { hoyEnArgentina } from "../../utils/gastos";
import {
  buscarRepetido,
  LARGO_COMERCIO,
  MAXIMO_CUOTAS,
  nombreDelMes,
  primeraCuotaSegunCierre,
  sumarMeses,
  type ConsumoTarjeta,
  type Moneda,
  type TarjetaCredito,
} from "../../utils/tarjetaCredito";
import { fechaEnPalabras } from "../../utils/formato";
import CampoMonto from "../gastos/CampoMonto";
import { leerMonto, montoParaEscribir } from "../gastos/monto";
import { importe } from "./formato";

/*
  Anotar (o editar) un consumo con tarjeta (openspec tarjeta-de-credito): una
  compra en cuotas se anota una sola vez. El mes de la primera cuota sale del
  cierre de la tarjeta y se puede corregir, porque el cierre real se mueve unos
  dias de mes a mes. Si ya hay uno con la misma tarjeta, fecha y monto, se avisa
  y se deja guardar igual: dos compras iguales el mismo dia pueden pasar.
*/

export type DatosConsumo = Pick<ConsumoTarjeta, "tarjeta" | "fecha" | "comercio" | "moneda" | "total" | "cuotas" | "primera_cuota">;

const CUOTAS = Array.from({ length: MAXIMO_CUOTAS }, (_, i) => i + 1);

export default function AnotarConsumo({
  tarjetas,
  consumos,
  tarjetaInicial,
  consumo,
  onGuardar,
  onCancelar,
}: {
  tarjetas: TarjetaCredito[];
  consumos: ConsumoTarjeta[];
  tarjetaInicial: string;
  /** El consumo a editar; sin el, se anota uno nuevo. */
  consumo?: ConsumoTarjeta;
  onGuardar: (d: DatosConsumo) => void;
  onCancelar: () => void;
}) {
  const [tarjeta, setTarjeta] = useState(consumo?.tarjeta ?? tarjetaInicial);
  const [fecha, setFecha] = useState(consumo?.fecha ?? hoyEnArgentina());
  const [comercio, setComercio] = useState(consumo?.comercio ?? "");
  const [montoTexto, setMontoTexto] = useState(consumo ? montoParaEscribir(consumo.total) : "");
  const [moneda, setMoneda] = useState<Moneda>(consumo?.moneda ?? "ARS");
  const [cuotas, setCuotas] = useState(consumo?.cuotas ?? 1);
  // null: se calcula con el cierre; un mes: lo corrigio la persona (o venia del consumo editado).
  // Cambiar la fecha o la tarjeta vuelve a calcularlo.
  const [primeraElegida, setPrimeraElegida] = useState<string | null>(consumo?.primera_cuota ?? null);
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [repetido, setRepetido] = useState<ConsumoTarjeta | null>(null);
  const idMonto = useId();

  const monto = leerMonto(montoTexto);
  const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(fecha);
  const cierre = tarjetas.find((t) => t.id === tarjeta)?.cierre ?? 25;
  const calculada = fechaValida ? primeraCuotaSegunCierre(fecha, cierre) : null;
  const primera = primeraElegida ?? calculada;
  const completo = fechaValida && comercio.trim() !== "" && monto != null && monto > 0 && !!primera && tarjetas.some((t) => t.id === tarjeta);
  const anioHoy = Number(hoyEnArgentina().slice(0, 4));
  // Para corregir: del mes de la compra a tres meses despues.
  const opcionesMes = fechaValida ? [0, 1, 2, 3].map((n) => sumarMeses(fecha.slice(0, 7), n)) : [];
  if (primera && !opcionesMes.includes(primera)) opcionesMes.push(primera);

  const datos = (): DatosConsumo => ({ tarjeta, fecha, comercio: comercio.trim(), moneda, total: monto!, cuotas, primera_cuota: primera! });

  return (
    <section className={consumo ? "mt-3" : "tarjeta p-5 sm:p-6 mb-6"}>
      {consumo ? <h3 className="text-base font-bold text-tinta mb-3">Editar el consumo</h3> : <h2 className="text-lg font-bold text-tinta mb-3">Anotar un consumo</h2>}
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!completo) return;
          const igual = buscarRepetido(consumos, { tarjeta, fecha, total: monto!, moneda }, consumo?.id);
          if (igual && !repetido) {
            setRepetido(igual);
            return;
          }
          onGuardar(datos());
        }}
      >
        {tarjetas.length > 1 && (
          <label className="grid gap-1 text-sm text-tinta-media sm:col-span-2">
            Tarjeta
            <select
              value={tarjeta}
              onChange={(e) => {
                setTarjeta(e.target.value);
                setRepetido(null);
                setPrimeraElegida(null);
              }}
              className="campo"
            >
              {tarjetas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="grid gap-1 text-sm text-tinta-media sm:col-span-2">
          ¿Dónde o qué compraste?
          <input value={comercio} maxLength={LARGO_COMERCIO} onChange={(e) => setComercio(e.target.value)} className="campo" placeholder="Heladera, Coto, pasajes…" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha de compra
          <input
            type="date"
            value={fecha}
            max={hoyEnArgentina()}
            onChange={(e) => {
              setFecha(e.target.value);
              setRepetido(null);
              setPrimeraElegida(null);
            }}
            className="campo"
          />
        </label>
        <div className="grid gap-1 text-sm text-tinta-media">
          <label htmlFor={idMonto}>Monto total</label>
          <div className="flex gap-2">
            <CampoMonto
              id={idMonto}
              valor={montoTexto}
              onCambiar={(v) => {
                setMontoTexto(v);
                setRepetido(null);
              }}
              className="campo numero min-w-0 flex-1"
              placeholder={moneda === "USD" ? "US$ 20" : "$ 25.000"}
            />
            <div role="group" aria-label="Moneda" className="flex rounded-2xl border border-linea-fuerte overflow-hidden shrink-0">
              {(
                [
                  ["ARS", "$"],
                  ["USD", "US$"],
                ] as const
              ).map(([valor, etiqueta]) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={moneda === valor}
                  aria-label={valor === "ARS" ? "Pesos" : "Dólares"}
                  onClick={() => {
                    setMoneda(valor);
                    setRepetido(null);
                  }}
                  className={`min-h-11 px-3 text-sm font-bold ${moneda === valor ? "fondo-marca text-white" : "bg-papel text-tinta"}`}
                >
                  {etiqueta}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="grid gap-1 text-sm text-tinta-media">
          Cuotas
          <select value={cuotas} onChange={(e) => setCuotas(Number(e.target.value))} className="campo">
            {CUOTAS.map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "1 pago" : `${n} cuotas`}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-1 text-sm text-tinta-media content-start">
          {corrigiendo ? (
            <label className="grid gap-1">
              {cuotas === 1 ? "Mes en que lo pagás" : "Mes de la primera cuota"}
              <select value={primera ?? ""} onChange={(e) => setPrimeraElegida(e.target.value)} className="campo">
                {opcionesMes.map((m) => (
                  <option key={m} value={m}>
                    {nombreDelMes(m, anioHoy)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            primera && (
              <p className="text-tinta">
                {cuotas === 1 ? "Lo pagás en " : "Primera cuota en "}
                <strong>{nombreDelMes(primera, anioHoy)}</strong>
                {cuotas > 1 && monto != null && monto > 0 && (
                  <>
                    {" "}
                    · {cuotas} de <span className="numero">{importe(monto / cuotas, moneda)}</span>
                  </>
                )}
                .{" "}
                <button type="button" onClick={() => setCorrigiendo(true)} className="font-semibold text-marca underline underline-offset-2 min-h-11">
                  Corregir
                </button>
              </p>
            )
          )}
        </div>
        {repetido && (
          <div role="alert" className="sm:col-span-2 rounded-2xl bg-alerta-tenue p-3 text-sm text-tinta">
            Ya anotaste un consumo igual: {repetido.comercio}, {fechaEnPalabras(repetido.fecha)}, <span className="numero">{importe(repetido.total, repetido.moneda)}</span>.
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => onGuardar(datos())} className="font-bold text-marca min-h-11 px-1">
                Guardar igual
              </button>
              <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-11 px-3">
                Cancelar
              </button>
            </div>
          </div>
        )}
        {!repetido && (
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            <button type="submit" disabled={!completo} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
              Guardar
            </button>
            <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
              Cancelar
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
