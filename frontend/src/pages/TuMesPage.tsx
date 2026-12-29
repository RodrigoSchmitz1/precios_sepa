import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ChevronRight, CirclePercent, CreditCard, Repeat } from "lucide-react";
import { cotizarLista, obtenerEstadoGastos } from "../api/client";
import Icono from "../components/Icono";
import BotonMas from "../components/MenuMas";
import ComoSeCalcula from "../components/paneles/ComoSeCalcula";
import LoQueAhorraste, { PrimerTicket } from "../components/mes/Ahorro";
import { textoDelResultado } from "../components/mes/textos";
import { useDiaElegido } from "../components/mes/useDiaElegido";
import Calendario, { DetalleDelDia } from "../components/mes/Calendario";
import { ContraElMesAnterior, SaliaMenos } from "../components/mes/Comparaciones";
import Presupuesto from "../components/mes/Presupuesto";
import Renglon from "../components/mes/Renglon";
import "../components/mes/mes.css";
import { useCuenta } from "../contexto/cuenta";
import { useEsCelular } from "../contexto/useEsCelular";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { useZona } from "../contexto/zona";
import { compartirAhorroDelMes } from "../utils/ahorroImagen";
import { descartarMes, mesesDescartados } from "../utils/ofertasDescartadas";
import { formatearPesos, mesEnPalabras } from "../utils/formato";
import { hoyEnArgentina, leerCoberturaMinima, leerGastos } from "../utils/gastos";
import { leerFijos, sumarMeses } from "../utils/gastosFijos";
import { MAXIMO_PRODUCTOS } from "../utils/lista";
import { leerPresupuesto } from "../utils/presupuesto";
import { diaDeLaSemana } from "../utils/promosBancarias";
import { mesDe, type MapaRubros } from "../utils/resumenGastos";
import { RUTA_CARGAR_TICKET } from "../utils/secciones";
import { leerTarjeta } from "../utils/tarjetaCredito";
import { useTarjetas } from "../utils/tarjetas";
import {
  RENGLONES_A_LA_VISTA,
  agendaDeLaPlata,
  ahorroAcumulado,
  ahorroDeUnMes,
  contraElMesAnterior,
  detalleDelRenglon,
  eventosDelDia,
  gastosConFijos,
  leerGastosPropios,
  leerSemanasCompletas,
  loQueTeQueda,
  marcarSemanaCompleta,
  mesCompleto,
  ofertaDeCierre,
  productosParaGrupos,
  registrarFundador,
  renglonesDeAgenda,
  salianMenos,
  textoFundador,
  type DatosDeAgenda,
  type Renglon as DatosDeRenglon,
} from "../utils/tuMes";
import { cadenasVisibles } from "../utils/zona";

/*
  Tu mes (openspec socios-fundadores y tu-mes-con-calendario): el ahorro primero,
  despues el presupuesto, un solo calendario con lo que viene y las dos
  comparaciones. Los numeros salen de utils/tuMes.ts; aca solo se muestran.
*/

/** La flecha, el titulo y, en el celular, "Mas" (el encabezado del sitio no se muestra). */
function Cabecera() {
  const navegar = useNavigate();
  const { key } = useLocation();
  const celular = useEsCelular();
  return (
    <div className="flex min-h-12 items-center gap-1 pr-5 pl-2.5">
      <button type="button" aria-label="Volver" onClick={() => (key === "default" ? navegar("/") : navegar(-1))} className="grid size-11 place-items-center rounded-full sm:hidden">
        <Icono de={ArrowLeft} />
      </button>
      <h1 className="flex-1 text-[21px] font-extrabold tracking-[-0.03em] sm:pl-2.5">Tu mes</h1>
      {celular && <BotonMas heredaColor />}
    </div>
  );
}

const DIA_CORTO = (fecha: string) => diaDeLaSemana(fecha).slice(0, 3).replace("mie", "mié").replace("sab", "sáb");

/** La fecha a la izquierda de cada renglon de "Lo que viene". */
function Fecha({ fecha, hoy }: { fecha: string; hoy: string }) {
  return (
    <span className="w-[42px] shrink-0 text-center text-[13px] font-bold leading-tight text-tinta-media">
      {fecha === hoy ? "hoy" : DIA_CORTO(fecha)}
      <span className="cifra mt-1 block text-[28px] text-tinta">{Number(fecha.slice(8, 10))}</span>
    </span>
  );
}

function LoQueViene({ renglones, hoy }: { renglones: DatosDeRenglon[]; hoy: string }) {
  const [todo, setTodo] = useState(false);
  const aLaVista = todo ? renglones : renglones.slice(0, RENGLONES_A_LA_VISTA);
  return (
    <>
      <ul>
        {aLaVista.map((r, i) => (
          <li key={i} data-renglon>
            <Renglon a={r.destino} izquierda={<Fecha fecha={r.fecha} hoy={hoy} />} titulo={r.texto} detalle={detalleDelRenglon(r, hoy)} monto={r.monto} gano={r.gano} />
          </li>
        ))}
      </ul>
      {renglones.length > RENGLONES_A_LA_VISTA && !todo && (
        <button type="button" onClick={() => setTodo(true)} className="min-h-11 text-[15px] font-extrabold text-marca">
          Ver todo
        </button>
      )}
    </>
  );
}

const TITULO = "flex min-h-11 items-center text-[21px] font-extrabold tracking-[-0.025em]";

function TuMesPage() {
  // Con cuenta, lo que llega al sincronizar cambia `revision` y se vuelve a leer.
  const { cuenta, consultar } = useCuenta();
  useEffect(() => consultar(), [consultar]);
  useEffect(() => {
    // Lo que dejo la version con insignias, que no llego a publicarse.
    try {
      window.localStorage.removeItem("changuito.historial-visto.v1");
    } catch {
      /* nada que borrar */
    }
  }, []);

  const hoy = hoyEnArgentina();
  const mes = mesDe(hoy);
  const guardados = leerGastos();
  const fijos = leerFijos();
  const gastos = gastosConFijos(guardados, fijos, hoy);
  const hayGastos = gastos.length > 0;
  const fundador = registrarFundador(guardados.length > 0 ? leerGastosPropios() : []);

  const [presupuesto, setPresupuesto] = useState<number | null>(() => leerPresupuesto());
  const queda = loQueTeQueda(gastos, presupuesto, hoy);

  const { zona } = useZona();
  const estadoPromos = usePromosBancarias();
  const mias = useTarjetas();
  const credito = leerTarjeta();
  const datosDeAgenda: DatosDeAgenda = {
    hoy,
    gastos: guardados,
    fijos,
    promos: estadoPromos && estadoPromos !== "error" ? estadoPromos.promos : [],
    mias,
    cadenasZona: zona?.cadenas ?? null,
    tarjetas: credito.tarjetas,
    consumos: credito.consumos,
    yo: cuenta?.hogar ? cuenta.uid : null,
  };
  const agenda = agendaDeLaPlata(datosDeAgenda);
  const eventos = new Map(agenda.map((d) => [d.fecha, d.eventos]));
  const renglones = renglonesDeAgenda(agenda);
  const faltan = [
    { falta: mias.entidades.length === 0, ruta: "/", icono: CirclePercent, texto: "Marcá tus bancos", detalle: "Y ves qué día conviene cada súper" },
    { falta: credito.tarjetas.length === 0, ruta: "/tarjeta", icono: CreditCard, texto: "Sumá tu tarjeta", detalle: "Y ves cuándo cierra y cuándo vence" },
    { falta: fijos.length === 0, ruta: "/gastos?cargar=1", icono: Repeat, texto: "Anotá un gasto que se repite", detalle: "Y ves cuándo se paga" },
  ];
  // Con gastos se invita a una sola cosa; quien recien llega ve bancos y tarjeta.
  const invitaciones = hayGastos ? faltan.filter((i) => i.falta).slice(0, 1) : faltan.slice(0, 2).filter((i) => i.falta);

  const [completas, setCompletas] = useState(leerSemanasCompletas);
  const calendario = mesCompleto(gastos, hoy, completas);
  const { elegido, elegir, caja, alto } = useDiaElegido();
  const dia = calendario.dias.find((d) => d.fecha === elegido) ?? null;

  // Los rubros (para las comparaciones) y si se pueden leer fotos.
  const [estado, setEstado] = useState<{ fotos: boolean; rubros: MapaRubros | null }>({ fotos: true, rubros: null });
  useEffect(() => {
    let cancelado = false;
    Promise.resolve()
      .then(() => obtenerEstadoGastos())
      .then((e) => !cancelado && setEstado({ fotos: e.fotos, rubros: e.rubros ?? null }))
      .catch(() => !cancelado && setEstado({ fotos: false, rubros: null }));
    return () => {
      cancelado = true;
    };
  }, []);
  const coberturaMinima = leerCoberturaMinima();
  // Los productos de los tickets: la cotizacion trae su precio en cada cadena y
  // a que grupo pertenecen.
  const ids = productosParaGrupos(gastos, hoy).slice(0, MAXIMO_PRODUCTOS);
  const claveCotizacion = ids.length > 0 ? JSON.stringify([ids, zona?.cadenas ?? []]) : "";
  const [cotizado, setCotizado] = useState<{
    clave: string;
    precios: Record<string, Record<string, number>>;
    grupos: Record<string, string[]>;
  } | null>(null);
  useEffect(() => {
    if (!claveCotizacion) return;
    let cancelado = false;
    const [productos, cadenas] = JSON.parse(claveCotizacion) as [string[], string[]];
    Promise.resolve()
      .then(() => cotizarLista(productos.map((id_producto) => ({ id_producto, cantidad: 1 })), cadenas))
      .then((r) => {
        if (cancelado) return;
        setCotizado({
          clave: claveCotizacion,
          precios: Object.fromEntries(r.productos.map((p) => [p.id_producto, p.precios ?? {}])),
          grupos: Object.fromEntries(r.productos.map((p) => [p.id_producto, p.grupos ?? []])),
        });
      })
      .catch(() => {
        /* sin cotizacion no se dice lo pagado de mas */
      });
    return () => {
      cancelado = true;
    };
  }, [claveCotizacion]);
  const conPrecios = claveCotizacion !== "" && cotizado?.clave === claveCotizacion ? cotizado : null;
  const preciosDeZona =
    zona && coberturaMinima != null && conPrecios ? { precios: conPrecios.precios, cadenas: cadenasVisibles(zona), coberturaMinima } : null;
  const comparaciones = salianMenos(gastos, hoy, estado.rubros, conPrecios?.grupos ?? {}, preciosDeZona);
  const cambios = contraElMesAnterior(gastos, hoy, estado.rubros);

  const delMes = ahorroDeUnMes(gastos, mes, hoy);
  const acumulado = ahorroAcumulado(gastos, hoy);
  const hayAhorro = delMes.total > 0 || acumulado.total > 0;

  const [avisoCierre, setAvisoCierre] = useState("");
  const [descartados, setDescartados] = useState(mesesDescartados);
  const cierre = ofertaDeCierre(gastos, hoy, descartados);

  return (
    <div className="mx-auto max-w-3xl overflow-hidden bg-papel pb-4 sm:rounded-3xl sm:shadow-tarjeta">
      {hayAhorro ? (
        <LoQueAhorraste delMes={delMes} acumulado={acumulado} mes={mes} cabecera={<Cabecera />} />
      ) : (
        <PrimerTicket cabecera={<Cabecera />} fotos={estado.fotos} />
      )}

      {cierre && (
        <section aria-label="Cierre del mes" className="mx-5 mt-4 rounded-2xl bg-papel-hundido px-4 pt-3.5 pb-1.5">
          <p className="font-bold leading-snug numero">
            Cerraste {mesEnPalabras(`${cierre.mes}-01`)} ahorrando {formatearPesos(cierre.total)}
          </p>
          <div className="flex gap-5">
            <button
              type="button"
              onClick={async () => setAvisoCierre(textoDelResultado(await compartirAhorroDelMes(cierre.total, cierre.mes)))}
              className="min-h-11 font-extrabold text-marca"
            >
              Compartir
            </button>
            <button
              type="button"
              onClick={() => {
                descartarMes(cierre.mes);
                setDescartados(mesesDescartados());
              }}
              className="min-h-11 font-bold text-tinta-media"
            >
              Ahora no
            </button>
          </div>
          <p role="status" className="text-sm text-tinta-media">{avisoCierre}</p>
        </section>
      )}

      {hayGastos && (
        <>
          <Presupuesto datos={queda} onCambiar={setPresupuesto} />
          <Calendario mes={mes} hoy={hoy} datos={calendario} eventos={eventos} elegido={elegido} onElegir={elegir} />
        </>
      )}

      {dia ? (
        <section ref={caja} aria-live="polite" className="px-5 pt-4" style={{ minHeight: alto || undefined }}>
          <DetalleDelDia dia={dia} hoy={hoy} eventos={eventosDelDia(datosDeAgenda, dia.fecha)} onVolver={() => elegir(null)} />
        </section>
      ) : (
        <section ref={caja} aria-live="polite" className="px-5 pt-4">
          {(hayGastos || renglones.length > 0) && (
            <>
              <h2 className={TITULO}>Lo que viene</h2>
              <LoQueViene renglones={renglones} hoy={hoy} />
              {renglones.length === 0 && <p className="border-t border-linea py-4 font-bold text-tinta-media">Nada en los próximos 7 días</p>}
            </>
          )}
          {estadoPromos === "error" && mias.entidades.length > 0 && <p className="text-sm text-tinta-media">No pudimos traer las promos de tus bancos.</p>}
          {invitaciones.length > 0 && (
            <>
              {!hayGastos && <h2 className={TITULO}>Para empezar</h2>}
              <ul>
                {invitaciones.map((i) => (
                  <li key={i.texto}>
                    <Link to={i.ruta} className="ren">
                      <Icono de={i.icono} />
                      <span className="min-w-0 flex-1">
                        {i.texto}
                        <span className="mt-px block text-sm font-medium text-tinta-media">{i.detalle}</span>
                      </span>
                      <Icono de={ChevronRight} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {hayGastos && calendario.pregunta && (
        <div className="mx-5 mt-4 rounded-2xl bg-papel-hundido px-4 pt-4 pb-2">
          <p className="font-bold leading-snug">
            La semana pasada{" "}
            {calendario.pregunta.cargadas === 0
              ? "no anotaste compras"
              : `anotaste ${calendario.pregunta.cargadas} ${calendario.pregunta.cargadas === 1 ? "compra" : "compras"}`}{" "}
            y solés hacer {calendario.pregunta.habitual}. ¿Falta una?
          </p>
          <div className="mt-1 flex gap-5">
            <Link to={RUTA_CARGAR_TICKET} className="inline-flex min-h-11 items-center font-extrabold text-marca">
              Anotarla
            </Link>
            <button
              type="button"
              onClick={() => {
                marcarSemanaCompleta(calendario.pregunta!.lunes);
                setCompletas([...completas, calendario.pregunta!.lunes]);
              }}
              className="min-h-11 font-bold text-tinta-media"
            >
              No falta
            </button>
          </div>
        </div>
      )}

      <SaliaMenos comparaciones={comparaciones} />
      <ContraElMesAnterior cambios={cambios} mes={mes} anterior={sumarMeses(mes, -1)} hasta={Number(hoy.slice(8, 10))} />

      {hayGastos && (
        <div className="px-5 pt-5">
          <ComoSeCalcula>
            <p>
              El ahorro suma, de cada gasto, los descuentos impresos en el ticket, las promos de banco o billetera que usaste y cuánto menos pagaste que en el
              súper más caro de tu zona, a precio de lista y con los precios del día en que lo cargaste. Esos precios son por cadena para todo el país. Un
              reintegro que marcaste como no llegado no cuenta.
            </p>
            <p>El presupuesto cuenta solo las compras del súper. «A este paso» es lo que gastaste por día hasta hoy, llevado a todo el mes; aparece desde el día 7.</p>
            <p>
              Lo de otro súper sale de los productos de tus tickets, antes de descuentos, contra los precios de lista de hoy de esa cadena, que no son de una
              sucursal.
            </p>
          </ComoSeCalcula>
        </div>
      )}
      {fundador && <p className="px-5 pt-3 text-[13px] font-bold text-tinta-media">{textoFundador(fundador.desde)}</p>}
    </div>
  );
}

export default TuMesPage;
