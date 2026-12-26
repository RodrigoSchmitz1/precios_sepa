import { useState } from "react";
import CampoMonto from "./gastos/CampoMonto";
import ConQuePagaste from "./gastos/ConQuePagaste";
import { leerMonto, montoParaEscribir } from "./gastos/monto";
import Hoja from "./Hoja";
import { useCuenta } from "../contexto/cuenta";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { pagoDelGasto } from "../utils/ahorroDelMes";
import { hoyEnArgentina, leerGastos } from "../utils/gastos";
import { useTarjetas } from "../utils/tarjetas";
import { corregirGasto } from "../utils/terminarCompra";

/* "Corregir" un total estimado: el monto, la fecha y con que se pago (openspec terminar-la-compra). */
export default function CorregirGasto({ id, onCerrar }: { id: string; onCerrar: () => void }) {
  const [gasto] = useState(() => leerGastos().find((g) => g.id === id) ?? null);
  const [total, setTotal] = useState(() => (gasto ? montoParaEscribir(gasto.total) : ""));
  const [fecha, setFecha] = useState(() => gasto?.fecha ?? hoyEnArgentina());
  const [entidad, setEntidad] = useState("");
  const [error, setError] = useState<string | null>(null);
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  const { activo, cuenta } = useCuenta();
  if (!gasto) return null;

  function guardar() {
    const monto = leerMonto(total);
    if (!gasto || monto == null || monto <= 0) {
      setError("Poné cuánto pagaste.");
      return;
    }
    const nuevo = { ...gasto, total: monto, fecha };
    const pago =
      entidad && estadoPromos && estadoPromos !== "error"
        ? pagoDelGasto(nuevo, entidad, estadoPromos.promos, tarjetas, leerGastos(), activo === true && cuenta?.hogar ? cuenta.uid : null)
        : undefined;
    if (!corregirGasto(id, { total: monto, fecha, pago })) {
      setError("No se pudo guardar: el navegador no deja guardar.");
      return;
    }
    onCerrar();
  }

  return (
    <Hoja titulo="Corregir" onCerrar={onCerrar}>
      <div className="grid gap-3">
        <label className="grid gap-1 text-sm text-tinta-media">
          ¿Cuánto pagaste?
          <CampoMonto valor={total} onCambiar={setTotal} className="campo numero" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha
          <input type="date" value={fecha} max={hoyEnArgentina()} onChange={(e) => setFecha(e.target.value || hoyEnArgentina())} className="campo" />
        </label>
        <ConQuePagaste valor={entidad} onCambiar={setEntidad} />
        {error && (
          <p role="alert" className="text-sm text-alerta">
            {error}
          </p>
        )}
        <button type="button" onClick={guardar} className="min-h-14 w-full rounded-2xl fondo-marca text-base font-extrabold text-white">
          Guardar
        </button>
      </div>
    </Hoja>
  );
}
