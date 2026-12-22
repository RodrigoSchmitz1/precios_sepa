import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Plus, UserRoundPen } from "lucide-react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { useNumeroQueCuenta } from "../../contexto/useNumeroQueCuenta";
import { formatearKcal, MOMENTOS, NOMBRE_DE_MOMENTO, totalDelDia, type Metas } from "../../utils/comidas";
import { type Anotacion, type Dias, type Momento } from "../../utils/comidasGuardadas";
import { elegirOtroAyudante } from "../../utils/ayudante/desdeAlmacen";
import PanelConAyudante from "../ayudante/PanelConAyudante";
import Icono from "../Icono";
import { COLOR, colorDe, momentoDe, placasDe, ultimoMomento } from "./comidaColor";
import { useColorDeFitness } from "./colorDeFitness";
import type { Escena } from "./marioneta/marioneta.js";

/*
  Lo primero de Hoy (openspec fitness-con-estilo-nuevo): las calorias en grande,
  el ayudante con la barra, cuanto queda y los cinco discos para anotar. El color
  y la cifra cambian cuando el disco golpea la barra, con un tope por si la
  animacion no corre; lo anotado ya esta guardado.
*/

const TOPE_DEL_GOLPE_MS = 1100;

/** "al desayuno", "a la merienda". */
const A_ARTICULO: Record<Momento, string> = {
  desayuno: "al desayuno",
  almuerzo: "al almuerzo",
  merienda: "a la merienda",
  cena: "a la cena",
  colacion: "a la colación",
};

/** La cifra pasa de fina a gruesa segun el avance contra la meta; sin meta, un grosor fijo. */
function letraDe(kcal: number, meta?: number): string {
  if (kcal <= 0) return '"wdth" 150, "wght" 420';
  const avance = meta ? Math.min(kcal / meta, 1) : 0.6;
  return `"wdth" ${Math.round(66 + avance * 40)}, "wght" ${Math.round(420 + avance * 480)}`;
}

type Props = {
  anotaciones: Anotacion[];
  fecha: string;
  dias: Dias;
  metas: Metas;
  esHoy: boolean;
  /** Sin los cortes todavia no se puede anotar. */
  listo: boolean;
  onSumar: (momento: Momento) => void;
  onPonerMeta: () => void;
  /** La navegacion de dias. */
  children: ReactNode;
};

export default function Escenario({ anotaciones, fecha, dias, metas, esHoy, listo, onSumar, onPonerMeta, children }: Props) {
  const reducido = useMovimientoReducido();
  const total = Math.round(totalDelDia(anotaciones).kcal);
  const momento = ultimoMomento(anotaciones);
  const [escena, setEscena] = useState<Escena | null>(null);
  const [sostenido, setSostenido] = useState(false);

  // Lo que se ve: espera al disco solo cuando sube con la animacion en marcha.
  const [visto, setVisto] = useState({ total, momento, fecha });
  const distinto = visto.total !== total || visto.momento !== momento || visto.fecha !== fecha;
  if (distinto && (!escena || reducido || total <= visto.total || visto.fecha !== fecha)) setVisto({ total, momento, fecha });
  const ahora = useRef({ total, momento, fecha });
  useEffect(() => {
    ahora.current = { total, momento, fecha };
  });
  useEffect(() => {
    if (!distinto) return;
    const reloj = window.setTimeout(() => setVisto(ahora.current), TOPE_DEL_GOLPE_MS);
    return () => window.clearTimeout(reloj);
  }, [distinto, total, momento, fecha]);

  const { fondo, sobre } = colorDe(visto.momento);
  useColorDeFitness(sobre);
  // La ola: el color nuevo se abre en circulo sobre el anterior.
  const [base, setBase] = useState(fondo);
  if (base !== fondo && reducido) setBase(fondo);

  const cifra = useNumeroQueCuenta(visto.total, 650);
  const texto = formatearKcal(cifra);
  // Lo anotado sin momento cuenta como una comida mas.
  const comidas = new Set(anotaciones.map(momentoDe)).size;
  const porMomento = (m: Momento) => Math.round(totalDelDia(anotaciones.filter((a) => momentoDe(a) === m)).kcal);

  return (
    <section aria-label="Total del día" className="fit-escena fit-hoy" style={{ "--fondo": base, "--sobre": sobre } as CSSProperties}>
      {base !== fondo && <div className="fit-ola" style={{ background: fondo }} onAnimationEnd={() => setBase(fondo)} />}
      {children}
      <button type="button" className="fit-cambiar" aria-label="Cambiar mascota o apodo" title="Cambiar mascota o apodo" onClick={elegirOtroAyudante}>
        <Icono de={UserRoundPen} />
      </button>
      <p className={`fit-n fit-kcal${texto.length > 5 ? " fit-larga" : ""}`} style={{ fontVariationSettings: letraDe(visto.total, metas.kcal) }}>
        {texto}
        <span className="sr-only"> kcal</span>
      </p>
      <PanelConAyudante
        dias={dias}
        metas={metas}
        esHoy={esHoy}
        placas={placasDe(anotaciones)}
        onGolpe={() => setVisto(ahora.current)}
        onEscena={(g) => {
          setEscena(g);
          if (!g) setSostenido(false);
        }}
        sostenido={sostenido}
      />
      <div className="fit-dia">
        <div>
          <p>
            {comidas ? "calorías" : "Todavía sin"}
            <br />
            {comidas ? `en ${comidas} ${comidas === 1 ? "comida" : "comidas"}` : "comidas"}
          </p>
          {!metas.kcal && (
            <button type="button" onClick={onPonerMeta} className="fit-pildora mt-2">
              Poner una meta diaria
            </button>
          )}
        </div>
        {escena && (
          <button
            type="button"
            className="fit-pildora ml-auto"
            onClick={() => {
              escena.levantar(!sostenido);
              setSostenido(!sostenido);
            }}
          >
            {sostenido ? "Bajar" : "Levantar"}
          </button>
        )}
      </div>
      <div className="fit-discos">
        {MOMENTOS.map((m) => {
          const kcal = porMomento(m);
          return (
            <button
              key={m}
              type="button"
              disabled={!listo}
              onClick={() => onSumar(m)}
              aria-label={`Sumar ${A_ARTICULO[m]}${kcal ? `, lleva ${formatearKcal(kcal)} calorías` : ""}`}
              className={`fit-disco${kcal ? "" : " fit-vacio"}`}
              style={{ "--c": COLOR[m].color, "--t": COLOR[m].tinta } as CSSProperties}
            >
              <i className="fit-n">{kcal ? formatearKcal(kcal) : <Icono de={Plus} />}</i>
              {NOMBRE_DE_MOMENTO[m]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
