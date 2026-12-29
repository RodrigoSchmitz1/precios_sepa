import { useCuenta } from "../../contexto/cuenta";
import CifraGrande from "../CifraGrande";
import "../mes/mes.css";
import { ahorroDelTicket } from "../../utils/ahorroDelMes";
import { formatearPesos, mesEnPalabras } from "../../utils/formato";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { leerFijos } from "../../utils/gastosFijos";
import { diaDeLaSemana, nombreDia } from "../../utils/promosBancarias";
import { mesDe } from "../../utils/resumenGastos";
import { leerTarjeta } from "../../utils/tarjetaCredito";
import { sumarDias } from "../../utils/topes";
import { ahorroDeUnMes, gastosConFijos, proximoDeTarjetas } from "../../utils/tuMes";
import Bloque, { CLASE_HOGAR, CLASE_MES, CLASE_TARJETAS, type AlElegir } from "./Bloque";

/*
  Los bloques del menu "Mas" (openspec tu-mes-con-calendario): dicen lo mismo que
  su pantalla, con las mismas funciones, y todo sale del telefono. Se descargan
  al abrir el menu. Sin el dato, una frase de para que sirve.
*/
const BARRAS = 9;

function cuandoEs(fecha: string, hoy: string): string {
  if (fecha === hoy) return "hoy";
  if (fecha === sumarDias(hoy, 1)) return "mañana";
  if (fecha < sumarDias(hoy, 7)) return `el ${nombreDia(diaDeLaSemana(fecha))}`;
  return `el ${Number(fecha.slice(8, 10))} de ${mesEnPalabras(fecha)}`;
}

/** "Con Sofía y Martín"; con más, "Con Sofía, Martín y 2 más". */
function conQuienes(nombres: string[]): string {
  const lista = nombres.length > 3 ? [...nombres.slice(0, 2), `${nombres.length - 2} más`] : nombres;
  return `Con ${new Intl.ListFormat("es-AR").format(lista)}`;
}

const DATO = "block text-sm font-semibold";

export default function Bloques({ elegir }: { elegir: AlElegir }) {
  const { activo, cuenta } = useCuenta();
  const hoy = hoyEnArgentina();
  const mes = mesDe(hoy);
  const gastos = gastosConFijos(leerGastos(), leerFijos(), hoy);
  const ahorrado = ahorroDeUnMes(gastos, mes, hoy).total;
  const porCompra = gastos
    .filter((g) => mesDe(g.fecha) === mes)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado)
    .map((g) => ahorroDelTicket(g).total)
    .filter((n) => n > 0)
    .slice(-BARRAS);
  const mayor = Math.max(1, ...porCompra);
  const credito = leerTarjeta();
  const proximo = proximoDeTarjetas(credito, hoy);
  const otros = cuenta?.hogar?.miembros.filter((m) => !m.ex && m.uid !== cuenta.uid).map((m) => m.nombre.split(" ")[0]) ?? [];
  const cifra = formatearPesos(ahorrado);

  return (
    <div className="grid grid-cols-2 gap-2">
      <Bloque a="/mes" nombre="Tu mes" clase={CLASE_MES} elegir={elegir}>
        {ahorrado > 0 ? (
          <>
            <span className={DATO}>Ahorraste</span>
            {/* Con barritas al lado, la cifra usa lo que queda del ancho. */}
            <span className="block" style={{ marginRight: porCompra.length * 15 + 8 }}>
              <CifraGrande texto={cifra} maximo={60}>
                {cifra}
              </CifraGrande>
            </span>
            <span className="mini-barras" aria-hidden="true">
              {porCompra.map((n, i) => (
                <i key={i} style={{ height: `${Math.round((n / mayor) * 100)}%` }} />
              ))}
            </span>
          </>
        ) : (
          <span className={`${DATO} max-w-[20ch]`}>Mirá cuánto ahorrás con cada ticket</span>
        )}
      </Bloque>
      <Bloque a="/tarjeta" nombre="Tarjetas" clase={`${CLASE_TARJETAS} ${activo ? "" : "col-span-2"}`} elegir={elegir}>
        {proximo ? (
          <>
            <span className={DATO}>
              {proximo.tarjeta} {proximo.tipo === "cierre" ? "cierra" : "vence"} {cuandoEs(proximo.fecha, hoy)}
            </span>
            {proximo.monto && (
              <span className="mt-0.5 block">
                <CifraGrande texto={proximo.monto} maximo={34}>
                  {proximo.monto}
                </CifraGrande>
              </span>
            )}
          </>
        ) : (
          <span className={DATO}>{credito.tarjetas.length > 0 ? "Tus cuotas, mes por mes" : "Sumá la tuya"}</span>
        )}
      </Bloque>
      {/* Con hogar, a su pantalla; sin hogar, a la tarjeta para armarlo, en Mis gastos. */}
      {activo && (
        <Bloque a={cuenta?.hogar ? "/gastos/hogar" : "/gastos#cuenta"} nombre="Tu hogar" clase={CLASE_HOGAR} elegir={elegir}>
          {otros.length > 0 ? (
            <>
              <span className="mb-1.5 flex" aria-hidden="true">
                {otros.slice(0, 3).map((n, i) => (
                  <i key={i} className="-mr-1.5 grid size-[34px] place-items-center rounded-full bg-[#14122b] text-sm font-extrabold not-italic text-white ring-[3px] ring-[#ff9ed2]">
                    {n.charAt(0).toUpperCase()}
                  </i>
                ))}
              </span>
              <span className={DATO}>{conQuienes(otros)}</span>
            </>
          ) : (
            <span className={DATO}>{cuenta?.hogar ? "Invitá a alguien" : "Compartí la compra y los gastos"}</span>
          )}
        </Bloque>
      )}
    </div>
  );
}
