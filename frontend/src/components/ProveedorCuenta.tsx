import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ContextoCuenta, type EstadoDeLaCuenta } from "../contexto/cuenta";
import * as api from "../api/cuentas";
import { hayInicioDeSesion, sesion, usarRedireccion, type Proveedor, type Usuario } from "../utils/sesion";
import { aplicarResumen, decidirSubida, guardarCuenta, leerCuenta, olvidarCuenta } from "../utils/sincronizar";
import { leerGastos } from "../utils/gastos";

/*
  La cuenta de la app (openspec gastos-compartidos). El SDK de Firebase se
  descarga recien cuando hace falta: si ya hay una cuenta guardada en este
  telefono, si se vuelve de una redireccion o al tocar "Continuar con...".
  Nada bloquea la app: sin cuenta, todo funciona como antes.
*/
const CLAVE_REDIRECCION = "changuito.redirigiendo.v1";

function vieneDeRedireccion(): boolean {
  try {
    return window.sessionStorage.getItem(CLAVE_REDIRECCION) === "1";
  } catch {
    return false;
  }
}

function marcarRedireccion(si: boolean) {
  try {
    if (si) window.sessionStorage.setItem(CLAVE_REDIRECCION, "1");
    else window.sessionStorage.removeItem(CLAVE_REDIRECCION);
  } catch {
    /* sin almacenamiento: la redireccion igual termina en alCambiar */
  }
}

export default function ProveedorCuenta({ children }: { children: ReactNode }) {
  const [consultado, setConsultado] = useState(() => leerCuenta() !== null || vieneDeRedireccion());
  const [activo, setActivo] = useState<boolean | null>(null);
  const [escuchar, setEscuchar] = useState(consultado);
  // La copia guardada mientras el SDK confirma la sesion: sin red, se sigue con ella.
  const [cuenta, setCuenta] = useState(leerCuenta);
  const [ocupado, setOcupado] = useState(false);
  const [preguntaSubida, setPreguntaSubida] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const entradoPara = useRef<string | null>(null);

  const consultar = useCallback(() => setConsultado(true), []);
  const recargar = useCallback(() => {
    setCuenta(leerCuenta());
    setRevision((r) => r + 1);
  }, []);

  useEffect(() => {
    if (!consultado || activo !== null) return;
    let cancelado = false;
    if (!hayInicioDeSesion()) {
      Promise.resolve().then(() => !cancelado && setActivo(false));
    } else {
      api.cuentasActivas().then((r) => !cancelado && setActivo(r.activo));
    }
    return () => {
      cancelado = true;
    };
  }, [consultado, activo]);

  const alEntrar = useCallback(
    async (usuario: Usuario) => {
      if (entradoPara.current === usuario.uid) return;
      entradoPara.current = usuario.uid;
      marcarRedireccion(false);
      setOcupado(true);
      try {
        const r = await api.entrar();
        if ("borrando" in r) {
          // Una cuenta que se estaba borrando: el inicio de sesion termino el borrado.
          setAviso(r.mensaje);
          entradoPara.current = null;
          await sesion().cerrar();
          olvidarCuenta(false);
          recargar();
          return;
        }
        const previa = leerCuenta();
        // Otra cuenta en este telefono: lo de la anterior queda como gastos sin cuenta.
        if (previa && previa.uid !== r.uid) olvidarCuenta(true);
        const primera = !previa || previa.uid !== r.uid;
        const estado = aplicarResumen(r);
        const sinCuenta = leerGastos().filter((g) => !g.solo_en_telefono).length;
        if (primera && sinCuenta > 0) guardarCuenta({ ...estado, subida_pendiente: true });
        setPreguntaSubida(primera ? sinCuenta : leerCuenta()?.subida_pendiente ? sinCuenta : 0);
        recargar();
      } catch (error) {
        entradoPara.current = null;
        setAviso(error instanceof api.FallaCuenta && error.estado !== 0 ? error.message : "No se pudo iniciar sesión. Probá de nuevo en un rato.");
        // Sin red al abrir: se sigue con la copia del telefono.
        if (leerCuenta()?.uid === usuario.uid) setCuenta(leerCuenta());
      } finally {
        setOcupado(false);
      }
    },
    [recargar],
  );

  useEffect(() => {
    if (!activo || !escuchar) return;
    return sesion().alCambiar((usuario) => {
      if (usuario) {
        void alEntrar(usuario);
      } else {
        entradoPara.current = null;
        marcarRedireccion(false);
        // Sin sesion: los datos guardados quedan (pueden tener cambios sin subir)
        // hasta que vuelva a entrar o cierre la sesion desde la app.
        setCuenta(null);
      }
    });
  }, [activo, escuchar, alEntrar]);

  const iniciar = useCallback(
    async (proveedor: Proveedor) => {
      setEscuchar(true);
      setOcupado(true);
      setAviso(null);
      try {
        if (usarRedireccion()) marcarRedireccion(true);
        const usuario = await sesion().iniciar(proveedor);
        if (usuario) await alEntrar(usuario);
      } catch {
        marcarRedireccion(false);
        setAviso("No se pudo iniciar sesión. Probá de nuevo.");
      } finally {
        setOcupado(false);
      }
    },
    [alEntrar],
  );

  const responderSubida = useCallback(
    (subir: boolean) => {
      decidirSubida(subir);
      setPreguntaSubida(0);
      recargar();
    },
    [recargar],
  );

  const cerrarSesion = useCallback(
    async (conCopia: boolean) => {
      setOcupado(true);
      try {
        await sesion().cerrar();
      } finally {
        entradoPara.current = null;
        olvidarCuenta(conCopia);
        setPreguntaSubida(0);
        setOcupado(false);
        recargar();
      }
    },
    [recargar],
  );

  const borrarCuenta = useCallback(async () => {
    setOcupado(true);
    try {
      const r = await api.borrarCuenta();
      entradoPara.current = null;
      await sesion().cerrar().catch(() => undefined);
      olvidarCuenta(false);
      setPreguntaSubida(0);
      recargar();
      return r.mensaje;
    } finally {
      setOcupado(false);
    }
  }, [recargar]);

  const valor = useMemo<EstadoDeLaCuenta>(
    () => ({
      activo,
      cuenta,
      ocupado,
      preguntaSubida,
      aviso,
      revision,
      consultar,
      iniciar,
      responderSubida,
      cerrarSesion,
      borrarCuenta,
      recargar,
      cerrarAviso: () => setAviso(null),
    }),
    [activo, cuenta, ocupado, preguntaSubida, aviso, revision, consultar, iniciar, responderSubida, cerrarSesion, borrarCuenta, recargar],
  );

  return <ContextoCuenta.Provider value={valor}>{children}</ContextoCuenta.Provider>;
}
