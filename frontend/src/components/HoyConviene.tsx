import { Link } from "react-router";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import type { EstadoVidriera } from "../contexto/useVidriera";
import { useZona } from "../contexto/zona";
import { formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import { ofertasDeHoy } from "../utils/hoyConviene";
import { useTarjetas } from "../utils/tarjetas";
import { nombreLegible } from "../utils/texto";

/*
  Tres ofertas del dia cerca, con la promo de tu banco (openspec
  portada-del-ahorro). Compactas y apiladas: las tres entran en la primera
  pantalla del celular. No calcula un precio final con el banco: los topes y
  minimos lo harian inexacto.
*/
function HoyConviene({ vidriera }: Pick<EstadoVidriera, "vidriera">) {
  const bancarias = usePromosBancarias();
  const tarjetas = useTarjetas();
  const { zona, previa, lista } = useZona();
  if (!vidriera || vidriera.fuertes.length === 0) return null;
  const promos = bancarias && bancarias !== "error" ? bancarias.promos : [];
  const filas = ofertasDeHoy(vidriera.fuertes, promos, tarjetas, hoyEnArgentina());
  const conZona = Boolean(lista ? zona : previa);

  return (
    <section aria-labelledby="titulo-hoy-conviene" className="text-white">
      <h2 id="titulo-hoy-conviene" className="font-display text-xl mb-2">
        Hoy conviene <span className="text-sm font-semibold text-white/85">{conZona ? "cerca tuyo" : "en todo el país"}</span>
      </h2>
      <ul className="space-y-2">
        {filas.map(({ promo, banco }, i) => {
          const contenido = (
            <>
              <span className="shrink-0 rounded-lg bg-ahorro-tenue text-ahorro text-sm font-extrabold px-2 py-0.5">
                −{Math.round(promo.descuento_pct)}%
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{nombreLegible(promo.nombre ?? promo.descripcion, promo.marca)}</span>
                <span className="block truncate text-xs text-tinta-media">
                  {promo.cadena}
                  {promo.condicion && ` · ${promo.condicion}`}
                  {promo.requiere_compra_multiple && " · llevando varios"}
                  {banco && <strong className="font-semibold text-ahorro"> · {banco.porcentaje}% con {banco.entidad}</strong>}
                </span>
              </span>
              <span className="shrink-0 font-display text-lg numero">{formatearPesos(promo.precio_promo)}</span>
            </>
          );
          const clase = "flex items-center gap-2.5 rounded-2xl bg-papel text-tinta px-3 py-2";
          return (
            <li key={`${promo.id_producto}-${i}`}>
              {promo.id_producto ? (
                <Link to={`/mismo-producto?p=${encodeURIComponent(promo.id_producto)}`} className={clase}>
                  {contenido}
                </Link>
              ) : (
                <div className={clase}>{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default HoyConviene;
