import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { obtenerBasicos } from "../api/client";
import { ContextoLista, type EstadoLista } from "../contexto/lista";
import { elegirEjemplo, guardarMarcaEjemplo, leerMarcaEjemplo, SEGUNDOS_PARA_DESHACER, type MarcaEjemplo } from "../utils/ejemploDeCompra";
import { agregarALista, cambiarEnLista, CLAVE_LISTA, devolverSacados, guardarLista, leerLista, MAXIMO_PRODUCTOS, sacarTachados, sumarListas, tacharEnLista } from "../utils/lista";
import { conOrden, EVENTO_LISTA_LOCAL, EVENTO_LISTA_REMOTA, leerCuenta, marcarPendientes, pendientesDeLista } from "../utils/sincronizar";
import type { ItemLista } from "../types";

/*
  Tu lista para todo el sitio (openspec lista-a-mano). Antes vivia adentro de
  Mismo producto y ninguna otra pagina podia saber que existia. Se guarda en el
  navegador con la misma clave de siempre, asi que las listas ya armadas
  siguen ahi. Un cambio en otra pestaña llega por el evento "storage", que no se
  dispara en la pestaña que escribe: guardar aca no vuelve a leer.

  La compra de ejemplo (app-para-el-usuario, antes ejemplo-para-empezar) ya no
  se carga sola: se pide con "Ver un ejemplo" (verEjemplo). Mientras la lista
  es el ejemplo, sumar un producto propio lo REEMPLAZA -antes se mezclaba con 12
  productos que nadie eligio- y durante unos segundos se puede deshacer.
  Cambiar una cantidad o quitar uno suelto la vuelve propia con lo que tenia;
  sacar un grupo con su chip no.
*/
function ProveedorLista({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<ItemLista[]>(leerLista);
  const [marca, setMarca] = useState<MarcaEjemplo>(leerMarcaEjemplo);
  const [paraDeshacer, setParaDeshacer] = useState<{ de: "ejemplo" | "compra" | "vaciar"; lista: ItemLista[] } | null>(null);
  const listaActual = useRef(lista);
  const marcaActual = useRef(marca);

  const marcar = useCallback((nueva: MarcaEjemplo) => {
    marcaActual.current = nueva;
    if (nueva) guardarMarcaEjemplo(nueva);
    setMarca(nueva);
  }, []);

  /**
   * Todo cambio pasa por aca: se guarda y, con cuenta, queda pendiente de subir
   * en el mismo momento (lista-compartida-en-vivo), asi lo que llegue del hogar
   * no lo pisa. El ejemplo no se sube; al volverse propio, sube entero.
   */
  const cambiar = useCallback((cambio: (previa: ItemLista[]) => ItemLista[], eraEjemplo = false) => {
    const antes = listaActual.current;
    let despues = cambio(antes);
    const cuenta = leerCuenta();
    const subir = cuenta !== null && marcaActual.current !== "activo";
    if (subir) despues = conOrden(despues);
    listaActual.current = despues;
    guardarLista(despues);
    setLista(despues);
    if (!subir) return;
    const pendientes = pendientesDeLista(eraEjemplo ? [] : antes, despues, cuenta.espacio);
    if (pendientes.length === 0) return;
    marcarPendientes(pendientes);
    window.dispatchEvent(new Event(EVENTO_LISTA_LOCAL));
  }, []);

  // "Deshacer" se ofrece un rato y despues se va solo.
  useEffect(() => {
    if (!paraDeshacer) return;
    const espera = setTimeout(() => setParaDeshacer(null), SEGUNDOS_PARA_DESHACER * 1000);
    return () => clearTimeout(espera);
  }, [paraDeshacer]);

  // Lo que cambio otra pestaña, o lo que llego del hogar: se vuelve a leer.
  useEffect(() => {
    const releer = () => {
      listaActual.current = leerLista();
      marcaActual.current = leerMarcaEjemplo();
      setLista(listaActual.current);
      setMarca(marcaActual.current);
    };
    const alCambiar = (e: StorageEvent) => {
      if (e.key === CLAVE_LISTA) releer();
    };
    window.addEventListener("storage", alCambiar);
    window.addEventListener(EVENTO_LISTA_REMOTA, releer);
    return () => {
      window.removeEventListener("storage", alCambiar);
      window.removeEventListener(EVENTO_LISTA_REMOTA, releer);
    };
  }, []);

  /** Un cambio de la persona: la lista deja de ser ejemplo (si lo era). */
  const propia = useCallback(
    (cambio: (previa: ItemLista[]) => ItemLista[]) => {
      const eraEjemplo = marcaActual.current === "activo";
      if (eraEjemplo) marcar("hecho");
      cambiar(cambio, eraEjemplo);
    },
    [cambiar, marcar]
  );

  /**
   * Suma productos propios. Con el ejemplo puesto, lo reemplazan y se guarda el
   * ejemplo para "Deshacer".
   */
  const sumarPropios = useCallback(
    (sumarA: (previa: ItemLista[]) => ItemLista[]) => {
      if (marcaActual.current === "activo") {
        setParaDeshacer({ de: "ejemplo", lista: listaActual.current });
        propia(() => sumarA([]));
        return;
      }
      cambiar(sumarA);
    },
    [cambiar, propia]
  );

  const agregar = useCallback(
    (item: ItemLista) => sumarPropios((previa) => agregarALista(previa, item)),
    [sumarPropios]
  );
  const sumar = useCallback(
    (items: ItemLista[]) => sumarPropios((previa) => sumarListas(previa, items)),
    [sumarPropios]
  );
  const deshacer = useCallback(() => {
    if (!paraDeshacer) return;
    // Del ejemplo: vuelve con lo que se sumo, como lista propia.
    cambiar((actual) =>
      paraDeshacer.de === "ejemplo"
        ? sumarListas(paraDeshacer.lista, actual).slice(0, MAXIMO_PRODUCTOS)
        : devolverSacados(paraDeshacer.lista, actual, paraDeshacer.de === "vaciar" ? () => true : (i) => i.tachado === true)
    );
    setParaDeshacer(null);
  }, [paraDeshacer, cambiar]);
  const cambiarCantidad = useCallback(
    (idProducto: string, cantidad: number) => propia((previa) => previa.map((i) => (i.id_producto === idProducto ? { ...i, cantidad } : i))),
    [propia]
  );
  const quitar = useCallback(
    (idProducto: string) => propia((previa) => previa.filter((i) => i.id_producto !== idProducto)),
    [propia]
  );
  const vaciar = useCallback(() => {
    // En un hogar vaciar borra la lista de todos: se puede deshacer. El ejemplo se borra sin mas.
    const habia = marcaActual.current !== "activo" && listaActual.current.length > 0;
    setParaDeshacer(habia ? { de: "vaciar", lista: listaActual.current } : null);
    propia(() => []);
  }, [propia]);
  const reemplazar = useCallback((items: ItemLista[]) => propia(() => items.slice(0, MAXIMO_PRODUCTOS)), [propia]);
  const cambiarProducto = useCallback(
    (idViejo: string, nuevo: ItemLista) => propia((previa) => cambiarEnLista(previa, idViejo, nuevo)),
    [propia]
  );
  const tachar = useCallback((idProducto: string) => propia((previa) => tacharEnLista(previa, idProducto)), [propia]);
  const terminarCompra = useCallback(() => {
    setParaDeshacer({ de: "compra", lista: listaActual.current });
    propia(sacarTachados);
  }, [propia]);
  const quitarGrupo = useCallback(
    (grupo: string) => cambiar((previa) => previa.filter((i) => i.grupo !== grupo)),
    [cambiar]
  );
  /** Carga la compra de ejemplo. Falso si no se pudo armar (la lista queda como estaba). */
  const verEjemplo = useCallback(async (): Promise<boolean> => {
    try {
      const items = elegirEjemplo(await obtenerBasicos());
      if (items.length === 0) return false;
      setParaDeshacer(null);
      marcar("activo");
      cambiar(() => items);
      return true;
    } catch {
      return false;
    }
  }, [cambiar, marcar]);
  const esEjemplo = marca === "activo" && lista.length > 0;

  const estado = useMemo<EstadoLista>(
    () => ({
      lista,
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
      sumar,
      reemplazar,
      cambiarProducto,
      tachar,
      terminarCompra,
      enLista: (idProducto) => lista.some((i) => i.id_producto === idProducto),
      esEjemplo,
      borrarEjemplo: vaciar,
      quitarGrupo,
      verEjemplo,
      deshacer: paraDeshacer ? deshacer : null,
      textoDeshacer:
        paraDeshacer?.de === "compra"
          ? "Sacamos lo que ya compraste."
          : paraDeshacer?.de === "vaciar"
            ? "Vaciaste la lista."
            : "Sacamos el ejemplo: tu lista empieza con lo que sumaste.",
    }),
    [tachar, terminarCompra, lista, agregar, cambiarCantidad, quitar, vaciar, sumar, reemplazar, cambiarProducto, esEjemplo, quitarGrupo, verEjemplo, paraDeshacer, deshacer]
  );

  return <ContextoLista.Provider value={estado}>{children}</ContextoLista.Provider>;
}

export default ProveedorLista;
