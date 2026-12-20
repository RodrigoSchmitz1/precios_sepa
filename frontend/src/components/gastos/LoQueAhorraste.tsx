import { formatearPesos } from "../../utils/formato";
import ComoSeCalcula from "../paneles/ComoSeCalcula";

/*
  "Lo que ahorraste" (openspec diseno-v2): lo primero de Mis gastos. Promos de
  gondola de tus tickets y promos de tu banco o billetera (cuando dijiste con
  que pagaste), en una barra, y cuanto mas podias ahorrar. Con
  la diferencia contra la cadena mas cara de la zona (openspec ahorro-por-ticket).
*/
export default function LoQueAhorraste({
  gondola,
  banco,
  zona = 0,
  conPago,
  podias,
}: {
  gondola: number;
  banco: number;
  /** Contra la cadena mas cara de la zona, guardado con cada ticket. */
  zona?: number;
  /** Cuantos gastos del mes dicen con que se pago. */
  conPago: number;
  podias: number | null;
}) {
  const total = gondola + banco + zona;
  return (
    <section className="tarjeta p-5 sm:p-6 mb-4" aria-labelledby="titulo-ahorro">
      <h2 id="titulo-ahorro" className="text-base font-bold text-tinta mb-1 flex items-baseline justify-between gap-2">
        Lo que ahorraste
        <span className="text-xs font-semibold text-tinta-suave">este mes</span>
      </h2>
      <p className="text-3xl font-extrabold text-ahorro numero tracking-tight">{formatearPesos(total)}</p>
      {total > 0 && (
        <div className="flex h-3.5 rounded-full overflow-hidden my-3" aria-hidden="true">
          {gondola > 0 && <span className="bg-ahorro" style={{ flex: gondola }} />}
          {banco > 0 && <span className="bg-marca" style={{ flex: banco }} />}
          {zona > 0 && <span className="bg-tinta-media" style={{ flex: zona }} />}
        </div>
      )}
      <dl className="grid gap-1.5 text-sm">
        {zona > 0 && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-tinta-media" />
            <dt className="flex-1 text-tinta-media">Frente al súper más caro de tu zona</dt>
            <dd className="font-bold text-tinta numero">{formatearPesos(zona)}</dd>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-ahorro" />
          <dt className="flex-1 text-tinta-media">Promos de góndola (de tus tickets)</dt>
          <dd className="font-bold text-tinta numero">{formatearPesos(gondola)}</dd>
        </div>
        {(conPago > 0 || banco > 0) && (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-marca" />
            <dt className="flex-1 text-tinta-media">Promos de tu banco o billetera</dt>
            <dd className="font-bold text-tinta numero">{formatearPesos(banco)}</dd>
          </div>
        )}
      </dl>
      {/* Una sola frase: cuanto mas podias o, si no se sabe, como sumar lo del banco. */}
      {conPago === 0 && !(podias !== null && podias >= 1) && (
        <p className="text-xs text-tinta-suave mt-2">Al cargar un gasto, decí con qué pagaste y sumamos lo que te ahorró tu banco.</p>
      )}
      {podias !== null && podias >= 1 && (
        <>
          <p className="text-sm text-tinta-media mt-3">
            Podías ahorrar <strong className="text-tinta numero">{formatearPesos(podias)} más</strong>.
          </p>
          <ComoSeCalcula>
            <p>Comprando en el súper más barato de tu zona con la mejor promo de tus tarjetas, a precio de lista.</p>
          </ComoSeCalcula>
        </>
      )}
    </section>
  );
}
