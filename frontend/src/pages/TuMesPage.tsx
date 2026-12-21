import { useEffect, useState } from "react";
import { Link } from "react-router";
import { cotizarLista, obtenerEstadoGastos } from "../api/client";
import Titular from "../components/Titular";
import PresupuestoDelMes from "../components/gastos/PresupuestoDelMes";
import BarraAnimada from "../components/paneles/BarraAnimada";
import BloquePlegado from "../components/paneles/BloquePlegado";
import CifraAnimada from "../components/paneles/CifraAnimada";
import ComoSeCalcula from "../components/paneles/ComoSeCalcula";
import Indicador from "../components/paneles/Indicador";
import PanelPrincipal from "../components/paneles/PanelPrincipal";
import { useCuenta } from "../contexto/cuenta";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { useZona } from "../contexto/zona";
import { compartirAhorro, compartirAhorroDelMes } from "../utils/ahorroImagen";
import { descartarMes, mesesDescartados } from "../utils/ofertasDescartadas";
import { formatearPesos, mesEnPalabras, porcentajeEntero } from "../utils/formato";
import { hoyEnArgentina, leerCoberturaMinima, leerGastos } from "../utils/gastos";
import { leerFijos } from "../utils/gastosFijos";
import { MAXIMO_PRODUCTOS } from "../utils/lista";
import { leerPresupuesto } from "../utils/presupuesto";
import { encabezadoDeDia, mesDe, type MapaRubros } from "../utils/resumenGastos";
import { leerTarjeta } from "../utils/tarjetaCredito";
import { useTarjetas } from "../utils/tarjetas";
import {
  agendaDeLaPlata,
  ahorroAcumulado,
  ofertaDeCierre,
  frasesDelMes,
  gastosConFijos,
  GRUPOS,
  leerGastosPropios,
  leerSemanasCompletas,
  loQueComprasSeguido,
  loQueTeQueda,
  marcarSemanaCompleta,
  mesCompleto,
  productosParaGrupos,
  registrarFundador,
  textoFundador,
  type Evento,
  type Frase,
  type LoQueTeQueda,
} from "../utils/tuMes";
import { cadenasVisibles } from "../utils/zona";

/*
  Tu mes (openspec socios-fundadores): el mes en curso mirando hacia adelante.
  Los numeros salen de utils/tuMes.ts; aca solo se muestran.
*/
const ICONOS: Record<Evento["tipo"], string> = { promo: "🏷️", cierre: "💳", vencimiento: "⏰", reintegro: "💰", fijo: "📌" };

function fraseEnPalabras(f: Frase): string {
  if (f.cadena) return `Pagaste ${formatearPesos(f.diferencia)} de más en ${f.rubro.toLowerCase()} por comprar en ${f.cadena}`;
  return `Vas ${porcentajeEntero(Math.abs(f.porcentaje!))} ${f.porcentaje! > 0 ? "arriba" : "abajo"} en ${f.rubro} que el mes pasado`;
}

/** La cifra de ahora contra la otra, cada una con su barra. */
function Barras({ barras, mayor }: { barras: Frase["barras"]; mayor: number }) {
  return (
    <>
      {barras.map((b, i) => (
        <div key={b.etiqueta} className="mt-2">
          <p className="flex justify-between gap-2 text-xs text-tinta-media">
            <span>{b.etiqueta}</span>
            <span className="numero">{formatearPesos(b.valor)}</span>
          </p>
          <BarraAnimada fraccion={b.valor / mayor} color={i === 0 ? "var(--color-marca)" : "var(--color-linea-fuerte)"} visible />
        </div>
      ))}
    </>
  );
}

/** El gasto acumulado contra la linea recta del presupuesto. */
function GraficoDelPresupuesto({ datos }: { datos: LoQueTeQueda }) {
  const presupuesto = datos.presupuesto!;
  const tope = Math.max(presupuesto, datos.gastado) || 1;
  const x = (dia: number) => (dia / datos.diasDelMes) * 300;
  const y = (monto: number) => 100 - (monto / tope) * 96;
  const puntos = ["0,100", ...datos.acumulado.map((monto, i) => `${x(i + 1)},${y(monto)}`)].join(" ");
  return (
    <section aria-labelledby="titulo-ritmo" className="tarjeta p-5 mb-4">
      <h2 id="titulo-ritmo" className="text-base font-bold text-tinta mb-2">
        Cómo venís
      </h2>
      <svg
        viewBox="0 0 300 102"
        preserveAspectRatio="none"
        className="w-full h-32"
        role="img"
        aria-label={`Gastaste ${formatearPesos(datos.gastado)} de ${formatearPesos(presupuesto)} en el súper`}
      >
        <line x1="0" y1="100" x2="300" y2={y(presupuesto)} stroke="var(--color-linea-fuerte)" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <polyline points={puntos} fill="none" stroke="var(--color-marca)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-tinta-media">
        <span>
          <span aria-hidden="true" className="text-marca font-bold">━ </span>Lo que gastaste
        </span>
        <span>
          <span aria-hidden="true">┅ </span>Tu presupuesto, repartido en el mes
        </span>
      </p>
      <ComoSeCalcula>
        <p>Cuenta solo las compras del súper. El ritmo es lo que gastaste por día hasta hoy, llevado a todo el mes; aparece desde el día 7.</p>
      </ComoSeCalcula>
    </section>
  );
}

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
  const agenda = agendaDeLaPlata({
    hoy,
    gastos: guardados,
    fijos,
    promos: estadoPromos && estadoPromos !== "error" ? estadoPromos.promos : [],
    mias,
    cadenasZona: zona?.cadenas ?? null,
    tarjetas: credito.tarjetas,
    consumos: credito.consumos,
    yo: cuenta?.hogar ? cuenta.uid : null,
  });
  const invitaciones = [
    { falta: mias.entidades.length === 0, ruta: "/", texto: "Marcá tus bancos para ver qué día conviene cada súper" },
    { falta: credito.tarjetas.length === 0, ruta: "/tarjeta", texto: "Cargá tu tarjeta para ver cuándo cierra y vence" },
    { falta: fijos.length === 0, ruta: "/gastos?cargar=1", texto: "Anotá un gasto que se repite para ver cuándo vence" },
  ].filter((i) => i.falta);

  const [completas, setCompletas] = useState(leerSemanasCompletas);
  const calendario = mesCompleto(gastos, hoy, completas);

  // Los rubros y los precios de la zona, para las frases del mes.
  const [rubros, setRubros] = useState<MapaRubros | null>(null);
  useEffect(() => {
    if (!hayGastos) return;
    let cancelado = false;
    Promise.resolve()
      .then(() => obtenerEstadoGastos())
      .then((estado) => !cancelado && setRubros(estado.rubros ?? null))
      .catch(() => {
        /* sin rubros no hay frases */
      });
    return () => {
      cancelado = true;
    };
  }, [hayGastos]);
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
        /* sin cotizacion no hay grupos ni se dice lo pagado de mas */
      });
    return () => {
      cancelado = true;
    };
  }, [claveCotizacion]);
  const preciosDeZona =
    zona && coberturaMinima != null && cotizado?.clave === claveCotizacion
      ? { precios: cotizado.precios, cadenas: cadenasVisibles(zona), coberturaMinima }
      : null;
  const frases = frasesDelMes(gastos, hoy, rubros, preciosDeZona);
  const seguido = cotizado?.clave === claveCotizacion && claveCotizacion ? loQueComprasSeguido(gastos, hoy, cotizado.grupos, preciosDeZona) : [];

  const ahorro = ahorroAcumulado(gastos, hoy);
  const [aviso, setAviso] = useState("");
  async function compartir() {
    const r = await compartirAhorro(ahorro.total, ahorro.desde!);
    setAviso(r === "descargada" ? "Imagen descargada" : r === "fallo" ? "No se pudo armar la imagen en este navegador" : "");
  }

  const [avisoCierre, setAvisoCierre] = useState("");
  const [descartados, setDescartados] = useState(mesesDescartados);
  const cierre = ofertaDeCierre(gastos, hoy, descartados);
  async function compartirCierre() {
    if (!cierre) return;
    const r = await compartirAhorroDelMes(cierre.total, cierre.mes);
    setAvisoCierre(r === "descargada" ? "Imagen descargada" : r === "fallo" ? "No se pudo armar la imagen en este navegador" : "");
  }

  const pasado = queda.avance?.estado === "pasado";

  return (
    <div className="max-w-3xl mx-auto">
      <Titular antetitulo="Tu mes" compacto>
        Tu plata en {mesEnPalabras(`${mes}-01`)}
      </Titular>

      {!hayGastos ? (
        <Link to="/gastos?cargar=1" className="flex items-center justify-center min-h-12 rounded-2xl fondo-marca text-white font-bold mb-4">
          Anotar mi primer gasto
        </Link>
      ) : (
        <>
          <PanelPrincipal
            nombre="Lo que te queda"
            antes={queda.avance ? (pasado ? "Te pasaste" : "Te quedan") : `En ${mesEnPalabras(`${mes}-01`)} gastaste`}
            cifra={<CifraAnimada valor={queda.avance ? Math.abs(queda.avance.queda) : queda.total} clave="mes.queda" />}
            indicadores={
              queda.avance && (
                <>
                  <Indicador etiqueta="Gastaste en el súper" valor={formatearPesos(queda.gastado)} />
                  <Indicador etiqueta="Tu presupuesto" valor={formatearPesos(queda.presupuesto!)} />
                  {queda.total > queda.gastado && <Indicador etiqueta="Gastaste en total" valor={formatearPesos(queda.total)} />}
                </>
              )
            }
          >
            {queda.porDia !== null && <p className="mt-2 text-lg font-bold numero">{formatearPesos(queda.porDia)} por día hasta fin de mes</p>}
            {queda.ritmo !== null && queda.ritmo !== 0 && (
              <p className="mt-1 text-sm font-semibold text-panel-suave numero">
                A este paso terminás {formatearPesos(Math.abs(queda.ritmo))} {queda.ritmo > 0 ? "arriba" : "abajo"}
              </p>
            )}
            {!queda.avance && <p className="mt-2 text-sm font-semibold text-panel-suave">Cargá un presupuesto para saber cuánto te queda por día</p>}
            {fundador && (
              <p className="mt-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
                <span aria-hidden="true">⭐ </span>
                {textoFundador(fundador.desde)}
              </p>
            )}
          </PanelPrincipal>

          {cierre && (
            <section aria-label="Cierre del mes" className="tarjeta p-4 mb-4">
              <p className="text-sm font-bold text-tinta numero">
                Cerraste {mesEnPalabras(`${cierre.mes}-01`)} ahorrando {formatearPesos(cierre.total)}
              </p>
              <div className="flex gap-4">
                <button type="button" onClick={compartirCierre} className="min-h-11 px-1 text-sm font-bold text-marca">
                  Compartir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    descartarMes(cierre.mes);
                    setDescartados(mesesDescartados());
                  }}
                  className="min-h-11 px-1 text-sm text-tinta-media"
                >
                  Ahora no
                </button>
              </div>
              <p role="status" className="text-sm text-tinta-media">{avisoCierre}</p>
            </section>
          )}

          {ahorro.total > 0 && (
            <section aria-labelledby="titulo-ahorro" className="tarjeta p-5 mb-4">
              <h2 id="titulo-ahorro" className="text-base font-bold text-tinta">
                Changuito te ayudó a ahorrar
              </h2>
              <p className="mt-1 text-sm text-tinta-media">
                <span className="text-3xl font-extrabold text-ahorro numero">
                  <CifraAnimada valor={ahorro.total} clave="mes.ahorro" />
                </span>{" "}
                desde{" "}
                {mesEnPalabras(`${ahorro.desde}-01`)} {ahorro.desde!.slice(0, 4)}
              </p>
              <button type="button" onClick={compartir} className="min-h-11 px-1 text-sm font-bold text-marca">
                Compartir
              </button>
              <p role="status" className="text-sm text-tinta-media">{aviso}</p>
              <dl className="mt-2 grid gap-1 text-sm">
                {[
                  ["Frente al súper más caro de tu zona", ahorro.zona],
                  ["Promos de góndola", ahorro.gondola],
                  ["Tu banco o billetera", ahorro.banco],
                ]
                  .filter(([, monto]) => Number(monto) > 0)
                  .map(([rotulo, monto]) => (
                    <div key={rotulo} className="flex justify-between gap-3">
                      <dt className="min-w-0 text-tinta-media">{rotulo}</dt>
                      <dd className="shrink-0 font-bold text-tinta numero">{formatearPesos(Number(monto))}</dd>
                    </div>
                  ))}
              </dl>
              {ahorro.devuelto > 0 && <p className="mt-1 text-sm text-tinta-media numero">{formatearPesos(ahorro.devuelto)} ya te los devolvieron</p>}
              {ahorro.pendiente > 0 && (
                <p className="mt-1 text-sm font-semibold text-tinta numero">{formatearPesos(ahorro.pendiente)} todavía te los tienen que devolver</p>
              )}
              <ComoSeCalcula>
                <p>Suma, de cada gasto, los descuentos impresos en el ticket, las promos de banco o billetera que usaste y cuánto menos pagaste que en el súper más caro de tu zona, a precio de lista y con los precios del día en que lo cargaste. Esos precios son por cadena para todo el país. Un reintegro que marcaste como no llegado no cuenta.</p>
              </ComoSeCalcula>
            </section>
          )}

          {queda.avance && <GraficoDelPresupuesto datos={queda} />}
          <div className="tarjeta px-5 pb-4 pt-1 mb-4">
            <PresupuestoDelMes soloEditar gastado={queda.gastado} onCambiar={setPresupuesto} />
          </div>
        </>
      )}

      <section aria-labelledby="titulo-agenda" className="tarjeta p-5 mb-4">
        <h2 id="titulo-agenda" className="text-base font-bold text-tinta mb-1">
          Los próximos 7 días
        </h2>
        <ol className="divide-y divide-linea">
          {agenda.map((dia) => (
            <li key={dia.fecha} data-fecha={dia.fecha} className="py-2">
              <h3 className="flex justify-between gap-2 text-xs font-bold uppercase tracking-wide text-tinta-suave">
                {encabezadoDeDia(dia.fecha, hoy)}
                {dia.eventos.length === 0 && <span className="font-semibold normal-case tracking-normal">Nada anotado</span>}
              </h3>
              {dia.eventos.length > 0 && (
                <ul>
                  {dia.eventos.map((e, i) => (
                    <li key={i}>
                      <Link to={e.destino} className="flex items-start gap-2 min-h-11 py-1.5 text-sm text-tinta">
                        <span aria-hidden="true">{ICONOS[e.tipo]}</span>
                        <span className="flex-1 min-w-0">
                          <span className="font-semibold">
                            {e.texto}
                            {e.monto && <span className="numero"> · {e.monto}</span>}
                          </span>
                          {e.detalle && <span className="block text-xs text-tinta-suave">{e.detalle}</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
        {estadoPromos === "error" && mias.entidades.length > 0 && <p className="text-xs text-tinta-suave">No pudimos traer las promos de tus bancos.</p>}
        {invitaciones.map((i) => (
          <Link key={i.texto} to={i.ruta} className="flex items-center min-h-11 text-sm font-bold text-marca">
            {i.texto} →
          </Link>
        ))}
      </section>

      {hayGastos && (
        <>
          <section aria-labelledby="titulo-calendario" className="tarjeta p-5 mb-4">
            <h2 id="titulo-calendario" className="text-base font-bold text-tinta mb-2">
              Días con compras del súper
            </h2>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                <span key={i} aria-hidden="true" className="font-bold text-tinta-suave">
                  {d}
                </span>
              ))}
              {Array.from({ length: calendario.huecos }, (_, i) => (
                <span key={`h${i}`} />
              ))}
              {calendario.dias.map((d) => (
                <span
                  key={d.dia}
                  data-compra={d.compra}
                  className={`grid place-items-center h-9 rounded-xl numero ${d.compra ? "bg-marca text-white font-bold" : "text-tinta-media"} ${d.hoy ? "ring-2 ring-tinta" : ""}`}
                >
                  {d.dia}
                  {d.compra && <span className="sr-only"> con compra</span>}
                </span>
              ))}
            </div>
            {calendario.pregunta && (
              <div className="mt-3 rounded-2xl bg-aviso-tenue p-3">
                <p className="text-sm text-tinta">
                  Tu semana suele tener {calendario.pregunta.habitual} compras y la semana pasada cargaste {calendario.pregunta.cargadas}: ¿te falta alguna?
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link to="/gastos?cargar=1" className="inline-flex items-center min-h-11 rounded-2xl fondo-marca text-white font-bold px-4 text-sm">
                    Anotar una compra
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      marcarSemanaCompleta(calendario.pregunta!.lunes);
                      setCompletas([...completas, calendario.pregunta!.lunes]);
                    }}
                    className="min-h-11 px-3 text-sm font-semibold text-tinta-media"
                  >
                    No, está completa
                  </button>
                </div>
              </div>
            )}
          </section>

          {frases.length > 0 && (
            <section aria-label="Frases del mes" className="grid gap-3 mb-4">
              {frases.map((f) => {
                const mayor = Math.max(...f.barras.map((b) => b.valor));
                return (
                  <article key={f.clave} className="tarjeta p-5">
                    <p className="text-base font-bold text-tinta">{fraseEnPalabras(f)}</p>
                    <Barras barras={f.barras} mayor={mayor} />
                  </article>
                );
              })}
            </section>
          )}

          {seguido.length > 0 && (
            <section aria-labelledby="titulo-seguido" className="tarjeta p-5 mb-4">
              <h2 id="titulo-seguido" className="text-base font-bold text-tinta">
                Lo que comprás seguido
              </h2>
              <ul className="divide-y divide-linea">
                {seguido.map((g) => {
                  const mayor = Math.max(g.gastado, g.anterior);
                  return (
                    <li key={g.id} className="py-3">
                      <p className="text-base font-bold text-tinta">
                        <span aria-hidden="true">{GRUPOS[g.id].icono} </span>
                        {GRUPOS[g.id].nombre} este mes: <span className="numero">{formatearPesos(g.gastado)}</span>
                      </p>
                      <Barras
                        barras={[
                          { etiqueta: "Este mes", valor: g.gastado },
                          { etiqueta: "El mes pasado a esta altura", valor: g.anterior },
                        ]}
                        mayor={mayor}
                      />
                      {g.enOtra && (
                        <p className="mt-2 text-sm font-semibold text-ahorro">
                          En {g.enOtra.cadena} te salían <span className="numero">{formatearPesos(g.enOtra.total)}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
              <ComoSeCalcula>
                <p>Sale de los productos de tus tickets, antes de descuentos. La otra cadena se compara con sus precios de lista de hoy, que son para todo el país y no de una sucursal.</p>
              </ComoSeCalcula>
            </section>
          )}

          {ahorro.total === 0 && <BloquePlegado titulo="Tu ahorro" accion="Aparece al pagar con una promo" />}
        </>
      )}
    </div>
  );
}

export default TuMesPage;
