import type { ReactNode } from "react";

/*
  El panel oscuro con el que abre una pantalla personal (spec paneles-personales):
  una sola cifra grande, una frase de una linea y hasta cuatro indicadores.
*/
export default function PanelPrincipal({
  nombre,
  antes,
  cifra,
  children,
  indicadores,
}: {
  /** El nombre de la region para el lector de pantalla. */
  nombre: string;
  /** Lo que se lee antes de la cifra: "En diciembre gastaste". */
  antes: ReactNode;
  cifra: ReactNode;
  /** La frase de una linea. */
  children?: ReactNode;
  /** <Indicador> sueltos: los que no tienen dato no se pasan. */
  indicadores?: ReactNode;
}) {
  return (
    <section aria-label={nombre} className="panel-oscuro rounded-3xl p-5 sm:p-6 mb-4 shadow-flotante">
      <p className="text-sm font-semibold text-panel-suave">
        {antes}{" "}
        <span className="block mt-1 text-4xl font-extrabold text-white numero tracking-tight break-words">{cifra}</span>
      </p>
      {children}
      {indicadores && <ul className="mt-4 flex flex-wrap gap-2">{indicadores}</ul>}
    </section>
  );
}
