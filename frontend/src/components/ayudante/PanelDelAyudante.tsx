import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { COMO_SE_CALCULA } from "../../utils/ayudante/fuentes";
import { reactivarTodos } from "../../utils/ayudante/almacen";
import type { PreguntaId } from "../../utils/ayudante/consejos";
import { PREGUNTAS, entender, responder, textoDe, type Respuesta } from "../../utils/ayudante/preguntas";
import CaraDelAyudante from "./CaraDelAyudante";
import ElegirAyudante from "./ElegirAyudante";
import OpcionesParaAnotar from "./OpcionesParaAnotar";
import { useCtx, useEstadoAyudante } from "./useAyudante";

/*
  Preguntale al ayudante (openspec ayudante-fitness): botones con preguntas que se
  responden con tus datos, sin IA, y texto libre que se lleva a la pregunta mas
  parecida. Si no hay una parecida, ofrece los botones.
*/

const CHIP = "min-h-11 px-3 rounded-full border border-linea-fuerte bg-white text-sm font-semibold text-tinta text-left";

type Turno = { pregunta: string; respuesta: Respuesta } | { pregunta: string; noEntendi: PreguntaId[] };

export default function PanelDelAyudante({ inicial, onCerrar, antes }: { inicial?: PreguntaId; onCerrar: () => void; /** El consejo del dia, arriba de las preguntas. */ antes?: ReactNode }) {
  const ctx = useCtx();
  const [estado, cambiar] = useEstadoAyudante();
  const [texto, setTexto] = useState("");
  const [turno, setTurno] = useState<Turno | null>(null);
  const [cambiando, setCambiando] = useState(false);
  const [yaPregunto, setYaPregunto] = useState(false);

  const preguntar = (id: PreguntaId) => {
    if (!ctx) return;
    setTurno({ pregunta: textoDe(id), respuesta: responder(ctx, id) });
  };
  // La pregunta que abrio el panel (un boton del consejo) se responde una vez, cuando llegan las bases.
  if (ctx && inicial && !yaPregunto) {
    setYaPregunto(true);
    preguntar(inicial);
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio || !ctx) return;
    const r = entender(limpio);
    setTexto("");
    if (r.tipo === "una") setTurno({ pregunta: limpio, respuesta: responder(ctx, r.id) });
    else setTurno({ pregunta: limpio, noEntendi: r.tipo === "empate" ? r.ids : PREGUNTAS.map((p) => p.id) });
  };

  return (
    <section aria-label="Preguntale a tu ayudante" className="tarjeta p-4 mb-3">
      <div className="flex items-center gap-3 mb-3">
        <CaraDelAyudante estado={estado} humor={turno && "respuesta" in turno ? turno.respuesta.humor : "contenta"} tamano={72} />
        <h2 className="text-base font-bold text-tinta flex-1">{estado.apodo ? `¡Hola, ${estado.apodo}!` : "Preguntale a tu ayudante"}</h2>
        <button type="button" onClick={onCerrar} aria-label="Cerrar el panel" className="w-11 h-11 grid place-items-center text-xl text-tinta-media">
          ×
        </button>
      </div>
      {antes}
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Preguntas">
        {PREGUNTAS.map((p) => (
          <button key={p.id} type="button" disabled={!ctx} onClick={() => preguntar(p.id)} className={`${CHIP} disabled:opacity-50`}>
            {p.texto}
          </button>
        ))}
      </div>
      <form onSubmit={enviar} className="flex gap-2 mb-3">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={200}
          aria-label="Escribí tu pregunta"
          placeholder="O escribí tu pregunta"
          className="min-w-0 flex-1 rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta"
        />
        <button type="submit" disabled={!ctx || !texto.trim()} className="shrink-0 min-h-11 px-4 rounded-xl bg-tinta text-white text-sm font-bold disabled:opacity-50">
          Preguntar
        </button>
      </form>

      {turno && (
        <div role="status" aria-live="polite" className="rounded-2xl bg-marca-tenue px-3 py-3">
          <p className="text-xs text-tinta-suave mb-1">{turno.pregunta}</p>
          {"respuesta" in turno ? (
            <>
              <p className="text-sm text-tinta">{turno.respuesta.texto}</p>
              {turno.respuesta.lineas && turno.respuesta.lineas.length > 0 && (
                <ul className="list-disc pl-5 mt-1 text-sm text-tinta">
                  {turno.respuesta.lineas.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
              {turno.respuesta.opciones && turno.respuesta.opciones.length > 0 && <OpcionesParaAnotar opciones={turno.respuesta.opciones} momento="cena" />}
              {turno.respuesta.acciones?.map((a) =>
                a.tipo === "alimentos" ? (
                  <Link key={a.texto} to="/fitness/alimentos" className="inline-block mt-2 text-sm font-bold text-marca underline underline-offset-2 py-1.5">
                    {a.texto}
                  </Link>
                ) : null,
              )}
              {turno.respuesta.fuente && <p className="text-xs text-tinta-suave mt-2">Fuente: {turno.respuesta.fuente}</p>}
            </>
          ) : (
            <>
              <p className="text-sm text-tinta">{turno.noEntendi.length === PREGUNTAS.length ? "No sé responder eso todavía. Probá con alguna de estas:" : "Puede ser una de estas dos:"}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {turno.noEntendi.map((id) => (
                  <button key={id} type="button" onClick={() => preguntar(id)} className={CHIP}>
                    {textoDe(id)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <details className="mt-3">
        <summary className="text-sm font-bold text-marca cursor-pointer min-h-11 flex items-center">Cómo se calcula</summary>
        <ul className="flex flex-col gap-2 mt-1">
          {COMO_SE_CALCULA.map((f) => (
            <li key={f.id} className="text-sm text-tinta-media">
              <b className="text-tinta">{f.titulo}.</b> {f.como} <span className="text-tinta-suave">Fuente: {f.fuente}.</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-tinta-suave mt-2">Son hábitos generales, no una recomendación médica. Todo se calcula en tu teléfono, sin enviar tus comidas a ninguna IA.</p>
      </details>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        <button type="button" onClick={() => setCambiando(!cambiando)} aria-expanded={cambiando} className="text-sm font-bold text-marca underline underline-offset-2 py-1.5">
          Cambiar mascota o apodo
        </button>
        {estado.silenciados.length > 0 && (
          <button type="button" onClick={() => cambiar(reactivarTodos)} className="text-sm font-bold text-marca underline underline-offset-2 py-1.5">
            Volver a mostrar los consejos silenciados
          </button>
        )}
      </div>
      {cambiando && (
        <div className="mt-2">
          <ElegirAyudante
            estado={estado}
            onGuardar={(mascota, apodo) => {
              cambiar((e) => ({ ...e, mascota, apodo }));
              setCambiando(false);
            }}
            onCerrar={() => setCambiando(false)}
          />
        </div>
      )}
    </section>
  );
}
