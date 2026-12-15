import { useMemo, useRef, useState } from "react";
import { leerPlato } from "../../api/client";
import type { AlimentoFresco, Corte, ParteLeida, TablaNutricional, UmbralesTabla } from "../../types";
import { formatearKcal, leerDecimal, leerGramos, MOTIVO_GRAMOS, separarTabla, validarTabla, valoresPorGramos } from "../../utils/comidas";
import { nuevoId, type Anotacion, type EstadoCorte, type ProductoPropio } from "../../utils/comidasGuardadas";
import { achicarFoto } from "../../utils/fotos";
import { normalizar } from "../../utils/texto";
import { formatearValor } from "../../utils/nutricion";

/*
  Anotar un plato con una foto (openspec foto-del-plato). La API dice que
  alimento de nuestras bases es cada parte y cuantos gramos parece; los valores
  nutricionales salen de esas bases, nunca del modelo. La persona revisa parte
  por parte y recien "Anotar todo" escribe en el dia.
*/

const CAMPO = "w-full rounded-xl border border-linea-fuerte bg-white px-3 py-2 text-base text-tinta";
const BOTON = "rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11";
const GRAMOS_AL_SUMAR = 100;
const MAXIMO_RESULTADOS = 8;

/** Un alimento de las bases que se puede poner en una parte. */
type Opcion =
  | { tipo: "corte"; clave: string; nombre: string; grupo: string; corte: Corte }
  | { tipo: "fresco"; clave: string; nombre: string; grupo: string; corte: AlimentoFresco }
  | { tipo: "propio"; clave: string; nombre: string; grupo: string; producto: ProductoPropio };

type Parte = {
  id: string;
  /** null: "sin valores", hasta que la persona elija que es. */
  opcion: Opcion | null;
  /** Lo que el modelo llamo a la parte, para mostrarla mientras no tiene valores. */
  nombreLeido: string;
  /** Lo que estimo la IA cada 100 g para una parte que no esta en las bases; se edita como texto. */
  estimado?: Record<CampoEstimado, string>;
  estado: EstadoCorte;
  gramos: string;
  confianza: ParteLeida["confianza"];
};

const CAMPOS_ESTIMADOS = [
  ["kcal", "Calorías (kcal)"],
  ["proteinas", "Proteínas (g)"],
  ["hidratos", "Hidratos (g)"],
  ["grasas", "Grasas (g)"],
] as const;
type CampoEstimado = (typeof CAMPOS_ESTIMADOS)[number][0];

type Props = {
  cortes: Corte[];
  umbrales: UmbralesTabla;
  /** Frutas, verduras y platos. */
  frescos: AlimentoFresco[];
  propios: ProductoPropio[];
  /** Las partes ya con sus gramos; la pagina las suma en el momento elegido. */
  onAnotarTodo: (partes: Anotacion[]) => void;
  onVolver: () => void;
};

/** De "plato:pure-de-papas" a la opcion de las bases, o null si no esta. */
export function opcionDeClave(clave: string | null, cortes: Corte[], frescos: AlimentoFresco[]): Opcion | null {
  if (!clave) return null;
  const [tipo, resto] = [clave.slice(0, clave.indexOf(":")), clave.slice(clave.indexOf(":") + 1)];
  if (tipo === "corte") {
    const corte = cortes.find((c) => c.clave === resto);
    return corte ? { tipo: "corte", clave, nombre: corte.nombre, grupo: corte.grupo, corte } : null;
  }
  const alimento = frescos.find((a) => a.clave === resto && (tipo === "plato") === (a.grupo === "Platos"));
  return alimento && (tipo === "plato" || tipo === "fresco") ? { tipo: "fresco", clave, nombre: alimento.nombre, grupo: alimento.grupo, corte: alimento } : null;
}

/** Los valores editados de una parte estimada: la tabla, o el motivo por el que no sirve. */
function leerEstimado(parte: Parte, umbrales: UmbralesTabla): { tabla: TablaNutricional } | { motivo: string } | null {
  if (parte.opcion || !parte.estimado) return null;
  const tabla: Partial<TablaNutricional> = {};
  for (const [campo] of CAMPOS_ESTIMADOS) {
    const numero = leerDecimal(parte.estimado[campo]);
    if (numero === null) return { motivo: "Completá los cuatro valores con números." };
    tabla[campo] = numero;
  }
  const motivo = validarTabla(tabla, umbrales);
  return motivo ? { motivo } : { tabla: tabla as TablaNutricional };
}

function tablaDe(parte: Parte, umbrales: UmbralesTabla): (TablaNutricional & { como?: string }) | null {
  const o = parte.opcion;
  if (!o) {
    const e = leerEstimado(parte, umbrales);
    return e && "tabla" in e ? e.tabla : null;
  }
  if (o.tipo === "propio") return o.producto.tabla;
  return o.corte.cocido && parte.estado === "cocido" ? o.corte.cocido : o.corte.crudo;
}

/** Un plato no es crudo ni cocido: solo los cortes y frescos con valores cocidos preguntan. */
function tieneCocido(o: Opcion | null): boolean {
  return !!o && o.tipo !== "propio" && !!o.corte.cocido && o.grupo !== "Platos";
}

function aAnotacion(parte: Parte, umbrales: UmbralesTabla): Anotacion | null {
  const o = parte.opcion;
  const tabla = tablaDe(parte, umbrales);
  const gramos = leerGramos(parte.gramos);
  if (!tabla || !gramos) return null;
  const { por100, como } = separarTabla(tabla);
  // Lo que no estaba en las bases lo estimo la IA: se anota con su nombre y marcado.
  if (!o) return { id: nuevoId(), nombre: parte.nombreLeido.trim() || "Comida de la foto", origen: "estimado", desde: "foto", gramos, por100 };
  const esAlimento = o.tipo !== "propio";
  return {
    id: nuevoId(),
    codigo: o.tipo === "propio" ? o.producto.codigo : undefined,
    nombre: o.nombre,
    origen: o.tipo,
    // Un plato no es crudo ni cocido; un corte sin valores cocidos se pesa crudo.
    estado: esAlimento && o.grupo !== "Platos" ? (tieneCocido(o) ? parte.estado : "crudo") : undefined,
    como: tieneCocido(o) && parte.estado === "cocido" ? como : undefined,
    nota: o.tipo !== "propio" ? o.corte.nota : undefined,
    desde: "foto",
    gramos,
    por100,
  };
}

function opcionesParaElegir(cortes: Corte[], frescos: AlimentoFresco[], propios: ProductoPropio[]): Opcion[] {
  return [
    ...propios.map((p): Opcion => ({ tipo: "propio", clave: `propio:${p.id}`, nombre: p.nombre, grupo: "Tus productos", producto: p })),
    ...frescos.filter((a) => a.grupo === "Platos").map((a): Opcion => ({ tipo: "fresco", clave: `plato:${a.clave}`, nombre: a.nombre, grupo: a.grupo, corte: a })),
    ...cortes.map((c): Opcion => ({ tipo: "corte", clave: `corte:${c.clave}`, nombre: c.nombre, grupo: c.grupo, corte: c })),
    ...frescos.filter((a) => a.grupo !== "Platos").map((a): Opcion => ({ tipo: "fresco", clave: `fresco:${a.clave}`, nombre: a.nombre, grupo: a.grupo, corte: a })),
  ];
}

export default function FotoDelPlato({ cortes, umbrales, frescos, propios, onAnotarTodo, onVolver }: Props) {
  const [fase, setFase] = useState<"inicio" | "leyendo" | "revisar" | "sin-comida">("inicio");
  const [partes, setPartes] = useState<Parte[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Que parte esta cambiando de alimento ("nueva" para sumar una).
  const [eligiendo, setEligiendo] = useState<string | "nueva" | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const opciones = useMemo(() => opcionesParaElegir(cortes, frescos, propios), [cortes, frescos, propios]);

  const leerFoto = async (archivo: File | undefined) => {
    if (entrada.current) entrada.current.value = "";
    if (!archivo) return;
    setFase("leyendo");
    setError(null);
    try {
      const lectura = await leerPlato(await achicarFoto(archivo));
      if (!lectura.hay_comida || lectura.partes.length === 0) return setFase("sin-comida");
      setPartes(
        lectura.partes.map((p) => {
          const opcion = opcionDeClave(p.clave, cortes, frescos);
          return {
            id: nuevoId(),
            opcion,
            nombreLeido: p.nombre,
            estimado: !opcion && p.estimado ? Object.fromEntries(CAMPOS_ESTIMADOS.map(([c]) => [c, String(p.estimado![c]).replace(".", ",")])) as Record<CampoEstimado, string> : undefined,
            estado: p.estado === "cocido" && tieneCocido(opcion) ? "cocido" : "crudo",
            gramos: String(p.gramos),
            confianza: p.confianza,
          };
        }),
      );
      setFase("revisar");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "No pudimos leer la foto.");
      setFase("inicio");
    }
  };

  const cambiar = (id: string, cambios: Partial<Parte>) => setPartes((antes) => antes.map((p) => (p.id === id ? { ...p, ...cambios } : p)));

  const elegirOpcion = (opcion: Opcion) => {
    if (eligiendo === "nueva") {
      setPartes((antes) => [...antes, { id: nuevoId(), opcion, nombreLeido: opcion.nombre, estado: "crudo", gramos: String(GRAMOS_AL_SUMAR), confianza: "alta" }]);
    } else if (eligiendo) {
      // Cambia el alimento y conserva los gramos.
      cambiar(eligiendo, { opcion, nombreLeido: opcion.nombre, estimado: undefined, estado: "crudo" });
    }
    setEligiendo(null);
  };

  const anotaciones = partes.map((p) => aAnotacion(p, umbrales));
  const listas = anotaciones.filter((a): a is Anotacion => a !== null);
  const total = listas.reduce(
    (suma, a) => {
      const v = valoresPorGramos(a.por100, a.gramos);
      return { kcal: suma.kcal + v.kcal, proteinas: suma.proteinas + v.proteinas };
    },
    { kcal: 0, proteinas: 0 },
  );
  // Sin valores: ni de las bases ni estimados. Lo demas se muestra y se anota.
  const sinValores = partes.filter((p) => !p.opcion && !p.estimado);
  const conValores = partes.filter((p) => p.opcion || p.estimado);
  // Una parte con valores que no sirven (gramos o valores editados mal) frena "Anotar todo".
  const hayErrores = conValores.some((p) => !leerGramos(p.gramos) || !tablaDe(p, umbrales));

  if (eligiendo) return <Buscador opciones={opciones} onElegir={elegirOpcion} onCancelar={() => setEligiendo(null)} />;

  return (
    <div className="space-y-3" aria-busy={fase === "leyendo"}>
      <input ref={entrada} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Foto del plato" onChange={(e) => leerFoto(e.target.files?.[0])} />

      {(fase === "inicio" || fase === "leyendo") && (
        <>
          <p className="text-sm text-tinta">Sacale una foto al plato y te proponemos qué hay y cuántos gramos. Vos revisás antes de anotar. La foto se manda a Google para leerla y no se guarda.</p>
          {error && (
            <p role="alert" className="text-sm text-alerta">
              {error} Podés buscar el plato a mano.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={fase === "leyendo"} onClick={() => entrada.current?.click()} className={`${BOTON} disabled:opacity-60`}>
              {fase === "leyendo" ? "Leyendo el plato…" : "📷 Sacar foto del plato"}
            </button>
            <button type="button" onClick={onVolver} className={BOTON}>
              Buscar a mano
            </button>
          </div>
        </>
      )}

      {fase === "sin-comida" && (
        <>
          <p role="status" className="text-sm text-tinta">
            No encontramos comida en la foto.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setFase("inicio")} className={BOTON}>
              Probar con otra foto
            </button>
            <button type="button" onClick={onVolver} className={BOTON}>
              Buscar a mano
            </button>
          </div>
        </>
      )}

      {fase === "revisar" && (
        <>
          <p role="note" className="text-sm text-tinta">
            Los gramos son una estimación por la foto. Revisalos antes de anotar.
          </p>

          {sinValores.length > 0 && (
            <ul className="rounded-2xl border border-linea divide-y divide-linea" aria-label="Partes sin valores">
              {sinValores.map((p) => (
                <li key={p.id} className="px-3 py-2.5 space-y-1">
                  <p className="text-sm font-semibold text-tinta break-words">{p.nombreLeido}</p>
                  <p className="text-xs text-tinta-suave">Sin valores: la IA no pudo estimarlos. Elegí qué es o sacala; no se anota hasta entonces.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setEligiendo(p.id)} className={BOTON}>
                      Elegir qué es
                    </button>
                    <button type="button" onClick={() => setPartes((antes) => antes.filter((x) => x.id !== p.id))} className={BOTON}>
                      Sacar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {conValores.length > 0 && (
            <ul className="rounded-2xl border border-linea divide-y divide-linea" aria-label="Partes del plato">
              {conValores.map((p) => {
                const tabla = tablaDe(p, umbrales);
                const estimada = !p.opcion;
                const nombre = p.opcion ? p.opcion.nombre : p.nombreLeido;
                const gramos = leerGramos(p.gramos);
                const v = tabla && gramos ? valoresPorGramos(tabla, gramos) : null;
                const editado = estimada ? leerEstimado(p, umbrales) : null;
                return (
                  <li key={p.id} className="px-3 py-2.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      {estimada ? (
                        <input
                          value={p.nombreLeido}
                          onChange={(e) => cambiar(p.id, { nombreLeido: e.target.value })}
                          aria-label="Nombre de la parte"
                          className="min-w-0 flex-1 rounded-lg border border-linea-fuerte bg-white px-2 py-1.5 text-base text-tinta"
                        />
                      ) : (
                        <p className="min-w-0 text-sm font-semibold text-tinta break-words">
                          {nombre}
                          {p.confianza === "baja" && (
                            <span title="La foto no lo deja claro" aria-label="No estamos seguros de esta parte" className="ml-1">
                              ⚠️
                            </span>
                          )}
                        </p>
                      )}
                      <label className="shrink-0 flex items-center gap-1 text-sm text-tinta-media">
                        <input
                          value={p.gramos}
                          onChange={(e) => cambiar(p.id, { gramos: e.target.value })}
                          inputMode="numeric"
                          aria-label={`Gramos de ${nombre}`}
                          className="w-20 rounded-lg border border-linea-fuerte bg-white px-2 py-1.5 text-base text-tinta text-right"
                        />
                        g
                      </label>
                    </div>
                    {estimada && (
                      <p className="text-xs text-tinta-suave">
                        ✨ No la teníamos en la base: la IA estimó estos valores. Revisalos o cambiá el alimento.
                      </p>
                    )}
                    {tieneCocido(p.opcion) && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1" role="group" aria-label={`Estado de ${nombre}`}>
                        {(["crudo", "cocido"] as const).map((e) => (
                          <label key={e} className="inline-flex items-center gap-2 min-h-8 text-sm text-tinta">
                            <input type="radio" name={`estado-${p.id}`} checked={p.estado === e} onChange={() => cambiar(p.id, { estado: e })} />
                            {e === "crudo" ? "Crudo" : "Cocido"}
                          </label>
                        ))}
                      </div>
                    )}
                    <p className="text-sm text-tinta-media numero">
                      {v ? (
                        `${formatearKcal(v.kcal)} kcal · ${formatearValor(v.proteinas)} g de proteína`
                      ) : !gramos ? (
                        <span className="text-alerta">{MOTIVO_GRAMOS}</span>
                      ) : editado && "motivo" in editado ? (
                        <span className="text-alerta">{editado.motivo}</span>
                      ) : null}
                    </p>
                    {estimada && p.estimado && (
                      <details>
                        <summary className="text-xs font-bold text-marca cursor-pointer py-1.5">Editar los valores (cada 100 g)</summary>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {CAMPOS_ESTIMADOS.map(([campo, etiqueta]) => (
                            <label key={campo} className="block">
                              <span className="block text-xs text-tinta-suave mb-1">{etiqueta}</span>
                              <input
                                value={p.estimado![campo]}
                                onChange={(e) => cambiar(p.id, { estimado: { ...p.estimado!, [campo]: e.target.value } })}
                                inputMode="decimal"
                                aria-label={`${etiqueta} de ${nombre}`}
                                className={CAMPO}
                              />
                            </label>
                          ))}
                        </div>
                      </details>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <button type="button" onClick={() => setEligiendo(p.id)} className="text-xs font-bold text-marca underline underline-offset-2 py-1.5">
                        Cambiar el alimento
                      </button>
                      <button type="button" onClick={() => setPartes((antes) => antes.filter((x) => x.id !== p.id))} className="text-xs text-tinta-suave underline underline-offset-2 py-1.5">
                        Sacar
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {partes.length === 0 && <p className="text-sm text-tinta-suave">Sacaste todas las partes. Sumá una o buscá a mano.</p>}

          <button type="button" onClick={() => setEligiendo("nueva")} className="text-sm font-bold text-marca underline underline-offset-2 py-1">
            + Sumar otra parte
          </button>

          {listas.length > 0 && (
            <p role="status" className="text-sm text-tinta">
              Total: <span className="numero font-bold text-base">{formatearKcal(total.kcal)} kcal</span> y{" "}
              <span className="numero font-bold text-base">{formatearValor(total.proteinas)} g de proteína</span>
              {sinValores.length > 0 && <span className="block text-xs text-tinta-suave">Sin contar las partes sin valores.</span>}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={listas.length === 0 || hayErrores}
              onClick={() => onAnotarTodo(listas)}
              className="rounded-xl fondo-marca text-white text-sm font-bold px-5 py-2.5 min-h-11 disabled:opacity-50"
            >
              Anotar todo
            </button>
            <button type="button" onClick={onVolver} className={BOTON}>
              Volver
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** El buscador para cambiar el alimento de una parte o sumar otra. */
function Buscador({ opciones, onElegir, onCancelar }: { opciones: Opcion[]; onElegir: (o: Opcion) => void; onCancelar: () => void }) {
  const [consulta, setConsulta] = useState("");
  const texto = normalizar(consulta);
  const coinciden = (nombre: string) => texto.split(" ").every((palabra) => normalizar(nombre).includes(palabra));
  const hay = opciones.filter((o) => !texto || coinciden(`${o.nombre} ${o.grupo}`)).slice(0, MAXIMO_RESULTADOS * 3);
  return (
    <div className="space-y-2">
      <input
        type="search"
        value={consulta}
        onChange={(e) => setConsulta(e.target.value)}
        placeholder="Milanesa, arroz, banana…"
        aria-label="Buscar el alimento de esta parte"
        className={CAMPO}
      />
      <div className="max-h-[40vh] overflow-y-auto rounded-2xl border border-linea divide-y divide-linea">
        {hay.length === 0 && <p className="px-3 py-2.5 text-sm text-tinta-suave">No encontramos ese alimento.</p>}
        {hay.map((o) => (
          <button key={o.clave} type="button" onClick={() => onElegir(o)} className="w-full text-left px-3 py-2.5 min-h-11 hover:bg-marca-tenue transition-colors">
            <span className="block text-sm text-tinta break-words">{o.nombre}</span>
            <span className="block text-xs text-tinta-suave">{o.grupo}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={onCancelar} className={BOTON}>
        Volver
      </button>
    </div>
  );
}
