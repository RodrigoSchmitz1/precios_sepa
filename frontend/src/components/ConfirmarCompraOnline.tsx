import { useEffect, useState } from "react";
import CampoMonto from "./gastos/CampoMonto";
import { leerMonto, montoParaEscribir } from "./gastos/monto";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import type { Gasto } from "../types";
import { pagoDelGasto } from "../utils/ahorroDelMes";
import { descartarPendiente, gastoDeCompraOnline, leerPendiente, type CompraOnline } from "../utils/compraOnline";
import { formatearPesos } from "../utils/formato";
import { useCuenta } from "../contexto/cuenta";
import { hoyEnArgentina, leerGastos } from "../utils/gastos";
import { sumarGastoDesdeAfuera } from "../utils/sumarGasto";
import { useTarjetas } from "../utils/tarjetas";
import ConQuePagaste from "./gastos/ConQuePagaste";

/*
  "¿Hiciste la compra en {super}?" (openspec confirmar-compra-online). Despues de
  llevar la compra con "Lleva tu compra", al volver a Mi compra o a Mis gastos.
  Con "Si" la compra se guarda como gasto con sus productos (origen "online"),
  con el total y la fecha editables y con que se pago. Se relee al volver a la
  pestaña: el link del super abre en otra.
*/
type Props = {
  /** Mis gastos guarda con su propio estado; en Mi compra se guarda directo en el telefono. */
  onGuardar?: (gasto: Gasto, entidad?: string) => void;
};


export default function ConfirmarCompraOnline({ onGuardar }: Props) {
  const [compra, setCompra] = useState<CompraOnline | null>(() => leerPendiente());
  const [paso, setPaso] = useState<"pregunta" | "datos" | "guardada">("pregunta");
  const [total, setTotal] = useState("");
  const [fecha, setFecha] = useState(hoyEnArgentina());
  const [entidad, setEntidad] = useState("");
  const [error, setError] = useState<string | null>(null);
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  const { activo, cuenta } = useCuenta();

  useEffect(() => {
    const releer = () => {
      if (document.visibilityState !== "visible") return;
      setCompra((actual) => actual ?? leerPendiente());
    };
    document.addEventListener("visibilitychange", releer);
    window.addEventListener("focus", releer);
    return () => {
      document.removeEventListener("visibilitychange", releer);
      window.removeEventListener("focus", releer);
    };
  }, []);

  if (paso === "guardada") {
    return (
      <p role="status" className="mb-5 rounded-2xl bg-ahorro-tenue px-4 py-3 text-sm text-tinta">
        ✅ Guardamos tu compra online en Mis gastos.
      </p>
    );
  }
  if (!compra) return null;

  const n = compra.items.length;

  function descartar() {
    descartarPendiente();
    setCompra(null);
  }

  function guardar() {
    if (!compra) return;
    const leido = leerMonto(total);
    const monto = leido != null && leido > 0 ? leido : compra.total;
    if (!monto) {
      setError("Poné cuánto pagaste.");
      return;
    }
    const sinPago = gastoDeCompraOnline(compra, { total: monto, fecha });
    if (onGuardar) {
      onGuardar(sinPago, entidad || undefined);
    } else {
      const pago =
        entidad && estadoPromos && estadoPromos !== "error"
          ? pagoDelGasto(sinPago, entidad, estadoPromos.promos, tarjetas, leerGastos(), activo === true && cuenta?.hogar ? cuenta.uid : null)
          : undefined;
      // Con cuenta, queda pendiente de subir; en un hogar, lo pago quien lo carga.
      const r = sumarGastoDesdeAfuera(pago ? { ...sinPago, pago } : sinPago, activo === true ? cuenta : null);
      if (!r.ok) {
        setError("No se pudo guardar: Mis gastos está lleno o el navegador no deja guardar.");
        return;
      }
    }
    descartarPendiente();
    setCompra(null);
    setPaso("guardada");
  }

  return (
    <section aria-labelledby="titulo-compra-online" className="mb-5 rounded-2xl border border-marca/30 bg-marca-tenue p-4">
      <h2 id="titulo-compra-online" className="text-base font-bold text-tinta">
        🛒 ¿Hiciste la compra en {compra.sitio}?
      </h2>
      <p className="text-sm text-tinta-media mt-0.5">
        {n} {n === 1 ? "producto" : "productos"} · <span className="numero">{formatearPesos(compra.total)}</span> estimado.
        Si la hiciste, la guardamos en Mis gastos con sus productos.
      </p>
      {paso === "pregunta" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTotal(montoParaEscribir(compra.total));
              setPaso("datos");
            }}
            className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 fondo-marca text-white"
          >
            Sí, la hice
          </button>
          <button
            type="button"
            onClick={descartar}
            className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 bg-papel text-tinta border border-linea-fuerte hover:border-marca"
          >
            No la hice
          </button>
        </div>
      ) : (
        <div className="mt-3 grid gap-3">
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
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={guardar} className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 fondo-marca text-white">
              Guardar en Mis gastos
            </button>
            <button
              type="button"
              onClick={descartar}
              className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 bg-papel text-tinta border border-linea-fuerte hover:border-marca"
            >
              No la hice
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
