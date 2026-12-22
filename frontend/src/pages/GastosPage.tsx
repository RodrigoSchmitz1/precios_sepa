import { Fragment, type ReactNode } from "react";
import { origenPublico } from "../utils/plataforma";
import { Link } from "react-router";
import Titular from "../components/Titular";
import AnotarMonto from "../components/gastos/AnotarMonto";
import TusGastosFijos from "../components/gastos/TusGastosFijos";
import { MAXIMO_FIJOS } from "../utils/gastosFijos";
import CargarTicket, { TextoAviso } from "../components/gastos/CargarTicket";
import TicketGuardado from "../components/gastos/TicketGuardado";
import ElMesEnTuZona from "../components/gastos/ElMesEnTuZona";
import ParaTuProximaCompra from "../components/gastos/ParaTuProximaCompra";
import PresupuestoDelMes from "../components/gastos/PresupuestoDelMes";
import TusRubros from "../components/gastos/TusRubros";
import EnQueGastaste from "../components/gastos/EnQueGastaste";
import ConfirmarCompraOnline from "../components/ConfirmarCompraOnline";
import TeTienenQueDevolver from "../components/gastos/TeTienenQueDevolver";
import LoQueAhorraste from "../components/gastos/LoQueAhorraste";
import LoQueMasCompraste from "../components/gastos/LoQueMasCompraste";
import TarjetaTuInflacion from "../components/gastos/TarjetaTuInflacion";
import { compararConPrecios } from "../utils/comparacionTicket";
import BotonCompartir from "../components/BotonCompartir";
import CartelSocios from "../components/historial/CartelSocios";
import PuntosDeMisGastos from "../components/gastos/PuntosDeMisGastos";
import { descartarEjemplo } from "../utils/gastosDeEjemplo";
import { bajarExcel } from "../utils/excelGastos";
import { formatearPesos, mesEnPalabras, porcentajeEntero } from "../utils/formato";
import { MAXIMO_GASTOS, borrarTodos, hoyEnArgentina } from "../utils/gastos";
import { encabezadoDeDia, gastoPorDia, mesDe, porDia, textoInformeDelMes } from "../utils/resumenGastos";
import { SemanaASemana } from "../components/gastos/GraficosDelMes";
import { nombreCategoria } from "../utils/nombres";
import { conProductos } from "../utils/compraOnline";
import SeccionCuenta, { PreguntaSubida } from "../components/cuenta/SeccionCuenta";
import PanelPrincipal from "../components/paneles/PanelPrincipal";
import Indicador from "../components/paneles/Indicador";
import CifraAnimada from "../components/paneles/CifraAnimada";
import AnilloDeProgreso from "../components/paneles/AnilloDeProgreso";
import BloquePlegado from "../components/paneles/BloquePlegado";
import Esqueleto from "../components/paneles/Esqueleto";
import TicketRecienLeido from "../components/gastos/TicketRecienLeido";
import { ORDEN_DE_BLOQUES, faltaParaTuInflacion, tieneAhorro, tieneEnQueGastaste, tieneInflacion, tieneProductos, tieneReintegros, type Bloque } from "../utils/bloquesDeGastos";
import { SeccionHogar, TarjetaCompartir } from "../components/hogar/Hogar";
import TarjetaSaldo from "../components/hogar/TarjetaSaldo";
import { fraseDelPago } from "../utils/reparto";
import TusEspeciales from "../components/especial/TusEspeciales";
import { useMisGastos } from "../components/gastos/useMisGastos";

/*
  Mis gastos (openspec mis-gastos-y-barra-nueva): el registro de lo que se gasta
  en el super, a partir de fotos de tickets o montos anotados a mano, guardado
  solo en este telefono.

  Con cero gastos se ve un mes de ejemplo (openspec ejemplo-para-empezar): los
  numeros salen de los basicos reales, pero viven solo en memoria. El
  presupuesto, el Excel, la compra habitual y compartir leen solo los gastos
  reales.
*/
function GastosPage() {
  const {
    gastos,
    setGastos,
    revisionPuntos,
    setRevisionPuntos,
    rubrosNoSuper,
    fijos,
    sync,
    pagos,
    personales,
    verMios,
    setVerMios,
    enCuenta,
    hogar,
    miembros,
    mios,
    zona,
    setDescartado,
    pideEjemplo,
    sinBasicos,
    hoy,
    ejemplo,
    verEjemplo,
    mostrados,
    anotando,
    setAnotando,
    semilla,
    setSemilla,
    avisoFijos,
    sinGuardar,
    lleno,
    confirmarBorrarTodo,
    setConfirmarBorrarTodo,
    meses,
    setMesElegido,
    mes,
    resumen,
    mostradosSuper,
    delMesSuper,
    hayOtros,
    coberturaMinima,
    habitual,
    semanas,
    rubros,
    fotos,
    rubrosDelSuper,
    preciosVigentes,
    zonaVisible,
    ahorro,
    podias,
    promosCrudas,
    actualizar,
    cambiarRubros,
    cambiarFijos,
    borrarGastos,
    saldar,
    borrarDeMios,
    editar,
    editarEnMios,
    marcarReintegro,
    esMio,
    pendientesSinSubir,
    comparando,
    setPresupuesto,
    recienLeido,
    setRecienLeido,
    puntosPorGasto,
    recibirPuntos,
    marcarPuntosVistos,
    avisoVisible,
    verGasto,
    guardar,
    reintegroPendiente,
    avance,
    colorAvance,
    productos,
    inflacion,
  } = useMisGastos();


  // La accion de un bloque plegado: ir a cargar (en el ejemplo o en "Solo mios" no hay).
  const irACargar = (abrirFormulario: boolean) => {
    if (abrirFormulario) setAnotando(true);
    document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };
  const puedeCargar = !verEjemplo && !mios;
  const conTicket = fotos ? "Cargá un ticket con foto" : "Muy pronto, con la foto del ticket";
  const accionConTicket = puedeCargar && fotos ? () => irACargar(false) : undefined;
  const accionAMano = puedeCargar ? () => irACargar(true) : undefined;

  const bloques: Record<Bloque, { tieneDatos: boolean; contenido: ReactNode; titulo: string; accion: string; onAccion?: () => void }> = {
    devolver: {
      tieneDatos: tieneReintegros(delMesSuper, hoy),
      contenido: <TeTienenQueDevolver gastos={delMesSuper} hoy={hoy} promos={promosCrudas} onMarcar={verEjemplo ? undefined : marcarReintegro} />,
      titulo: "Te tienen que devolver",
      accion: "Aparece al pagar con reintegro",
      onAccion: accionAMano,
    },
    rubros: {
      tieneDatos: tieneEnQueGastaste(resumen),
      contenido: (
        <EnQueGastaste gastos={resumen.gastos} porCategoria={resumen.porCategoria} porSuper={resumen.porSuper} total={resumen.totalSuper} rubros={rubros} />
      ),
      titulo: "En qué gastaste",
      accion: conTicket,
      onAccion: accionConTicket,
    },
    ahorro: {
      tieneDatos: tieneAhorro(ahorro.total, podias),
      contenido: <LoQueAhorraste gondola={ahorro.gondola} banco={ahorro.banco} zona={ahorro.zona} conPago={ahorro.conPago} podias={podias} />,
      titulo: "Lo que ahorraste",
      accion: ahorro.conPago === 0 ? "Para verlo, decí con qué pagaste" : "Sin ahorros este mes",
      onAccion: ahorro.conPago === 0 ? accionAMano : undefined,
    },
    masCompraste: {
      tieneDatos: tieneProductos(productos),
      contenido: <LoQueMasCompraste productos={productos} />,
      titulo: "Lo que más compraste",
      accion: conTicket,
      onAccion: accionConTicket,
    },
    inflacion: {
      tieneDatos: tieneInflacion(inflacion),
      contenido: <TarjetaTuInflacion gastos={mostradosSuper} mes={mes} />,
      titulo: "Tu inflación",
      accion: faltaParaTuInflacion(inflacion),
      onAccion: accionConTicket,
    },
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Titular antetitulo="Mis gastos" compacto>
        {/* El total del mes va en la tarjeta principal: aca no se repite. */}
        {mostrados.length === 0 ? "Llevá la cuenta de lo que gastás en el súper" : hayOtros ? "Lo que gastás, mes a mes" : "Lo que gastás en el súper, mes a mes"}
      </Titular>

      {mostrados.length === 0 && (
        <p className="text-base text-tinta-media leading-relaxed mb-6">
          Cargá cada compra y mirá cuánto gastás, cuánto ahorraste y dónde salía menos.
        </p>
      )}

      <PreguntaSubida />
      {sync.aviso && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4 flex justify-between gap-2">
          {sync.aviso}
          <button type="button" onClick={sync.cerrarAviso} aria-label="Cerrar el aviso" className="font-bold px-1">
            ✕
          </button>
        </p>
      )}
      {hogar && (personales.length > 0 || verMios) && (
        <div className="flex gap-2 mb-3" role="group" aria-label="Qué gastos ver">
          {[
            [false, "Hogar"],
            [true, "Solo míos"],
          ].map(([valor, etiqueta]) => (
            <button
              key={String(etiqueta)}
              type="button"
              aria-pressed={verMios === valor}
              onClick={() => {
                setVerMios(valor as boolean);
                setMesElegido(null);
              }}
              className={`rounded-full min-h-10 px-4 text-sm font-semibold border ${
                verMios === valor ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta-media border-linea"
              }`}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      )}
      {mios && (
        <p className="rounded-2xl bg-aviso-tenue text-tinta text-sm p-3 mb-4">
          Tus gastos personales, de antes del hogar. Solo los ves vos.
        </p>
      )}

      {sinGuardar && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4">
          Este navegador no deja guardar datos: vas a ver tus gastos en esta visita, pero no van a quedar guardados.
        </p>
      )}
      {lleno && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4">
          Llegaste a {MAXIMO_GASTOS} gastos guardados. Bajá tus gastos a Excel y borrá los más viejos para seguir cargando.
        </p>
      )}
      {avisoFijos && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4">
          El gasto quedó anotado, pero ya tenés {MAXIMO_FIJOS} gastos fijos: para que este se repita, dejá de repetir otro.
        </p>
      )}

      {mostrados.length > 0 && (
        <>
          {meses.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 mb-3" role="group" aria-label="Mes">
              {[...meses].reverse().map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === mes}
                  onClick={() => setMesElegido(m)}
                  className={`shrink-0 rounded-full min-h-10 px-4 text-sm font-semibold capitalize border ${
                    m === mes ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta-media border-linea"
                  }`}
                >
                  {mesEnPalabras(`${m}-01`)}
                  {m.slice(0, 4) !== hoy.slice(0, 4) ? ` ${m.slice(0, 4)}` : ""}
                </button>
              ))}
            </div>
          )}

          <PanelPrincipal
            nombre="Resumen del mes"
            antes={`En ${mesEnPalabras(`${mes}-01`)} gastaste`}
            cifra={<CifraAnimada valor={resumen.total} clave="gastos.total" />}
            indicadores={
              <>
                {avance && (
                  <Indicador
                    etiqueta={
                      avance.estado === "pasado"
                        ? "Te pasaste del presupuesto"
                        : avance.estado === "cerca"
                          ? "Cerca de tu presupuesto"
                          : hayOtros
                            ? "De tu presupuesto del súper"
                            : "De tu presupuesto"
                    }
                    valor={porcentajeEntero(Math.min(avance.fraccion, 9.99))}
                    adorno={<AnilloDeProgreso fraccion={avance.fraccion} color={colorAvance} clave="gastos.presupuesto" />}
                  />
                )}
                {ahorro.total > 0 && <Indicador etiqueta="Ahorraste" valor={formatearPesos(ahorro.total)} />}
                {reintegroPendiente > 0 && <Indicador etiqueta="Te tienen que devolver" valor={formatearPesos(reintegroPendiente)} />}
                {/* Las compras son del súper: un alquiler no es una compra (gastos-compartidos). */}
                {delMesSuper.length > 0 && <Indicador etiqueta={delMesSuper.length === 1 ? "Compra" : "Compras"} valor={delMesSuper.length} />}
              </>
            }
          >
            {resumen.variacion != null && (
              <p className="mt-2 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
                {Math.abs(resumen.variacion) < 0.005
                  ? "Lo mismo que el mes anterior"
                  : `${resumen.variacion > 0 ? "▲" : "▼"} ${porcentajeEntero(Math.abs(resumen.variacion))} ${resumen.variacion > 0 ? "más" : "menos"} que el mes anterior (${formatearPesos(resumen.mesAnterior!)})`}
              </p>
            )}
            {resumen.totalOtros > 0 && (
              <p className="mt-2 text-sm font-semibold text-panel-suave numero">
                Súper {formatearPesos(resumen.totalSuper)} · Otros gastos {formatearPesos(resumen.totalOtros)}
              </p>
            )}
            <Link to="/mes" className="mt-2 flex items-center min-h-11 text-sm font-bold text-white underline underline-offset-2">
              Ver tu mes →
            </Link>
          </PanelPrincipal>
        </>
      )}

      <CartelSocios gastos={gastos} />
      <PuntosDeMisGastos revision={revisionPuntos} />

      {pideEjemplo && !verEjemplo && !sinBasicos && (
        <div className="panel-oscuro rounded-3xl p-5 mb-4">
          <Esqueleto renglones={4} className="opacity-20" />
        </div>
      )}

      {miembros && !mios && gastos.length + pagos.length > 0 && (
        <TarjetaSaldo gastos={gastos} pagos={pagos} miembros={miembros} mes={mes} onSaldar={saldar} />
      )}

      {/* Guia del rediseño: debajo del mes y del saldo, los grupos de una vez (un viaje, una salida), aparte del mes
          (gasto-especial); solo con el servicio prendido. */}
      <TusEspeciales />

      {verEjemplo && (
        <section role="note" aria-label="Mes de ejemplo" className="rounded-2xl bg-aviso-tenue border border-linea p-4 mb-4 flex gap-3">
          <span aria-hidden="true">👀</span>
          <div className="text-sm text-tinta leading-relaxed">
            <p>
              <strong>Son datos de ejemplo:</strong> {ejemplo.length} tickets por {formatearPesos(ejemplo.reduce((s, g) => s + g.total, 0))} armados con
              precios de hoy. Cuando cargues tus tickets, esta página va a mostrar tus compras.
            </p>
            <button
              type="button"
              onClick={() => {
                descartarEjemplo();
                setDescartado(true);
              }}
              className="mt-2 rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-sm font-bold text-tinta hover:border-marca"
            >
              Borrar el ejemplo y empezar
            </button>
          </div>
        </section>
      )}

      {/* Una compra llevada al super con "Lleva tu compra": ¿se hizo? (confirmar-compra-online). */}
      <ConfirmarCompraOnline onGuardar={guardar} />

      <div id="cargar-gasto" className={`scroll-mt-24 ${mios ? "hidden" : ""}`}>
        {recienLeido && (
          <TicketRecienLeido
            key={recienLeido.id}
            gasto={gastos.find((g) => g.id === recienLeido.id) ?? recienLeido}
            sinZona={!zona}
            comparando={comparando}
            puntos={puntosPorGasto[recienLeido.id] ?? null}
            onPuntosVistos={marcarPuntosVistos}
            onVerGasto={() => verGasto(recienLeido.id)}
            onCerrar={() => setRecienLeido(null)}
          />
        )}
        {anotando ? (
          <AnotarMonto
            key={semilla?.id ?? "nuevo"}
            gastos={gastos}
            semilla={semilla ?? undefined}
            onGuardar={guardar}
            onCancelar={() => {
              setAnotando(false);
              setSemilla(null);
            }}
          />
        ) : (
          <CargarTicket
            gastos={gastos}
            rubros={rubrosNoSuper}
            rubrosDelSuper={rubrosDelSuper}
            onCambiarRubros={cambiarRubros}
            onGuardar={guardar}
            onPuntos={() => setRevisionPuntos((r) => r + 1)}
            onResultadoDePuntos={recibirPuntos}
            mensajePuntos={avisoVisible?.texto ?? null}
            onAnotarAMano={(leido) => {
              setSemilla(leido ?? null);
              setAnotando(true);
            }}
          />
        )}
      </div>

      {mostrados.length > 0 && (
        <>
          {/* La plata que te tienen que devolver es algo para hacer: queda a la vista, no dentro del detalle. */}
          {bloques.devolver.tieneDatos && bloques.devolver.contenido}

          {/* Guia del rediseño: la pantalla muestra poco y el detalle va a un toque. */}
          <details className="mb-4 group">
            <summary className="tarjeta cursor-pointer list-none flex items-center justify-between min-h-12 px-5 text-base font-bold text-tinta">
              Más detalle de tu mes
              <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
            </summary>
            <div className="mt-4">
              {ORDEN_DE_BLOQUES.filter((b) => b !== "devolver" && bloques[b].tieneDatos).map((b) => (
                <Fragment key={b}>{bloques[b].contenido}</Fragment>
              ))}

              {/* El detalle del mes en la cadena mas barata de la zona (mis-gastos-para-volver). */}
              <div className="mb-4">
                <ElMesEnTuZona gastos={mostradosSuper} mes={mes} coberturaMinima={coberturaMinima} />
              </div>

              <ParaTuProximaCompra habitual={habitual} />
            </div>
          </details>

          <section className="tarjeta p-5 sm:p-6 mb-6" aria-labelledby="titulo-movimientos">
            <h2 id="titulo-movimientos" className="text-base font-bold text-tinta mb-1 flex items-baseline justify-between gap-2">
              Movimientos
              <span className="text-xs font-semibold text-tinta-suave">
                {resumen.gastos.length} {resumen.gastos.length === 1 ? "gasto" : "gastos"}
              </span>
            </h2>
            {porDia(resumen.gastos).map((dia) => (
              <div key={dia.fecha}>
                <h3 className="mt-4 mb-1 text-xs font-bold uppercase tracking-wide text-tinta-suave">{encabezadoDeDia(dia.fecha, hoy)}</h3>
                <ul className="divide-y divide-linea">
                  {dia.gastos.map((g) => (
                    <li key={g.id} id={`gasto-${g.id}`}>
                      <TicketGuardado
                        gasto={g}
                        coberturaMinima={coberturaMinima}
                        comparacionDelMes={
                          preciosVigentes && zonaVisible && coberturaMinima != null && conProductos(g)
                            ? compararConPrecios(g, preciosVigentes, zonaVisible, coberturaMinima)
                            : null
                        }
                        onBorrar={verEjemplo ? undefined : mios ? () => borrarDeMios(g) : () => borrarGastos([g])}
                        miembros={mios ? null : miembros}
                        sinSubir={enCuenta && pendientesSinSubir.has(g.id)}
                        onEditar={verEjemplo ? undefined : mios ? editarEnMios : editar}
                        onRepetir={
                          verEjemplo || mios
                            ? undefined
                            : () => {
                                setSemilla(g);
                                setAnotando(true);
                                document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start", behavior: "smooth" });
                              }
                        }
                        conHogar={!mios}
                        onCambiarReparto={
                          miembros && !mios ? (v) => actualizar(gastos.map((x) => (x.id === g.id ? { ...x, ...v, actualizado: Date.now() } : x))) : undefined
                        }
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {miembros && !mios && pagos.some((p) => p.fecha.startsWith(mes)) && (
              <div>
                <h3 className="mt-4 mb-1 text-xs font-bold uppercase tracking-wide text-tinta-suave">Pagos entre ustedes</h3>
                <ul className="divide-y divide-linea">
                  {pagos
                    .filter((p) => p.fecha.startsWith(mes))
                    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
                    .map((p) => (
                      <li key={p.id} className="flex items-center gap-3 min-h-12 py-2">
                        <span aria-hidden="true" className="w-10 h-10 rounded-xl grid place-items-center bg-ahorro-tenue text-lg shrink-0">🤝</span>
                        <span className="flex-1 min-w-0 text-sm font-semibold text-tinta numero">{fraseDelPago(p, miembros)}</span>
                        <span className="text-xs text-tinta-suave shrink-0">{p.fecha.slice(8, 10)}/{p.fecha.slice(5, 7)}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {ORDEN_DE_BLOQUES.filter((b) => !bloques[b].tieneDatos).map((b) => (
            <BloquePlegado key={b} titulo={bloques[b].titulo} accion={bloques[b].accion} onAccion={bloques[b].onAccion} />
          ))}

          <details className="tarjeta p-5 sm:p-6 mb-3 group">
            <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
              Semana a semana
              <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
            </summary>
            <p className="text-xs font-semibold text-tinta-suave numero mt-1 mb-3">
              {formatearPesos(Math.round(gastoPorDia(resumen.total, mes, hoy)))} por día · promedio semanal{" "}
              {formatearPesos(Math.round(gastoPorDia(resumen.total, mes, hoy) * 7))}
            </p>
            <SemanaASemana
              tramos={semanas}
              tramoDeHoy={mesDe(hoy) === mes ? Math.min(Math.floor((Number(hoy.slice(8, 10)) - 1) / 7), semanas.length - 1) : null}
            />
          </details>

          {!verEjemplo && !mios && <TusGastosFijos fijos={fijos} onCambiar={cambiarFijos} />}

          {!verEjemplo && !mios && (
            <details className="tarjeta p-5 sm:p-6 mb-3 group">
              <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
                Presupuesto del mes
                <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
              </summary>
              <div className="mt-3" aria-label="Presupuesto">
                <PresupuestoDelMes gastado={resumen.totalSuper} onCambiar={setPresupuesto} />
              </div>
            </details>
          )}

          {!verEjemplo && !mios && (
            <details className="tarjeta p-5 sm:p-6 mb-3 group">
              <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
                Tus rubros
                <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
              </summary>
              <div className="mt-3">
                <TusRubros
                  rubros={rubrosNoSuper}
                  gastos={gastos}
                  rubrosDelSuper={rubrosDelSuper}
                  onCambiar={cambiarRubros}
                />
              </div>
            </details>
          )}

          {!verEjemplo && !mios && (
            <details className="tarjeta p-5 sm:p-6 mb-6 group">
              <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
                Excel, compartir y borrar
                <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
              </summary>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => bajarExcel(gastos, hoyEnArgentina(), miembros ? { miembros, pagos } : undefined)}
                className="bg-ahorro text-white font-bold rounded-2xl min-h-12 px-5"
              >
                Bajar a Excel
              </button>
              {/* Informe del mes para compartir (openspec mis-gastos-para-volver). */}
              <BotonCompartir
                etiqueta="Compartir el mes"
                copiarTexto
                datos={() => ({
                  titulo: "Mis gastos en el súper · Changuito",
                  texto: textoInformeDelMes(resumen, nombreCategoria),
                  url: `${origenPublico()}/gastos`,
                })}
              />
              {confirmarBorrarTodo ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-tinta">
                    {hogar
                      ? `¿Borrar los ${gastos.filter(esMio).length} gastos que cargaste? Se borran para todo el hogar; los de los demás quedan. No se puede deshacer.`
                      : fijos.length > 0
                        ? "¿Borrar todos tus gastos y tus gastos fijos? No se puede deshacer."
                        : "¿Borrar todos tus gastos? No se puede deshacer."}
                  </span>
                  <button
                    type="button"
                    className="text-alerta font-bold min-h-11 px-3"
                    onClick={() => {
                      // Sin hogar se borran tambien los fijos (si no, volverian a anotarse);
                      // en un hogar son de todos: sus meses borrados quedan salteados.
                      if (!hogar && fijos.length > 0) cambiarFijos([]);
                      if (hogar) {
                        borrarGastos(gastos.filter(esMio));
                      } else if (enCuenta) {
                        actualizar([]);
                      } else {
                        borrarTodos();
                        setGastos([]);
                      }
                      setMesElegido(null);
                      setConfirmarBorrarTodo(false);
                    }}
                  >
                    Sí, borrar todo
                  </button>
                  <button type="button" className="text-tinta-media font-semibold min-h-11 px-3" onClick={() => setConfirmarBorrarTodo(false)}>
                    No
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmarBorrarTodo(true)} className="text-tinta-media text-sm font-semibold min-h-11 px-2">
                  Borrar todos mis gastos
                </button>
              )}
            </div>
            </details>
          )}
          <p className="text-xs text-tinta-suave text-center mb-4">
            {!enCuenta
              ? "Tus gastos quedan solo en este teléfono."
              : hogar && !mios
                ? "Tus gastos se guardan en tu cuenta y los ve tu hogar."
                : "Tus gastos se guardan en tu cuenta."}
            {enCuenta && sync.sinSubir > 0 && ` ${sync.sinSubir === 1 ? "Hay 1 gasto sin subir" : `Hay ${sync.sinSubir} gastos sin subir`}: se sube cuando vuelva la conexión.`}
          </p>
        </>
      )}

      {/* La cuenta y el hogar (gastos-compartidos): solo con el interruptor prendido. */}
      <SeccionHogar />
      <TarjetaCompartir />
      <SeccionCuenta />

      <details className="text-sm text-tinta-media mb-6">
        <summary className="cursor-pointer min-h-11 flex items-center font-semibold">Qué pasa con tus fotos y tus gastos</summary>
        <div className="pt-2">
          <TextoAviso />
        </div>
      </details>
    </div>
  );
}

export default GastosPage;
