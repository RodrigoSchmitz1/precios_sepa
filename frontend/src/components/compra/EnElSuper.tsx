import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent as Puntero } from "react";
import { ArrowLeft, Check, ChevronRight } from "lucide-react";
import { useLista } from "../../contexto/lista";
import type { ItemLista } from "../../types";
import { vibrar } from "../../utils/app/vibrar";
import { formatearPesos } from "../../utils/formato";
import { gondolaDe, GONDOLAS } from "../../utils/gondolas";
import FotoProducto from "../FotoProducto";
import Icono from "../Icono";
import NumeroQueGira from "../portada/NumeroQueGira";
import Changuito from "./Changuito";
import Terminar from "./Terminar";
import type { Plan } from "./usePlan";
import AvisoPreciosViejos from "../preciosViejos/AvisoPreciosViejos";

/*
  "Estoy en el super" (openspec mi-compra-con-buscar): filas enteras para tachar
  con una mano, por gondola con lo frio al final, y deslizar para terminar.
*/
export default function EnElSuper({
  plan,
  onAtras,
  onFicha,
  onTerminado,
}: {
  plan: Plan;
  onAtras: () => void;
  onFicha: (id: string) => void;
  onTerminado: (texto: string) => void;
}) {
  const { lista, tachar } = useLista();
  const [terminando, setTerminando] = useState(false);
  const tachados = lista.filter((i) => i.tachado);
  const llevas = tachados.reduce((s, i) => s + (plan.precioDe(i.id_producto) ?? 0) * i.cantidad, 0);

  // En dos, primero por super; adentro (y en uno solo), por gondola.
  const supers = plan.dos ? plan.dos.partes.map((p) => p.cadena) : [null];
  const grupos = supers.flatMap((cadena) =>
    GONDOLAS.map((gondola) => ({
      titulo: cadena ? `${cadena} · ${gondola}` : gondola,
      items: lista.filter((i) => (!cadena || plan.superDe(i.id_producto) === cadena) && gondolaDe(plan.categoriaDe(i)) === gondola),
    })).filter((g) => g.items.length > 0),
  );

  return (
    <div className="compra en-super">
      <div className="escena">
        <div className="flex items-center gap-1 pl-2.5 pr-5 pt-[calc(0.5rem+env(safe-area-inset-top))]">
          <button type="button" onClick={onAtras} aria-label="Atrás" className="grid size-11 place-items-center">
            <Icono de={ArrowLeft} />
          </button>
          <h1 className="text-lg font-extrabold">{plan.nombre || "En el súper"}</h1>
        </div>
        {plan.viejo && <AvisoPreciosViejos cadena={plan.viejo.cadena} fecha={plan.viejo.fecha_precio} className="mx-5 mt-1" />}
        <div className="llevas" aria-live="polite">
          <span>
            Llevás
            <span className="sr-only"> {formatearPesos(llevas)}.</span>
            <NumeroQueGira texto={formatearPesos(llevas)} className="!justify-start" />
          </span>
          <span className="pb-2 text-right">
            {tachados.length} de {lista.length}
            {plan.total !== null && <span className="block text-sm">de {formatearPesos(plan.total)}</span>}
          </span>
        </div>
        <Changuito cosas={tachados.map((i) => ({ id: i.id_producto, nombre: i.nombre, envase: plan.envaseDe(i.id_producto) }))} onTocar={onFicha} />
      </div>
      <div className="cuerpo-compra !pt-0">
        {grupos.map((g) => (
          <section key={g.titulo} aria-label={g.titulo}>
            <h2 className="gondola">{g.titulo}</h2>
            {g.items.map((i) => (
              <Fila key={i.id_producto} item={i} plan={plan} onTachar={() => tachar(i.id_producto)} />
            ))}
          </section>
        ))}
        {lista.length === 0 && <p className="py-6 font-semibold text-tinta-media">No queda nada en la lista.</p>}
      </div>
      <div className="pie-compra">
        <Deslizar texto="Deslizá para terminar" onFin={() => setTerminando(true)} />
      </div>
      {terminando && (
        <Terminar
          plan={plan}
          onCerrar={() => setTerminando(false)}
          onTerminado={(texto) => {
            setTerminando(false);
            onTerminado(texto);
          }}
        />
      )}
    </div>
  );
}

function Fila({ item, plan, onTachar }: { item: ItemLista; plan: Plan; onTachar: () => void }) {
  const precio = plan.precioDe(item.id_producto);
  const cadena = plan.superDe(item.id_producto);
  const detalle = [item.cantidad > 1 && `Llevá ${item.cantidad}`, cadena && precio === undefined && plan.r && `No está en ${cadena}`].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={Boolean(item.tachado)}
      aria-label={`${item.nombre}${item.cantidad > 1 ? `, ${item.cantidad}` : ""}, en el changuito`}
      className="tacha"
      onClick={() => {
        void vibrar();
        onTachar();
      }}
    >
      <span className="hueco" aria-hidden="true">
        <Icono de={Check} tam={22} />
      </span>
      <span className="mini" aria-hidden="true">
        <FotoProducto idProducto={item.id_producto} categoria={plan.categoriaDe(item)} tam={52} />
      </span>
      <span className="txt">
        <span className="nombre">{item.nombre}</span>
        {detalle && <small>{detalle}</small>}
      </span>
      {precio !== undefined && <span className="cifra">{formatearPesos(precio * item.cantidad)}</span>}
    </button>
  );
}

/** Hay que arrastrar casi hasta el final; con teclado o lector de pantalla, alcanza con apretarlo. */
function Deslizar({ texto, onFin }: { texto: string; onFin: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const desde = useRef<number | null>(null);
  const [x, setX] = useState(0);
  const tope = () => (caja.current?.clientWidth ?? 0) - 60;
  const alApretar = (e: Puntero<HTMLButtonElement>) => {
    desde.current = e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const alMover = (e: Puntero) => {
    if (desde.current !== null) setX(Math.min(Math.max(0, e.clientX - desde.current), tope()));
  };
  const alSoltar = () => {
    if (desde.current === null) return;
    desde.current = null;
    const llego = tope() > 0 && x > tope() * 0.72;
    setX(0);
    if (llego) onFin();
  };
  // Un clic sin puntero (Enter, espacio, lector de pantalla) trae detail 0.
  const alClic = (e: MouseEvent) => e.detail === 0 && onFin();
  return (
    <div ref={caja} className={`corre ${x === 0 ? "suelta" : ""}`} style={{ "--x": `${x}px` } as React.CSSProperties}>
      <div className="lleno" />
      <p aria-hidden="true">{texto}</p>
      <button
        type="button"
        aria-label="Terminar la compra"
        onPointerDown={alApretar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onClick={alClic}
        onKeyDown={(e: KeyboardEvent) => e.key === "Enter" && e.repeat && e.preventDefault()}
      >
        <Icono de={ChevronRight} />
      </button>
    </div>
  );
}
