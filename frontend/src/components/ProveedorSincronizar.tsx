import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useCuenta } from "../contexto/cuenta";
import { CADA_EN_LA_LISTA_MS, CADA_MS, ContextoSincronizar, ESPERA_DESPUES_DE_CAMBIO_MS, type EstadoSync } from "../contexto/useSincronizar";
import { EVENTO_LISTA_LOCAL, leerPendientes, sincronizar, type ResultadoSync } from "../utils/sincronizar";

/*
  Cuando sincroniza la cuenta (openspec lista-compartida-en-vivo): al abrir la
  app, 2 s despues de cada cambio, al volver, cada 10 s con /lista a la vista y
  cada minuto en el resto. Nunca en segundo plano.
*/
let enCurso: Promise<ResultadoSync> | null = null;

/** Una vuelta por vez: si ya hay una, se espera esa. */
function unaVuelta(): Promise<ResultadoSync> {
  enCurso ??= sincronizar().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

const gastosSinSubir = () => leerPendientes().filter((p) => p.tipo === "gasto" && !p.borrado).length;
const aLaVista = () => document.visibilityState === "visible";

export default function ProveedorSincronizar({ children }: { children: ReactNode }) {
  const { activo, cuenta, preguntaSubida, recargar } = useCuenta();
  const { pathname } = useLocation();
  const habilitado = activo === true && cuenta !== null && preguntaSubida === 0;
  const [aviso, setAviso] = useState<string | null>(null);
  const [avisoLista, setAvisoLista] = useState<EstadoSync["avisoLista"]>(null);
  const [sinSubir, setSinSubir] = useState(0);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const numero = useRef(0);

  const correr = useCallback(async () => {
    const r = await unaVuelta();
    setSinSubir(gastosSinSubir());
    if (r.estado === "ok") {
      const texto = r.lista ?? r.delHogar;
      if (texto) setAvisoLista({ texto, n: ++numero.current });
      recargar();
    }
    if (r.estado === "fuera_del_hogar") {
      setAviso(r.mensaje);
      recargar();
    }
    if (r.estado === "tope" || r.estado === "error") setAviso(r.mensaje);
  }, [recargar]);

  useEffect(() => {
    if (!habilitado) return;
    const alVolver = () => aLaVista() && void correr();
    document.addEventListener("visibilitychange", alVolver);
    void Promise.resolve().then(() => (aLaVista() ? correr() : undefined));
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      if (espera.current) clearTimeout(espera.current);
    };
    // La cuenta cambia de espacio al crear o dejar un hogar: se vuelve a empezar.
  }, [habilitado, cuenta?.espacio, correr]);

  const cada = pathname === "/lista" ? CADA_EN_LA_LISTA_MS : CADA_MS;
  useEffect(() => {
    if (!habilitado) return;
    const reloj = setInterval(() => aLaVista() && void correr(), cada);
    return () => clearInterval(reloj);
  }, [habilitado, cada, correr]);

  const cambio = useCallback(() => {
    setSinSubir(gastosSinSubir());
    if (!habilitado) return;
    if (espera.current) clearTimeout(espera.current);
    // Si justo habia una vuelta en curso, la que sigue sube lo que quedo.
    espera.current = setTimeout(() => void (enCurso ?? Promise.resolve()).then(correr), ESPERA_DESPUES_DE_CAMBIO_MS);
  }, [habilitado, correr]);

  useEffect(() => {
    window.addEventListener(EVENTO_LISTA_LOCAL, cambio);
    return () => window.removeEventListener(EVENTO_LISTA_LOCAL, cambio);
  }, [cambio]);

  const cerrarAviso = useCallback(() => setAviso(null), []);
  const cerrarAvisoLista = useCallback(() => setAvisoLista(null), []);
  const valor = useMemo<EstadoSync>(
    () => ({ aviso, sinSubir, cambio, cerrarAviso, avisoLista: cuenta ? avisoLista : null, cerrarAvisoLista }),
    [aviso, sinSubir, cambio, cerrarAviso, cuenta, avisoLista, cerrarAvisoLista],
  );

  return <ContextoSincronizar.Provider value={valor}>{children}</ContextoSincronizar.Provider>;
}
