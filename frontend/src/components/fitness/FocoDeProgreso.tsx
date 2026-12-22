import { useState } from "react";
import { Check, X } from "lucide-react";
import Hoja from "../HojaDeFitness";
import Icono from "../Icono";
import CaraDelAyudante from "../ayudante/CaraDelAyudante";
import { useCtx, useEstadoAyudante } from "../ayudante/useAyudante";
import AyudanteAnimado from "./AyudanteAnimado";
import BarraSola from "./BarraSola";
import { COLOR } from "./comidaColor";
import { useColorDeFitness } from "./colorDeFitness";
import type { Habito } from "../../utils/ayudante/almacen";
import { HABITOS, definicion, diasDelFoco, focoDeLaSemana } from "../../utils/ayudante/foco";
import type { Metas } from "../../utils/comidas";
import type { Anotacion } from "../../utils/comidasGuardadas";

/*
  Con lo que abre Progreso (openspec fitness-progreso-y-cuidado): el foco de la
  semana y los dias en que se cumplio, con un disco por cada uno. Un dia sin
  cumplir es un circulo vacio. Sin foco, la cifra son los dias anotados.
*/

const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const NOMBRES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const COLORES = [COLOR.almuerzo, COLOR.merienda, COLOR.colacion, COLOR.cena];

type Props = { dias: Record<string, Anotacion[]>; metas: Metas; hoy: string };

export default function FocoDeProgreso({ dias, metas, hoy }: Props) {
  useColorDeFitness("#17142e");
  const ctx = useCtx({ dias, metas });
  const [estado, cambiar] = useEstadoAyudante();
  const [eligiendo, setEligiendo] = useState(false);
  const foco = ctx ? focoDeLaSemana(ctx, estado.foco) : null;
  const vacio = Object.values(dias).every((d) => d.length === 0);
  const habito = foco?.habito ?? null;
  // Sin decidir todavia no hay nada cumplido: primero se elige.
  const porDecidir = foco !== null && !foco.decidido;
  const semana = diasDelFoco(dias, hoy, ctx && habito ? (dia) => definicion(habito).cumple(ctx, dia) : undefined);
  const hechos = porDecidir ? [] : semana.filter((d) => d.hecho);
  const placas = hechos.map((d, i) => ({ id: `foco-${d.fecha}`, nombre: "", kcal: 0, color: COLORES[i % COLORES.length].color, tinta: COLORES[i % COLORES.length].tinta }));
  const quien = estado.mascota === "gorila" || estado.mascota === "coneja" ? estado.mascota : null;

  const decidir = (h: Habito | null) => {
    if (!foco) return;
    cambiar((e) => ({ ...e, foco: { semana: foco.semana, habito: h } }));
    setEligiendo(false);
  };
  const texto = (h: Habito) => (ctx ? definicion(h).texto(ctx) : "");
  const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  return (
    <section aria-label="Foco de la semana" className="fit-escena fit-foco">
      <p className="fit-n fit-cuanto" data-testid="cumplimiento">
        {porDecidir ? (
          "Foco"
        ) : (
          <>
            {hechos.length}
            <em> de </em>7
          </>
        )}
      </p>

      <div className="fit-lienzo">
        {quien ? (
          <div className="absolute inset-0" role="img" aria-label="Tu ayudante sostiene una barra con un disco por cada día cumplido">
            <AyudanteAnimado quien={quien} placas={placas} onGolpe={() => {}} onEscena={() => {}} sostenido={false} dibujo={<CaraDelAyudante estado={estado} humor="contenta" tamano={260} />} />
          </div>
        ) : (
          <BarraSola placas={placas} />
        )}
      </div>

      <div className="fit-propuesta">
        {!porDecidir ? (
          <p>{habito ? mayuscula(texto(habito)) : foco ? "Esta semana, sin foco: estos son los días que anotaste" : "Días que anotaste esta semana"}</p>
        ) : vacio || !habito ? (
          <p>Elegí un foco para esta semana</p>
        ) : (
          <p>Esta semana: {texto(habito)}</p>
        )}
        {foco && (
          <div className="fit-botones">
            {porDecidir && !vacio && habito ? (
              <>
                <button type="button" className="fit-pildora" onClick={() => decidir(habito)}>
                  Me sumo
                </button>
                <button type="button" className="fit-pildora fit-clara" onClick={() => setEligiendo(true)}>
                  Otro foco
                </button>
                <button type="button" className="fit-sin-foco" onClick={() => decidir(null)}>
                  Sin foco
                </button>
              </>
            ) : (
              <button type="button" className="fit-pildora" onClick={() => setEligiendo(true)}>
                {porDecidir ? "Elegir" : "Cambiar"}
              </button>
            )}
          </div>
        )}
      </div>

      <ul className="fit-marcas" aria-label="Días de la semana">
        {semana.map((d, i) => {
          const hecho = !porDecidir && d.hecho;
          return (
            <li key={d.fecha} className={[hecho ? "fit-si" : "", d.hoy ? "fit-ahora" : "", d.futuro ? "fit-va" : ""].join(" ").trim()}>
              <i aria-hidden="true">{hecho && <Icono de={Check} />}</i>
              <span aria-hidden="true">{d.hoy ? "Hoy" : LETRAS[i]}</span>
              <span className="sr-only">
                {NOMBRES[i]}
                {d.hoy ? " (hoy)" : ""}
                {hecho ? ": cumplido" : ""}
              </span>
            </li>
          );
        })}
      </ul>

      {eligiendo && ctx && (
        <Hoja etiqueta="Foco de la semana" onCerrar={() => setEligiendo(false)}>
          <header className="fit-hoja-foco">
            <h2>Tu foco</h2>
            <button type="button" aria-label="Cerrar" onClick={() => setEligiendo(false)}>
              <Icono de={X} />
            </button>
          </header>
          <ul className="px-5 pb-5">
            {HABITOS.map((h) => (
              <li key={h.id}>
                <button type="button" className="fit-linea" aria-pressed={!porDecidir && h.id === habito} onClick={() => decidir(h.id)}>
                  {mayuscula(h.texto(ctx))}
                  {!porDecidir && h.id === habito && <Icono de={Check} />}
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="fit-linea" onClick={() => decidir(null)}>
                <span className="text-tinta-media">Esta semana, sin foco</span>
              </button>
            </li>
          </ul>
        </Hoja>
      )}
    </section>
  );
}
