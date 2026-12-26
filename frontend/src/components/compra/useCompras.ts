import { useEffect, useState } from "react";
import { useCuenta } from "../../contexto/cuenta";
import { leerCompras, EVENTO_COMPRAS, type CompraDelHogar } from "../../utils/comprasDelHogar";
import { EVENTO_COMPRA_ONLINE, leerPendiente, type CompraOnline } from "../../utils/compraOnline";

/** La compra pendiente de este telefono y las empezadas o por retirar. */
export function useCompras() {
  const { cuenta, revision } = useCuenta();
  const [, setVuelta] = useState(0);
  useEffect(() => {
    const releer = () => setVuelta((v) => v + 1);
    const eventos = [EVENTO_COMPRAS, EVENTO_COMPRA_ONLINE, "storage", "focus"];
    for (const e of eventos) window.addEventListener(e, releer);
    document.addEventListener("visibilitychange", releer);
    // Los avisos vencen solos: se vuelve a mirar cada minuto.
    const reloj = setInterval(releer, 60_000);
    return () => {
      for (const e of eventos) window.removeEventListener(e, releer);
      document.removeEventListener("visibilitychange", releer);
      clearInterval(reloj);
    };
  }, []);
  void revision;

  const compras = leerCompras();
  const pendiente: CompraOnline | null = leerPendiente();
  const uid = cuenta?.uid ?? "";
  const enHogar = Boolean(cuenta?.hogar);
  const nombreDe = (c: CompraDelHogar) => cuenta?.hogar?.miembros.find((m) => m.uid === c.de && !m.ex)?.nombre ?? "Alguien del hogar";
  return {
    pendiente,
    enHogar,
    pagadas: compras.filter((c) => c.estado === "pagada"),
    /** Lo que esta haciendo otra persona de la casa. */
    deOtros: enHogar ? compras.filter((c) => c.estado === "en_curso" && c.de !== uid) : [],
    nombreDe,
  };
}
