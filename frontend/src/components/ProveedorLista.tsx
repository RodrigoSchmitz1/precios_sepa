import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ContextoLista, type EstadoLista } from "../contexto/lista";
import { olvidarEleccion } from "../utils/compraElegida";
import { limpiarLoViejo } from "../utils/limpiezaVieja";
import { recordarCompra } from "../utils/ultimaLista";
import { agregarALista, cambiarEnLista, CLAVE_LISTA, devolverSacados, guardarLista, leerLista, MAXIMO_PRODUCTOS, sacarTachados, sumarListas, tacharEnLista } from "../utils/lista";
import { conOrden, EVENTO_LISTA_LOCAL, EVENTO_LISTA_REMOTA, leerCuenta, marcarPendientes, pendientesDeLista } from "../utils/sincronizar";
import type { ItemLista } from "../types";

/*
  Tu lista para todo el sitio (openspec lista-a-mano). Antes vivia adentro de
  Mismo producto y ninguna otra pagina podia saber que existia. Se guarda en el
  navegador con la misma clave de siempre, asi que las listas ya armadas
  siguen ahi. Un cambio en otra pestaña llega por el evento "storage", que no se
  dispara en la pestaña que escribe: guardar aca no vuelve a leer.
*/

/** Cuanto se ofrece "Deshacer" despues de sacar, vaciar o terminar. */
const SEGUNDOS_PARA_DESHACER = 6;

type ParaDeshacer = { de: "compra" | "vaciar" | "quitar"; lista: ItemLista[]; id?: string; ademas?: () => void };

function leerAlAbrir(): ItemLista[] {
  limpiarLoViejo();
  return leerLista();
}

function ProveedorLista({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<ItemLista[]>(leerAlAbrir);
  const [paraDeshacer, setParaDeshacer] = useState<ParaDeshacer | null>(null);
  const listaActual = useRef(lista);

  /**
   * Todo cambio pasa por aca: se guarda y, con cuenta, queda pendiente de subir
   * en el mismo momento (lista-compartida-en-vivo), asi lo que llegue del hogar
   * no lo pisa.
   */
  const cambiar = useCallback((cambio: (previa: ItemLista[]) => ItemLista[]) => {
    const antes = listaActual.current;
    let despues = cambio(antes);
    const cuenta = leerCuenta();
    if (cuenta) despues = conOrden(despues);
    listaActual.current = despues;
    guardarLista(despues);
    setLista(despues);
    if (!cuenta) return;
    const pendientes = pendientesDeLista(antes, despues, cuenta.espacio);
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
      setLista(listaActual.current);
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

  const agregar = useCallback((item: ItemLista) => cambiar((previa) => agregarALista(previa, item)), [cambiar]);
  const sumar = useCallback((items: ItemLista[]) => cambiar((previa) => sumarListas(previa, items)), [cambiar]);
  const deshacer = useCallback(() => {
    if (!paraDeshacer) return;
    const { de, id } = paraDeshacer;
    cambiar((actual) =>
      devolverSacados(paraDeshacer.lista, actual, de === "vaciar" ? () => true : de === "quitar" ? (i) => i.id_producto === id : (i) => i.tachado === true),
    );
    paraDeshacer.ademas?.();
    setParaDeshacer(null);
  }, [paraDeshacer, cambiar]);
  const cambiarCantidad = useCallback(
    (idProducto: string, cantidad: number) => cambiar((previa) => previa.map((i) => (i.id_producto === idProducto ? { ...i, cantidad } : i))),
    [cambiar],
  );
  const quitar = useCallback(
    (idProducto: string) => {
      if (!listaActual.current.some((i) => i.id_producto === idProducto)) return;
      setParaDeshacer({ de: "quitar", lista: listaActual.current, id: idProducto });
      cambiar((previa) => previa.filter((i) => i.id_producto !== idProducto));
    },
    [cambiar],
  );
  const vaciar = useCallback(() => {
    // En un hogar vaciar borra la lista de todos: se puede deshacer.
    if (listaActual.current.length === 0) return;
    setParaDeshacer({ de: "vaciar", lista: listaActual.current });
    olvidarEleccion();
    cambiar(() => []);
  }, [cambiar]);
  const reemplazar = useCallback((items: ItemLista[]) => cambiar(() => items.slice(0, MAXIMO_PRODUCTOS)), [cambiar]);
  const cambiarProducto = useCallback(
    (idViejo: string, nuevo: ItemLista) => cambiar((previa) => cambiarEnLista(previa, idViejo, nuevo)),
    [cambiar],
  );
  const tachar = useCallback((idProducto: string) => cambiar((previa) => tacharEnLista(previa, idProducto)), [cambiar]);
  const terminarCompra = useCallback(
    (alDeshacer?: () => void) => {
      const olvidarCompra = recordarCompra(listaActual.current);
      setParaDeshacer({
        de: "compra",
        lista: listaActual.current,
        ademas: () => {
          olvidarCompra();
          alDeshacer?.();
        },
      });
      olvidarEleccion();
      cambiar(sacarTachados);
    },
    [cambiar],
  );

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
      deshacer: paraDeshacer ? deshacer : null,
      textoDeshacer:
        paraDeshacer?.de === "compra" ? "Sacamos lo que ya compraste." : paraDeshacer?.de === "vaciar" ? "Vaciaste la lista." : "Sacamos un producto.",
    }),
    [tachar, terminarCompra, lista, agregar, cambiarCantidad, quitar, vaciar, sumar, reemplazar, cambiarProducto, paraDeshacer, deshacer],
  );

  return <ContextoLista.Provider value={estado}>{children}</ContextoLista.Provider>;
}

export default ProveedorLista;
