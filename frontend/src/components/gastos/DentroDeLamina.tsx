import { useState } from "react";
import { formatearPesos } from "../../utils/formato";
import type { Lamina } from "../../utils/laminas";
import { esDelSuper } from "../../utils/gastos";
import { productosDelMes, type MapaRubros, type ProductoDelMes } from "../../utils/resumenGastos";
import { nombreLegible } from "../../utils/texto";
import type { Avance } from "../../utils/presupuesto";
import type { Gasto } from "../../types";
import FotoProducto from "../FotoProducto";
import AtribucionFotos from "../AtribucionFotos";
import type { ReactNode } from "react";

/*
  Lo que se ve al abrir una lamina (openspec gastos-y-tarjetas-con-estilo-nuevo).
  Todo se escribe con el color de texto de la lamina; lo que se despliega
  (un movimiento) vuelve al papel.
*/
const PRIMEROS = 5;
const RAYA = "border-t-[1.5px] border-[color-mix(in_srgb,var(--sobre)_22%,transparent)]";

function Productos({ productos }: { productos: ProductoDelMes[] }) {
  const [todos, setTodos] = useState(false);
  const visibles = todos ? productos : productos.slice(0, PRIMEROS);
  return (
    <>
      <ul>
        {visibles.map((p) => (
          <li key={p.clave} className={`flex min-h-12 items-center justify-between gap-3 py-1.5 font-bold ${RAYA}`}>
            <span className="min-w-0 break-words text-sm">
              {p.comercio ? p.nombre : nombreLegible(p.nombre, null)}
              {!p.comercio && <span className="ml-1 text-xs font-semibold">×{Math.round(p.cantidad * 100) / 100}</span>}
            </span>
            <span className="cifra text-2xl">{formatearPesos(Math.round(p.total))}</span>
          </li>
        ))}
      </ul>
      {!todos && productos.length > PRIMEROS && (
        <button type="button" onClick={() => setTodos(true)} className="min-h-11 text-sm font-bold underline underline-offset-2">
          + {productos.length - PRIMEROS} productos más
        </button>
      )}
    </>
  );
}

function Presupuesto({ avance }: { avance: Avance }) {
  return (
    <div className="pb-3 text-sm font-bold">
      <div aria-hidden="true" className="mb-1.5 h-3 overflow-hidden rounded bg-[color-mix(in_srgb,var(--sobre)_25%,transparent)]">
        <i className="block h-full bg-[var(--sobre)]" style={{ width: `${Math.min(100, avance.fraccion * 100)}%` }} />
      </div>
      {avance.queda >= 0 ? `Te quedan ${formatearPesos(avance.queda)} de tu presupuesto` : `Te pasaste por ${formatearPesos(-avance.queda)} de tu presupuesto`}
    </div>
  );
}

function MasComprado({ gastos, rubros }: { gastos: Gasto[]; rubros: MapaRubros }) {
  const conFoto = productosDelMes(gastos, rubros).filter((p) => !p.clave.startsWith("d:")).slice(0, PRIMEROS);
  if (conFoto.length === 0) return null;
  return (
    <div className={`pt-3 pb-1 ${RAYA}`}>
      <p className="mb-2 font-bold">Lo que más compraste</p>
      <ul aria-label="Lo que más compraste" className="flex gap-2">
        {conFoto.map((p) => (
          <li key={p.clave} title={nombreLegible(p.nombre, null)} className="relative min-w-0">
            <FotoProducto idProducto={p.clave} categoria={p.categoria} tam={52} />
            <span className="sr-only">{nombreLegible(p.nombre, null)}</span>
            <span className="absolute -bottom-1 -right-1 min-w-[22px] rounded-lg bg-[#14122b] px-1 text-center text-[13px] font-extrabold leading-[22px] text-white">
              {Math.round(p.cantidad * 100) / 100}
            </span>
          </li>
        ))}
      </ul>
      <div className="[&_p]:!text-[color:var(--sobre)]">
        <AtribucionFotos />
      </div>
    </div>
  );
}

export default function DentroDeLamina({ lamina, rubros, avance, movimiento }: {
  lamina: Lamina;
  rubros: MapaRubros;
  /** El avance del presupuesto, si lo hay: solo lo muestra la lamina del super. */
  avance: Avance | null;
  movimiento: (gasto: Gasto) => ReactNode;
}) {
  if (lamina.tipo === "producto") {
    const rubro = lamina.nombre;
    return (
      <div className="pb-2">
        <Productos productos={productosDelMes(lamina.gastos, rubros).filter((p) => p.rubro === rubro)} />
      </div>
    );
  }
  return (
    <div className="pb-2">
      {lamina.tipo === "super" && avance && <Presupuesto avance={avance} />}
      {lamina.juntos.length > 0 && (
        <ul aria-label="Rubros que junta Otros rubros" className="mb-2">
          {lamina.juntos.map((j) => (
            <li key={j.nombre} className={`flex min-h-11 items-center justify-between gap-3 font-bold ${RAYA}`}>
              <span className="min-w-0 break-words">{j.nombre}</span>
              <span className="cifra text-2xl">{formatearPesos(Math.round(j.total))}</span>
            </li>
          ))}
        </ul>
      )}
      {/* Otros rubros armado por producto junta tickets de super: ahi alcanza con los rubros. */}
      {!(lamina.tipo === "otros" && lamina.gastos.every(esDelSuper)) && (
        <ul aria-label={`Gastos de ${lamina.nombre}`}>
          {lamina.gastos.map((g) => (
            <li key={g.id}>{movimiento(g)}</li>
          ))}
        </ul>
      )}
      {lamina.tipo === "super" && <MasComprado gastos={lamina.gastos} rubros={rubros} />}
    </div>
  );
}
