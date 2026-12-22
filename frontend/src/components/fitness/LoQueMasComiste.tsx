import type { CSSProperties } from "react";
import { DIAS_DE_MES, costoDeLista, costoDelPeriodo, diasSeguidos, formatearCosto } from "../../utils/comidas";
import { correrDia, type Anotacion } from "../../utils/comidasGuardadas";
import { masComidos } from "../../utils/progreso";
import { COLOR } from "./comidaColor";
import { Foto } from "./Mazo";

/*
  Lo que mas comiste en el mes, los dias seguidos anotando y lo que costo comer
  (openspec fitness-progreso-y-cuidado).
*/

/* El primero al medio y mas grande; el segundo a la izquierda, el tercero a la derecha. */
const PUESTOS = [
  { columna: 2, x: 122, y: 6, lado: 146, borde: 15, color: COLOR.colacion.color },
  { columna: 1, x: 14, y: 70, lado: 118, borde: 12, color: COLOR.almuerzo.color },
  { columna: 3, x: 258, y: 78, lado: 110, borde: 11, color: COLOR.desayuno.color },
];

const DISCOS = [COLOR.desayuno.color, COLOR.cena.color, COLOR.merienda.color, COLOR.colacion.color];

/** Una barra que se carga con un disco por dia seguido, hasta 12. */
function Barra({ n }: { n: number }) {
  const k = Math.min(n, 12);
  const ancho = Math.min(26, 170 / Math.max(k, 1));
  return (
    <svg viewBox="0 0 220 190" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <rect x="8" y="88" width="230" height="14" rx="7" fill="#f4f2fb" stroke="#17142e" strokeWidth="3" />
      {Array.from({ length: k }, (_, i) => {
        const alto = 150 - ((k - 1 - i) * 74) / Math.max(1, k - 1);
        const x = 34 + i * (ancho + 1);
        return (
          <g key={i}>
            <rect x={x} y={95 - alto / 2} width={ancho} height={alto} rx="8" fill={DISCOS[i % DISCOS.length]} stroke="#17142e" strokeWidth="3" />
            <path d={`M${x + 7} ${95 - alto / 2 + 12}v${alto - 24}`} stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}

/** Lo que costo cada uno de los ultimos 7 dias; sin precio queda una marca. */
function Monedas({ costos }: { costos: number[] }) {
  const maximo = Math.max(1, ...costos);
  return (
    <svg viewBox="0 0 350 74" preserveAspectRatio="none" aria-hidden="true">
      {costos.map((v, i) => {
        const alto = (v / maximo) * 58;
        return v ? (
          <rect key={i} x={22 + i * 44.6} y={74 - alto} width="38" height={alto + 12} rx="10" fill="#17142e" />
        ) : (
          <rect key={i} x={22 + i * 44.6} y="68" width="38" height="6" rx="3" fill="#17142e" opacity=".25" />
        );
      })}
    </svg>
  );
}

export default function LoQueMasComiste({ dias, hoy }: { dias: Record<string, Anotacion[]>; hoy: string }) {
  const comidos = masComidos(dias, hoy, DIAS_DE_MES);
  const seguidos = diasSeguidos(dias, hoy);
  const costo = costoDelPeriodo(dias, hoy, DIAS_DE_MES);
  const costos = Array.from({ length: 7 }, (_, i) => costoDeLista(dias[correrDia(hoy, i - 6)] ?? []).costo);
  const puestos = comidos.map((c, i) => ({ ...c, ...PUESTOS[i] }));
  const veces = (n: number) => `${n} ${n === 1 ? "vez" : "veces"}`;

  return (
    <div className="fit-abajo">
      {comidos.length > 0 && (
        <section aria-label="Lo que más comiste">
          <h2 className="fit-titulo">Lo que más comiste</h2>
          <div className="fit-podio" aria-hidden="true">
            {puestos.map((p) => (
              <figure key={p.clave} style={{ left: `${p.x / 3.9}%`, top: p.y, width: p.lado, height: p.lado, "--c": p.color, "--g": `${p.borde}px` } as CSSProperties}>
                <Foto a={p.anotacion} tam={Math.round(p.lado * 0.44)} />
                <figcaption>{veces(p.veces)}</figcaption>
              </figure>
            ))}
          </div>
          <ol className="fit-nombres">
            {puestos.map((p) => (
              <li key={p.clave} style={{ gridColumn: p.columna, gridRow: 1 }}>
                {p.anotacion.nombre}
                <span className="sr-only">, {veces(p.veces)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-label="Días seguidos" className="fit-tira fit-racha">
        <span className="fit-n">{seguidos}</span>
        <p>{seguidos === 1 ? "día seguido anotando" : "días seguidos anotando"}</p>
        <Barra n={seguidos} />
      </section>
      <section aria-label="Costo promedio" className="fit-tira fit-costo">
        <span className="fit-n">{costo.promedio === null ? "—" : formatearCosto(costo.promedio)}</span>
        <p>{costo.promedio === null ? "sin anotaciones con precio" : "por día en comida"}</p>
        {costo.promedio !== null && <Monedas costos={costos} />}
      </section>
    </div>
  );
}
