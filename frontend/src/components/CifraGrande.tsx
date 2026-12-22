import type { ReactNode } from "react";
import { anchoDeCifra } from "../utils/anchoDeCifra";

/*
  La cifra de cartel que entra siempre en un renglon: el cuerpo sale del ancho
  que hay (cqw) y de lo que mide el texto final, asi no cambia mientras cuenta.
*/
export default function CifraGrande({ texto, maximo, className = "", children }: {
  /** El texto final: de el sale el tamaño. */
  texto: string;
  /** El cuerpo mas grande, en px. */
  maximo: number;
  className?: string;
  /** Lo que se dibuja, si no es el texto tal cual (una cifra que corre). */
  children?: ReactNode;
}) {
  return (
    <div className="@container">
      <span className={`cifra block ${className}`} style={{ fontSize: `min(${maximo}px, calc(100cqw / ${anchoDeCifra(texto)}))` }}>
        {children ?? texto}
      </span>
    </div>
  );
}
