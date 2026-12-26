import { todaviaNo } from "../../utils/terminarCompra";
import type { CompraOnline } from "../../utils/compraOnline";
import { useConfirmarPago } from "./useConfirmarPago";
import "./compra.css";

/*
  "¿Ya pagaste en {super}?" (openspec terminar-la-compra), al volver del sitio
  del super: en Mi compra y en Mis gastos. "Si" guarda el gasto con el total
  estimado y saca de la lista lo que se llevo.
*/
export default function YaPagaste({ compra }: { compra: CompraOnline }) {
  const { confirmar, error } = useConfirmarPago();
  return (
    <section className="pago" aria-labelledby="titulo-ya-pagaste">
      <h2 id="titulo-ya-pagaste">¿Ya pagaste en {compra.sitio}?</h2>
      <p>{compra.modo === "retira" ? "Tu compra queda lista para retirar." : "Te la llevan a tu casa."}</p>
      <div>
        <button type="button" className="boton" onClick={() => confirmar(compra)}>
          Sí, pagué
        </button>
        <button type="button" className="boton suave" onClick={todaviaNo}>
          Todavía no
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
