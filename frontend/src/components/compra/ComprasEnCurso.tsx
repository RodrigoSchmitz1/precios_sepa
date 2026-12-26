import { useAnotador } from "../../contexto/anotador";
import { textoEnCurso, textoPagada } from "../../utils/comprasDelHogar";
import { ponerCompra, sacarCompra } from "../../utils/terminarCompra";
import { useCompras } from "./useCompras";

/*
  Arriba de la lista (openspec terminar-la-compra): lo que hay para retirar o por
  llegar, lo que quedo sin pagar y quien la esta haciendo en la casa.
*/
export default function ComprasEnCurso({ onPagar }: { onPagar: () => void }) {
  const { pendiente, pagadas, deOtros, nombreDe, enHogar } = useCompras();
  const { avisar } = useAnotador();
  return (
    <>
      {pendiente?.sin && (
        <div className="espera">
          <span>Sin pagar en {pendiente.sitio}</span>
          <button type="button" onClick={onPagar}>
            Ya pagué
          </button>
        </div>
      )}
      {pagadas.map((c) => (
        <div key={c.id} className="espera">
          <span>{textoPagada(c, enHogar)}</span>
          <button
            type="button"
            onClick={() => {
              sacarCompra(c.id);
              avisar({ texto: "¡Listo!", deshacer: () => ponerCompra(c) });
            }}
          >
            Ya la tengo
          </button>
        </div>
      ))}
      {deOtros.map((c) => (
        <div key={c.id} className="espera" role="status">
          <span>{textoEnCurso(c, nombreDe(c))}</span>
        </div>
      ))}
    </>
  );
}
