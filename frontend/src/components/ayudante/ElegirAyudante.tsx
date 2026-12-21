import { useState } from "react";
import { MAX_APODO, type EstadoAyudante, type Mascota as TipoElegido } from "../../utils/ayudante/almacen";
import Mascota from "./Mascota";

/*
  Elegir el ayudante (openspec ayudante-fitness): el gorila, la coneja o "Sin
  mascota", y como quiere que le digan. Se ofrece la primera vez que se abre Fitness y se puede
  cambiar despues.
*/

const OPCIONES: { id: TipoElegido; texto: string }[] = [
  { id: "gorila", texto: "Gorila" },
  { id: "coneja", texto: "Coneja" },
  { id: "ninguna", texto: "Sin mascota" },
];

export default function ElegirAyudante({ estado, onGuardar, onCerrar }: { estado: EstadoAyudante; onGuardar: (mascota: TipoElegido, apodo: string) => void; onCerrar?: () => void }) {
  const [mascota, setMascota] = useState<TipoElegido>(estado.mascota ?? "coneja");
  const [apodo, setApodo] = useState(estado.apodo);
  return (
    <section aria-label="Elegí tu ayudante" className="tarjeta p-4 mb-3">
      <h2 className="text-base font-bold text-tinta">Elegí tu ayudante</h2>
      <p className="text-sm text-tinta-media mb-3">Te acompaña con consejos que salen de lo que anotás. Siempre con buena onda.</p>
      <div role="radiogroup" aria-label="Mascota" className="grid grid-cols-3 gap-2 mb-3">
        {OPCIONES.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={mascota === o.id}
            onClick={() => setMascota(o.id)}
            className={`rounded-2xl border p-2 flex flex-col items-center gap-1 min-h-11 ${mascota === o.id ? "border-marca bg-marca-tenue" : "border-linea-fuerte bg-papel"}`}
          >
            {o.id === "ninguna" ? <span className="h-28 grid place-items-center text-2xl" aria-hidden="true">–</span> : <Mascota tipo={o.id} humor="contenta" tamano={112} titulo={`${o.texto}, sonriendo con su musculosa de Changuito`} />}
            <span className="text-sm font-semibold text-tinta">{o.texto}</span>
          </button>
        ))}
      </div>
      <label className="block text-sm text-tinta mb-3">
        ¿Cómo querés que te diga?
        <input
          value={apodo}
          maxLength={MAX_APODO}
          placeholder="Tu apodo"
          autoComplete="nickname"
          onChange={(e) => setApodo(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta"
        />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onGuardar(mascota, apodo)} className="min-h-11 px-4 rounded-xl bg-tinta text-white text-sm font-bold">
          {mascota === "ninguna" ? "Seguir sin mascota" : "Listo"}
        </button>
        {onCerrar && (
          <button type="button" onClick={onCerrar} className="min-h-11 px-2 text-sm font-semibold text-tinta-media underline underline-offset-2">
            Cancelar
          </button>
        )}
      </div>
    </section>
  );
}
