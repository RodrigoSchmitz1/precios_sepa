import type { CSSProperties } from "react";
import type { Columnas as Datos } from "../../utils/especialEnPantalla";

/*
  Una columna por persona (openspec cuentas-compartidas-con-estilo-nuevo,
  decision 8): hacia arriba lo que puso de mas, hacia abajo lo que le falta. El
  dibujo es decorativo para un lector de pantalla, que recibe una frase por
  persona. Los estilos estan en index.css (.columnas).
*/
export default function Columnas({ datos }: { datos: Datos }) {
  const { columnas, faltan, cero } = datos;
  return (
    <>
      <ul className="sr-only" aria-label="Cómo queda cada uno">
        {columnas.map((c) => (
          <li key={c.id}>{c.lectura}</li>
        ))}
      </ul>
      <div
        aria-hidden="true"
        className={`columnas mx-5 mt-3 ${columnas.length > 4 ? "columnas-cinco" : ""}`}
        style={{ "--cero": cero, "--mayor": Math.max(cero, 1 - cero) } as CSSProperties}
      >
        {columnas.map((c) => (
          <div key={c.id} data-columna={c.id} className={`columna tono-${c.tono} ${c.arriba ? "columna-mas" : ""}`} style={{ "--e": c.escala.toFixed(3) } as CSSProperties}>
            <i />
            <span className="columna-nombre">{c.nombre}</span>
            <span className="columna-cifra cifra">{c.cifra}</span>
          </div>
        ))}
      </div>
      {faltan > 0 && <p className="px-5 pt-2 text-[15px] font-bold">Y {faltan} más</p>}
    </>
  );
}
