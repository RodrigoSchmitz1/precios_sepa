/*
  Lo que necesitan la linea, las hojas y la sincronizacion del aviso de promo
  bancaria (openspec aviso-de-promo-bancaria), en un solo lugar.
*/
import { useEffect, useMemo, useState } from "react";
import { estadoDeAvisos, type EstadoDeAvisos } from "../api/avisos";
import { useAvisoGuardado, type Enviado } from "../utils/avisoGuardado";
import { preferenciasDeAviso, proximoAviso } from "../utils/lineaDeAviso";
import { entidadesDePromos, segmentosDePromos } from "../utils/promosBancarias";
import { useTarjetas } from "../utils/tarjetas";
import { usePromosBancarias } from "./usePromosBancarias";
import { useZona } from "./zona";

let pedido: Promise<EstadoDeAvisos | null> | null = null;

export function reiniciarAvisosParaTests() {
  pedido = null;
}

/** null mientras no se sabe (o si no hay conexion). */
export function useEstadoDeAvisos(): EstadoDeAvisos | null {
  const [estado, setEstado] = useState<EstadoDeAvisos | null>(null);
  useEffect(() => {
    let cancelado = false;
    pedido ??= estadoDeAvisos();
    void pedido.then((e) => {
      if (!e) pedido = null;
      if (!cancelado) setEstado(e);
    });
    return () => {
      cancelado = true;
    };
  }, []);
  return estado;
}

export function useAvisoDePromo() {
  const estado = useEstadoDeAvisos();
  const respuesta = usePromosBancarias();
  const { zona } = useZona();
  const tarjetas = useTarjetas();
  const aviso = useAvisoGuardado();

  const promos = useMemo(
    () => (respuesta && respuesta !== "error" ? [...respuesta.promos, ...respuesta.proximas] : null),
    [respuesta],
  );
  const prefs = useMemo(
    () => preferenciasDeAviso(tarjetas, zona?.cadenas ?? [], aviso.sacados, aviso.dia),
    [tarjetas, zona, aviso.sacados, aviso.dia],
  );
  const proximo = useMemo(() => (promos ? proximoAviso(promos, prefs, aviso.activo ? aviso.ultimoAviso : null) : null), [promos, prefs, aviso.activo, aviso.ultimoAviso]);

  // Lo que va al servidor: sin promos o sin zona se conserva lo ultimo que se mando.
  const datos = useMemo<Enviado | null>(() => {
    if (!promos) return null;
    const conocidos = (marcados: string[], deLasPromos: string[], enviados: string[] = []) => marcados.filter((m) => deLasPromos.includes(m) || enviados.includes(m));
    return {
      bancos: conocidos(tarjetas.entidades, entidadesDePromos(promos), aviso.enviado?.bancos),
      segmentos: conocidos(tarjetas.segmentos, segmentosDePromos(promos), aviso.enviado?.segmentos),
      cadenas: zona ? prefs.cadenas : (aviso.enviado?.cadenas ?? []),
      dia: aviso.dia,
    };
  }, [promos, tarjetas, zona, prefs.cadenas, aviso.enviado, aviso.dia]);

  return { estado, aviso, promos, prefs, proximo, datos, zona, tarjetas };
}
