import { guardarMetas } from "../../utils/comidasGuardadas";
import { formatearNumero } from "../../utils/formato";
import { DIAS_PARA_AJUSTE, KCAL_POR_KILO, comoMetas, type Ajuste } from "../../utils/objetivo";

/*
  Ajuste con tus datos (openspec objetivo-y-progreso): si el gasto real difiere
  del que uso la meta, propone cambiarla con la cuenta a la vista. No cambia
  nada sin el OK de la persona.
*/

const n = (v: number) => formatearNumero(Math.round(v));

export default function AvisoDeAjuste({ ajuste, onAjustada, onDejarla }: { ajuste: Ajuste; onAjustada: () => void; onDejarla: () => void }) {
  const { real, usado, propuesta } = ajuste;
  const sube = propuesta.kcal > usado;
  const cambio = real.cambio === 0 ? "se mantuvo" : `${real.cambio < 0 ? "bajó" : "subió"} ${formatearNumero(Math.abs(real.cambio))} kg`;
  return (
    <section aria-label="Ajustar tu meta" className="rounded-2xl bg-marca-tenue border border-marca-borde p-4 mb-3 space-y-2">
      <h2 className="text-base font-bold text-tinta">
        Tu cuerpo gasta {sube ? "más" : "menos"} de lo estimado: ¿ajustamos tu meta?
      </h2>
      <p className="text-sm text-tinta">
        En {real.periodo} días ({real.dias} con peso y comidas anotados) comiste <b className="numero">{n(real.promedio)} kcal</b> en promedio y tu peso {cambio}.
      </p>
      <p className="text-xs text-tinta-media leading-relaxed">
        La cuenta: {n(real.promedio)} {real.cambio <= 0 ? "+" : "−"} {formatearNumero(Math.abs(real.cambio))} kg × {formatearNumero(KCAL_POR_KILO)} kcal por kilo ÷ {real.periodo} días ={" "}
        <b className="numero">{n(real.gasto)} kcal</b> por día. Tu meta usaba {n(usado)}. Es una estimación: con menos de {DIAS_PARA_AJUSTE} días no se calcula.
      </p>
      <p className="text-sm text-tinta">
        Meta propuesta: <b className="numero">{n(propuesta.kcal)} kcal</b>, <span className="numero">{n(propuesta.proteinas)} g</span> de proteína.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            guardarMetas(comoMetas(propuesta));
            onAjustada();
          }}
          className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11"
        >
          Ajustar mi meta
        </button>
        <button type="button" onClick={onDejarla} className="text-sm font-bold text-tinta underline underline-offset-2 py-1.5">
          Dejarla como está
        </button>
      </div>
    </section>
  );
}
