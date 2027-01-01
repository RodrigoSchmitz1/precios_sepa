import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ShoppingCart } from "lucide-react";
import Hoja from "../Hoja";
import Icono from "../Icono";
import HojaDeAviso from "./HojaDeAviso";
import { diaDe, porcentaje } from "./textos";
import { useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { useCadenasDeOtroDia } from "../../contexto/useCadenasAusentes";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { useTopeRestante } from "../../contexto/useTopeRestante";
import type { PromoBancaria } from "../../types";
import { cambiarAviso } from "../../utils/avisoGuardado";
import { formatearPesos } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { familiaDeSuper } from "../../utils/lineaDeAviso";
import { nombreCadena } from "../../utils/nombres";
import { fechaCorta } from "../../utils/promosBancarias";
import { esPeriodo, textoPeriodo } from "../../utils/topes";

/*
  La promo que abre el aviso (openspec aviso-de-promo-bancaria): /?aviso=<id>&
  dia=<fecha>. Todo lo que hay que saber antes de pagar, y a donde seguir.
*/
const SECUNDARIO = "min-h-12 w-full text-center font-extrabold text-tinta-media";
const PRINCIPAL = "mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-[17px] bg-marca text-[17px] font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97]";

function pagina(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "la cadena";
  }
}

export default function PromoDelAviso() {
  const [parametros, setParametros] = useSearchParams();
  const id = parametros.get("aviso");
  if (!id) return null;
  const cerrar = () =>
    setParametros(
      (p) => {
        const nuevos = new URLSearchParams(p);
        nuevos.delete("aviso");
        nuevos.delete("dia");
        return nuevos;
      },
      { replace: true },
    );
  return <Abierta key={id} id={id} dia={parametros.get("dia")} onCerrar={cerrar} />;
}

function Abierta({ id, dia, onCerrar }: { id: string; dia: string | null; onCerrar: () => void }) {
  const respuesta = usePromosBancarias();
  const datos = useAvisoDePromo();
  const [ajustes, setAjustes] = useState(false);

  if (ajustes) return <HojaDeAviso datos={datos} vista="ajustes" alCambiarVista={() => {}} alActivar={() => {}} onCerrar={onCerrar} />;

  const cargando = respuesta === null;
  const promo = datos.promos?.find((p) => p.id === id) ?? null;
  const fecha = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : null;
  const esHoy = !fecha || fecha === hoyEnArgentina();

  if (!promo) {
    return (
      <Hoja titulo="La promo del aviso" onCerrar={onCerrar}>
        <p role="status" className="text-[15px] font-semibold text-tinta-media">
          {cargando ? "Cargando la promo…" : respuesta === "error" ? "No pudimos traer la promo. Revisá la conexión y tocá el aviso de nuevo." : "Esa promo ya no está cargada."}
        </p>
        <button type="button" className={PRINCIPAL} onClick={onCerrar}>
          Entendido
        </button>
      </Hoja>
    );
  }
  return (
    <Hoja titulo={esHoy ? "La promo de hoy" : `La promo del ${diaDe(fecha!)}`} onCerrar={onCerrar}>
      <Detalle promo={promo} datos={datos} fecha={fecha} esHoy={esHoy} onCerrar={onCerrar} alSacar={() => setAjustes(true)} />
    </Hoja>
  );
}

function Detalle({ promo, datos, fecha, esHoy, onCerrar, alSacar }: {
  promo: PromoBancaria;
  datos: ReturnType<typeof useAvisoDePromo>;
  fecha: string | null;
  esHoy: boolean;
  onCerrar: () => void;
  alSacar: () => void;
}) {
  const navegar = useNavigate();
  const topeRestante = useTopeRestante();
  const deOtroDia = useCadenasDeOtroDia();
  // El super del aviso: uno de los elegidos; si ya no, uno de la zona.
  const cadena =
    promo.cadenas.find((c) => datos.prefs.cadenas.includes(c)) ?? promo.cadenas.find((c) => datos.zona?.cadenas.includes(c)) ?? promo.cadenas[0];
  const nombre = nombreCadena(cadena);
  const sinPrecios = (deOtroDia?.ausentes ?? []).some((a) => nombreCadena(a.cadena) === nombre);
  const queda = datos.tarjetas.entidades.includes(promo.entidad) ? topeRestante(promo) : null;
  const periodo = { compra: "por compra", dia: "por día", semana: "por semana", mes: "por mes" }[promo.tope_periodo ?? "compra"];
  const datosDeLaPromo: [string, string][] = [
    ["Cómo", promo.tipo === "reintegro" ? "Te lo devuelven después" : "Descuento en caja"],
    ["Tope", promo.tope ? `${formatearPesos(promo.tope)} ${periodo}` : "No lo informa"],
    ...(promo.compra_minima ? [["Compra mínima", formatearPesos(promo.compra_minima)] as [string, string]] : []),
    ...(promo.rubros?.length ? [["En qué", promo.rubros.join(", ")] as [string, string]] : []),
    ...(promo.segmento ? [["Para", promo.segmento] as [string, string]] : []),
  ];
  return (
    <>
      {!esHoy && fecha! < hoyEnArgentina() && (
        <p role="status" className="mb-2 rounded-xl bg-aviso-tenue px-3 py-2 text-sm font-bold text-aviso">
          Esta promo era del {diaDe(fecha!)} {fechaCorta(fecha!)}.
        </p>
      )}
      <div className="-mx-5 flex items-end gap-3.5 bg-campo px-5 pb-5 pt-4 text-white">
        <span className="cifra text-[112px] leading-[0.86] text-lima max-[350px]:text-[92px]">{porcentaje(promo.porcentaje)}%</span>
        <p className="pb-1 text-[22px] font-extrabold leading-[1.1] tracking-[-0.03em] max-[350px]:text-[19px]">
          en {nombre}
          <br />
          con {promo.entidad}
        </p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
        {datosDeLaPromo.map(([t, d]) => (
          <div key={t} className="min-w-0">
            <dt className="text-[13.5px] font-semibold text-tinta-media">{t}</dt>
            <dd className="mt-0.5 font-extrabold leading-tight">{d}</dd>
          </div>
        ))}
      </dl>
      {queda !== null && promo.tope && esPeriodo(promo.tope_periodo) && queda < promo.tope && (
        <p className="mt-3 text-sm font-bold text-ahorro">
          {queda > 0 ? `Te quedan ${formatearPesos(queda)} de ${formatearPesos(promo.tope)} ${textoPeriodo(promo.tope_periodo)}` : `Ya usaste el tope de ${textoPeriodo(promo.tope_periodo)}`}
          <span className="block font-semibold text-tinta-media">según los gastos que anotaste en Changuito</span>
        </p>
      )}
      {promo.nota && <p className="mt-3 text-sm font-semibold text-tinta-media">{promo.nota}</p>}
      <p className="mt-3 text-[13px] font-semibold text-tinta-media">
        Según{" "}
        <a href={promo.fuente} target="_blank" rel="noreferrer" className="inline-block py-1 underline underline-offset-2">
          {pagina(promo.fuente)}
        </a>
        , revisada el {fechaCorta(promo.revisada)}. Confirmá en la app de tu banco o billetera antes de pagar.
      </p>
      {sinPrecios ? (
        <>
          <p role="status" className="mt-4 text-[15px] font-bold">Hoy no hay precios de {nombre}.</p>
          <button type="button" className={PRINCIPAL} onClick={onCerrar}>
            Entendido
          </button>
        </>
      ) : (
        <button type="button" className={PRINCIPAL} onClick={() => navegar(`/lista?cadena=${encodeURIComponent(nombre)}`)}>
          <Icono de={ShoppingCart} />
          Armar la compra en {nombre}
        </button>
      )}
      {datos.aviso.activo && (
        <button
          type="button"
          className={SECUNDARIO}
          onClick={() => {
            const familia = familiaDeSuper(cadena);
            if (!datos.aviso.sacados.includes(familia)) cambiarAviso({ sacados: [...datos.aviso.sacados, familia] });
            alSacar();
          }}
        >
          No compro en {familiaDeSuper(cadena)}
        </button>
      )}
    </>
  );
}
