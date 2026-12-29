import { useState, type FormEvent } from "react";
import { useHoja } from "../../contexto/useHoja";
import Hoja from "../Hoja";
import CampoMonto from "../gastos/CampoMonto";
import { leerMonto, montoParaEscribir } from "../gastos/monto";
import CifraGrande from "../CifraGrande";
import { formatearPesos } from "../../utils/formato";
import { guardarPresupuesto } from "../../utils/presupuesto";
import type { LoQueTeQueda } from "../../utils/tuMes";

/** Con menos de esto de diferencia a fin de mes, "terminas justo". */
const JUSTO = 1000;

/*
  El presupuesto en una frase (openspec tu-mes-con-calendario), y se cambia ahi
  mismo en una hoja. Los numeros salen de loQueTeQueda, como el anillo de Mis
  gastos.
*/
export default function Presupuesto({ datos, onCambiar }: { datos: LoQueTeQueda; onCambiar: (presupuesto: number | null) => void }) {
  const { hoja, abrir, cerrar } = useHoja();
  const [texto, setTexto] = useState("");
  const [sinGuardar, setSinGuardar] = useState(false);
  const { avance, presupuesto, porDia, ritmo, gastado } = datos;
  const pasado = avance?.estado === "pasado";
  const cifra = formatearPesos(avance ? Math.abs(avance.queda) : gastado);

  const editar = () => {
    setTexto(presupuesto === null ? "" : montoParaEscribir(presupuesto));
    abrir("presupuesto");
  };
  const poner = (monto: number | null) => {
    setSinGuardar(!guardarPresupuesto(monto));
    onCambiar(monto);
    cerrar();
  };
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const monto = leerMonto(texto);
    if (monto) poner(monto);
  };

  const aEstePaso =
    ritmo === null ? "" : Math.abs(ritmo) < JUSTO ? "A este paso terminás justo" : `A este paso te ${ritmo < 0 ? "sobran" : "faltan"} ${formatearPesos(Math.abs(ritmo))}`;

  return (
    <section aria-label="Tu presupuesto" className="px-5 pt-6">
      <p className="font-bold">{!avance ? "Gastaste en el súper" : pasado ? "Gastaste de más en el súper" : "Te quedan para el súper"}</p>
      <div className="mt-1.5 mb-2.5">
        <CifraGrande texto={cifra} maximo={64}>
          {cifra}
        </CifraGrande>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-[15px] font-semibold leading-snug text-tinta-media numero">
          {!avance ? (
            "Poné un presupuesto y mirá cuánto te queda por día"
          ) : pasado ? (
            `Llevás ${formatearPesos(gastado)} de ${formatearPesos(presupuesto!)}`
          ) : (
            <>
              {porDia !== null && <b className="text-tinta">{formatearPesos(porDia)} por día. </b>}
              {aEstePaso}
            </>
          )}
        </p>
        <button type="button" onClick={editar} className="min-h-11 shrink-0 text-[15px] font-extrabold text-marca">
          {avance ? "Cambiar" : "Ponerlo"}
        </button>
      </div>
      {sinGuardar && (
        <p role="status" className="text-sm text-tinta-media">
          Este navegador no deja guardar: vale solo para esta visita.
        </p>
      )}

      {hoja === "presupuesto" && (
        <Hoja titulo="Para el súper, por mes" onCerrar={cerrar}>
          <form onSubmit={guardar} className="grid gap-4">
            <label className="cifra flex items-center border-b-[3px] border-linea pb-1 text-[84px] focus-within:border-marca">
              $<span className="sr-only">Presupuesto del mes</span>
              <CampoMonto
                autoFocus
                valor={texto}
                onCambiar={setTexto}
                placeholder="0"
                className="cifra w-full min-w-0 border-0 bg-transparent pl-3 !text-[84px] text-tinta outline-none placeholder:text-tinta-suave/50"
              />
            </label>
            <button type="submit" disabled={!leerMonto(texto)} className="fondo-marca min-h-[54px] rounded-[14px] text-[17px] font-extrabold text-white disabled:opacity-50">
              Guardar
            </button>
            {presupuesto !== null && (
              <button type="button" onClick={() => poner(null)} className="min-h-11 text-sm font-bold text-alerta">
                Sacar presupuesto
              </button>
            )}
          </form>
        </Hoja>
      )}
    </section>
  );
}
