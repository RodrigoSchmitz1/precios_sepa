import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ScanLine, Share } from "lucide-react";
import Icono from "../Icono";
import CifraGrande from "../CifraGrande";
import CifraAnimada from "../paneles/CifraAnimada";
import { compartirAhorro, compartirAhorroDelMes } from "../../utils/ahorroImagen";
import { textoDelResultado } from "./textos";
import { formatearPesos, mesEnPalabras } from "../../utils/formato";
import { RUTA_CARGAR_TICKET } from "../../utils/secciones";
import { AHORRO_MINIMO_PARA_COMPARTIR, type Ahorro, type AhorroAcumulado } from "../../utils/tuMes";

/*
  El ahorro primero (openspec tu-mes-con-calendario): el del mes, con sus partes
  en bloques y compartir al lado de la cifra. Con gastos de un mes anterior se
  puede ver tambien el acumulado; si el mes todavia suma cero, abre en ese.
*/
/** "octubre", o "octubre de 2025" si es de otro año. */
function mesDesde(desde: string, mes: string): string {
  const nombre = mesEnPalabras(`${desde}-01`);
  return desde.slice(0, 4) === mes.slice(0, 4) ? nombre : `${nombre} de ${desde.slice(0, 4)}`;
}

const PARTES: { clave: "zona" | "gondola" | "banco"; nombre: string; clase: string }[] = [
  { clave: "zona", nombre: "Frente al súper más caro", clase: "parte-zona" },
  { clave: "gondola", nombre: "Ofertas de la góndola", clase: "parte-gondola" },
  { clave: "banco", nombre: "Tu banco o billetera", clase: "parte-banco" },
];

export default function LoQueAhorraste({ delMes, acumulado, mes, cabecera }: {
  delMes: Ahorro;
  acumulado: AhorroAcumulado;
  /** "AAAA-MM" en curso. */
  mes: string;
  cabecera: ReactNode;
}) {
  const hayAntes = acumulado.desde !== null && acumulado.desde < mes;
  const [elegido, setElegido] = useState<"mes" | "todo" | null>(null);
  const alcance = hayAntes ? (elegido ?? (delMes.total === 0 && acumulado.total > 0 ? "todo" : "mes")) : "mes";
  const ahorro = alcance === "mes" ? delMes : acumulado;
  const [aviso, setAviso] = useState("");

  async function compartir() {
    const r = alcance === "mes" ? await compartirAhorroDelMes(ahorro.total, mes) : await compartirAhorro(ahorro.total, acumulado.desde!);
    setAviso(textoDelResultado(r));
  }

  const delNombre = `Ahorraste en ${mesEnPalabras(`${mes}-01`)}`;
  const partes = PARTES.filter((p) => ahorro[p.clave] > 0);

  return (
    <section aria-label="Lo que ahorraste">
      <div className="mes-ahorro pt-2">
        {cabecera}
        {hayAntes ? (
          <div role="group" aria-label="Desde cuándo" className="flex gap-5 px-5 pt-1">
            {(
              [
                ["mes", delNombre],
                ["todo", `Desde ${mesDesde(acumulado.desde!, mes)}`],
              ] as const
            ).map(([valor, nombre]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={alcance === valor}
                onClick={() => {
                  setElegido(valor);
                  setAviso("");
                }}
                className={`min-h-11 border-b-[3px] text-left ${alcance === valor ? "border-current font-extrabold" : "border-transparent font-bold"}`}
              >
                {nombre}
              </button>
            ))}
          </div>
        ) : (
          <p className="px-5 pt-1 font-extrabold">{delNombre}</p>
        )}
        <div className="flex items-end gap-2.5 pt-4 pr-5 pb-4 pl-[18px]">
          <div className="min-w-0 flex-1" data-total>
            <CifraGrande texto={formatearPesos(ahorro.total)} maximo={84}>
              <CifraAnimada valor={ahorro.total} clave="mes.ahorro" />
            </CifraGrande>
          </div>
          {ahorro.total >= AHORRO_MINIMO_PARA_COMPARTIR && (
            <button
              type="button"
              onClick={compartir}
              aria-label="Compartir tu ahorro"
              className="grid size-14 shrink-0 place-items-center rounded-[18px] bg-sobre-lima text-white active:scale-[0.96]"
            >
              <Icono de={Share} />
            </button>
          )}
        </div>
        {ahorro.pendiente > 0 && <p className="-mt-2 px-5 pb-3 text-sm font-bold numero">Falta que te devuelvan {formatearPesos(ahorro.pendiente)}</p>}
        <p role="status" className={aviso ? "px-5 pb-3 text-sm font-bold" : "sr-only"}>{aviso}</p>
      </div>
      <ul>
        {partes.map((p) => (
          <li
            key={p.clave}
            className={`${p.clase} flex items-center justify-between gap-3 px-5 font-bold leading-tight`}
            // Cada bloque es mas alto cuanto mas pesa en el total.
            style={{ minHeight: Math.round(44 + 74 * (ahorro[p.clave] / ahorro.total)) }}
          >
            <span className="min-w-0">{p.nombre}</span>
            <span className="cifra pt-1 text-[34px]">{formatearPesos(ahorro[p.clave])}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sin ahorro todavia: una frase y el boton del primer ticket, sin cifras en cero. */
export function PrimerTicket({ cabecera, fotos }: { cabecera: ReactNode; fotos: boolean }) {
  return (
    <section className="mes-nuevo pt-2 pb-6">
      {cabecera}
      <h2 className="px-5 pt-2.5 pb-4 text-[33px] font-extrabold leading-[1.08] tracking-[-0.035em] text-balance">
        Tu primer ticket te dice cuánto ahorraste
      </h2>
      <Link
        to={RUTA_CARGAR_TICKET}
        className="mx-5 flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-lima font-extrabold text-sobre-lima active:scale-[0.98]"
      >
        {fotos && <Icono de={ScanLine} />}
        {fotos ? "Escanear un ticket" : "Anotar mi primer gasto"}
      </Link>
    </section>
  );
}
