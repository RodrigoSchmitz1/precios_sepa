import { useRef, useState, type FormEvent } from "react";
import { Camera } from "lucide-react";
import Icono from "../Icono";
import { leerTablaDelEnvase } from "../../api/client";
import { achicarFoto } from "../../utils/fotos";
import { confirmarMayor, esMayor } from "../../utils/mayorDeEdad";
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

const CAMPO = "w-full rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";
const CAMPO_LEIDO = "w-full rounded-xl border border-marca bg-marca-tenue px-3 py-2 text-base text-tinta";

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
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  // Los campos que vinieron de la foto, marcados hasta que la persona los toca.
  const [leidos, setLeidos] = useState<Set<string>>(new Set());
  const entrada = useRef<HTMLInputElement>(null);

  // Una foto que no se entiende deja el formulario como estaba (openspec foto-de-la-tabla-nutricional).
  const leerFoto = async (archivo: File | undefined) => {
    if (entrada.current) entrada.current.value = "";
    if (!archivo) return;
    setLeyendo(true);
    setMotivo(null);
    setAviso(null);
    try {
      const lectura = await leerTablaDelEnvase(await achicarFoto(archivo));
      if (!lectura.legible) {
        setAviso("No pudimos leer la tabla. Probá con otra foto o completala a mano.");
        return;
      }
      const marcados = new Set<string>();
      const nuevos: Partial<Record<keyof TablaNutricional, string>> = {};
      for (const { campo } of CAMPOS) {
        const valor = lectura.tabla[campo];
        if (valor === undefined) continue;
        nuevos[campo] = String(valor).replace(".", ",");
        marcados.add(campo);
      }
      setTextos(nuevos);
      const porcionada = lectura.base === "porcion";
      setPorPorcion(porcionada);
      setPorcion(porcionada && lectura.gramos_porcion ? String(lectura.gramos_porcion).replace(".", ",") : "");
      if (porcionada) marcados.add("porcion");
      if (lectura.nombre && !nombre.trim()) {
        setNombre(lectura.nombre);
        marcados.add("nombre");
      }
      setLeidos(marcados);
      setAviso("Leímos la tabla. Revisá los campos marcados antes de guardar.");
    } catch (error) {
      setAviso(
        error instanceof Error && error.message
          ? `${error.message} Podés completar la tabla a mano.`
          : "No pudimos leer la foto. Podés completar la tabla a mano.",
      );
    } finally {
      setLeyendo(false);
    }
  };

  const clase = (campo: string) => (leidos.has(campo) ? CAMPO_LEIDO : CAMPO);
  const tocar = (campo: string) =>
    setLeidos((previos) => {
      if (!previos.has(campo)) return previos;
      const siguientes = new Set(previos);
      siguientes.delete(campo);
      return siguientes;
    });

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

  const mayor = esMayor();
  return (
    <form onSubmit={guardar} noValidate aria-label="Cargar un producto" aria-busy={leyendo} className="space-y-3">
      <p className="text-sm font-bold text-tinta">Copiá la tabla del envase</p>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Foto de la tabla"
        onChange={(e) => leerFoto(e.target.files?.[0])}
      />
      <button
        type="button"
        disabled={leyendo}
        onClick={() => {
          confirmarMayor();
          entrada.current?.click();
        }}
        className="w-full rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11 disabled:opacity-60"
      >
        {leyendo ? (
          "Leyendo la tabla…"
        ) : (
          <span className="inline-flex items-center gap-2">
            <Icono de={Camera} tam={20} />
            {mayor ? "Sacar foto de la tabla" : "Soy mayor de 18: sacar foto de la tabla"}
          </span>
        )}
      </button>
      <p className="text-xs text-tinta-suave">La foto la lee Google. Changuito no la guarda; Google puede conservarla hasta 55 días.</p>
      {aviso && (
        <p role="status" className="text-sm text-tinta-suave">
          {aviso}
        </p>
      )}
      <label className="block">
        <span className="block text-xs text-tinta-suave mb-1">Nombre</span>
        <input value={nombre} onChange={(e) => { setNombre(e.target.value); tocar("nombre"); }} maxLength={80} disabled={leyendo} className={clase("nombre")} name="nombre" />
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
          <input value={porcion} onChange={(e) => { setPorcion(e.target.value); tocar("porcion"); }} inputMode="decimal" disabled={leyendo} className={clase("porcion")} name="porcion" />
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
              onChange={(e) => {
                setTextos((t) => ({ ...t, [campo]: e.target.value }));
                tocar(campo);
              }}
              inputMode="decimal"
              disabled={leyendo}
              className={clase(campo)}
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
