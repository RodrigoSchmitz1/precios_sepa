import { useState, type FormEvent } from "react";
import { ChevronRight } from "lucide-react";
import { leerDecimal, type Metas } from "../../utils/comidas";
import Icono from "../Icono";

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";

/** Las metas a mano. Las sugeridas (ObjetivoYPerfil) solo se aplican si la persona las acepta. */
export default function FormularioMetas({ metas, onGuardar, abierto, onAbierto: setAbierto }: { metas: Metas; onGuardar: (metas: Metas) => void; abierto: boolean; onAbierto: (v: boolean) => void }) {
  const [proteinas, setProteinas] = useState(String(metas.proteinas ?? ""));
  const [kcal, setKcal] = useState(String(metas.kcal ?? ""));
  const [hidratos, setHidratos] = useState(String(metas.hidratos ?? ""));
  const [grasas, setGrasas] = useState(String(metas.grasas ?? ""));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const nuevas: Metas = {};
    const p = leerDecimal(proteinas);
    const k = leerDecimal(kcal);
    if (p) nuevas.proteinas = p;
    if (k) nuevas.kcal = k;
    const h = leerDecimal(hidratos);
    const g = leerDecimal(grasas);
    if (h) nuevas.hidratos = h;
    if (g) nuevas.grasas = g;
    onGuardar(nuevas);
    setAbierto(false);
  };

  return (
    <div>
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
        className="fit-linea"
      >
        {metas.proteinas || metas.kcal || metas.hidratos || metas.grasas ? "Cambiar mis metas" : "Poner una meta diaria"}
        <Icono de={ChevronRight} />
      </button>
      {abierto && (
        <form onSubmit={guardar} noValidate aria-label="Metas diarias" className="tarjeta p-4 mt-2 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Proteínas por día (g)</span>
              <input value={proteinas} onChange={(e) => setProteinas(e.target.value)} inputMode="numeric" name="meta-proteinas" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Calorías por día</span>
              <input value={kcal} onChange={(e) => setKcal(e.target.value)} inputMode="numeric" name="meta-kcal" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Hidratos por día (g)</span>
              <input value={hidratos} onChange={(e) => setHidratos(e.target.value)} inputMode="numeric" name="meta-hidratos" className={`${CAMPO} w-full`} />
            </label>
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Grasas por día (g)</span>
              <input value={grasas} onChange={(e) => setGrasas(e.target.value)} inputMode="numeric" name="meta-grasas" className={`${CAMPO} w-full`} />
            </label>
          </div>
          <p className="text-xs text-tinta-suave">Dejá un campo vacío para no usar esa meta.</p>
          <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
            Guardar metas
          </button>
        </form>
      )}
    </div>
  );
}
