import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { formatearPesos, porcentajeEntero } from "../../utils/formato";
import type { Lamina } from "../../utils/laminas";
import { anchoDeCifra } from "../../utils/anchoDeCifra";

/*
  La pila de laminas (openspec gastos-y-tarjetas-con-estilo-nuevo): una por
  rubro, mas alta cuanto mas se gasto. Todas miden lo mismo y solo se corren con
  transform, la siguiente tapa a la anterior: asi moverlas no obliga a
  recalcular la pagina. El alto del contenedor cambia una vez por movimiento,
  antes si crece y despues si se achica.

  Ideas de "Web3 Bento" (romanvasnev) y "Hover Stack" (hyperiux), de 21st.dev
  (MIT), reescritas.
*/
const ALTO_MINIMO = 56;
const ALTO_DE_LA_PARTE = 160;
/** Aire bajo el contenido de la abierta: lo tapa el borde redondo de la siguiente. */
const AIRE = 26;
const COLA = 14;
const MOVIMIENTO_MS = 500;

export default function Pila({ laminas, abierta, onAbrir, dentro }: {
  laminas: Lamina[];
  abierta: string | null;
  onAbrir: (clave: string | null) => void;
  dentro: (lamina: Lamina) => ReactNode;
}) {
  const base = useId();
  const pila = useRef<HTMLDivElement>(null);
  const contenidos = useRef(new Map<string, HTMLElement>());
  const cabezas = useRef(new Map<string, HTMLElement>());
  // La que se esta cerrando conserva su contenido mientras dura el movimiento.
  const [saliendo, setSaliendo] = useState<string | null>(null);
  const [anterior, setAnterior] = useState(abierta);
  if (anterior !== abierta) {
    setAnterior(abierta);
    setSaliendo(anterior);
  }
  useEffect(() => {
    if (!saliendo) return;
    const t = window.setTimeout(() => setSaliendo(null), MOVIMIENTO_MS);
    return () => window.clearTimeout(t);
  }, [saliendo]);

  const [medida, setMedida] = useState(0);
  const altoCerrada = (l: Lamina) => Math.round(ALTO_MINIMO + l.parte * ALTO_DE_LA_PARTE);
  const altos = laminas.map((l) => (l.clave === abierta && medida > 0 ? medida : altoCerrada(l)));
  const posiciones = altos.map((_, i) => altos.slice(0, i).reduce((s, a) => s + a, 0));
  const total = altos.reduce((s, a) => s + a, 0) + COLA;

  // El alto de la abierta: su cabecera mas lo de adentro, que puede cambiar solo (un movimiento que se despliega).
  useLayoutEffect(() => {
    const contenido = abierta ? contenidos.current.get(abierta) : undefined;
    const cabeza = abierta ? cabezas.current.get(abierta) : undefined;
    const medir = () => {
      const alto = contenido && cabeza ? cabeza.offsetHeight + contenido.offsetHeight : 0;
      setMedida(alto > 0 ? alto + AIRE : 0);
    };
    medir();
    if (!contenido || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(contenido);
    return () => observador.disconnect();
  }, [abierta]);

  const [alto, setAlto] = useState(total);
  if (total > alto) setAlto(total);
  useEffect(() => {
    if (total >= alto) return;
    const t = window.setTimeout(() => setAlto(total), MOVIMIENTO_MS);
    return () => window.clearTimeout(t);
  }, [total, alto]);

  const alTocar = (clave: string) => {
    const nueva = clave === abierta ? null : clave;
    onAbrir(nueva);
    if (!nueva) return;
    // La deja cerca del borde de arriba, donde va a quedar cuando las demas se corran.
    const caja = pila.current?.getBoundingClientRect();
    if (!caja || caja.height === 0) return;
    const antes = laminas.slice(0, laminas.findIndex((l) => l.clave === nueva)).reduce((s, l) => s + altoCerrada(l), 0);
    const suave = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: caja.top + antes - 90, behavior: suave ? "smooth" : "auto" });
  };

  return (
    <div ref={pila} data-pila className="relative overflow-hidden rounded-t-[26px]" style={{ height: alto, contain: "layout paint" }}>
      {laminas.map((l, i) => {
        const esta = l.clave === abierta;
        const conContenido = esta || l.clave === saliendo;
        const id = `${base}-${i}`;
        return (
          <section
            key={l.clave}
            data-lamina={l.clave}
            className={`lamina tono-${l.tono} absolute inset-x-0 top-0 h-full rounded-t-[26px] transition-transform duration-500 ease-[var(--hoja)] motion-reduce:transition-none`}
            style={{ zIndex: i, transform: `translateY(${posiciones[i]}px)`, contain: "layout paint" }}
          >
            <button
              type="button"
              ref={(e) => void (e ? cabezas.current.set(l.clave, e) : cabezas.current.delete(l.clave))}
              aria-expanded={esta}
              aria-controls={id}
              onClick={() => alTocar(l.clave)}
              className="@container flex w-full items-start justify-between gap-3 px-5 py-[15px] text-left -outline-offset-4"
            >
              <span className="min-w-[7rem] flex-1">
                <span className="block text-[17px] font-extrabold leading-tight tracking-[-0.01em] break-words">{l.nombre}</span>
                <span className="block text-[13px] font-semibold">
                  {porcentajeEntero(l.parte)}
                  {l.parte > 0.12 && l.gastos.length > 0 && l.tipo !== "producto" && l.tipo !== "sin-detalle" &&
                    ` · ${l.gastos.length} ${l.tipo === "super" ? (l.gastos.length === 1 ? "compra" : "compras") : l.gastos.length === 1 ? "gasto" : "gastos"}`}
                </span>
              </span>
              <span className="cifra pt-[3px] !leading-[0.8]" // El nombre se queda con su lugar: la cifra usa a lo sumo lo que sobra.
                style={{ fontSize: `min(${Math.round(32 + Math.sqrt(l.parte) * 40)}px, calc((100cqw - 7.75rem) / ${anchoDeCifra(formatearPesos(l.total))}))` }}>
                {formatearPesos(l.total)}
              </span>
            </button>
            <div
              id={id}
              ref={(e) => void (e ? contenidos.current.set(l.clave, e) : contenidos.current.delete(l.clave))}
              inert={!esta}
              className={`px-5 pt-0.5 transition-opacity duration-300 motion-reduce:transition-none ${esta ? "opacity-100 delay-150" : "opacity-0"}`}
            >
              {conContenido && dentro(l)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
