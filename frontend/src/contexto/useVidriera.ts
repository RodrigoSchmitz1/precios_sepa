import { useEffect, useState } from "react";
import { obtenerVidriera } from "../api/client";
import type { Vidriera } from "../types";
import { useZona } from "./zona";

export type EstadoVidriera = { vidriera: Vidriera | null; error: string | null };

/*
  La vidriera de Promos, pedida una sola vez para las dos partes de la portada:
  las promos del dia (arriba, pegadas a la presentacion) y las filas por
  categoria y por super (abajo). No espera la lista de zonas si ya se sabe que
  pedir (sin zona, o la guardada con sus coordenadas). Si no se sabe, espera:
  se pediria la del pais y enseguida la de la zona.
*/
export function useVidriera(activa: boolean): EstadoVidriera {
  const { zona, lista, previa } = useZona();
  const [estado, setEstado] = useState<EstadoVidriera>({ vidriera: null, error: null });

  const lugar = lista ? zona : previa;
  const firma = activa && lugar !== undefined ? (lugar ? `${lugar.latitud},${lugar.longitud}` : "pais") : "";
  const [firmaPedida, setFirmaPedida] = useState("");
  if (firma !== firmaPedida) {
    setFirmaPedida(firma);
    setEstado({ vidriera: null, error: null });
  }

  useEffect(() => {
    if (!firma) return;
    let cancelado = false;
    // De la firma y no de la zona: cuando llega la lista, el mismo punto no se vuelve a pedir.
    const [latitud, longitud] = firma.split(",").map(Number);
    obtenerVidriera(firma === "pais" ? null : { latitud, longitud })
      .then((v) => {
        if (!cancelado) setEstado({ vidriera: v, error: null });
      })
      .catch((e) => {
        if (!cancelado) setEstado({ vidriera: null, error: e.message });
      });
    return () => {
      cancelado = true;
    };
  }, [firma]);

  return estado;
}
