import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { borrarPendientes, guardarCambios, revisarAlAbrir, yaSeReviso } from "../../utils/avisoAcciones";
import { useAvisoGuardado } from "../../utils/avisoGuardado";

/*
  Lo que hace la app con el aviso aunque no se este en Inicio (openspec
  aviso-de-promo-bancaria): abrir la promo cuando se toca el aviso con la app
  abierta y mantener al dia lo guardado. Sin aviso prendido no pide nada.
*/
export default function AvisoDePromoEnLaApp() {
  const navegar = useNavigate();
  const { activo, porBorrar } = useAvisoGuardado();

  useEffect(() => {
    const servicio = navigator.serviceWorker;
    if (!servicio) return;
    const alLlegar = (e: MessageEvent) => {
      const { tipo, url } = (e.data ?? {}) as { tipo?: string; url?: unknown };
      if (tipo === "abrir-aviso" && typeof url === "string" && url.startsWith("/")) navegar(url);
    };
    servicio.addEventListener("message", alLlegar);
    servicio.startMessages?.();
    return () => servicio.removeEventListener("message", alLlegar);
  }, [navegar]);

  useEffect(() => {
    if (porBorrar.length === 0) return;
    void borrarPendientes();
    const volvio = () => void borrarPendientes();
    window.addEventListener("online", volvio);
    return () => window.removeEventListener("online", volvio);
  }, [porBorrar.length]);

  return activo ? <MantenerAlDia /> : null;
}

function MantenerAlDia() {
  const { estado, datos, zona } = useAvisoDePromo();
  const clave = datos ? JSON.stringify(datos) : "";
  const clavePublica = estado?.activo ? estado.clavePublica : null;
  // Sin zona elegida no se sabe que super mandar hasta que carga.
  const lista = !!datos && (!!zona || datos.cadenas.length > 0);

  useEffect(() => {
    if (!clavePublica || !lista) return;
    const al = () => {
      const datosDeAhora = JSON.parse(clave);
      if (yaSeReviso()) return void guardarCambios(datosDeAhora);
      void revisarAlAbrir(clavePublica, datosDeAhora);
    };
    // Varios toques seguidos en los ajustes son un solo pedido.
    const espera = window.setTimeout(al, yaSeReviso() ? 1500 : 0);
    const volvio = () => void guardarCambios(JSON.parse(clave));
    window.addEventListener("online", volvio);
    return () => {
      window.clearTimeout(espera);
      window.removeEventListener("online", volvio);
    };
  }, [clave, clavePublica, lista]);

  return null;
}
