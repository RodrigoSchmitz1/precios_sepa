import { Fragment, useState, type ReactNode } from "react";
import { origenPublico } from "../utils/plataforma";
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
import YaPagaste from "../components/compra/YaPagaste";
import { useCompras } from "../components/compra/useCompras";
import { useAnotador } from "../contexto/anotador";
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
import { fechaCorta, formatearPesos } from "../utils/formato";
import { MAXIMO_GASTOS, borrarTodos, hoyEnArgentina } from "../utils/gastos";
import { encabezadoDeDia, gastoPorDia, mesDe, porDia, textoInformeDelMes } from "../utils/resumenGastos";
import { SemanaASemana } from "../components/gastos/GraficosDelMes";
import { nombreCategoria } from "../utils/nombres";
import { conProductos } from "../utils/compraOnline";
import SeccionCuenta, { PreguntaSubida } from "../components/cuenta/SeccionCuenta";
import BloquePlegado from "../components/paneles/BloquePlegado";
import Esqueleto from "../components/paneles/Esqueleto";
import TicketRecienLeido from "../components/gastos/TicketRecienLeido";
import { ORDEN_DE_BLOQUES, faltaParaTuInflacion, tieneAhorro, tieneEnQueGastaste, tieneInflacion, tieneProductos, type Bloque } from "../utils/bloquesDeGastos";
import { SeccionHogar, TarjetaCompartir } from "../components/hogar/Hogar";
import TarjetaSaldo from "../components/hogar/TarjetaSaldo";
import { fraseDelPago } from "../utils/reparto";
import TusEspeciales from "../components/especial/TusEspeciales";
import { useMisGastos } from "../components/gastos/useMisGastos";
import { useHoja } from "../contexto/useHoja";
import Hoja from "../components/Hoja";
import Icono from "../components/Icono";
import Pestanas from "../components/Pestanas";
import Fila from "../components/Fila";
import Pila from "../components/gastos/Pila";
import DentroDeLamina from "../components/gastos/DentroDeLamina";
import PanelDelMes from "../components/gastos/PanelDelMes";
import { armarLaminas, type Tono } from "../utils/laminas";
import { reintegrosDelMes } from "../utils/reintegros";
import { Handshake, X } from "lucide-react";
import type { Gasto } from "../types";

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
    fechaAnotar,
    pidioFoto,
    setPidioFoto,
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
    reemplaza,
    setReemplaza,
    avance,
    productos,
    inflacion,
  } = useMisGastos();

  const { hoja, abrir, cerrar } = useHoja();
  const { pendiente } = useCompras();
  const { corregir } = useAnotador();
  const estimado = gastos.find((g) => g.estimado);
  const [vista, setVista] = useState<"rubro" | "dia">("rubro");
  // La lamina abierta es de su mes: al cambiar de mes quedan todas cerradas.
  const [elegida, setElegida] = useState<{ mes: string; clave: string | null }>({ mes, clave: null });
  const abierta = elegida.mes === mes ? elegida.clave : null;
  const laminas = armarLaminas(resumen.gastos, rubros);
  const hayLaminaDeSuper = laminas.some((l) => l.tipo === "super");
  const reintegros = reintegrosDelMes(delMesSuper, hoy);
  const anotar = () => {
    setSemilla(null);
    setAnotando(true);
  };
  const cerrarAnotar = () => {
    setAnotando(false);
    setSemilla(null);
  };
  const verFoto = !mios && (pidioFoto || mostrados.length === 0 || verEjemplo || !!avisoVisible);

  // La accion de un bloque plegado: ir a cargar (en el ejemplo o en "Solo mios" no hay).
  const irACargar = (abrirFormulario: boolean) => {
    if (abrirFormulario) setAnotando(true);
    document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };
  const puedeCargar = !verEjemplo && !mios;
  const conTicket = fotos ? "Cargá un ticket con foto" : "Muy pronto, con la foto del ticket";
  const accionConTicket = puedeCargar && fotos ? () => irACargar(false) : undefined;
  const accionAMano = puedeCargar ? () => irACargar(true) : undefined;

  const bloques: Record<Exclude<Bloque, "devolver">, { tieneDatos: boolean; contenido: ReactNode; titulo: string; accion: string; onAccion?: () => void }> = {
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

  const movimiento = (g: Gasto, como: { enLamina?: boolean; tono?: Tono }) => (
    <TicketGuardado
      {...como}
      gasto={g}
      coberturaMinima={coberturaMinima}
      comparacionDelMes={
        preciosVigentes && zonaVisible && coberturaMinima != null && conProductos(g) ? compararConPrecios(g, preciosVigentes, zonaVisible, coberturaMinima) : null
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
            }
      }
      conHogar={!mios}
      onCambiarReparto={miembros && !mios ? (v) => actualizar(gastos.map((x) => (x.id === g.id ? { ...x, ...v, actualizado: Date.now() } : x))) : undefined}
    />
  );
  // Por dia, cada gasto lleva el color de su lamina; agrupado por producto son todos del super.
  const tonoDe = (g: Gasto): Tono => laminas.find((l) => (l.tipo === "rubro" || l.tipo === "super" || l.tipo === "otros") && l.gastos.includes(g))?.tono ?? "violeta";
  const pagosDelMes = miembros && !mios ? pagos.filter((p) => p.fecha.startsWith(mes)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado) : [];

  return (
    <div className="max-w-3xl mx-auto max-sm:-mt-7">
      <h1 className="sr-only">Mis gastos</h1>
      <Pestanas />

      {mostrados.length === 0 && (
        <p className="text-base text-tinta-media leading-relaxed mb-6">
          Cargá cada compra y mirá cuánto gastás, cuánto ahorraste y dónde salía menos.
        </p>
      )}

      <PreguntaSubida />
      {sync.aviso && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4 flex justify-between gap-2">
          {sync.aviso}
          <button type="button" onClick={sync.cerrarAviso} aria-label="Cerrar el aviso" className="grid size-8 shrink-0 place-items-center">
            <Icono de={X} tam={18} />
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
        <PanelDelMes
          mes={mes}
          hoy={hoy}
          meses={meses}
          onMes={setMesElegido}
          onAnotar={mios ? undefined : anotar}
          total={resumen.total}
          variacion={resumen.variacion}
          mesAnterior={resumen.mesAnterior}
          ahorro={ahorro.total}
          reintegros={reintegros.filas.length > 0 ? { pendiente: reintegros.pendiente, vencido: reintegros.filas.some((f) => f.estado === "vencido") } : null}
          onReintegros={() => abrir("reintegros")}
          avance={avance}
          avanceEnIndicador={!hayLaminaDeSuper}
        />
      )}

      <CartelSocios gastos={gastos} />
      <PuntosDeMisGastos revision={revisionPuntos} />

      {pideEjemplo && !verEjemplo && !sinBasicos && (
        <div data-esqueleto className="mb-4">
          <Esqueleto renglones={2} className="mb-4 [&>span]:h-16 [&>span]:rounded-2xl" />
          <div aria-hidden="true" className="h-56 rounded-t-[26px] bg-papel-hundido" />
        </div>
      )}

      {verEjemplo && (
        <section role="note" aria-label="Mes de ejemplo" className="rounded-2xl bg-papel-hundido p-4 my-3 text-sm text-tinta leading-relaxed">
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
            className="mt-2 fondo-marca min-h-11 rounded-xl px-4 text-sm font-extrabold text-white"
          >
            Borrar el ejemplo y empezar
          </button>
        </section>
      )}

      {/* Al volver del sitio del super: ¿se pago? (openspec terminar-la-compra). */}
      {pendiente && !pendiente.sin && (
        <div className="compra mb-5 overflow-hidden rounded-[22px] bg-[#ffc62e] pb-4 text-[#14122b]">
          <YaPagaste compra={pendiente} />
        </div>
      )}
      {estimado && (
        <p className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-papel-hundido px-4 py-2 text-sm">
          <span>
            Tu compra en {estimado.cadena} tiene un total estimado: {formatearPesos(estimado.total)}
          </span>
          <button type="button" onClick={() => corregir(estimado.id)} className="min-h-11 font-bold underline underline-offset-2">
            Corregir
          </button>
        </p>
      )}
      {reemplaza && (
        <Hoja titulo="¿Es la compra que pediste?" onCerrar={() => setReemplaza(null)}>
          <p className="mb-4 text-sm">
            Tenés una compra en {reemplaza.cadena} del {fechaCorta(reemplaza.fecha)} con un total estimado de {formatearPesos(reemplaza.total)}. Si es la
            misma, queda solo el ticket.
          </p>
          <button
            type="button"
            className="min-h-14 w-full rounded-2xl fondo-marca text-base font-extrabold text-white"
            onClick={() => {
              borrarGastos([reemplaza]);
              setReemplaza(null);
            }}
          >
            Sí, es esa
          </button>
          <button type="button" className="mt-2 min-h-12 w-full text-base font-bold" onClick={() => setReemplaza(null)}>
            No, es otra
          </button>
        </Hoja>
      )}

      {/* La carga por foto sigue en la pagina aunque no se vea, para no perder una lectura a medias. */}
      <div id="cargar-gasto" className={`scroll-mt-24 ${mios ? "hidden" : ""}`}>
        {recienLeido && (
          <TicketRecienLeido
            key={recienLeido.id}
            gasto={gastos.find((g) => g.id === recienLeido.id) ?? recienLeido}
            sinZona={!zona}
            comparando={comparando}
            puntos={puntosPorGasto[recienLeido.id] ?? null}
            onPuntosVistos={marcarPuntosVistos}
            onVerGasto={() => {
              setVista("dia");
              verGasto(recienLeido.id);
            }}
            onCerrar={() => setRecienLeido(null)}
          />
        )}
        <div className={verFoto ? "mt-3" : "hidden"} onClickCapture={() => setPidioFoto(true)}>
          <CargarTicket
            gastos={gastos}
            rubros={rubrosNoSuper}
            rubrosDelSuper={rubrosDelSuper}
            onCambiarRubros={cambiarRubros}
            onGuardar={(g, entidad) => {
              setPidioFoto(false);
              guardar(g, entidad);
            }}
            onPuntos={() => setRevisionPuntos((r) => r + 1)}
            onResultadoDePuntos={recibirPuntos}
            mensajePuntos={avisoVisible?.texto ?? null}
            onAnotarAMano={(leido) => {
              setSemilla(leido ?? null);
              setAnotando(true);
            }}
          />
        </div>
      </div>

      {mostrados.length > 0 && (
        <>
          <div className="mt-2 mb-1 flex gap-4" role="group" aria-label="Cómo verlo">
            {(
              [
                ["rubro", "Por rubro"],
                ["dia", "Por día"],
              ] as const
            ).map(([valor, texto]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={vista === valor}
                onClick={() => setVista(valor)}
                className={`min-h-11 border-b-[3px] font-bold ${vista === valor ? "border-marca text-tinta" : "border-transparent text-tinta-media"}`}
              >
                {texto}
              </button>
            ))}
          </div>

          {vista === "rubro" ? (
            <Pila
              key={`${mios}-${mes}`}
              laminas={laminas}
              abierta={abierta}
              onAbrir={(clave) => setElegida({ mes, clave })}
              dentro={(l) => <DentroDeLamina lamina={l} rubros={rubros ?? {}} avance={avance} movimiento={(g) => movimiento(g, { enLamina: true })} />}
            />
          ) : (
            <section aria-label="Movimientos">
              {porDia(resumen.gastos).map((dia) => (
                <div key={dia.fecha}>
                  <h2 className="mt-3 mb-0.5 text-sm font-bold text-tinta-media">{encabezadoDeDia(dia.fecha, hoy)}</h2>
                  <ul>
                    {dia.gastos.map((g) => (
                      <li key={g.id} id={`gasto-${g.id}`}>
                        {movimiento(g, { tono: tonoDe(g) })}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {miembros && pagosDelMes.length > 0 && (
                <div>
                  <h2 className="mt-3 mb-0.5 text-sm font-bold text-tinta-media">Pagos entre ustedes</h2>
                  <ul className="divide-y divide-linea">
                    {pagosDelMes.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 min-h-12 py-2">
                        <Icono de={Handshake} className="text-ahorro" />
                        <span className="flex-1 min-w-0 text-sm font-semibold text-tinta numero">{fraseDelPago(p, miembros)}</span>
                        <span className="text-xs text-tinta-suave shrink-0">
                          {p.fecha.slice(8, 10)}/{p.fecha.slice(5, 7)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {miembros && !mios && gastos.length + pagos.length > 0 && <TarjetaSaldo gastos={gastos} pagos={pagos} miembros={miembros} mes={mes} onSaldar={saldar} />}

      {/* Los grupos de una vez (un viaje, una salida), aparte del mes (gasto-especial). */}
      <div className="mt-4">
        <TusEspeciales />
      </div>

      {mostrados.length > 0 && (
        <>
          <div className="mt-4 mb-4">
            <Fila titulo="Más detalle de tu mes" detalle="Rubros, ahorro, tu inflación y semana a semana">
              {ORDEN_DE_BLOQUES.filter((b) => b !== "devolver").map((b) => bloques[b].tieneDatos && <Fragment key={b}>{bloques[b].contenido}</Fragment>)}

              <section aria-label="Semana a semana" className="tarjeta p-5 mb-4">
                <h2 className="text-base font-bold text-tinta">Semana a semana</h2>
                <p className="text-xs font-semibold text-tinta-suave numero mt-1 mb-3">
                  {formatearPesos(Math.round(gastoPorDia(resumen.total, mes, hoy)))} por día · promedio semanal{" "}
                  {formatearPesos(Math.round(gastoPorDia(resumen.total, mes, hoy) * 7))}
                </p>
                <SemanaASemana
                  tramos={semanas}
                  tramoDeHoy={mesDe(hoy) === mes ? Math.min(Math.floor((Number(hoy.slice(8, 10)) - 1) / 7), semanas.length - 1) : null}
                />
              </section>

              {/* El detalle del mes en la cadena mas barata de la zona (mis-gastos-para-volver). */}
              <div className="mb-4">
                <ElMesEnTuZona gastos={mostradosSuper} mes={mes} coberturaMinima={coberturaMinima} />
              </div>
              <ParaTuProximaCompra habitual={habitual} />

              {ORDEN_DE_BLOQUES.map(
                (b) => b !== "devolver" && !bloques[b].tieneDatos && <BloquePlegado key={b} titulo={bloques[b].titulo} accion={bloques[b].accion} onAccion={bloques[b].onAccion} />,
              )}
            </Fila>

            {!verEjemplo && !mios && (
              <>
                <Fila titulo="Gastos fijos, rubros y presupuesto">
                  <TusGastosFijos fijos={fijos} onCambiar={cambiarFijos} />
                  <section aria-label="Presupuesto" className="mb-4">
                    <h2 className="text-base font-bold text-tinta">Presupuesto del mes</h2>
                    <PresupuestoDelMes gastado={resumen.totalSuper} onCambiar={setPresupuesto} />
                  </section>
                  <section aria-label="Tus rubros">
                    <h2 className="text-base font-bold text-tinta mb-2">Tus rubros</h2>
                    <TusRubros rubros={rubrosNoSuper} gastos={gastos} rubrosDelSuper={rubrosDelSuper} onCambiar={cambiarRubros} />
                  </section>
                </Fila>
                <Fila titulo="Excel, compartir y borrar">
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
                </Fila>
              </>
            )}
          </div>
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

      {anotando && !mios && (
        <Hoja titulo="Anotar un gasto" onCerrar={cerrarAnotar}>
          <AnotarMonto
            key={semilla?.id ?? fechaAnotar ?? "nuevo"}
            fechaInicial={fechaAnotar}
            gastos={gastos}
            semilla={semilla ?? undefined}
            onGuardar={(g, entidad, opciones) => {
              setVista("rubro");
              guardar(g, entidad, opciones);
            }}
            onCancelar={cerrarAnotar}
            onFoto={
              fotos
                ? () => {
                    cerrarAnotar();
                    setPidioFoto(true);
                    window.setTimeout(() => document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start" }), 50);
                  }
                : undefined
            }
          />
        </Hoja>
      )}
      {hoja === "reintegros" && reintegros.filas.length > 0 && (
        <Hoja titulo="Te tienen que devolver" onCerrar={cerrar}>
          <TeTienenQueDevolver gastos={delMesSuper} hoy={hoy} promos={promosCrudas} onMarcar={verEjemplo ? undefined : marcarReintegro} enHoja />
        </Hoja>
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
