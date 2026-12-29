import { formatearPesos, mesEnPalabras, porcentajeEntero } from "../../utils/formato";
import type { CambioDeRubro, Comparacion } from "../../utils/tuMes";

/*
  Las dos comparaciones (openspec tu-mes-con-calendario): lo que en otro super
  salia menos y como viene el mes contra el anterior. Sin datos, no aparecen.
*/
/** La barra mas corta todavia tiene lugar para su rotulo y su cifra. */
const ANCHO_MINIMO = 62;

function Barra({ clase, rotulo, valor, mayor }: { clase: string; rotulo: string; valor: number; mayor: number }) {
  return (
    <div className={`barra-mes ${clase}`} style={{ "--ancho": `${Math.max(ANCHO_MINIMO, (valor / mayor) * 100)}%` } as React.CSSProperties}>
      <span className="truncate">{rotulo}</span> <span className="cifra">{formatearPesos(valor)}</span>
    </div>
  );
}

const TITULO = "mb-3 text-[21px] font-extrabold tracking-[-0.025em]";

export function SaliaMenos({ comparaciones }: { comparaciones: Comparacion[] }) {
  if (comparaciones.length === 0) return null;
  return (
    <section aria-labelledby="titulo-salia-menos" className="px-5 pt-8">
      <h2 id="titulo-salia-menos" className={TITULO}>
        En otro súper salía menos
      </h2>
      {comparaciones.map((c) => (
        <article key={c.clave} className="border-t border-linea pt-3.5 pb-4">
          <h3 className="flex items-baseline justify-between gap-3 font-bold">
            <span className="min-w-0">{c.nombre}</span>
            <span className="shrink-0 font-extrabold text-ahorro numero">{formatearPesos(c.diferencia)} menos</span>
          </h3>
          <Barra clase="barra-pagaste" rotulo="Pagaste" valor={c.pagado} mayor={c.pagado} />
          <Barra clase="barra-otra" rotulo={`En ${c.cadena}`} valor={c.total} mayor={c.pagado} />
        </article>
      ))}
      <p className="text-[13px] text-tinta-media">Las otras cadenas se comparan con sus precios de lista de hoy.</p>
    </section>
  );
}

export function ContraElMesAnterior({ cambios, mes, anterior, hasta }: { cambios: CambioDeRubro[]; mes: string; anterior: string; hasta: number }) {
  if (cambios.length === 0) return null;
  const ahora = mesEnPalabras(`${mes}-01`);
  const antes = mesEnPalabras(`${anterior}-01`);
  const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return (
    <section aria-labelledby="titulo-contra" className="px-5 pt-8">
      <h2 id="titulo-contra" className={TITULO}>
        Contra {antes}
      </h2>
      {cambios.map((c) => {
        const mayor = Math.max(c.ahora, c.antes);
        return (
          <article key={c.rubro} className="border-t border-linea pt-3.5 pb-4">
            <h3 className="flex items-baseline justify-between gap-3 font-bold">
              <span className="min-w-0">{c.rubro}</span>
              <span className="shrink-0 font-extrabold numero">
                {porcentajeEntero(Math.abs(c.porcentaje))} {c.porcentaje > 0 ? "más" : "menos"}
              </span>
            </h3>
            <Barra clase="barra-ahora" rotulo={conMayuscula(ahora)} valor={c.ahora} mayor={mayor} />
            <Barra clase="barra-antes" rotulo={conMayuscula(antes)} valor={c.antes} mayor={mayor} />
          </article>
        );
      })}
      <p className="text-[13px] text-tinta-media">Del 1 al {hasta} de cada mes.</p>
    </section>
  );
}
