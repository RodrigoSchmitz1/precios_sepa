import { compraDeEseTicket, EVENTO_GASTOS } from "../../utils/terminarCompra";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { cotizarLista, obtenerBasicos, obtenerEstadoGastos } from "../../api/client";
import { useZona } from "../../contexto/zona";
import { type OpcionesAlGuardar } from "./AnotarMonto";
import { MAXIMO_FIJOS, fechaValida, fijoDesdeGasto, fijosQueFaltan, guardarFijos, leerFijos, saltearBorrados } from "../../utils/gastosFijos";
import { guardarRubros, leerRubros, type RubroNoSuper } from "../../utils/rubrosNoSuper";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { useTarjetas } from "../../utils/tarjetas";
import { ahorroDelMes, pagoDelGasto, podiasAhorrar } from "../../utils/ahorroDelMes";
import { reasignarTopes } from "../../utils/topes";
import { conCadenasDePantalla } from "../../utils/promosBancarias";
import { armarComparacion, compararConPrecios, itemsDelTicket, puedeCompararse } from "../../utils/comparacionTicket";
import { MAXIMO_PRODUCTOS } from "../../utils/lista";
import { cadenasVisibles } from "../../utils/zona";
import { compraHabitual } from "../../utils/compraHabitual";
import type { Basico, Gasto, GastoFijo } from "../../types";
import { descartarEjemplo, ejemploDescartado, gastosDeEjemplo } from "../../utils/gastosDeEjemplo";
import { agregarGasto, esDelSuper, guardarGastos, hoyEnArgentina, leerCoberturaMinima, leerGastos, soloSuper } from "../../utils/gastos";
import { mesDe, mesesConGastos, productosDelMes, resumirMes, semanasDelMes, type MapaRubros } from "../../utils/resumenGastos";
import { conProductos } from "../../utils/compraOnline";
import { useCuenta } from "../../contexto/cuenta";
import { useHoja } from "../../contexto/useHoja";
import { useSincronizar } from "../../contexto/useSincronizar";
import { type PuntosDelTicket } from "./TicketRecienLeido";
import { avancePresupuesto, leerPresupuesto } from "../../utils/presupuesto";
import { tuInflacion } from "../../utils/tuInflacion";
import { conHogarPorDefecto } from "../../utils/sumarGasto";
import { guardarPagos, guardarPersonales, leerPagos, leerPendientes, leerPersonales, marcarPendientes, pendientesDeGastos, traerPersonales } from "../../utils/sincronizar";
import type { PagoEntreMiembros } from "../../utils/saldoHogar";

/*
  La logica de Mis gastos (openspec gastos-y-tarjetas-con-estilo-nuevo): guardado,
  hogar, topes, comparaciones y puntos. La pantalla esta en pages/GastosPage.
*/
export function useMisGastos() {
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
  // "Sí, pagué" y "Corregir" guardan desde afuera de esta pagina (openspec terminar-la-compra).
  useEffect(() => {
    const releer = () => setGastos(leerGastos());
    window.addEventListener(EVENTO_GASTOS, releer);
    return () => window.removeEventListener(EVENTO_GASTOS, releer);
  }, []);
  // La compra con total estimado que el ticket recien cargado podria reemplazar.
  const [reemplaza, setReemplaza] = useState<Gasto | null>(null);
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
  // La hoja de anotar vive en el historial: "atras" la cierra.
  const { hoja, abrir, cerrar } = useHoja();
  const anotando = hoja === "anotar";
  const setAnotando = (abierta: boolean) => (abierta ? abrir("anotar") : cerrar());
  // La carga por foto se muestra al pedirla: con ?cargar=1 o desde la hoja.
  const [pidioFoto, setPidioFoto] = useState(false);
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
  // Desde un dia del calendario de Tu mes (openspec tu-mes-con-calendario): la hoja
  // abre con esa fecha, tambien con las fotos prendidas. Reemplaza la entrada del
  // historial, asi "atras" vuelve a Tu mes.
  const pideFecha = parametros.get("fecha");
  const navegar = useNavigate();
  const { key: entrada, state: estadoDeRuta } = useLocation();
  const fechaAnotar = (estadoDeRuta as { fecha?: string } | null)?.fecha;
  useEffect(() => {
    if (pideFecha === null) return;
    const hoy = hoyEnArgentina();
    const destino = { pathname: "/gastos" };
    const state = { hoja: "anotar", fecha: fechaValida(pideFecha, hoy) ?? hoy };
    // Abierta por el enlace directo no hay adonde volver: queda Mis gastos detras.
    if (entrada === "default") {
      navegar(destino, { replace: true });
      navegar(destino, { state });
    } else navegar(destino, { replace: true, state });
  }, [pideFecha, entrada, navegar]);
  useEffect(() => {
    let cancelado = false;
    const abrirCarga = (fotos: boolean) => {
      if (!pideCargar) return;
      if (!fotos) return abrir("anotar", "cargar");
      setPidioFoto(true);
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          nuevos.delete("cargar");
          return nuevos;
        },
        { replace: true }
      );
      window.setTimeout(() => document.getElementById("cargar-gasto")?.scrollIntoView?.({ block: "start" }), 0);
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
  }, [pideCargar, setParametros, abrir]);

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
    setReemplaza(compraDeEseTicket(nuevos, gasto));
  };

  const avance = presupuesto !== null && !verEjemplo && !mios ? avancePresupuesto(resumen.totalSuper, presupuesto) : null;
  const productos = productosDelMes(delMesSuper, rubros ?? {});
  const inflacion = tuInflacion(mostradosSuper, mes);

  return {
    reemplaza,
    setReemplaza,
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
    avance,
    productos,
    inflacion,
  };
}
