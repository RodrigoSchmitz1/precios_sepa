import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { DIAS_DE_MES, DIAS_DE_SEMANA, MOMENTOS, NOMBRE_DE_MOMENTO, cuandoFue, formatearKcal, type Nutriente } from "../../utils/comidas";
import type { Anotacion, Momento } from "../../utils/comidasGuardadas";
import { formatearValor } from "../../utils/nutricion";
import { porDia, type DiaDeProgreso } from "../../utils/progreso";
import { colorDe } from "./comidaColor";

/*
  La semana como pilas de discos, un disco por comida, y el mes como un disco
  por dia (openspec fitness-progreso-y-cuidado). Sin linea de meta: son datos.
*/

const INICIALES = ["D", "L", "M", "M", "J", "V", "S"];
const diaDeLaSemana = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(a, m - 1, d).getDay();
};

/* El estante: medidas de la maqueta, en un viewBox de 374 x 250. */
const PASO = 374 / 7;
const PISO = 214;
const ALTO = 172;
const W = 21;
const E = 6.5;
const LINEA = "#17142e";

function Estante({ filas, maximo, elegido }: { filas: DiaDeProgreso[]; maximo: number; elegido: number | null }) {
  return (
    <svg viewBox="0 0 374 250" preserveAspectRatio="none" aria-hidden="true">
      <rect x="1" y={PISO + 1} width="372" height="11" rx="5.5" fill={LINEA} />
      {filas.map((dia, i) => {
        const x = PASO * (i + 0.5);
        const discos = dia.partes
          .filter((p) => p.valor > 0)
          .reduce<{ momento: Momento | undefined; arriba: number; alto: number }[]>((ya, p) => {
            const alto = Math.max(7, (p.valor / maximo) * ALTO);
            return [...ya, { momento: p.momento, arriba: (ya.at(-1)?.arriba ?? PISO) - alto, alto }];
          }, []);
        const tope = discos.at(-1)?.arriba ?? PISO;
        return (
          <g key={dia.fecha} className={`fit-dia-pila${elegido === i ? " fit-este" : ""}`}>
            <rect x={x - 3.5} y="22" width="7" height={PISO - 20} rx="3.5" fill="#f4f2fb" stroke={LINEA} strokeWidth="2.2" />
            {discos.map((d, j) => {
              const { color } = colorDe(d.momento);
              return (
                <g key={d.momento ?? "sin"} className="fit-disco-pila" data-testid="disco-de-pila" data-espera={i * 45 + j * 85} style={{ "--j": j } as CSSProperties}>
                  <path d={`M${x - W} ${d.arriba}V${d.arriba + d.alto}A${W} ${E} 0 0 0 ${x + W} ${d.arriba + d.alto}V${d.arriba}Z`} fill={color} stroke={LINEA} strokeWidth="2.2" />
                  <path d={`M${x - W + 5} ${d.arriba + 7}V${d.arriba + d.alto}`} stroke="#fff" strokeOpacity=".5" strokeWidth="3.5" strokeLinecap="round" />
                  <ellipse cx={x} cy={d.arriba} rx={W} ry={E} fill={`color-mix(in srgb, ${color} 72%, #fff)`} stroke={LINEA} strokeWidth="2.2" />
                  <ellipse cx={x} cy={d.arriba} rx="7" ry="2.6" fill={LINEA} />
                </g>
              );
            })}
            {discos.length > 0 && elegido !== i && (
              <path className="fit-punta" d={`M${x - 3.5} ${tope}V25.5A3.5 3.5 0 0 1 ${x + 3.5} 25.5V${tope}`} fill="#f4f2fb" stroke={LINEA} strokeWidth="2.2" />
            )}
            <text x={x} y="244" textAnchor="middle" fontSize="14" fontWeight={i === 6 ? 800 : 700} fill={LINEA}>
              {i === 6 ? "Hoy" : INICIALES[diaDeLaSemana(dia.fecha)]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** El disco de un dia del mes, repartido por comida. */
function fondoDelMes(dia: DiaDeProgreso): string {
  const total = dia.partes.reduce((s, p) => s + p.valor, 0);
  if (total <= 0) return colorDe(undefined).color;
  let hasta = 0;
  return `conic-gradient(${dia.partes
    .map((p) => {
      const desde = hasta;
      hasta += (p.valor / total) * 100;
      return `${colorDe(p.momento).color} ${desde}% ${hasta}%`;
    })
    .join(",")})`;
}

export default function Pilas({ dias, hoy }: { dias: Record<string, Anotacion[]>; hoy: string }) {
  const [mes, setMes] = useState(false);
  const [que, setQue] = useState<Nutriente>("kcal");
  const [elegida, setElegida] = useState<string | null>(null);
  const zona = useRef<HTMLDivElement>(null);
  const reducido = useMovimientoReducido();

  const filas = porDia(dias, hoy, mes ? DIAS_DE_MES : DIAS_DE_SEMANA, que);
  const anotados = filas.filter((f) => f.total !== null);
  const maximo = Math.max(1, ...anotados.map((f) => f.total as number));
  const indice = filas.findIndex((f) => f.fecha === elegida);
  const elegido = indice < 0 ? null : indice;
  const dia = elegido === null ? null : filas[elegido];

  const numero = (n: number) => (que === "kcal" ? formatearKcal(n) : formatearValor(Math.round(n)));
  const unidad = que === "kcal" ? "kcal" : "g de proteína";
  const cuando = (fecha: string) => cuandoFue(fecha, hoy);
  const promedio = anotados.length ? anotados.reduce((s, f) => s + (f.total as number), 0) / anotados.length : null;
  const cifra = dia ? dia.total : promedio;
  const valorDe = (momento: Momento | undefined): number | null => {
    if (dia) return dia.partes.find((p) => p.momento === momento)?.valor ?? null;
    if (!anotados.length) return null;
    return anotados.reduce((s, f) => s + (f.partes.find((p) => p.momento === momento)?.valor ?? 0), 0) / anotados.length;
  };
  const conSinMomento = filas.some((f) => f.partes.some((p) => p.momento === undefined));

  // Los discos caen en su palo cuando la pila entra en pantalla: solo transform y opacidad.
  useEffect(() => {
    const caja = zona.current;
    if (!caja || reducido || typeof IntersectionObserver === "undefined") return;
    const caer = () => {
      caja.querySelectorAll<SVGElement>(".fit-disco-pila").forEach((d) =>
        d.animate?.([{ transform: "translateY(-270px)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", offset: 0.62, easing: "ease-out" }, { transform: "translateY(-9px)", offset: 0.78, easing: "ease-in" }, { transform: "none" }], {
          duration: 560,
          delay: Number(d.dataset.espera),
          easing: "cubic-bezier(.5,0,.9,.6)",
          fill: "backwards",
        }),
      );
      caja.querySelectorAll<SVGElement>(".fit-punta").forEach((p) => p.animate?.([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 1050, fill: "backwards" }));
      caja.querySelectorAll<HTMLElement>(".fit-mes i").forEach((e, i) => e.animate?.([{ transform: "scale(0)" }, { transform: "none" }], { duration: 380, delay: i * 14, easing: "cubic-bezier(.3,1.5,.4,1)", fill: "backwards" }));
    };
    const mira = new IntersectionObserver(
      (vistas) => {
        if (!vistas.some((v) => v.isIntersecting)) return;
        mira.disconnect();
        caer();
      },
      { threshold: 0.3 },
    );
    mira.observe(caja);
    return () => mira.disconnect();
  }, [mes, que, reducido]);

  const tocar = (fecha: string) => anotados.length && setElegida(elegida === fecha ? null : fecha);
  const etiqueta = (f: DiaDeProgreso) => `${cuando(f.fecha)}: ${f.total === null ? "sin anotar" : `${numero(f.total)} ${unidad}`}`;
  const cambiar = (hacer: () => void) => () => {
    setElegida(null);
    hacer();
  };

  return (
    <section aria-label={mes ? "Tu mes" : "Tu semana"} className="fit-pilas">
      <header>
        <h2 className="fit-titulo">{mes ? "Tu mes" : "Tu semana"}</h2>
        <div className="fit-par" role="group" aria-label="Período">
          <button type="button" aria-pressed={!mes} onClick={cambiar(() => setMes(false))}>
            Semana
          </button>
          <button type="button" aria-pressed={mes} onClick={cambiar(() => setMes(true))}>
            Mes
          </button>
        </div>
      </header>

      <div className="fit-medida" aria-live="polite">
        {cifra !== null && anotados.length > 0 && <span className="fit-n">{numero(cifra)}</span>}
        <p>
          {!anotados.length ? (
            <>
              Acá se apilan tus comidas,
              <br />
              un disco por cada una.
            </>
          ) : !dia ? (
            <>
              {unidad}
              <br />
              por día, en promedio
            </>
          ) : dia.total !== null ? (
            <>
              {unidad}
              <br />
              {cuando(dia.fecha)}
            </>
          ) : (
            <>
              {cuando(dia.fecha).replace(/^./, (c) => c.toUpperCase())}
              <br />
              no anotaste
            </>
          )}
        </p>
      </div>

      <div ref={zona}>
        {mes ? (
          <div className={`fit-mes${dia ? " fit-elige" : ""}`}>
            {filas.map((f) => {
              const lado = 20 + 20 * Math.sqrt((f.total ?? 0) / maximo);
              return (
                <button key={f.fecha} type="button" className={f.total === null ? "fit-nada" : undefined} aria-pressed={elegida === f.fecha} aria-label={etiqueta(f)} onClick={() => tocar(f.fecha)}>
                  <i data-testid={f.total === null ? "dia-vacio" : "disco-del-mes"} style={f.total === null ? undefined : { width: lado, height: lado, background: fondoDelMes(f) }} />
                </button>
              );
            })}
          </div>
        ) : (
          <div className={`fit-estante${dia ? " fit-elige" : ""}`}>
            <Estante filas={filas} maximo={maximo} elegido={elegido} />
            <div className="fit-tapa">
              {filas.map((f) => (
                <button key={f.fecha} type="button" data-testid={f.total === null ? "dia-vacio" : undefined} aria-pressed={elegida === f.fecha} aria-label={etiqueta(f)} onClick={() => tocar(f.fecha)} />
              ))}
            </div>
          </div>
        )}
      </div>

      <ul className="fit-comidas">
        {[...MOMENTOS, ...(conSinMomento ? [undefined] : [])].map((m) => {
          const valor = valorDe(m);
          return (
            <li key={m ?? "sin"} style={{ "--c": colorDe(m).color } as CSSProperties}>
              <b>{valor ? numero(valor) : "—"}</b>
              {m ? NOMBRE_DE_MOMENTO[m] : "Sin comida"}
            </li>
          );
        })}
      </ul>

      <div className="fit-par fit-ancho" role="group" aria-label="Qué mirar">
        <button type="button" aria-pressed={que === "kcal"} onClick={() => setQue("kcal")}>
          Calorías
        </button>
        <button type="button" aria-pressed={que === "proteinas"} onClick={() => setQue("proteinas")}>
          Proteínas
        </button>
      </div>
    </section>
  );
}
