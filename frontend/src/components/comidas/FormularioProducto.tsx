import { useState, type FormEvent } from "react";
import type { TablaNutricional, UmbralesTabla } from "../../types";
import { aCada100, leerDecimal, validarTabla } from "../../utils/comidas";
import { nuevoId, type ProductoPropio } from "../../utils/comidasGuardadas";
import { codigoValido } from "../../utils/codigoDeBarras";

/* La tabla copiada del envase (openspec registro-de-comidas): cada 100 g o por
   porcion, con las mismas reglas que las de Open Food Facts. Gratis y sin cuenta. */

const CAMPOS: { campo: keyof TablaNutricional; nombre: string; obligatorio: boolean }[] = [
  { campo: "kcal", nombre: "Calorías (kcal)", obligatorio: true },
  { campo: "proteinas", nombre: "Proteínas (g)", obligatorio: true },
  { campo: "hidratos", nombre: "Hidratos (g)", obligatorio: true },
  { campo: "grasas", nombre: "Grasas (g)", obligatorio: true },
  { campo: "azucares", nombre: "Azúcares (g)", obligatorio: false },
  { campo: "saturadas", nombre: "Saturadas (g)", obligatorio: false },
  { campo: "fibra", nombre: "Fibra (g)", obligatorio: false },
  { campo: "sodio", nombre: "Sodio (mg)", obligatorio: false },
];

const CAMPO = "w-full rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta";

type Props = {
  umbrales: UmbralesTabla;
  inicial?: { nombre?: string; codigo?: string };
  onGuardar: (producto: ProductoPropio) => void;
  onCancelar: () => void;
};

export default function FormularioProducto({ umbrales, inicial, onGuardar, onCancelar }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [codigo, setCodigo] = useState(inicial?.codigo ?? "");
  const [porPorcion, setPorPorcion] = useState(false);
  const [porcion, setPorcion] = useState("");
  const [textos, setTextos] = useState<Partial<Record<keyof TablaNutricional, string>>>({});
  const [motivo, setMotivo] = useState<string | null>(null);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return setMotivo("Ponele un nombre.");
    if (codigo.trim() && !codigoValido(codigo)) return setMotivo("El código de barras tiene de 8 a 14 números.");
    const tabla: Partial<TablaNutricional> = {};
    for (const { campo, nombre: etiqueta, obligatorio } of CAMPOS) {
      const texto = textos[campo]?.trim() ?? "";
      if (!texto) {
        if (obligatorio) return setMotivo(`Falta completar ${etiqueta}.`);
        continue;
      }
      const valor = leerDecimal(texto);
      if (valor === null) return setMotivo(`${etiqueta} tiene que ser un número.`);
      tabla[campo] = valor;
    }
    let cada100 = tabla as TablaNutricional;
    if (porPorcion) {
      const gramos = leerDecimal(porcion);
      if (!gramos) return setMotivo("Poné cuántos gramos tiene la porción.");
      cada100 = aCada100(cada100, gramos);
    }
    const falla = validarTabla(cada100, umbrales);
    if (falla) return setMotivo(falla);
    onGuardar({ id: nuevoId(), nombre: nombre.trim(), codigo: codigoValido(codigo) ?? undefined, tabla: cada100 });
  };

  return (
    <form onSubmit={guardar} noValidate aria-label="Cargar un producto" className="space-y-3">
      <p className="text-sm font-bold text-tinta">Copiá la tabla del envase</p>
      <label className="block">
        <span className="block text-xs text-tinta-suave mb-1">Nombre</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} className={CAMPO} name="nombre" />
      </label>
      <label className="block">
        <span className="block text-xs text-tinta-suave mb-1">Código de barras (opcional)</span>
        <input value={codigo} onChange={(e) => setCodigo(e.target.value)} inputMode="numeric" maxLength={20} className={CAMPO} name="codigo" />
      </label>
      <fieldset>
        <legend className="text-xs text-tinta-suave mb-1">Los valores del envase son</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {[false, true].map((porcionado) => (
            <label key={String(porcionado)} className="inline-flex items-center gap-2 min-h-8 text-sm text-tinta">
              <input type="radio" name="base" checked={porPorcion === porcionado} onChange={() => setPorPorcion(porcionado)} />
              {porcionado ? "Por porción" : "Cada 100 g o 100 ml"}
            </label>
          ))}
        </div>
      </fieldset>
      {porPorcion && (
        <label className="block">
          <span className="block text-xs text-tinta-suave mb-1">Gramos de la porción</span>
          <input value={porcion} onChange={(e) => setPorcion(e.target.value)} inputMode="decimal" className={CAMPO} name="porcion" />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        {CAMPOS.map(({ campo, nombre: etiqueta, obligatorio }) => (
          <label key={campo} className="block min-w-0">
            <span className="block text-xs text-tinta-suave mb-1">
              {etiqueta}
              {!obligatorio && " · opcional"}
            </span>
            <input
              value={textos[campo] ?? ""}
              onChange={(e) => setTextos((t) => ({ ...t, [campo]: e.target.value }))}
              inputMode="decimal"
              className={CAMPO}
              name={campo}
            />
          </label>
        ))}
      </div>
      {motivo && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2">
          {motivo}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11">
          Guardar producto
        </button>
        <button type="button" onClick={onCancelar} className="rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11">
          Cancelar
        </button>
      </div>
    </form>
  );
}
