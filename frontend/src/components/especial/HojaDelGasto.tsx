import { useState } from "react";
import { Mic } from "lucide-react";
import { constructorDeVoz } from "../../contexto/useDictado";
import { nuevoIdEspecial, type Especial, type GastoEspecial } from "../../utils/especial";
import { formatearPesos } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { interpretarGasto, QUE_FUE } from "../../utils/gastoDictado";
import { listarConY } from "../../utils/texto";
import Dictado from "../compra/Dictado";
import CampoMonto from "../gastos/CampoMonto";
import { leerMonto, montoParaEscribir } from "../gastos/monto";
import Hoja from "../Hoja";
import Icono from "../Icono";
import { BOTON_CLARO, BOTON_MARCA } from "./comunes";

/*
  Anotar o editar un gasto (openspec cuentas-compartidas-con-estilo-nuevo): el
  monto primero, sugerencias de que fue y el resto ya puesto. Dictar completa la
  hoja y no guarda. Lo escrito queda si guardar falla.
*/
export type DatosGastoEspecial = Omit<GastoEspecial, "creado" | "actualizado">;

const CHIP = "min-h-[46px] rounded-[14px] px-4 font-bold";
const chip = (on: boolean) => `${CHIP} ${on ? "chip-elegido" : "bg-papel-hundido text-tinta"}`;

export default function HojaDelGasto({
  especial,
  yo,
  gasto,
  onGuardar,
  onBorrar,
  onCerrar,
}: {
  especial: Especial;
  yo: string;
  gasto?: GastoEspecial;
  /** Devuelven el motivo si no se pudo. */
  onGuardar: (d: DatosGastoEspecial) => Promise<string | null>;
  onBorrar: (id: string) => Promise<string | null>;
  onCerrar: () => void;
}) {
  const gente = especial.participantes;
  // El mismo id si se vuelve a tocar "Anotar" tras un corte: el servidor no lo duplica.
  const [id] = useState(() => gasto?.id ?? nuevoIdEspecial());
  const [montoTexto, setMontoTexto] = useState(gasto ? montoParaEscribir(gasto.monto) : "");
  const [que, setQue] = useState(gasto?.descripcion ?? "");
  const [fecha, setFecha] = useState(gasto?.fecha ?? hoyEnArgentina());
  const [pagoDe, setPagoDe] = useState(gasto?.pago_de ?? yo);
  const [entre, setEntre] = useState<string[]>(gasto?.entre ?? gente.map((p) => p.id));
  const [abierto, setAbierto] = useState(false);
  const [dictando, setDictando] = useState(false);
  const [sinMonto, setSinMonto] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const monto = leerMonto(montoTexto);
  const completo = monto != null && monto > 0 && que.trim() !== "" && entre.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(fecha);
  const sugerida = (QUE_FUE as readonly string[]).includes(que);
  const nombre = (p: { id: string; nombre: string }) => (p.id === yo ? "Vos" : p.nombre);
  const quienPago = pagoDe === yo ? "Pagaste vos" : `Pagó ${gente.find((p) => p.id === pagoDe)?.nombre ?? "?"}`;
  const deQuienes = entre.length === gente.length ? "entre todos" : entre.length === 0 ? "entre nadie" : `entre ${listarConY(gente.filter((p) => entre.includes(p.id)).map((p) => (p.id === yo ? "vos" : p.nombre)))}`;

  const mandar = async (hacer: () => Promise<string | null>) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    const falla = await hacer();
    if (falla) {
      setError(falla);
      setOcupado(false);
    }
  };

  const dicho = (texto: string) => {
    const d = interpretarGasto(texto);
    if (d.monto != null) setMontoTexto(montoParaEscribir(d.monto));
    setSinMonto(d.monto == null);
    if (d.descripcion) setQue(d.descripcion);
  };

  return (
    <>
      {/* Escape cierra primero el dictado, que esta encima. */}
      <Hoja titulo={gasto ? "Cambiar el gasto" : "Anotar un gasto"} onCerrar={() => (dictando ? setDictando(false) : onCerrar())}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!completo) return;
            void mandar(() => onGuardar({ id, descripcion: que.trim(), monto: monto!, fecha, pago_de: pagoDe, entre: gente.filter((p) => entre.includes(p.id)).map((p) => p.id) }));
          }}
        >
          <div className="mb-4 flex items-center gap-2.5 border-b-[3px] border-tinta">
            <span aria-hidden="true" className="cifra pt-2 text-[64px]">
              $
            </span>
            <CampoMonto
              autoFocus={!gasto}
              valor={montoTexto}
              onCambiar={(t) => {
                setMontoTexto(t);
                setSinMonto(false);
              }}
              aria-label="Monto en pesos"
              placeholder="0"
              className={`cifra h-20 w-full min-w-0 flex-1 bg-transparent pt-2 ${montoTexto.length > 7 ? "monto-gasto-largo" : "monto-gasto"}`}
            />
            {constructorDeVoz() && (
              <button type="button" onClick={() => setDictando(true)} aria-label="Decirlo en voz alta" className="mb-2 grid size-14 shrink-0 place-items-center rounded-[18px] bg-papel-hundido text-marca">
                <Icono de={Mic} />
              </button>
            )}
          </div>
          {sinMonto && (
            <p role="status" className="-mt-2 mb-3 text-sm text-aviso">
              No entendimos el monto. Escribilo o probá de nuevo.
            </p>
          )}
          <div role="group" aria-label="Qué fue" className="flex flex-wrap gap-2">
            {QUE_FUE.map((q) => (
              <button key={q} type="button" aria-pressed={que === q} onClick={() => setQue(q)} className={chip(que === q)}>
                {q}
              </button>
            ))}
          </div>
          <input value={sugerida ? "" : que} maxLength={60} onChange={(e) => setQue(e.target.value)} className="mt-2 min-h-[54px] w-full rounded-[14px] bg-papel-hundido px-4" placeholder="O escribí qué fue" aria-label="Qué fue, con tus palabras" />

          <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} className="my-3.5 flex min-h-[62px] w-full items-center justify-between gap-3 border-y border-linea py-2 text-left font-bold leading-tight">
            <span>
              {quienPago}, {deQuienes}
              <small className="numero block text-sm font-medium text-tinta-media">{monto && entre.length ? `${formatearPesos(monto / entre.length)} cada uno` : "En partes iguales"}</small>
            </span>
            <b className="shrink-0 text-marca">{abierto ? "Listo" : "Cambiar"}</b>
          </button>
          {abierto && (
            <div className="pb-4">
              <h3 className="mb-2 font-extrabold">Quién pagó</h3>
              <div role="group" aria-label="Quién pagó" className="flex flex-wrap gap-2">
                {gente.map((p) => (
                  <button key={p.id} type="button" aria-pressed={pagoDe === p.id} onClick={() => setPagoDe(p.id)} className={chip(pagoDe === p.id)}>
                    {nombre(p)}
                  </button>
                ))}
              </div>
              <h3 className="mb-2 mt-3.5 font-extrabold">Entre quiénes</h3>
              <div role="group" aria-label="Entre quiénes" className="flex flex-wrap gap-2">
                {gente.map((p) => {
                  const on = entre.includes(p.id);
                  return (
                    <button key={p.id} type="button" aria-pressed={on} onClick={() => setEntre(on ? entre.filter((x) => x !== p.id) : [...entre, p.id])} className={chip(on)}>
                      {nombre(p)}
                    </button>
                  );
                })}
              </div>
              <label className="mt-3.5 grid gap-1 font-extrabold">
                Fecha
                <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo font-medium" />
              </label>
            </div>
          )}
          {error && (
            <p role="alert" className="mb-3 rounded-2xl bg-alerta-tenue p-3 text-sm">
              {error}
            </p>
          )}
          <button type="submit" disabled={!completo || ocupado} className={BOTON_MARCA}>
            {gasto ? "Guardar" : "Anotar"}
          </button>
          {gasto &&
            (borrando ? (
              <div className="mt-3">
                <p className="pb-2 font-semibold">¿Borrar este gasto? Se borra para todos.</p>
                <button type="button" disabled={ocupado} onClick={() => void mandar(() => onBorrar(gasto.id))} className={`${BOTON_CLARO} text-alerta`}>
                  Sí, borrar
                </button>
                <button type="button" onClick={() => setBorrando(false)} className="min-h-11 w-full font-bold text-tinta-media">
                  No borrar
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setBorrando(true)} className={`${BOTON_CLARO} mt-2`}>
                Borrar para todos
              </button>
            ))}
        </form>
      </Hoja>
      {dictando && <Dictado onDicho={dicho} onCerrar={() => setDictando(false)} ejemplo="nafta, cuarenta y dos mil…" queEscribir="el gasto" />}
    </>
  );
}
