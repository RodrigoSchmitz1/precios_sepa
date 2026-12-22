import type { CSSProperties } from "react";
import { formatearKcal, type Metas, type Valores } from "../../utils/comidas";
import { formatearValor } from "../../utils/nutricion";

/*
  Los nutrientes del dia en tres arcos (openspec fitness-con-estilo-nuevo). Sin
  meta de un nutriente va la cifra sola y su arco queda vacio. La estructura
  sale de "Vitals Widget", de Emirhan Albayrak (21st.dev).
*/

const NUTRIENTES = [
  { campo: "hidratos", nombre: "Hidratos", color: "#ffc62e" },
  { campo: "proteinas", nombre: "Proteínas", color: "#ff6a45" },
  { campo: "grasas", nombre: "Grasas", color: "#ff9ed2" },
] as const;

/** Un cuarto de circulo desde la izquierda hacia arriba; f de 0 a 1. */
function arco(radio: number, f: number): string {
  const desde = Math.PI;
  const hasta = desde + (f * Math.PI) / 2;
  const punto = (a: number) => `${165 + radio * Math.cos(a)} ${165 + radio * Math.sin(a)}`;
  return `M${punto(desde)}A${radio} ${radio} 0 0 1 ${punto(hasta)}`;
}

export default function Arcos({ total, metas }: { total: Valores; metas: Metas }) {
  return (
    <section aria-label="Nutrientes" className="fit-arcos">
      <h2>Nutrientes</h2>
      <ul>
        {NUTRIENTES.map(({ campo, nombre, color }) => {
          const meta = metas[campo];
          const pasado = meta ? total[campo] - meta : 0;
          return (
            <li key={campo} style={{ "--c": color } as CSSProperties}>
              <b>
                <i>{formatearValor(total[campo])} g</i>
              </b>
              <span>
                {nombre}
                {meta ? ` de ${formatearValor(meta)}` : ""}
                {pasado > 0 ? ` (+${formatearValor(pasado)} g)` : ""}
              </span>
            </li>
          );
        })}
      </ul>
      <svg viewBox="0 0 330 330" aria-hidden="true">
        {NUTRIENTES.map(({ campo, color }, i) => {
          const meta = metas[campo];
          const f = meta ? Math.min(total[campo] / meta, 1) : 0;
          return (
            <g key={campo}>
              <path d={arco(142 - i * 30, 1)} stroke="#fff" opacity=".08" />
              {meta !== undefined && <path d={arco(142 - i * 30, Math.max(0.02, f))} stroke={color} data-testid={`arco-${campo}`} />}
            </g>
          );
        })}
      </svg>
      {metas.kcal ? (
        <div className="fit-bocha">
          <span className="fit-n">{formatearKcal(metas.kcal)}</span>
          <small>tu meta</small>
        </div>
      ) : null}
    </section>
  );
}
