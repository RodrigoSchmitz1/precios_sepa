import { useRef, useState } from "react";
import { proximosPagos, type ConsumoTarjeta, type TarjetaCredito } from "../../utils/tarjetaCredito";
import TarjetaDibujada, { type ProximoPago } from "./TarjetaDibujada";

/* Las tarjetas de la persona, de a una: se pasan deslizando o tocando los puntos. */
export default function Carrusel({ tarjetas, consumos, mesActual }: { tarjetas: TarjetaCredito[]; consumos: ConsumoTarjeta[]; mesActual: string }) {
  const tira = useRef<HTMLUListElement>(null);
  const [actual, setActual] = useState(0);
  const meses = proximosPagos(consumos, tarjetas, mesActual);
  const proximo = (id: string): ProximoPago | null => {
    for (const m of meses) {
      const t = m.porTarjeta.find((x) => x.tarjeta.id === id);
      if (t) return { mes: m.mes, pesos: t.pesos, dolares: t.dolares };
    }
    return null;
  };
  /** Cuanto hay que deslizar para que la tarjeta `i` quede al principio. */
  const posicion = (i: number) => {
    const hijos = tira.current!.children as HTMLCollectionOf<HTMLElement>;
    return hijos[i].offsetLeft - hijos[0].offsetLeft;
  };
  const alDeslizar = () => {
    const x = tira.current!.scrollLeft;
    // Al final de la tira la ultima no llega al borde: manda el tope.
    const tope = tira.current!.scrollWidth - tira.current!.clientWidth;
    if (tope > 0 && x >= tope - 2) return setActual(tarjetas.length - 1);
    let cerca = 0;
    for (let i = 1; i < tarjetas.length; i++) if (Math.abs(posicion(i) - x) < Math.abs(posicion(cerca) - x)) cerca = i;
    setActual(cerca);
  };

  return (
    <section aria-label="Tus tarjetas dibujadas" className="mb-4">
      <ul ref={tira} onScroll={alDeslizar} className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2">
        {tarjetas.map((t, i) => (
          <li key={t.id} className={`shrink-0 snap-start max-w-sm ${tarjetas.length > 1 ? "w-[88%]" : "w-full mx-auto"}`}>
            <TarjetaDibujada tarjeta={t} indice={i} pago={proximo(t.id)} mesActual={mesActual} />
          </li>
        ))}
      </ul>
      {tarjetas.length > 1 && (
        <div className="flex justify-center gap-1">
          {tarjetas.map((t, i) => (
            <button
              key={t.id}
              type="button"
              aria-label={`Ver ${t.nombre}`}
              aria-current={i === actual}
              onClick={() => {
                setActual(i);
                tira.current?.scrollTo?.({ left: posicion(i), behavior: "smooth" });
              }}
              className="w-7 h-7 grid place-items-center"
            >
              <span aria-hidden="true" className={`block h-2 rounded-full ${i === actual ? "w-5 bg-marca" : "w-2 bg-linea-fuerte"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
