import { useTarjetas } from "../../utils/tarjetas";

/*
  "¿Con qué pagaste?" al cargar un gasto (openspec diseno-v2): opcional, entre
  Mis tarjetas. Con eso Changuito calcula y guarda el ahorro de tu banco.
*/
export default function ConQuePagaste({ valor, onCambiar }: { valor: string; onCambiar: (entidad: string) => void }) {
  const { entidades } = useTarjetas();
  if (entidades.length === 0) return null;
  return (
    <label className="grid gap-1 text-sm text-tinta-media">
      ¿Con qué pagaste? (opcional)
      <select value={valor} onChange={(e) => onCambiar(e.target.value)} className="campo">
        <option value="">No sé / otro medio</option>
        {entidades.map((e) => (
          <option key={e} value={e}>
            {e}
          </option>
        ))}
      </select>
    </label>
  );
}
