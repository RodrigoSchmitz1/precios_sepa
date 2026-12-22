import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

/*
  Que hoja esta abierta, guardada en el historial: asi "atras" la cierra
  (openspec gastos-y-tarjetas-con-estilo-nuevo). Cerrar sin una hoja abierta no
  hace nada, para que guardar desde otro lado no saque a nadie de la pantalla.
*/
export function useHoja() {
  const location = useLocation();
  const navegar = useNavigate();
  const hoja = (location.state as { hoja?: string } | null)?.hoja ?? null;
  const actual = useRef(location);
  useEffect(() => {
    actual.current = location;
  });

  /** `sin`: un parametro de la direccion que ya se uso y no tiene que quedar. */
  const abrir = useCallback(
    (nombre: string, sin?: string) => {
      const { pathname, search, hash, state } = actual.current;
      const parametros = new URLSearchParams(search);
      if (sin) parametros.delete(sin);
      const resto = parametros.toString();
      const destino = { pathname, search: resto ? `?${resto}` : "", hash };
      if (sin) navegar(destino, { replace: true, state });
      navegar(destino, { state: { ...(state as object | null), hoja: nombre } });
    },
    [navegar],
  );
  const cerrar = useCallback(() => {
    if ((actual.current.state as { hoja?: string } | null)?.hoja) navegar(-1);
  }, [navegar]);

  return { hoja, abrir, cerrar };
}
