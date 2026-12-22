import { useState } from "react";
import type { Gasto } from "../../types";
import { formatearPesos, mesEnPalabras } from "../../utils/formato";
import { pagoNuevo } from "../../utils/reparto";
import { leerMonto, montoParaEscribir } from "../gastos/monto";
import CampoMonto from "../gastos/CampoMonto";
import { fraseDeLoQuePuso, frasesDelSaldo, saldoDelHogar, saldoDelMes, type Miembro, type PagoEntreMiembros, type PagoSugerido } from "../../utils/saldoHogar";

/*
  El saldo del hogar (openspec gastos-compartidos): el acumulado, que arrastra
  lo de los meses anteriores y se salda con "Saldamos", y el del mes elegido,
  con lo que puso cada uno y lo que le tocaba. Saldar no cambia el del mes.
*/
const TONOS_DE_MIEMBRO = ["violeta", "rosa", "turquesa", "amarillo", "celeste", "coral"] as const;

export default function TarjetaSaldo({
  gastos,
  pagos,
  miembros,
  mes,
  onSaldar,
}: {
  gastos: Gasto[];
  pagos: PagoEntreMiembros[];
  miembros: Miembro[];
  /** "AAAA-MM". */
  mes: string;
  onSaldar: (pago: PagoEntreMiembros) => void;
}) {
  const acumulado = saldoDelHogar(gastos, pagos, miembros);
  const delMes = saldoDelMes(gastos, miembros, mes);
  const frasesAcumulado = frasesDelSaldo(acumulado);
  const loQuePuso = fraseDeLoQuePuso(delMes);
  const nombre = (uid: string) => miembros.find((m) => m.uid === uid)?.nombre ?? "Ex miembro";

  // Quien puso algo en el mes, mas los miembros activos: la barra muestra la parte de cada uno.
  const enLaBarra = delMes.miembros.filter((m) => m.puso > 0);

  return (
    <section aria-label="Saldo del hogar" className="mt-6 mb-4">
      {acumulado.aMano ? (
        <h2 className="text-[21px] font-extrabold tracking-[-0.025em] text-tinta">Están a mano</h2>
      ) : (
        <ul className="grid gap-3">
          {acumulado.pagos.map((p, i) => (
            <li key={`${p.de}-${p.a}`}>
              <h2 className="text-[21px] font-extrabold leading-tight tracking-[-0.025em] text-tinta numero">{frasesAcumulado[i]}</h2>
              <Saldamos sugerido={p} nombre={nombre} onSaldar={onSaldar} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-xs text-tinta-media">Suma todos los meses y los pagos entre ustedes.</p>

      <h3 className="mt-4 text-sm font-bold text-tinta">En {mesEnPalabras(`${mes}-01`)}</h3>
      {loQuePuso ? (
        <>
          {miembros.length > 1 && enLaBarra.length > 0 && (
            <div aria-hidden="true" data-barra className="mt-2 flex flex-wrap gap-0.5 overflow-hidden rounded-xl">
              {enLaBarra.map((m, i) => (
                <div
                  key={m.uid}
                  className={`tono-${TONOS_DE_MIEMBRO[i % TONOS_DE_MIEMBRO.length]} flex min-h-[54px] items-center justify-between gap-2 bg-[var(--c)] px-3 text-sm font-bold text-[color:var(--sobre)]`}
                  style={{ flex: `${m.puso} 1 9rem` }}
                >
                  <span className="min-w-0 truncate">{m.nombre}</span>
                  <span className="cifra text-[25px]">{formatearPesos(m.puso)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-sm text-tinta-media numero">{loQuePuso}</p>
          <p className="mt-1 text-sm font-semibold text-tinta numero">{frasesDelSaldo(delMes).join(" · ")}</p>
        </>
      ) : (
        <p className="mt-1 text-sm text-tinta-media">Todavía no hay gastos del hogar este mes.</p>
      )}
    </section>
  );
}

function Saldamos({ sugerido, nombre, onSaldar }: { sugerido: PagoSugerido; nombre: (uid: string) => string; onSaldar: (p: PagoEntreMiembros) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState(montoParaEscribir(sugerido.monto));
  const monto = leerMonto(texto);
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => {
          setTexto(montoParaEscribir(sugerido.monto));
          setAbierto(true);
        }}
        className="mt-2 min-h-[54px] w-full rounded-[14px] bg-papel-hundido px-4 text-[17px] font-extrabold text-tinta"
      >
        Saldamos
      </button>
    );
  }
  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (monto == null || monto <= 0) return;
        onSaldar(pagoNuevo(sugerido.de, sugerido.a, monto));
        setAbierto(false);
      }}
    >
      <label className="grid gap-1 text-sm text-tinta-media">
        {nombre(sugerido.de)} le pagó a {nombre(sugerido.a)}
        <CampoMonto valor={texto} onCambiar={setTexto} className="campo numero w-40" aria-label="Monto del pago" />
      </label>
      <button type="submit" disabled={monto == null || monto <= 0} className="bg-ahorro text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50">
        Confirmar {monto != null && monto > 0 ? formatearPesos(monto) : ""}
      </button>
      <button type="button" onClick={() => setAbierto(false)} className="text-tinta-media font-semibold min-h-11 px-3">
        Cancelar
      </button>
    </form>
  );
}
