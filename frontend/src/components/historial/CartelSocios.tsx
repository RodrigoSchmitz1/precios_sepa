import { useEffect, useState } from "react";
import { Link } from "react-router";
import { estadoDePuntos, type EstadoDePuntos } from "../../api/puntos";
import type { Gasto } from "../../types";
import { fundadoresAbiertos, leerGastosPropios, registrarFundador, textoFundador } from "../../utils/tuMes";
import { hoyEnArgentina } from "../../utils/gastos";
import { hayInicioDeSesion } from "../../utils/sesion";

/*
  El cartel de socios fundadores en Mis gastos (openspec socios-fundadores). Lo
  que promete y lo que no: ni montos, ni premios concretos, ni fechas.
*/
export default function CartelSocios({ gastos }: { gastos: Gasto[] }) {
  const [puntos, setPuntos] = useState<EstadoDePuntos | null>(null);
  useEffect(() => {
    let cancelado = false;
    estadoDePuntos().then((e) => !cancelado && setPuntos(e));
    return () => {
      cancelado = true;
    };
  }, []);
  // `gastos` cambia al guardar: ahi puede nacer el distintivo.
  const fundador = registrarFundador(gastos.length > 0 ? leerGastosPropios() : []);
  const cerrado = !fundadoresAbiertos(hoyEnArgentina());
  if (cerrado && !fundador) return null;
  return (
    <section aria-labelledby="titulo-socios" className="tarjeta p-5 mb-4">
      <h2 id="titulo-socios" className="text-base font-bold text-tinta">
        Socios fundadores: tu historial cuenta desde hoy
      </h2>
      <p className="text-sm text-tinta-media mt-1">Cuando lleguen premios de marcas, se ofrecen primero a quienes tienen más meses con su mes completo.</p>
      {puntos?.activo && !cerrado && hayInicioDeSesion() && <p className="text-sm text-tinta-media mt-1">Los socios fundadores suman el doble de {puntos.nombre.plural}.</p>}
      {fundador && <p className="text-sm font-bold text-marca mt-1">{textoFundador(fundador.desde)}</p>}
      <Link to="/mes" className="inline-flex items-center min-h-11 text-sm font-bold text-marca">
        Ver tu mes →
      </Link>
      <details className="text-sm text-tinta-media">
        <summary className="cursor-pointer min-h-11 flex items-center font-semibold">Más info</summary>
        <ul className="list-disc pl-5 space-y-1">
          <li>El historial no es dinero ni se canjea.</li>
          <li>Nada se comparte con marcas sin tu permiso, que te vamos a pedir aparte.</li>
          <li>Sin cuenta vive en este navegador: si borrás sus datos, se pierde. “Bajar a Excel” te guarda una copia de tus gastos.</li>
        </ul>
      </details>
    </section>
  );
}
