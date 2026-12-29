import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import Icono from "../Icono";

/* Un renglon de Tu mes: lleva a su pantalla. Sin monto, una flecha. */
export default function Renglon({ a, izquierda, titulo, detalle, monto, gano }: {
  a: string;
  /** El icono o la fecha. */
  izquierda: ReactNode;
  titulo: ReactNode;
  detalle?: ReactNode;
  monto?: string;
  gano?: boolean;
}) {
  return (
    <Link to={a} className="ren">
      {izquierda}
      <span className="min-w-0 flex-1">
        {titulo}
        {detalle && <span className="mt-px block text-sm font-medium text-tinta-media">{detalle}</span>}
      </span>
      {/* Un monto largo (pesos y dolares) baja de renglon en lugar de salirse. */}
      {monto ? (
        <span className={`cifra max-w-[45%] pt-1 text-right text-[29px] !whitespace-normal ${gano ? "text-ahorro" : ""}`}>{monto}</span>
      ) : (
        <Icono de={ChevronRight} />
      )}
    </Link>
  );
}
