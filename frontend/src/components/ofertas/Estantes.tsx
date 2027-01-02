import { memo, useCallback, useState } from "react";
import { Check, Plus } from "lucide-react";
import Icono from "../Icono";
import type { Oferta } from "../../types";
import { useFigurita } from "../../utils/figurita";
import { formatearPesos } from "../../utils/formato";
import { nombreDeOferta } from "../../utils/ofertas";
import { nombreLegible } from "../../utils/texto";

/* Las ofertas en estantes, con su etiqueta de precio (openspec ofertas-en-una-pantalla). */

/* La foto se pide recien cuando esta por verse. */
function useCerca() {
  const [cerca, setCerca] = useState(() => typeof IntersectionObserver === "undefined");
  const ref = useCallback((elemento: Element | null) => {
    if (!elemento || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        observador.disconnect();
        setCerca(true);
      },
      { rootMargin: "400px 0px" },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);
  return { ref, cerca };
}

/** La foto recortada; sin foto, el nombre en letra de cartel, en el mismo lugar. */
export function FotoDeOferta({ oferta, cerca, grande = false }: { oferta: Oferta; cerca: boolean; grande?: boolean }) {
  const figurita = useFigurita(cerca ? oferta.id_producto : null, grande, grande ? 480 : 160);
  const [rota, setRota] = useState(false);
  const sinFoto = !oferta.id_producto || rota || (cerca && figurita === "sin-foto");
  if (sinFoto) {
    return (
      <span aria-hidden="true" data-sin-foto className={`cifra mb-2.5 line-clamp-3 self-center px-3.5 text-center break-words whitespace-normal uppercase text-[#2c6a1c] ${grande ? "text-[44px]" : "text-[34px]"}`}>
        {nombreLegible(oferta.nombre ?? oferta.descripcion, "")}
      </span>
    );
  }
  if (!figurita || figurita === "sin-foto") return null;
  return <img src={figurita.src} alt="" decoding="async" onError={() => setRota(true)} style={grande ? { maxWidth: 230, maxHeight: 176 } : undefined} />;
}

type Props = {
  oferta: Oferta;
  puesta: boolean;
  /** La linea de abajo: el super y la distancia en "Todos", o el precio anterior. */
  linea: string;
  aclaraciones: string;
  alAbrir: (o: Oferta) => void;
  alSumar: (o: Oferta, desde: Element | null) => void;
};

const Estante = memo(function Estante({ oferta, puesta, linea, aclaraciones, alAbrir, alSumar }: Props) {
  const { ref, cerca } = useCerca();
  const nombre = nombreDeOferta(oferta);
  return (
    <li ref={ref} className="relative flex min-w-0 flex-col">
      <button type="button" data-oferta onClick={() => alAbrir(oferta)} className="ofertas-abre flex w-full flex-1 flex-col text-left">
        <span className="ofertas-pared">
          <FotoDeOferta oferta={oferta} cerca={cerca} />
        </span>
        <span className="ofertas-estante">
          <span className="flex min-w-0 flex-1 flex-col rounded-b-lg bg-papel px-2.5 py-2.5 text-tinta">
            <span className="line-clamp-2 min-h-[2.56em] text-sm font-semibold leading-[1.28]">{nombre}</span>
            <span className="mt-2 flex items-end justify-between gap-1">
              <span className="ofertas-precio cifra text-[37px]">{formatearPesos(oferta.precio_promo)}</span>
              {/* Un super ausente tambien muestra productos a precio de lista. */}
              {oferta.descuento_pct > 0 && (
                <span className="ofertas-baja cifra rounded-[5px] bg-lima px-1.5 pt-1 pb-0.5 text-[21px] text-sobre-lima">−{Math.round(oferta.descuento_pct)}%</span>
              )}
            </span>
            <span className="mt-1.5 text-xs leading-4 text-tinta-media">{linea}</span>
            {aclaraciones && <span className="text-xs font-bold leading-4 text-tinta">{aclaraciones}</span>}
          </span>
        </span>
      </button>
      {oferta.id_producto && (
        <button
          type="button"
          aria-pressed={puesta}
          aria-label={`${puesta ? "Sacar de" : "Sumar a"} Mi compra: ${nombre}`}
          onClick={(e) => alSumar(oferta, e.currentTarget.parentElement?.querySelector(".ofertas-pared img") ?? null)}
          className="ofertas-suma absolute top-1.5 grid size-11 place-items-center"
        >
          <span className={`grid size-[38px] place-items-center rounded-full shadow-[0_1px_5px_rgb(20_10_60/0.22)] transition-[scale,background-color] duration-[140ms] ${puesta ? "bg-marca text-white" : "bg-white text-sobre-lima"}`}>
            <Icono de={puesta ? Check : Plus} />
          </span>
        </button>
      )}
    </li>
  );
});

export default function Estantes({
  ofertas,
  puestas,
  linea,
  aclaraciones,
  alAbrir,
  alSumar,
}: {
  ofertas: Oferta[];
  puestas: ReadonlySet<string>;
  linea: (o: Oferta) => string;
  aclaraciones: (o: Oferta) => string;
  alAbrir: Props["alAbrir"];
  alSumar: Props["alSumar"];
}) {
  return (
    <ul className="ofertas-estantes">
      {ofertas.map((o, i) => (
        <Estante
          key={`${o.id_producto ?? o.descripcion}-${i}`}
          oferta={o}
          puesta={!!o.id_producto && puestas.has(o.id_producto)}
          linea={linea(o)}
          aclaraciones={aclaraciones(o)}
          alAbrir={alAbrir}
          alSumar={alSumar}
        />
      ))}
      {ofertas.length % 2 === 1 && (
        <li aria-hidden="true" className="flex flex-col">
          <span className="ofertas-pared" />
          <span className="ofertas-estante" />
        </li>
      )}
    </ul>
  );
}
