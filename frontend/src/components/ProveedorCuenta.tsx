import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ContextoCuenta, type EstadoDeLaCuenta } from "../contexto/cuenta";
import * as api from "../api/cuentas";
import { useNavigate } from "react-router";
import { conLimite, esVentanaBloqueada, hayInicioDeSesion, hayVuelta, sesion, type Proveedor, type Usuario } from "../utils/sesion";
import { aplicarResumen, decidirSubida, guardarCuenta, leerCuenta, olvidarCuenta } from "../utils/sincronizar";
import { leerGastos } from "../utils/gastos";

/*
  La cuenta de la app (openspec gastos-compartidos). El SDK de Firebase se
  descarga recien cuando hace falta: si ya hay una cuenta guardada en este
  telefono o al tocar "Continuar con...".
  Nada bloquea la app: sin cuenta, todo funciona como antes.
*/
const NO_ENTRO = "No se pudo iniciar sesión. Probá de nuevo.";
const ESPERA_DE_LA_API_MS = 30_000;

export default function ProveedorCuenta({ children }: { children: ReactNode }) {
  const navegar = useNavigate();
  // Volviendo de entrar con redireccion (el icono del iPhone). Quien toco el boton
  // tenia las cuentas activas: no hace falta preguntarlo de nuevo.
  const [volviendo] = useState(() => hayVuelta() && hayInicioDeSesion());
  const [consultado, setConsultado] = useState(() => volviendo || leerCuenta() !== null);
  const [activo, setActivo] = useState<boolean | null>(volviendo ? true : null);
  const [escuchar, setEscuchar] = useState(consultado);
  // La copia guardada mientras el SDK confirma la sesion: sin red, se sigue con ella.
  const [cuenta, setCuenta] = useState(leerCuenta);
  const [ocupado, setOcupado] = useState(volviendo);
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
      setOcupado(true);
      try {
        // Con limite: sin el, una API que no contesta dejaba los botones en gris.
        const r = await conLimite(api.entrar(), ESPERA_DE_LA_API_MS);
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
        // Sin sesion: los datos guardados quedan (pueden tener cambios sin subir)
        // hasta que vuelva a entrar o cierre la sesion desde la app.
        setCuenta(null);
      }
    });
  }, [activo, escuchar, alEntrar]);

  // La vuelta: a Mis gastos, y el mismo camino que con la ventana.
  const yaVolvio = useRef(false);
  useEffect(() => {
    if (!volviendo || yaVolvio.current) return;
    yaVolvio.current = true;
    void navegar("/gastos#cuenta", { replace: true });
    void (async () => {
      try {
        const usuario = (await sesion().volver?.()) ?? null;
        if (usuario) await alEntrar(usuario);
        else setAviso("No terminaste de entrar. Probá de nuevo.");
      } catch {
        setAviso(NO_ENTRO);
      } finally {
        setOcupado(false);
      }
    })();
  }, [volviendo, navegar, alEntrar]);

  const iniciar = useCallback(
    async (proveedor: Proveedor) => {
      setEscuchar(true);
      setOcupado(true);
      setAviso(null);
      try {
        const usuario = await sesion().iniciar(proveedor);
        if (usuario) await alEntrar(usuario);
      } catch (error) {
        setAviso(
          esVentanaBloqueada(error)
            ? "El navegador no dejó abrir la ventana para entrar. Abrí Changuito en Safari o Chrome y probá de nuevo."
            : NO_ENTRO,
        );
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
