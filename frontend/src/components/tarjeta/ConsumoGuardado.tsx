import { useState } from "react";
import { fechaEnPalabras } from "../../utils/formato";
import { leerRubros } from "../../utils/rubrosNoSuper";
import { nombreDelMes, ultimaCuota, type ConsumoTarjeta, type TarjetaCredito } from "../../utils/tarjetaCredito";
import AnotarConsumo, { type DatosConsumo } from "./AnotarConsumo";
import { importe } from "./formato";
import { colorDeCompra } from "./colorDeCompra";

/*
  Un consumo anotado: se abre para editarlo, borrarlo o sumarlo a Mis gastos
  (openspec tarjeta-de-credito). Sumarlo pide super o rubro; mientras el gasto
  exista, el consumo dice "En Mis gastos" y no se ofrece otra vez.
*/
const SUPER = "super";

export default function ConsumoGuardado({
  consumo,
  tarjetas,
  consumos,
  enMisGastos,
  anioActual,
  onEditar,
  onBorrar,
  onSumar,
  cuota,
}: {
  consumo: ConsumoTarjeta;
  tarjetas: TarjetaCredito[];
  consumos: ConsumoTarjeta[];
  enMisGastos: boolean;
  anioActual: number;
  onEditar: (d: DatosConsumo) => void;
  onBorrar: () => void;
  /** rubro: null para el super. Devuelve un error para mostrar, o null si entro. */
  onSumar: (rubro: string | null) => string | null;
  /** En la lista de un mes: que cuota se paga ahi. Sin esto, la compra entera. */
  cuota?: { numero: number; monto: number };
}) {
  const [editando, setEditando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [sumando, setSumando] = useState(false);
  const [rubro, setRubro] = useState(SUPER);
  const [error, setError] = useState<string | null>(null);
  const tarjeta = tarjetas.find((t) => t.id === consumo.tarjeta);
  const ultima = ultimaCuota(consumo);

  return (
    <li className="border-t border-linea first:border-0">
      <details>
        <summary className="cursor-pointer list-none py-3 min-h-14 flex items-center justify-between gap-3">
          <span aria-hidden="true" className="w-2.5 shrink-0 self-stretch rounded" style={{ background: colorDeCompra(consumo.id) }} />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-tinta truncate">{consumo.comercio}</span>
            <span className="block text-[13px] font-semibold text-tinta-media">
              {cuota
                ? consumo.cuotas > 1
                  ? `cuota ${cuota.numero} de ${consumo.cuotas}`
                  : "1 pago"
                : `${fechaEnPalabras(consumo.fecha)}${consumo.cuotas > 1 ? ` · ${consumo.cuotas} cuotas` : ""}`}
              {tarjetas.length > 1 && tarjeta && ` · ${tarjeta.nombre}`}
              {enMisGastos && <span className="ml-1 font-semibold text-ahorro">· En Mis gastos</span>}
            </span>
            {cuota && consumo.cuotas > 1 && (
              <span role="img" aria-label={`Cuota ${cuota.numero} de ${consumo.cuotas}`} className="mt-1.5 flex gap-[2px]">
                {Array.from({ length: consumo.cuotas }, (_, i) => (
                  <i key={i} className={`h-1.5 flex-1 rounded-sm ${i < cuota.numero - 1 ? "bg-tinta-media" : i === cuota.numero - 1 ? "bg-marca" : "bg-linea-fuerte"}`} />
                ))}
              </span>
            )}
          </span>
          <span className="cifra shrink-0 text-[27px] text-tinta">{cuota ? importe(cuota.monto, consumo.moneda) : importe(consumo.total, consumo.moneda)}</span>
        </summary>
        <div className="pb-4 text-sm text-tinta">
          <p className="text-tinta-media">
            {cuota && `Total ${importe(consumo.total, consumo.moneda)}, comprado el ${fechaEnPalabras(consumo.fecha)}. `}
            {consumo.cuotas > 1
              ? `Cuotas de ${nombreDelMes(consumo.primera_cuota, anioActual)} a ${nombreDelMes(ultima, anioActual)}.`
              : `Se paga en ${nombreDelMes(consumo.primera_cuota, anioActual)}.`}
          </p>
          {editando ? (
            <AnotarConsumo
              tarjetas={tarjetas}
              consumos={consumos}
              tarjetaInicial={consumo.tarjeta}
              consumo={consumo}
              onGuardar={(d) => {
                onEditar(d);
                setEditando(false);
              }}
              onCancelar={() => setEditando(false)}
            />
          ) : (
            <>
              {consumo.moneda === "ARS" && !enMisGastos && (
                <div className="mt-3">
                  {sumando ? (
                    <div className="grid gap-2 rounded-2xl bg-papel-hundido p-3">
                      <label className="grid gap-1 text-sm text-tinta-media">
                        ¿En qué lo anotamos?
                        <select value={rubro} onChange={(e) => setRubro(e.target.value)} className="campo">
                          <option value={SUPER}>Súper</option>
                          {leerRubros().map((r) => (
                            <option key={r.clave} value={r.clave}>
                              {r.nombre}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className="text-xs text-tinta-media">
                        Se anota un gasto de <span className="numero">{importe(consumo.total)}</span> del {fechaEnPalabras(consumo.fecha)}, por el total.
                      </p>
                      {error && (
                        <p role="alert" className="text-sm text-alerta">
                          {error}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const e = onSumar(rubro === SUPER ? null : rubro);
                            setError(e);
                            if (!e) setSumando(false);
                          }}
                          className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4"
                        >
                          Sumar
                        </button>
                        <button type="button" onClick={() => setSumando(false)} className="text-tinta-media font-semibold min-h-11 px-3">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setSumando(true)} className="font-bold text-marca min-h-11 px-1">
                      Sumar a Mis gastos
                    </button>
                  )}
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditando(true);
                    setConfirmar(false);
                  }}
                  className="text-sm font-semibold text-marca min-h-11 px-1"
                >
                  Editar
                </button>
                {confirmar ? (
                  <>
                    <span>¿Borrar este consumo?</span>
                    <button type="button" onClick={onBorrar} className="text-alerta font-bold min-h-11 px-3">
                      Sí, borrar
                    </button>
                    <button type="button" onClick={() => setConfirmar(false)} className="text-tinta-media font-semibold min-h-11 px-3">
                      No
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirmar(true)} className="text-tinta-media text-sm font-semibold min-h-11 px-1">
                    Borrar
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </details>
    </li>
  );
}
