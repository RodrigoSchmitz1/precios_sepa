import { useColorDeFitness } from "./colorDeFitness";

/*
  Lo que se ve mientras baja una pestaña de Fitness: la forma de lo que viene
  (el escenario y sus discos), latiendo despacio. Con "reducir movimiento" del
  sistema queda quieto.
*/
const LATE = "animate-pulse motion-reduce:animate-none";
const BLOQUE = `rounded-2xl bg-linea ${LATE}`;

/* Progreso y Alimentos tienen otro escenario que Hoy: su fondo, su color de texto y su alto. */
const OTRAS = {
  progreso: { fondo: "#ffc62e", sobre: "#17142e", alto: undefined, clase: "fit-foco" },
  alimentos: { fondo: "#ff9ed2", sobre: "#17142e", alto: 410, clase: "" },
};

export default function EsqueletoDeFitness({ pestana = "hoy" }: { pestana?: "hoy" | "progreso" | "alimentos" }) {
  const otra = pestana === "hoy" ? null : OTRAS[pestana];
  useColorDeFitness(otra?.sobre ?? "#17142e");
  if (otra) {
    return (
      <div role="status" aria-label="Cargando">
        <div className={`fit-escena px-5 pt-16 ${otra.clase}`} style={{ background: otra.fondo, height: otra.alto }}>
          <div className={`h-20 w-3/4 rounded-3xl bg-white/30 ${LATE}`} />
          <div className={`mt-4 h-5 w-1/2 rounded-full bg-white/30 ${LATE}`} />
        </div>
        <div className="fit-abajo space-y-3">
          <div className={`${BLOQUE} h-8 w-2/3`} />
          <div className={`${BLOQUE} h-16`} />
        </div>
      </div>
    );
  }
  return (
    <div role="status" aria-label="Cargando">
      <div className="fit-escena fit-hoy" style={{ background: "#d5cdfb" }}>
        <div className={`mx-auto mt-14 h-24 w-56 rounded-3xl bg-white/50 ${LATE}`} />
        <div className="fit-discos">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`mx-auto mb-5 h-14 w-14 rounded-full bg-white/50 ${LATE}`} />
          ))}
        </div>
      </div>
      <div className="fit-abajo space-y-3">
        <div className={`${BLOQUE} h-8 w-2/3`} />
        <div className={`${BLOQUE} h-16`} />
      </div>
    </div>
  );
}
