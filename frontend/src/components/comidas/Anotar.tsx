import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { Barcode, History, Mic, Search, ShoppingBag, X } from "lucide-react";
import Icono from "../Icono";
import { colorDe } from "../fitness/comidaColor";
import { buscarProductos, obtenerNutricionDelProducto, obtenerTablaDeUsuarios } from "../../api/client";
import type { AlimentoFresco, Corte, CortesRespuesta, NutricionProducto, ProductoComparado, ProductoDetalle, TablaNutricional } from "../../types";
import {
  CANTIDADES,
  claveDeAlimento,
  describirPorcion,
  formatearCosto,
  formatearCantidad,
  formatearKcal,
  fuenteDe,
  conHueso,
  gramosComprados,
  rindeDe,
  gramosDeUnidades,
  leerGramos,
  MOMENTOS,
  momentoPorHora,
  separarTabla,
  textoDelCosto,
  MOTIVO_GRAMOS,
  NOMBRE_DE_MOMENTO,
  valoresPorGramos,
  type Reciente,
} from "../../utils/comidas";
import {
  estadoRecordado,
  fechaLocal,
  leerTuPrecio,
  nuevoId,
  recordarEstado,
  type Anotacion,
  type ComidaGuardada,
  type CostoGuardado,
  type EstadoCorte,
  type Momento,
  type ProductoPropio,
} from "../../utils/comidasGuardadas";
import { codigosAProbar } from "../../utils/codigoDeBarras";
import type { ProductoComprado } from "../../utils/loQueCompraste";
import { nombreParaLista } from "../../utils/nombreParaLista";
import { formatearValor } from "../../utils/nutricion";
import { normalizar } from "../../utils/texto";
import CompartirTabla from "./CompartirTabla";
import ComidasGuardadas from "./ComidasGuardadas";
import FormularioProducto from "./FormularioProducto";
import ContarConPalabras from "./ContarConPalabras";
import { ListaDeCompras, PorcionDelEnvase } from "./LoQueCompraste";
import Recientes from "./Recientes";

// El lector de codigos se descarga recien al tocar "Código".
const Escaner = lazy(() => import("../Escaner"));

/*
  El buscador para anotar (openspec registro-de-comidas): cortes, productos
  propios, productos del super con tabla y el escaner; despues, los gramos.
  Va dentro de una hoja, con el color de la comida (fitness-con-estilo-nuevo).
*/

const RESULTADOS_DEL_SUPER = 8;
// Se mira la tabla de mas de los que se muestran, para que los que la tienen no
// queden afuera por estar mas abajo en la busqueda.
const RESULTADOS_CONSULTADOS = 20;
const CAMPO = "w-full rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";
const FILA = "w-full text-left px-3 py-2.5 min-h-11 hover:bg-marca-tenue transition-colors";

type PrecioDelSuper = { precio_kg: number; cadena?: string };
type DelSuper = { id: string; nombre: string; tabla: TablaNutricional | null; precio?: PrecioDelSuper };

type Elegido =
  | { tipo: "corte"; corte: Corte }
  | { tipo: "fresco"; corte: AlimentoFresco }
  | { tipo: "propio"; producto: ProductoPropio }
  | { tipo: "reciente"; anotacion: Anotacion }
  | { tipo: "sepa"; nombre: string; tabla: TablaNutricional; producto?: string; precio?: PrecioDelSuper }
  | { tipo: "usuarios"; nombre: string; tabla: TablaNutricional; personas?: number };

type Paso =
  | { paso: "buscar" }
  | { paso: "buscando" }
  | { paso: "palabras" }
  | { paso: "compra"; clave: string }
  | { paso: "gramos"; elegido: Elegido }
  | { paso: "sin-tabla"; nombre?: string; codigo?: string }
  | { paso: "cargar"; nombre?: string; codigo?: string; compra?: string };

type Props = {
  cortes: CortesRespuesta;
  /** Las frutas y verduras; vacio si la API no las pudo traer. */
  frescos?: AlimentoFresco[];
  /** Para abrir directo en este alimento (viene de la ficha de Alimentos). */
  inicial?: AlimentoFresco;
  /** Lo mismo para un corte o un producto propio (la ficha de Alimentos). */
  inicialCorte?: Corte;
  inicialPropio?: ProductoPropio;
  /** El momento elegido de entrada (el "+" de una tarjeta de Hoy); sin esto, el de la hora. */
  momentoInicial?: Momento;
  /** Abre en "Lo que compraste" o directo en el escaner (las acciones rapidas de Hoy). */
  abrirEn?: "super" | "palabras";
  /** "Hablar", si el telefono puede escuchar. */
  voz?: { escuchando: boolean; parcial: string; error: boolean; onTocar: (momento: Momento) => void };
  /** "Repetir la cena de ayer", si corresponde a ese momento. */
  repetirMomento?: (momento: Momento) => { texto: string; hacer: () => void } | null;
  /** Lo dictado al ayudante, para "Contar con palabras". */
  textoInicial?: string;
  /** Lo que salio de tus tickets (openspec del-ticket-al-plato). */
  comprados?: ProductoComprado[];
  onYaNoTengo?: (producto: ProductoComprado) => void;
  propios: ProductoPropio[];
  onAnotar: (anotacion: Anotacion) => void;
  /** Los ultimos 30 dias, calculados por la pagina. */
  recientes?: Reciente[];
  frecuentes?: Reciente[];
  comidasGuardadas?: ComidaGuardada[];
  /** Una comida guardada: sus partes ya con los gramos elegidos. */
  onAnotarVarias?: (partes: Anotacion[], momento: Momento) => void;
  onRenombrarComida?: (id: string, nombre: string) => void;
  onBorrarComida?: (id: string) => void;
  onProducto: (producto: ProductoPropio) => void;
  onBorrarProducto: (id: string) => void;
  onCerrar: () => void;
};

/** La tabla de Open Food Facts de un producto (o null) y su precio por kilo, el mismo de Nutricion por peso. */
async function nutricionOficial(id: string): Promise<{ tabla: TablaNutricional | null; precio?: PrecioDelSuper }> {
  const n: NutricionProducto = await obtenerNutricionDelProducto(id);
  const precio = n.precio_por_kilo && n.precio_por_kilo > 0 ? { precio_kg: n.precio_por_kilo, cadena: n.cadena ?? undefined } : undefined;
  return { tabla: n.tabla, precio };
}

export default function Anotar({
  cortes,
  frescos = [],
  inicial,
  inicialCorte,
  inicialPropio,
  momentoInicial,
  abrirEn,
  voz,
  repetirMomento,
  textoInicial,
  comprados = [],
  onYaNoTengo,
  propios,
  onAnotar,
  recientes = [],
  frecuentes = [],
  comidasGuardadas = [],
  onAnotarVarias,
  onRenombrarComida,
  onBorrarComida,
  onProducto,
  onBorrarProducto,
  onCerrar,
}: Props) {
  // Se propone por la hora del telefono y se cambia con un toque.
  const [momento, setMomento] = useState<Momento>(() => momentoInicial ?? momentoPorHora(new Date()));
  const [consulta, setConsulta] = useState("");
  const [paso, setPaso] = useState<Paso>(
    inicial
      ? { paso: "gramos", elegido: { tipo: "fresco", corte: inicial } }
      : inicialCorte
        ? { paso: "gramos", elegido: { tipo: "corte", corte: inicialCorte } }
        : inicialPropio
          ? { paso: "gramos", elegido: { tipo: "propio", producto: inicialPropio } }
          : abrirEn === "palabras"
            ? { paso: "palabras" }
            : { paso: "buscar" },
  );
  const [delSuper, setDelSuper] = useState<{ consulta: string; filas: DelSuper[]; error?: boolean } | null>(null);
  const [escaneando, setEscaneando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const texto = normalizar(consulta);
  const coinciden = (nombre: string) => texto.split(" ").every((palabra) => normalizar(nombre).includes(palabra));
  const susCortes = cortes.cortes.filter((c) => !texto || coinciden(`${c.nombre} ${c.grupo}`));
  const susFrescos = frescos.filter((a) => !texto || coinciden(`${a.nombre} ${a.grupo}`));
  const susPropios = propios.filter((p) => !texto || coinciden(p.nombre));

  useEffect(() => {
    const pedido = consulta.trim();
    if (pedido.length < 3) return;
    let cancelado = false;
    const espera = setTimeout(async () => {
      try {
        const encontrados: ProductoComparado[] = (await buscarProductos(pedido)).slice(0, RESULTADOS_CONSULTADOS);
        const filas = await Promise.all(
          encontrados.map(async (p) => {
            const oficial = await nutricionOficial(p.id_producto).catch(() => null);
            return { id: p.id_producto, nombre: nombreParaLista(p), tabla: oficial?.tabla ?? null, precio: oficial?.precio };
          }),
        );
        // Primero los que se pueden anotar ya.
        filas.sort((a, b) => Number(!a.tabla) - Number(!b.tabla));
        if (!cancelado) setDelSuper({ consulta, filas: filas.slice(0, RESULTADOS_DEL_SUPER) });
      } catch {
        if (!cancelado) setDelSuper({ consulta, filas: [], error: true });
      }
    }, 350);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [consulta]);

  const resultados = consulta.trim().length >= 3 && delSuper?.consulta === consulta ? delSuper : null;

  const elegir = (elegido: Elegido) => setPaso({ paso: "gramos", elegido });
  const hoy = fechaLocal();
  const comprado = paso.paso === "compra" ? comprados.find((p) => p.clave === paso.clave) : undefined;
  const lista = useRef<HTMLDivElement>(null);
  const verLoComprado = () => {
    setConsulta("");
    lista.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };
  // "N productos quedaron listos" abre aca: que se vea la lista.
  useEffect(() => {
    if (abrirEn === "super") lista.current?.scrollIntoView?.({ block: "start" });
  }, [abrirEn]);

  /** Un producto sin tabla oficial: la que coincidieron los usuarios, si las hay. */
  const sinOficial = async (nombre: string | undefined, codigo: string) => {
    if (cortes.tablas_compartidas) {
      setPaso({ paso: "buscando" });
      const de = await obtenerTablaDeUsuarios(codigo).catch(() => null);
      if (de?.tabla) {
        return elegir({ tipo: "usuarios", nombre: nombre ?? `Código ${codigo}`, tabla: de.tabla, personas: de.personas });
      }
    }
    setPaso({ paso: "sin-tabla", nombre, codigo });
  };

  const leido = async (codigo: string, producto: ProductoDetalle | null) => {
    setEscaneando(false);
    setError(null);
    const formas = codigosAProbar(codigo);
    const propio = propios.find((p) => p.codigo && formas.includes(p.codigo));
    if (propio) return elegir({ tipo: "propio", producto: propio });
    if (!producto) return sinOficial(undefined, codigo);
    const nombre = nombreParaLista(producto);
    setPaso({ paso: "buscando" });
    try {
      const { tabla, precio } = await nutricionOficial(producto.id_producto);
      if (tabla) return elegir({ tipo: "sepa", nombre, tabla, producto: producto.id_producto, precio });
    } catch {
      setError("No pudimos buscar su tabla. Probá de nuevo.");
      return setPaso({ paso: "buscar" });
    }
    await sinOficial(nombre, producto.id_producto);
  };

  const color = colorDe(momento);
  const repetir = repetirMomento?.(momento);

  return (
    <section aria-label="Anotar">
      <div className="fit-cabeza" style={{ "--c": color.color, "--t": color.tinta } as CSSProperties}>
        <h2>{NOMBRE_DE_MOMENTO[momento]}</h2>
        <button type="button" onClick={onCerrar} aria-label="Cerrar">
          <Icono de={X} />
        </button>
        {paso.paso === "buscar" && (
          <label className="fit-buscar">
            <Icono de={Search} />
            <input type="search" value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder="Suprema, banana, yogur…" aria-label="Buscar un alimento" />
          </label>
        )}
      </div>

      <div className="p-4">
      {paso.paso === "buscar" && (
        <div className="fit-modos mb-3">
          <button type="button" onClick={() => setEscaneando(true)}>
            <Icono de={Barcode} />
            Código
          </button>
          {voz && (
            <button type="button" aria-pressed={voz.escuchando} onClick={() => voz.onTocar(momento)}>
              <Icono de={Mic} />
              {voz.escuchando ? "Listo" : "Hablar"}
            </button>
          )}
          {comprados.some((p) => p.tabla) && (
            <button type="button" onClick={verLoComprado}>
              <Icono de={ShoppingBag} />
              Del súper
            </button>
          )}
        </div>
      )}
      {voz?.escuchando && (
        <p role="status" className="text-sm text-tinta bg-marca-tenue border border-linea rounded-lg px-3 py-2 mb-3">
          {voz.parcial || "Te escucho… probá «anotá dos huevos» o «¿qué ceno?»"}
        </p>
      )}
      {voz?.error && (
        <p role="alert" className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">
          No pudimos escuchar. Revisá el permiso del micrófono o usá el buscador.
        </p>
      )}

      {(paso.paso === "buscar" || paso.paso === "gramos" || paso.paso === "palabras" || paso.paso === "compra") && (
        <label className="block mb-3">
          <span className="block text-xs text-tinta-suave mb-1">Momento</span>
          <select value={momento} onChange={(e) => setMomento(e.target.value as Momento)} name="momento" className={CAMPO}>
            {MOMENTOS.map((m) => (
              <option key={m} value={m}>
                {NOMBRE_DE_MOMENTO[m]}
              </option>
            ))}
          </select>
        </label>
      )}

      {paso.paso === "buscar" && (
        <>
          {repetir && (
            <button type="button" onClick={repetir.hacer} className="fit-linea mb-3">
              {repetir.texto}
              <Icono de={History} />
            </button>
          )}
          {error && (
            <p role="alert" className="text-sm text-alerta mb-2">
              {error}
            </p>
          )}
          <div ref={lista} className="space-y-3 scroll-mt-2">
            {!texto && (
              <>
                <ListaDeCompras
                  productos={comprados}
                  hoy={hoy}
                  onElegir={(p) => setPaso({ paso: "compra", clave: p.clave })}
                  onCargarTabla={(p) => setPaso({ paso: "cargar", nombre: p.nombre, codigo: p.id_producto, compra: p.clave })}
                  onYaNoTengo={(p) => onYaNoTengo?.(p)}
                />
                <ComidasGuardadas
                  comidas={comidasGuardadas}
                  onAnotar={(partes) => onAnotarVarias?.(partes, momento)}
                  onRenombrar={(id, nombre) => onRenombrarComida?.(id, nombre)}
                  onBorrar={(id) => onBorrarComida?.(id)}
                />
                <Recientes recientes={recientes} frecuentes={frecuentes} onElegir={(anotacion) => elegir({ tipo: "reciente", anotacion: conHueso(anotacion, cortes.cortes) })} />
              </>
            )}
            {susPropios.length > 0 && (
              <Grupo titulo="Tus productos">
                {susPropios.map((p) => (
                  <button key={p.id} type="button" className={FILA} onClick={() => elegir({ tipo: "propio", producto: p })}>
                    <span className="block text-sm text-tinta break-words">{p.nombre}</span>
                  </button>
                ))}
              </Grupo>
            )}
            {["Pollo", "Carne vacuna"].map((grupo) => {
              const del = susCortes.filter((c) => c.grupo === grupo);
              return (
                del.length > 0 && (
                  <Grupo key={grupo} titulo={grupo}>
                    {del.map((c) => (
                      <button key={c.clave} type="button" className={FILA} onClick={() => elegir({ tipo: "corte", corte: c })}>
                        <span className="block text-sm text-tinta">{c.nombre}</span>
                      </button>
                    ))}
                  </Grupo>
                )
              );
            })}
            {["Frutas", "Verduras", "Platos"].map((grupo) => {
              const del = susFrescos.filter((a) => a.grupo === grupo);
              return (
                del.length > 0 && (
                  <Grupo key={grupo} titulo={grupo}>
                    {del.map((a) => (
                      <button key={a.clave} type="button" className={FILA} onClick={() => elegir({ tipo: "fresco", corte: a })}>
                        <span className="block text-sm text-tinta">{a.nombre}</span>
                      </button>
                    ))}
                  </Grupo>
                )
              );
            })}
            {consulta.trim().length >= 3 && !resultados && <p className="text-sm text-tinta-suave">Buscando en el súper…</p>}
            {resultados?.error && <p className="text-sm text-tinta-suave">No pudimos buscar en el súper.</p>}
            {resultados && resultados.filas.length > 0 && (
              <Grupo titulo="Del súper">
                {resultados.filas.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={FILA}
                    onClick={() => (f.tabla ? elegir({ tipo: "sepa", nombre: f.nombre, tabla: f.tabla, producto: f.id, precio: f.precio }) : void sinOficial(f.nombre, f.id))}
                  >
                    <span className="block text-sm text-tinta break-words">{f.nombre}</span>
                    {!f.tabla && <span className="block text-xs text-tinta-suave">Sin tabla: cargala del envase</span>}
                  </button>
                ))}
              </Grupo>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            <button type="button" onClick={() => setPaso({ paso: "palabras" })} className="text-sm font-bold text-marca underline underline-offset-2 py-1">
              Contar con palabras
            </button>
            <button type="button" onClick={() => setPaso({ paso: "cargar" })} className="text-sm font-bold text-marca underline underline-offset-2 py-1">
              Cargar un producto del envase
            </button>
          </div>
        </>
      )}

      {comprado && (
        <PorcionDelEnvase producto={comprado} hoy={hoy} onVolver={() => setPaso({ paso: "buscar" })} onAnotar={(anotacion) => onAnotar({ ...anotacion, momento })} />
      )}

      {paso.paso === "palabras" && (
        <ContarConPalabras
          cortes={cortes.cortes}
          umbrales={cortes.umbrales}
          frescos={frescos}
          propios={propios}
          textoInicial={textoInicial}
          onAnotarTodo={(partes) => onAnotarVarias?.(partes, momento)}
          onVolver={() => setPaso({ paso: "buscar" })}
        />
      )}

      {paso.paso === "buscando" && (
        <p role="status" className="text-sm text-tinta-media">
          Buscando su tabla…
        </p>
      )}

      {paso.paso === "sin-tabla" && (
        <div className="space-y-3">
          <p className="text-sm text-tinta">
            {paso.nombre && <span className="block font-semibold break-words">{paso.nombre}</span>}
            No tenemos su tabla.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPaso({ ...paso, paso: "cargar" })}
              className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11"
            >
              Cargarla desde el envase
            </button>
            <button
              type="button"
              onClick={() => setPaso({ paso: "buscar" })}
              className="rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11"
            >
              Volver
            </button>
          </div>
        </div>
      )}

      {paso.paso === "cargar" && (
        <FormularioProducto
          umbrales={cortes.umbrales}
          inicial={{ nombre: paso.nombre, codigo: paso.codigo }}
          onCancelar={() => setPaso({ paso: "buscar" })}
          onGuardar={(producto) => {
            onProducto(producto);
            // Si venia de un ticket, sigue ahi: con su precio y lo que queda.
            // Con otro codigo la tabla no se ata a ese renglon: se anota como producto propio.
            if (paso.compra && producto.codigo && paso.codigo && codigosAProbar(paso.codigo).includes(producto.codigo)) setPaso({ paso: "compra", clave: paso.compra });
            else elegir({ tipo: "propio", producto });
          }}
        />
      )}

      {paso.paso === "gramos" && (
        <Gramos
          elegido={paso.elegido}
          onVolver={() => setPaso({ paso: "buscar" })}
          onAnotar={(anotacion) => onAnotar({ ...anotacion, momento })}
          extra={
            paso.elegido.tipo === "propio" ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                {cortes.tablas_compartidas ? <CompartirTabla producto={paso.elegido.producto} /> : <span />}
                <button
                  type="button"
                  onClick={() => {
                    onBorrarProducto((paso.elegido as { producto: ProductoPropio }).producto.id);
                    setPaso({ paso: "buscar" });
                  }}
                  className="text-xs text-tinta-suave underline underline-offset-2 py-1.5"
                >
                  Borrar este producto
                </button>
              </div>
            ) : null
          }
        />
      )}

      {escaneando && (
        <Suspense fallback={<p role="status" className="text-sm text-tinta-media">Abriendo la cámara…</p>}>
          <Escaner onCerrar={() => setEscaneando(false)} onLeido={(codigo, producto) => void leido(codigo, producto)} />
        </Suspense>
      )}
      </div>
    </section>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-tinta-suave mb-1">{titulo}</h3>
      <div className="rounded-2xl border border-linea divide-y divide-linea overflow-hidden">{children}</div>
    </div>
  );
}

type GramosProps = {
  elegido: Elegido;
  onAnotar: (anotacion: Anotacion) => void;
  onVolver: () => void;
  extra: React.ReactNode;
};

/** El alimento elegido: crudo o cocido si es un corte, los gramos y lo que suman. */
function Gramos({ elegido, onAnotar, onVolver, extra }: GramosProps) {
  // Los cortes y los frescos tienen la misma forma: crudo y, a veces, cocido.
  const reciente = elegido.tipo === "reciente" ? elegido.anotacion : null;
  const esCorte = elegido.tipo === "corte" || elegido.tipo === "fresco";
  const corte = esCorte ? elegido.corte : null;
  // Un plato (milanesa, fideos) viene listo para comer: no es crudo ni cocido.
  const esPlato = corte?.grupo === "Platos";
  // Sin valores cocidos no hay nada que elegir; si no, se recuerda lo de la vez anterior.
  const [estado, setEstado] = useState<EstadoCorte | null>(() => (!corte || esPlato ? null : !corte.cocido ? "crudo" : estadoRecordado(corte.clave)));
  const [texto, setTexto] = useState(reciente ? String(reciente.gramos) : "");
  const [porUnidad, setPorUnidad] = useState(true);
  const [unidadElegida, setUnidadElegida] = useState(0);
  const [cantidad, setCantidad] = useState(1);

  const nombre =
    elegido.tipo === "reciente"
      ? elegido.anotacion.nombre
      : esCorte
        ? elegido.corte.nombre
        : elegido.tipo === "propio"
          ? elegido.producto.nombre
          : elegido.nombre;
  const tabla =
    elegido.tipo === "reciente"
      ? elegido.anotacion.por100
      : esCorte
      ? estado === "cocido"
        ? elegido.corte.cocido
        : estado === "crudo" || esPlato
          ? elegido.corte.crudo
          : undefined
      : elegido.tipo === "propio"
        ? elegido.producto.tabla
        : elegido.tabla;
  const unidades = (tabla as { unidades?: { nombre: string; gramos: number }[] } | undefined)?.unidades ?? [];
  const unidad = porUnidad ? unidades[Math.min(unidadElegida, unidades.length - 1)] : undefined;
  const gramos = unidad ? gramosDeUnidades(unidad, cantidad) : leerGramos(texto);
  const valores = tabla && gramos ? valoresPorGramos(tabla, gramos) : null;
  const personas = elegido.tipo === "usuarios" ? elegido.personas : reciente?.personas;

  // El precio por kilo que se guarda con la anotacion (openspec cuanto-te-cuesta-comer).
  const rinde = elegido.tipo === "corte" || elegido.tipo === "fresco" ? rindeDe(elegido.corte, elegido.tipo) : undefined;
  const costoPara = (clave: string): CostoGuardado | undefined => {
    if (elegido.tipo === "sepa" && elegido.precio) return { precio_kg: elegido.precio.precio_kg, fuente: "sepa", cadena: elegido.precio.cadena };
    const tuyo = leerTuPrecio()[clave];
    return tuyo && elegido.tipo !== "sepa" && elegido.tipo !== "usuarios" ? { precio_kg: tuyo.precio_kg, fuente: "tuyo" } : undefined;
  };

  const anotar = () => {
    if (!tabla || !gramos) return;
    if (corte && estado) recordarEstado(corte.clave, estado);
    // "como" es la forma de coccion del corte, no un nutriente.
    const { por100, como } = separarTabla(tabla as TablaNutricional);
    const porcion = unidad ? describirPorcion(nombre, unidad.nombre, cantidad) : undefined;
    if (elegido.tipo === "reciente") {
      // Lo mismo que la vez anterior: se guarda la porcion solo si los gramos no cambiaron.
      const antes = elegido.anotacion;
      // El precio guardado se conserva; si no tenia y ahora hay "Tu precio", se suma.
      const costo = antes.costo ?? costoPara(claveDeAlimento(antes));
      return onAnotar({ ...antes, id: nuevoId(), gramos, porcion: gramos === antes.gramos ? antes.porcion : undefined, ...(costo ? { costo } : {}) });
    }
    const nueva: Anotacion = { id: nuevoId(), codigo: elegido.tipo === "propio" ? elegido.producto.codigo : undefined, nombre, origen: elegido.tipo, estado: estado ?? undefined, como, nota: corte?.nota, porcion, personas, gramos, por100 };
    if (elegido.tipo === "sepa" && elegido.producto) nueva.producto = elegido.producto;
    if (rinde) nueva.rinde = rinde;
    const costo = costoPara(claveDeAlimento(nueva));
    if (costo) nueva.costo = costo;
    onAnotar(nueva);
  };

  const claveActual = elegido.tipo === "reciente" ? claveDeAlimento(elegido.anotacion) : claveDeAlimento({ origen: elegido.tipo, nombre, codigo: elegido.tipo === "propio" ? elegido.producto.codigo : undefined } as Anotacion);
  const costoActual = reciente?.costo ?? costoPara(claveActual);
  const previaDeCosto =
    costoActual && gramos && tabla
      ? `${formatearCosto((costoActual.precio_kg * gramosComprados({ gramos, estado: estado ?? undefined, por100: tabla as TablaNutricional, rinde: reciente?.rinde ?? rinde })) / 1000)} · ${textoDelCosto(costoActual, fechaLocal())}`
      : null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        anotar();
      }}
      noValidate
      className="space-y-3"
    >
      <p className="text-base font-bold text-tinta break-words">{nombre}</p>
      {corte?.cocido && (
        <fieldset>
          <legend className="text-xs text-tinta-suave mb-1">{elegido.tipo === "fresco" ? "¿Los valores son del alimento crudo o ya cocido?" : "¿Los gramos son de la carne cruda o ya cocida?"}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {(["crudo", "cocido"] as const).map((e) => (
              <label key={e} className="inline-flex items-center gap-2 min-h-8 text-sm text-tinta">
                <input type="radio" name="estado" value={e} checked={estado === e} onChange={() => setEstado(e)} />
                {e === "crudo" ? "Crudo" : `Cocido ${corte.cocido!.como}`}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {esPlato && <p className="text-xs text-tinta-suave">Los gramos son del plato ya listo para comer.</p>}
      {corte && !corte.cocido && elegido.tipo === "corte" && <p className="text-xs text-tinta-suave">De este corte solo se puede pesar crudo.</p>}
      {unidades.length > 0 && (
        <div className="flex gap-4" role="group" aria-label="Cómo anotar">
          {[true, false].map((u) => (
            <label key={String(u)} className="inline-flex items-center gap-2 min-h-8 text-sm text-tinta">
              <input type="radio" name="modo" checked={porUnidad === u} onChange={() => setPorUnidad(u)} />
              {u ? "Por unidad" : "En gramos"}
            </label>
          ))}
        </div>
      )}
      {unidad ? (
        <div className="flex flex-wrap gap-3">
          <label className="block">
            <span className="block text-xs text-tinta-suave mb-1">Cantidad</span>
            <select value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} name="cantidad" className={CAMPO}>
              {CANTIDADES.map((c) => (
                <option key={c} value={c}>
                  {formatearCantidad(c)}
                </option>
              ))}
            </select>
          </label>
          {unidades.length > 1 && (
            <label className="block min-w-0">
              <span className="block text-xs text-tinta-suave mb-1">Unidad</span>
              <select value={unidadElegida} onChange={(e) => setUnidadElegida(Number(e.target.value))} name="unidad" className={CAMPO}>
                {unidades.map((u, i) => (
                  <option key={u.nombre} value={i}>
                    {u.nombre.replace(/^1\s+/, "")} ({u.gramos} g)
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="basis-full text-xs text-tinta-suave numero">
            {describirPorcion(nombre, unidad.nombre, cantidad)} = {gramos} g de la parte que se come
          </p>
        </div>
      ) : (
        <label className="block">
          <span className="block text-xs text-tinta-suave mb-1">Gramos</span>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="numeric" name="gramos" className={`${CAMPO} sm:w-40`} />
        </label>
      )}
      {!unidad && texto !== "" && !gramos && (
        <p role="alert" className="text-sm text-alerta">
          {MOTIVO_GRAMOS}
        </p>
      )}
      {valores && (
        <p role="status" className="text-sm text-tinta">
          <span className="numero font-bold text-base">{formatearKcal(valores.kcal)} kcal</span> y{" "}
          <span className="numero font-bold text-base">{formatearValor(valores.proteinas)} g de proteína</span>
          <span className="block text-xs text-tinta-suave numero">
            {formatearValor(valores.hidratos)} g de hidratos · {formatearValor(valores.grasas)} g de grasas
          </span>
        </p>
      )}
      {previaDeCosto && <p className="text-xs text-tinta-media numero">{previaDeCosto}</p>}
      {corte?.nota && <p className="text-xs text-tinta-suave">{corte.nota}</p>}
      <p className="text-xs text-tinta-suave">{fuenteDe(elegido.tipo === "reciente" ? elegido.anotacion.origen : elegido.tipo, personas)}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!tabla || !gramos}
          className="rounded-xl fondo-marca text-white text-sm font-bold px-5 py-2.5 min-h-11 disabled:opacity-50"
        >
          Anotar
        </button>
        <button type="button" onClick={onVolver} className="rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11">
          Volver
        </button>
      </div>
      {extra}
    </form>
  );
}
