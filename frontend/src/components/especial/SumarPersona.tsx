import { useState } from "react";
import type { Especial } from "../../utils/especial";
import { gastosEntreTodos } from "../../utils/especialEnPantalla";
import { formatearPesos } from "../../utils/formato";
import Hoja from "../Hoja";
import { BOTON_CLARO, BOTON_MARCA } from "./comunes";

/*
  La hoja para sumar a una persona: su nombre y, si hay gastos entre todos, si entra en esos
  o solo en los que vengan (openspec cuentas-compartidas-con-estilo-nuevo,
  decision 4). Ninguna de las dos viene elegida.
*/
export default function SumarPersona({
  especial,
  propio,
  onSumar,
  onCerrar,
}: {
  especial: Especial;
  /** Si es la persona del telefono; si no, es "Sumar a alguien". */
  propio: boolean;
  /** Devuelve el motivo si no se pudo. */
  onSumar: (nombre: string, aLosAnteriores?: boolean) => Promise<string | null>;
  onCerrar: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [preguntar, setPreguntar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const limpio = nombre.trim().replace(/\s+/g, " ");
  const repetido = especial.participantes.some((p) => p.nombre.toLocaleLowerCase("es") === limpio.toLocaleLowerCase("es"));
  const { cuantos, leTocaria } = gastosEntreTodos(especial);

  const sumar = async (aLosAnteriores?: boolean) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    const falla = await onSumar(limpio, aLosAnteriores);
    if (falla) setError(falla);
    setOcupado(false);
  };

  // El titulo acompana a lo que se esta preguntando.
  const titulo = preguntar ? (propio ? "¿Entrás en los anteriores?" : `¿${limpio} entra en los anteriores?`) : propio ? "¿Cómo te llamás?" : "Sumar a alguien";

  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!limpio || repetido || preguntar) return;
          if (cuantos > 0) setPreguntar(true);
          else void sumar();
        }}
      >
        {preguntar ? (
          <div className="grid gap-2">
            <p className="pb-2 font-semibold">
              {cuantos === 1 ? "Hay 1 gasto repartido entre todos." : `Hay ${cuantos} gastos repartidos entre todos.`} Si {propio ? "entrás, te tocan" : `${limpio} entra, le tocan`}{" "}
              <b className="numero">{formatearPesos(leTocaria)}</b>.
            </p>
            <button type="button" disabled={ocupado} onClick={() => void sumar(true)} className={BOTON_CLARO}>
              Entrar en los gastos que ya hay
            </button>
            <button type="button" disabled={ocupado} onClick={() => void sumar(false)} className={BOTON_CLARO}>
              Solo en los que vengan
            </button>
          </div>
        ) : (
          <>
            <input
              autoFocus
              value={nombre}
              maxLength={30}
              onChange={(e) => setNombre(e.target.value)}
              className="campo w-full"
              aria-label={propio ? "Tu nombre" : "Su nombre"}
              placeholder={propio ? "Tu nombre" : "Su nombre"}
              autoComplete={propio ? "given-name" : "off"}
            />
            {repetido && (
              <p role="alert" className="pt-2 text-sm text-alerta">
                Ya hay alguien con ese nombre. Sumale el apellido o un apodo.
              </p>
            )}
            <button type="submit" disabled={!limpio || repetido || ocupado} className={`${BOTON_MARCA} mt-3.5`}>
              {propio ? "Sumarme" : "Sumar"}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="pt-2 text-sm text-alerta">
            {error}
          </p>
        )}
      </form>
    </Hoja>
  );
}
