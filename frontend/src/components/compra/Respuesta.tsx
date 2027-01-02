import { ChevronRight } from "lucide-react";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import { textoDePreciosViejos } from "../../utils/cadenasDeOtroDia";
import { formatearPesos } from "../../utils/formato";
import Icono from "../Icono";
import NumeroQueGira from "../portada/NumeroQueGira";
import { fraseDeRespuesta, nombreCorto } from "./nombres";
import { contraLaSiguiente, type Plan } from "./usePlan";

/*
  La respuesta de Mi compra: una sola (openspec mi-compra-con-buscar). Que
  conviene, cuanto sale y contra que; al tocarla, "¿Donde la compras?".
*/
function Pastilla({ plan }: { plan: Plan }) {
  const { lista } = useLista();
  const { cifra, opcion, conTarjeta, dos, eleccion, viejo } = plan;
  if (viejo) return <span className="pastilla lisa !whitespace-normal">{textoDePreciosViejos(viejo.cadena, viejo.fecha_precio)}</span>;
  if (!cifra || !opcion) return null;
  const conviene = cifra.orden[0];
  const nombreDe = (id: string) => nombreCorto(lista.find((i) => i.id_producto === id));
  const falta = (ids: string[]) => (ids.length === 0 ? "" : ids.length > 2 ? `sin ${ids.length} productos` : `sin ${ids.map(nombreDe).join(" ni ")}`);

  if (dos) {
    if (dos.ahorro >= 1) return <span className="pastilla">{formatearPesos(dos.ahorro)} menos que todo en {conviene.cadena.cadena}</span>;
    return <span className="pastilla lisa">Repartida en dos súper</span>;
  }
  if (conTarjeta?.conTarjeta && conTarjeta.mejor.promo) {
    return (
      <span className="pastilla lisa">
        Con {conTarjeta.mejor.promo.entidad}; sin promo {formatearPesos(conTarjeta.sinPromo.total)} en {conTarjeta.sinPromo.cadena}
      </span>
    );
  }
  if (eleccion && opcion !== conviene) {
    if (opcion.faltan.length > 0) return <span className="pastilla lisa">{falta(opcion.faltan).replace("sin", "Sin")}</span>;
    const menos = opcion.costo - conviene.costo;
    return menos >= 1 ? <span className="pastilla lisa">{conviene.cadena.cadena} sale {formatearPesos(menos)} menos</span> : null;
  }
  const siguiente = contraLaSiguiente(plan);
  const sin = falta(opcion.faltan);
  if (!siguiente || siguiente.diferencia < 1) return sin ? <span className="pastilla lisa">{sin.replace("sin", "Sin")}</span> : null;
  if (cifra.comparacion === "casi_igual") {
    return (
      <span className="pastilla lisa">
        Casi lo mismo que en {siguiente.cadena}
        {sin && `, ${sin}`}
      </span>
    );
  }
  return (
    <span className="pastilla">
      {formatearPesos(siguiente.diferencia)} menos que en {siguiente.cadena}
      {sin && `, pero ${sin}`}
    </span>
  );
}

export default function Respuesta({ plan, onDonde }: { plan: Plan; onDonde: () => void }) {
  const { lista } = useLista();
  const { zona } = useZona();

  if (lista.length === 0) {
    return (
      <div className="donde">
        <h1 className="vacio">¿Qué falta en casa?</h1>
        <p className="mt-2 font-semibold">Sumá productos y te decimos dónde conviene.</p>
      </div>
    );
  }
  if (plan.error) {
    return (
      <div className="donde" role="alert">
        <p className="frase">No pudimos traer los precios</p>
        <button type="button" onClick={plan.reintentar} className="pastilla lisa mt-3">
          Reintentar
        </button>
      </div>
    );
  }
  if (!plan.r) {
    return (
      <div className="donde" role="status">
        <p className="frase">Buscando dónde conviene…</p>
      </div>
    );
  }
  if ((plan.cifra || plan.viejo) && plan.total !== null) {
    const frase = fraseDeRespuesta(plan.nombre, Boolean(plan.eleccion));
    return (
      <>
        <h1 className="sr-only">Mi compra</h1>
        <button type="button" className="donde" onClick={onDonde} aria-busy={!plan.alDia}>
          <span className="frase">
            {frase}
            <Icono de={ChevronRight} />
          </span>
          <span className="sr-only">: {formatearPesos(plan.total)}. </span>
          <NumeroQueGira texto={formatearPesos(plan.total)} className="total !justify-start" />
          <Pastilla plan={plan} />
          <span className="sr-only">. ¿Dónde la comprás?</span>
        </button>
      </>
    );
  }
  // Sin un super que nombrar: sin zona, o la zona no tiene nada de la lista.
  return (
    <button type="button" className="donde" onClick={onDonde}>
      <span className="frase">
        {plan.nadaEnZona ? "Tu zona no tiene precios de esta lista" : zona ? "Ningún súper de tu zona tiene tu compra" : "Todas las cadenas"}
        <Icono de={ChevronRight} />
      </span>
      <span className="mt-2 block font-semibold">
        {zona ? "Mirá los precios de cada cadena." : "Elegí tu zona y te decimos cuál conviene, con las promos cerca."}
      </span>
    </button>
  );
}
