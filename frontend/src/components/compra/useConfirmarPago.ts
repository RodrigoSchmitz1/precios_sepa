import { useState } from "react";
import { useAnotador } from "../../contexto/anotador";
import { useLista } from "../../contexto/lista";
import { guardarDestildados } from "../../utils/bajaElTotal";
import type { CompraOnline } from "../../utils/compraOnline";
import { formatearPesos } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { confirmarPago, listaSinLoLlevado } from "../../utils/terminarCompra";

/** "Sí, pagué": guarda el gasto, saca de la lista lo llevado y ofrece corregir. */
export function useConfirmarPago() {
  const { lista, reemplazar } = useLista();
  const { avisar, corregir } = useAnotador();
  const [error, setError] = useState<string | null>(null);
  const confirmar = (compra: CompraOnline) => {
    const r = confirmarPago(compra, hoyEnArgentina());
    if (!r.ok) {
      setError("No se pudo guardar: Mis gastos está lleno o el navegador no deja guardar.");
      return;
    }
    const { gasto, yaEstaba } = r.confirmada;
    if (!yaEstaba) {
      reemplazar(listaSinLoLlevado(lista, compra.items));
      guardarDestildados(new Set());
    }
    avisar({ texto: `Guardada en Gastos: ${formatearPesos(gasto.total)}`, accion: { texto: "Corregir", hacer: () => corregir(gasto.id) } });
  };
  return { confirmar, error };
}
