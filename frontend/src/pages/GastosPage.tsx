import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { origenPublico } from "../utils/plataforma";
import { Link, useLocation, useSearchParams } from "react-router";
import { cotizarLista, obtenerBasicos, obtenerEstadoGastos } from "../api/client";
import { useZona } from "../contexto/zona";
import Titular from "../components/Titular";
import AnotarMonto, { type OpcionesAlGuardar } from "../components/gastos/AnotarMonto";
import TusGastosFijos from "../components/gastos/TusGastosFijos";
import { MAXIMO_FIJOS, fijoDesdeGasto, fijosQueFaltan, guardarFijos, leerFijos, saltearBorrados } from "../utils/gastosFijos";
import CargarTicket, { TextoAviso } from "../components/gastos/CargarTicket";
import TicketGuardado from "../components/gastos/TicketGuardado";
import ElMesEnTuZona from "../components/gastos/ElMesEnTuZona";
import ParaTuProximaCompra from "../components/gastos/ParaTuProximaCompra";
import PresupuestoDelMes from "../components/gastos/PresupuestoDelMes";
import TusRubros from "../components/gastos/TusRubros";
import { guardarRubros, leerRubros, type RubroNoSuper } from "../utils/rubrosNoSuper";
import EnQueGastaste from "../components/gastos/EnQueGastaste";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import ConfirmarCompraOnline from "../components/ConfirmarCompraOnline";
import { useTarjetas } from "../utils/tarjetas";
import { ahorroDelMes, pagoDelGasto, podiasAhorrar } from "../utils/ahorroDelMes";
import { reasignarTopes } from "../utils/topes";
import TeTienenQueDevolver from "../components/gastos/TeTienenQueDevolver";
import { conCadenasDePantalla } from "../utils/promosBancarias";
import LoQueAhorraste from "../components/gastos/LoQueAhorraste";
import LoQueMasCompraste from "../components/gastos/LoQueMasCompraste";
import TarjetaTuInflacion from "../components/gastos/TarjetaTuInflacion";
import { armarComparacion, compararConPrecios, itemsDelTicket, puedeCompararse } from "../utils/comparacionTicket";
import { MAXIMO_PRODUCTOS } from "../utils/lista";
import { cadenasVisibles } from "../utils/zona";
import BotonCompartir from "../components/BotonCompartir";
import CartelSocios from "../components/historial/CartelSocios";
import PuntosDeMisGastos from "../components/gastos/PuntosDeMisGastos";
import { compraHabitual } from "../utils/compraHabitual";
import type { Basico, Gasto, GastoFijo } from "../types";
import { descartarEjemplo, ejemploDescartado, gastosDeEjemplo } from "../utils/gastosDeEjemplo";
import { bajarExcel } from "../utils/excelGastos";
import { formatearPesos, mesEnPalabras, porcentajeEntero } from "../utils/formato";
import { MAXIMO_GASTOS, agregarGasto, borrarTodos, esDelSuper, guardarGastos, hoyEnArgentina, leerCoberturaMinima, leerGastos, soloSuper } from "../utils/gastos";
import {
  encabezadoDeDia,
  gastoPorDia,
  mesDe,
  mesesConGastos,
  porDia,
  productosDelMes,
  resumirMes,
  semanasDelMes,
  textoInformeDelMes,
  type MapaRubros,
} from "../utils/resumenGastos";
import { SemanaASemana } from "../components/gastos/GraficosDelMes";
import { nombreCategoria } from "../utils/nombres";
import { conProductos } from "../utils/compraOnline";
import { useCuenta } from "../contexto/cuenta";
import { useSincronizar } from "../contexto/useSincronizar";
import SeccionCuenta, { PreguntaSubida } from "../components/cuenta/SeccionCuenta";
import PanelPrincipal from "../components/paneles/PanelPrincipal";
import Indicador from "../components/paneles/Indicador";
import CifraAnimada from "../components/paneles/CifraAnimada";
import AnilloDeProgreso from "../components/paneles/AnilloDeProgreso";
import BloquePlegado from "../components/paneles/BloquePlegado";
import Esqueleto from "../components/paneles/Esqueleto";
import TicketRecienLeido, { type PuntosDelTicket } from "../components/gastos/TicketRecienLeido";
import { avancePresupuesto, leerPresupuesto } from "../utils/presupuesto";
import { reintegrosDelMes } from "../utils/reintegros";
import { tuInflacion } from "../utils/tuInflacion";
import {
  ORDEN_DE_BLOQUES,
  faltaParaTuInflacion,
  tieneAhorro,
  tieneEnQueGastaste,
  tieneInflacion,
  tieneProductos,
  tieneReintegros,
  type Bloque,
} from "../utils/bloquesDeGastos";
import { SeccionHogar, TarjetaCompartir } from "../components/hogar/Hogar";
import TarjetaSaldo from "../components/hogar/TarjetaSaldo";
import { fraseDelPago } from "../utils/reparto";
import { conHogarPorDefecto } from "../utils/sumarGasto";
import TusEspeciales from "../components/especial/TusEspeciales";
import {
  guardarPagos,
  guardarPersonales,
  leerPagos,
  leerPendientes,
  leerPersonales,
  marcarPendientes,
  pendientesDeGastos,
  traerPersonales,
} from "../utils/sincronizar";
import type { PagoEntreMiembros } from "../utils/saldoHogar";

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
  const [gastos, setGastos] = useState<Gasto[]>(() => leerGastos());
  // Sube cuando la API termina de sumar los puntos de un ticket: el saldo se vuelve a pedir (openspec puntos-changuito).
  const [revisionPuntos, setRevisionPuntos] = useState(0);
  // Los rubros que no son del super, elegidos por el usuario (gastos-compartidos).
  const [rubrosNoSuper, setRubrosNoSuper] = useState<RubroNoSuper[]>(() => leerRubros());
  // Los gastos fijos de cada mes (carga-rapida-en-gastos).
  const [fijos, setFijos] = useState<GastoFijo[]>(() => leerFijos());
  // La cuenta y el hogar (gastos-compartidos). Apagados, todo sigue como antes.
  const { activo, cuenta, consultar, revision } = useCuenta();
  const sync = useSincronizar();
  const [pagos, setPagos] = useState<PagoEntreMiembros[]>(() => leerPagos());
  const [personales, setPersonales] = useState<Gasto[]>(() => leerPersonales());
  const [verMios, setVerMios] = useState(false);
  // Despues de sincronizar (o de una accion del hogar) se vuelve a leer lo guardado.
  const [revisionLeida, setRevisionLeida] = useState(revision);
  if (revisionLeida !== revision) {
    setRevisionLeida(revision);
    setGastos(leerGastos());
    setPagos(leerPagos());
    setPersonales(leerPersonales());
    setRubrosNoSuper(leerRubros());
    setFijos(leerFijos());
  }
  useEffect(() => consultar(), [consultar]);
  const enCuenta = activo === true && cuenta !== null;
  const hogar = enCuenta ? cuenta.hogar : null;
  const miembros = hogar?.miembros ?? null;
  const mios = !!hogar && verMios;
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#cuenta" && activo) document.getElementById("cuenta")?.scrollIntoView?.({ block: "start" });
  }, [hash, activo]);
  useEffect(() => {
    if (!mios) return;
    let cancelado = false;
    traerPersonales().then((ok) => ok && !cancelado && setPersonales(leerPersonales()));
    return () => {
      cancelado = true;
    };
  }, [mios]);
  const { zona } = useZona();
  const [descartado, setDescartado] = useState(ejemploDescartado);
  const [basicos, setBasicos] = useState<Basico[]>([]);
  const pideEjemplo = gastos.length === 0 && !descartado && !mios;
  // Para el esqueleto: sin basicos no va a haber ejemplo.
  const [sinBasicos, setSinBasicos] = useState(false);
  useEffect(() => {
    if (!pideEjemplo) return;
    let cancelado = false;
    Promise.resolve()
      .then(() => obtenerBasicos())
      .then((b) => {
        if (cancelado) return;
        setBasicos(b);
        setSinBasicos(b.length === 0);
      })
      .catch(() => {
        /* sin basicos no hay ejemplo: la pagina queda como antes */
        if (!cancelado) setSinBasicos(true);
      });
    return () => {
      cancelado = true;
    };
  }, [pideEjemplo]);
  const hoy = hoyEnArgentina();
  const cadenasZona = zona?.cadenas.join("|") ?? "";
  const ejemplo = useMemo(
    () => (pideEjemplo ? gastosDeEjemplo(basicos, cadenasZona ? cadenasZona.split("|") : [], hoy) : []),
    [pideEjemplo, basicos, cadenasZona, hoy]
  );
  const verEjemplo = ejemplo.length > 0;
  // "Solo mios": en un hogar, los gastos personales de antes, aparte del hogar.
  const mostrados = verEjemplo ? ejemplo : mios ? personales : gastos;
  const [anotando, setAnotando] = useState(false);
  // "Repetir hoy": el gasto de base del formulario.
  const [semilla, setSemilla] = useState<Gasto | null>(null);
  const [avisoFijos, setAvisoFijos] = useState(false);
  const [sinGuardar, setSinGuardar] = useState(false);
  const [lleno, setLleno] = useState(false);
  const [confirmarBorrarTodo, setConfirmarBorrarTodo] = useState(false);
  const meses = useMemo(() => mesesConGastos(mostrados), [mostrados]);
  const [mesElegido, setMesElegido] = useState<string | null>(null);
  const mes = mesElegido && meses.includes(mesElegido) ? mesElegido : (meses[0] ?? mesDe(hoyEnArgentina()));
  const resumen = useMemo(() => resumirMes(mostrados, mes), [mostrados, mes]);
  // Los analisis de super miran solo el super (gastos-compartidos): el alquiler no
  // cambia la cadena mas barata, ni las promos, ni tu inflacion.
  const mostradosSuper = useMemo(() => soloSuper(mostrados), [mostrados]);
  const delMesSuper = useMemo(() => soloSuper(resumen.gastos), [resumen.gastos]);
  const hayOtros = useMemo(() => mostrados.some((g) => !!g.rubro), [mostrados]);
  // En el ejemplo todas las lineas estan vinculadas: se compara siempre.
  const coberturaMinima = verEjemplo ? 0 : leerCoberturaMinima();
  const habitual = useMemo(() => compraHabitual(gastos, hoy), [gastos, hoy]);
  const semanas = useMemo(() => semanasDelMes(mostrados, mes), [mostrados, mes]);

  // Los rubros (app-para-el-usuario) y el boton Ticket de la barra (/gastos?cargar=1):
  // con la lectura de fotos apagada, abre directo la carga del monto a mano.
  const [rubros, setRubros] = useState<MapaRubros | null>(null);
  const [fotos, setFotos] = useState(false);
  const rubrosDelSuper = [...new Set(Object.values(rubros ?? {}))];
  const [parametros, setParametros] = useSearchParams();
  const pideCargar = parametros.get("cargar") === "1";
  useEffect(() => {
    let cancelado = false;
    const abrirCarga = (fotos: boolean) => {
      if (!pideCargar) return;
      if (!fotos) setAnotando(true);
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          nuevos.delete("cargar");
          return nuevos;
        },
        { replace: true }
      );
      document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start" });
    };
    obtenerEstadoGastos()
      .then((estado) => {
        if (cancelado) return;
        // En un arranque en frio la API todavia no tiene los rubros: el segundo
        // pedido los espera. Mientras, se agrupa por categoria (rubros en null).
        if (estado.rubros_pendientes)
          obtenerEstadoGastos(true)
            .then((e) => !cancelado && setRubros(e.rubros ?? {}))
            .catch(() => !cancelado && setRubros({}));
        else setRubros(estado.rubros ?? {});
        setFotos(estado.fotos);
        abrirCarga(estado.fotos);
      })
      .catch(() => {
        if (cancelado) return;
        setRubros({});
        abrirCarga(false);
      });
    return () => {
      cancelado = true;
    };
  }, [pideCargar, setParametros]);

  // Cuanto salia cada ticket en la cadena mas barata de la zona, con UNA sola
  // cotizacion para todo el mes (app-para-el-usuario): no un pedido por ticket.
  const idsDelMes = [
    ...new Set(delMesSuper.flatMap((g) => (conProductos(g) ? g.lineas.map((l) => l.id_producto).filter((id): id is string => !!id) : []))),
  ].slice(0, MAXIMO_PRODUCTOS);
  const claveCotizacion = zona && idsDelMes.length > 0 && coberturaMinima != null ? JSON.stringify([idsDelMes, zona.cadenas]) : "";
  const [preciosMes, setPreciosMes] = useState<{ clave: string; precios: Record<string, Record<string, number>> } | null>(null);
  useEffect(() => {
    if (!claveCotizacion) return;
    let cancelado = false;
    const [ids, cadenas] = JSON.parse(claveCotizacion) as [string[], string[]];
    // El then de afuera hace que un fallo al llamar (no solo al responder) caiga en el catch.
    Promise.resolve()
      .then(() => cotizarLista(ids.map((id_producto) => ({ id_producto, cantidad: 1 })), cadenas))
      .then((r) => !cancelado && setPreciosMes({ clave: claveCotizacion, precios: Object.fromEntries(r.productos.map((p) => [p.id_producto, p.precios ?? {}])) }))
      .catch(() => {
        /* sin cotizacion, los movimientos van sin la comparacion */
      });
    return () => {
      cancelado = true;
    };
  }, [claveCotizacion]);
  const preciosVigentes = preciosMes?.clave === claveCotizacion ? preciosMes.precios : null;
  const zonaVisible = zona ? cadenasVisibles(zona) : null;
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  // Lo que ahorraste y cuanto mas podias (diseno-v2).
  const ahorro = ahorroDelMes(delMesSuper);
  const comparaciones =
    preciosVigentes && zonaVisible && coberturaMinima != null
      ? delMesSuper
          .filter(conProductos)
          .map((g) => ({ gasto: g, comparacion: compararConPrecios(g, preciosVigentes, zonaVisible, coberturaMinima) }))
      : [];
  const promosPantallaGastos = estadoPromos && estadoPromos !== "error" ? conCadenasDePantalla(estadoPromos.promos) : [];
  const podias = podiasAhorrar(comparaciones, promosPantallaGastos, tarjetas);

  // Topes de las promos (tope-restante-y-reintegro-esperado): las promos crudas
  // para emparejar gastos viejos, y de quien es el tope (en un hogar, cada titular).
  const promosCrudas = estadoPromos && estadoPromos !== "error" ? estadoPromos.promos : [];
  const yo = hogar ? cuenta?.uid ?? null : null;
  const pagoConTope = (sinPago: Gasto, entidad: string) => pagoDelGasto(sinPago, entidad, promosCrudas, tarjetas, [...gastos, ...personales], yo);

  const actualizar = (cambiados: Gasto[]) => {
    // Guardar, editar o borrar cambia lo que queda del tope de ese periodo: los
    // demas gastos del periodo se recalculan en orden.
    const nuevos = reasignarTopes(cambiados, promosCrudas, true).gastos;
    // Con cuenta, lo que cambio queda pendiente de subir (gastos-compartidos).
    if (enCuenta) marcarPendientes(pendientesDeGastos(gastos, nuevos, cuenta.espacio));
    setGastos(nuevos);
    setSinGuardar(!guardarGastos(nuevos));
    sync.cambio();
  };

  const cambiarRubros = (lista: RubroNoSuper[], gastosNuevos?: Gasto[]) => {
    const ok = guardarRubros(lista);
    setRubrosNoSuper(ok ? leerRubros() : lista);
    if (!ok) setSinGuardar(true);
    if (enCuenta) marcarPendientes([{ espacio: cuenta.espacio, id: "rubros", tipo: "rubros", borrado: false }]);
    if (gastosNuevos) actualizar(gastosNuevos);
    else sync.cambio();
  };

  const cambiarFijos = (lista: GastoFijo[]) => {
    setFijos(lista);
    if (!guardarFijos(lista)) setSinGuardar(true);
    if (enCuenta) marcarPendientes([{ espacio: cuenta.espacio, id: "fijos", tipo: "fijos", borrado: false }]);
    sync.cambio();
  };

  // Borrar gastos fijos: su mes queda salteado para que no vuelva a anotarse.
  const borrarGastos = (borrados: Gasto[]) => {
    const ids = new Set(borrados.map((g) => g.id));
    const salteados = saltearBorrados(fijos, borrados);
    if (salteados) cambiarFijos(salteados);
    actualizar(gastos.filter((x) => !ids.has(x.id)));
  };

  // Los meses de los fijos que ya llegaron y no estan (carga-rapida-en-gastos).
  // Se anotan en el espacio actual, nunca en "Solo mios".
  useEffect(() => {
    if (mios || fijos.length === 0) return;
    const faltan = fijosQueFaltan(fijos, gastos, hoy);
    if (faltan.length === 0) return;
    // Con el tope de gastos lleno entran los que caben; el aviso sale al anotar a mano.
    let nuevos = gastos;
    for (const g of faltan) nuevos = agregarGasto(nuevos, g) ?? nuevos;
    // Es sincronizar con algo de afuera (el calendario y los fijos que llegan de
    // otro telefono): pasa una vez por mes nuevo y la segunda vuelta ya no agrega.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (nuevos !== gastos) actualizar(nuevos);
    // actualizar cambia en cada render; lo que decide son los fijos, los gastos y el dia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fijos, gastos, hoy, mios]);

  const saldar = (pago: PagoEntreMiembros) => {
    if (!enCuenta) return;
    const nuevos = [...pagos, pago];
    setPagos(nuevos);
    guardarPagos(nuevos);
    marcarPendientes([{ espacio: cuenta.espacio, id: pago.id, tipo: "pago_entre_miembros", borrado: false }]);
    sync.cambio();
  };

  const borrarDeMios = (g: Gasto) => {
    if (!enCuenta) return;
    const nuevos = reasignarTopes(
      personales.filter((x) => x.id !== g.id),
      promosCrudas,
      true
    ).gastos;
    setPersonales(nuevos);
    guardarPersonales(nuevos);
    // El borrado y los gastos del periodo que se recalcularon quedan pendientes.
    marcarPendientes(pendientesDeGastos(personales, nuevos, cuenta.espacio_personal));
    sync.cambio();
  };

  /*
    Editar un gasto anotado a mano (bug del 05-12). El ahorro del banco depende
    del monto y de la fecha: se recalcula como al anotarlo. Sin las promos a
    mano, se conserva solo si no cambio nada de lo que lo define.
  */
  const conPagoEditado = (antes: Gasto, editado: Gasto, entidad?: string): Gasto => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { pago: _pagoViejo, ...sinPago } = editado;
    let pago: Gasto["pago"];
    if (entidad && esDelSuper(editado)) {
      if (estadoPromos && estadoPromos !== "error") {
        pago = pagoConTope(sinPago, entidad);
        // Si sigue siendo la misma promo, lo que el usuario marco del reintegro queda.
        if (pago && antes.pago?.recibido && antes.pago.promo_id === pago.promo_id) pago = { ...pago, recibido: antes.pago.recibido };
      }
      else if (antes.pago?.entidad === entidad && antes.total === editado.total && antes.fecha === editado.fecha) pago = antes.pago;
    }
    return pago ? { ...sinPago, pago } : sinPago;
  };

  const editar = (editado: Gasto, entidad?: string, opciones?: OpcionesAlGuardar) => {
    const antes = gastos.find((x) => x.id === editado.id);
    if (!antes) return;
    // "Usar este monto de aca en adelante": el fijo toma el monto nuevo.
    if (opciones?.montoEnAdelante && editado.fijo && fijos.some((f) => f.id === editado.fijo)) {
      cambiarFijos(fijos.map((f) => (f.id === editado.fijo ? { ...f, monto: editado.total, actualizado: Date.now() } : f)));
    }
    setMesElegido(mesDe(editado.fecha));
    actualizar(gastos.map((x) => (x.id === editado.id ? conPagoEditado(antes, editado, entidad) : x)));
  };

  const editarEnMios = (editado: Gasto, entidad?: string) => {
    const antes = personales.find((x) => x.id === editado.id);
    if (!enCuenta || !antes) return;
    const nuevos = reasignarTopes(
      personales.map((x) => (x.id === editado.id ? conPagoEditado(antes, editado, entidad) : x)),
      promosCrudas,
      true
    ).gastos;
    setPersonales(nuevos);
    if (!guardarPersonales(nuevos)) setSinGuardar(true);
    marcarPendientes(pendientesDeGastos(personales, nuevos, cuenta.espacio_personal));
    setMesElegido(mesDe(editado.fecha));
    sync.cambio();
  };

  // Marcar si llego un reintegro: cambia solo esa marca, sin recalcular el ahorro.
  const marcarReintegro = (g: Gasto, recibido: "si" | "no" | undefined) => {
    if (!g.pago) return;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { recibido: _antes, ...pagoSinMarca } = g.pago;
    const marcado: Gasto = { ...g, pago: recibido ? { ...pagoSinMarca, recibido } : pagoSinMarca, actualizado: Date.now() };
    if (!mios) {
      actualizar(gastos.map((x) => (x.id === g.id ? marcado : x)));
      return;
    }
    if (!enCuenta) return;
    const nuevos = personales.map((x) => (x.id === g.id ? marcado : x));
    setPersonales(nuevos);
    if (!guardarPersonales(nuevos)) setSinGuardar(true);
    marcarPendientes(pendientesDeGastos(personales, nuevos, cuenta.espacio_personal));
    sync.cambio();
  };

  // En un hogar, "Borrar todos mis gastos" borra solo los que cargo esta persona.
  const esMio = (g: Gasto) => !hogar || g.cargado_por === cuenta?.uid || (!g.cargado_por && (!g.pago_de || g.pago_de === cuenta?.uid));
  const pendientesSinSubir = new Set(leerPendientes().filter((p) => p.tipo === "gasto" && !p.borrado).map((p) => p.id));

  // La comparacion que queda guardada con cada ticket (openspec ahorro-por-ticket):
  // recien guardado, o mas tarde si entonces faltaba la zona o la senal. En un
  // hogar solo la de los tickets propios, con la zona de quien los cargo.
  const aComparar = coberturaMinima != null ? gastos.filter((g) => esMio(g) && puedeCompararse(g, coberturaMinima, hoy)) : [];
  const claveComparacion = zona && aComparar.length > 0 ? JSON.stringify([aComparar.map((g) => g.id), zona.cadenas]) : "";
  const [comparacionPedida, setComparacionPedida] = useState("");
  const comparando = claveComparacion !== "" && claveComparacion !== comparacionPedida;
  const guardarComparaciones = (precios: Record<string, Record<string, number>>) => {
    if (!zonaVisible || coberturaMinima == null) return;
    let alguna = false;
    const nuevos = gastos.map((g) => {
      const comparacion = esMio(g) ? armarComparacion(g, precios, zonaVisible, coberturaMinima, hoy) : null;
      if (!comparacion) return g;
      alguna = true;
      return { ...g, comparacion, actualizado: Date.now() };
    });
    if (!alguna) return;
    // No pasa por `actualizar`: la comparacion no mueve ningun tope.
    if (enCuenta) marcarPendientes(pendientesDeGastos(gastos, nuevos, cuenta.espacio));
    setGastos(nuevos);
    setSinGuardar(!guardarGastos(nuevos));
    sync.cambio();
  };
  // La respuesta llega despues: se aplica sobre los gastos de ese momento.
  const alCotizar = useRef(guardarComparaciones);
  const pendientesDeComparar = useRef(aComparar);
  useEffect(() => {
    alCotizar.current = guardarComparaciones;
    pendientesDeComparar.current = aComparar;
  });
  useEffect(() => {
    if (!claveComparacion) return;
    let cancelado = false;
    const [, cadenas] = JSON.parse(claveComparacion) as [string[], string[]];
    // Con mas productos que el tope de la cotizacion, primero los tickets mas
    // nuevos; los que quedan afuera se comparan en la vuelta siguiente.
    const ids = new Set<string>();
    for (const g of [...pendientesDeComparar.current].sort((a, b) => b.creado - a.creado)) {
      const nuevos = itemsDelTicket(g).items.map((i) => i.id_producto).filter((id) => !ids.has(id));
      if (ids.size + nuevos.length <= MAXIMO_PRODUCTOS) for (const id of nuevos) ids.add(id);
    }
    Promise.resolve()
      .then(() => cotizarLista([...ids].map((id_producto) => ({ id_producto, cantidad: 1 })), cadenas))
      .then((r) => {
        if (cancelado) return;
        alCotizar.current(Object.fromEntries(r.productos.map((p) => [p.id_producto, p.precios ?? {}])));
        setComparacionPedida(claveComparacion);
      })
      .catch(() => {
        // Sin senal queda pendiente: se vuelve a pedir la proxima visita.
        if (!cancelado) setComparacionPedida(claveComparacion);
      });
    return () => {
      cancelado = true;
    };
  }, [claveComparacion]);

  // El presupuesto se ve en el panel y se cambia mas abajo.
  const [presupuesto, setPresupuesto] = useState<number | null>(() => leerPresupuesto());
  // El ticket recien guardado, para "Ticket leido".
  const [recienLeido, setRecienLeido] = useState<Gasto | null>(null);

  // Lo que los puntos dijeron (openspec resultado-del-ticket): cada mensaje se ve en un solo
  // lugar, la pantalla del resultado de SU gasto o, si no se vio ahi, junto al boton de la foto.
  const [puntosPorGasto, setPuntosPorGasto] = useState<Record<string, PuntosDelTicket>>({});
  const [avisoDePuntos, setAvisoDePuntos] = useState<string | null>(null);
  const [puntosVistos, setPuntosVistos] = useState<string[]>([]);
  const recibirPuntos = (r: { idGasto: string; texto: string; suma: boolean } | null) => {
    if (!r) return setAvisoDePuntos(null);
    setPuntosPorGasto((antes) => ({ ...antes, [r.idGasto]: { texto: r.texto, suma: r.suma } }));
    setAvisoDePuntos(r.idGasto);
  };
  const idLeido = recienLeido?.id;
  const marcarPuntosVistos = useCallback(() => {
    if (idLeido) setPuntosVistos((v) => (v.includes(idLeido) ? v : [...v, idLeido]));
  }, [idLeido]);
  const enLaPantalla = avisoDePuntos !== null && (avisoDePuntos === idLeido || puntosVistos.includes(avisoDePuntos));
  const avisoVisible = avisoDePuntos !== null && !enLaPantalla ? puntosPorGasto[avisoDePuntos] : null;
  // Lo que sumo se va solo; lo que no, se queda para leerlo.
  const seVaSolo = avisoVisible?.suma === true;
  useEffect(() => {
    if (!seVaSolo) return;
    const t = window.setTimeout(() => setAvisoDePuntos(null), 12_000);
    return () => window.clearTimeout(t);
  }, [seVaSolo, avisoDePuntos]);

  // "Ver el gasto" desde el resultado: cierra, abre el movimiento y lo pone a la vista.
  const verGasto = (id: string) => {
    setRecienLeido(null);
    window.setTimeout(() => {
      const fila = document.getElementById(`gasto-${id}`);
      const detalle = fila?.querySelector("details");
      if (detalle) detalle.open = true;
      fila?.scrollIntoView?.({ block: "center" });
      fila?.querySelector<HTMLElement>("summary")?.focus({ preventScroll: true });
    }, 0);
  };

  const guardar = (sinPago: Gasto, entidad?: string, opciones?: OpcionesAlGuardar) => {
    // Con que pagaste (diseno-v2): el ahorro del banco se calcula ahora y queda guardado.
    const pago = entidad && estadoPromos && estadoPromos !== "error" ? pagoConTope(sinPago, entidad) : undefined;
    // En un hogar, por defecto paga quien lo carga (y se reparte en partes iguales).
    // Misma regla que al sumar desde otra pantalla (conHogarPorDefecto).
    let gasto: Gasto = { ...conHogarPorDefecto({ ...sinPago, ...(pago ? { pago } : {}) }, enCuenta ? cuenta : null), actualizado: Date.now() };
    // "Se repite todos los meses": el gasto queda como el primer mes de un fijo nuevo.
    let fijoNuevo: GastoFijo | null = null;
    const quiereFijo = !!opciones?.fijo && !esDelSuper(gasto);
    if (quiereFijo && fijos.length < MAXIMO_FIJOS) ({ fijo: fijoNuevo, gasto } = fijoDesdeGasto(gasto));
    const nuevos = agregarGasto(gastos, gasto);
    if (!nuevos) {
      setLleno(true);
      return;
    }
    setAvisoFijos(quiereFijo && !fijoNuevo);
    if (fijoNuevo) cambiarFijos([...fijos, fijoNuevo]);
    setLleno(false);
    setAnotando(false);
    setSemilla(null);
    if (!descartado) {
      descartarEjemplo();
      setDescartado(true);
    }
    setMesElegido(mesDe(gasto.fecha));
    setRecienLeido(gasto.origen === "foto" && gasto.lineas.length > 0 ? gasto : null);
    actualizar(nuevos);
  };

  const reintegroPendiente = reintegrosDelMes(delMesSuper, hoy).pendiente;
  const avance = presupuesto !== null && !verEjemplo && !mios ? avancePresupuesto(resumen.totalSuper, presupuesto) : null;
  const colorAvance = avance ? `var(--color-sobre-oscuro-${{ pasado: "caro", cerca: "aviso", bien: "barato" }[avance.estado]})` : "";
  const productos = productosDelMes(delMesSuper, rubros ?? {});
  const inflacion = tuInflacion(mostradosSuper, mes);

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
