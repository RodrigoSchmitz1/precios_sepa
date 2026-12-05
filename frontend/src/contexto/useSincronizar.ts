import { useCallback, useEffect, useRef, useState } from "react";
import { useCuenta } from "./cuenta";
import { leerPendientes, sincronizar, type ResultadoSync } from "../utils/sincronizar";

/*
  Cuando sincroniza Mis gastos (openspec gastos-compartidos, decision 4):
  al abrir la pagina, 2 s despues de cada cambio, al volver a la app y cada
  minuto mientras esta a la vista. Nunca en segundo plano.
*/
export const ESPERA_DESPUES_DE_CAMBIO_MS = 2000;
export const CADA_MS = 60_000;

let enCurso: Promise<ResultadoSync> | null = null;

/** Una vuelta por vez: si ya hay una, se espera esa. */
function unaVuelta(): Promise<ResultadoSync> {
  enCurso ??= sincronizar().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

export type EstadoSync = {
  /** Un aviso para mostrar: salir del hogar, un tope o un error. */
  aviso: string | null;
  /** Gastos cargados que todavia no llegaron al servidor. */
  sinSubir: number;
  /** Avisa que hubo un cambio: sincroniza en 2 s. */
  cambio: () => void;
  cerrarAviso: () => void;
};

export function useSincronizar(): EstadoSync {
  const { activo, cuenta, preguntaSubida, recargar } = useCuenta();
  const habilitado = activo === true && cuenta !== null && preguntaSubida === 0;
  const [aviso, setAviso] = useState<string | null>(null);
  const [sinSubir, setSinSubir] = useState(0);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  const correr = useCallback(async () => {
    const r = await unaVuelta();
    setSinSubir(leerPendientes().filter((p) => p.tipo === "gasto" && !p.borrado).length);
    if (r.estado === "ok") recargar();
    if (r.estado === "fuera_del_hogar") {
      setAviso(r.mensaje);
      recargar();
    }
    if (r.estado === "tope" || r.estado === "error") setAviso(r.mensaje);
  }, [recargar]);

  useEffect(() => {
    if (!habilitado) return;
    const alVolver = () => document.visibilityState === "visible" && void correr();
    const reloj = setInterval(() => document.visibilityState === "visible" && void correr(), CADA_MS);
    document.addEventListener("visibilitychange", alVolver);
    void Promise.resolve().then(correr);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
      if (espera.current) clearTimeout(espera.current);
    };
    // La cuenta cambia de espacio al crear o dejar un hogar: se vuelve a empezar.
  }, [habilitado, cuenta?.espacio, correr]);

  const cambio = useCallback(() => {
    setSinSubir(leerPendientes().filter((p) => p.tipo === "gasto" && !p.borrado).length);
    if (!habilitado) return;
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => void correr(), ESPERA_DESPUES_DE_CAMBIO_MS);
  }, [habilitado, correr]);

  return { aviso, sinSubir, cambio, cerrarAviso: () => setAviso(null) };
}
