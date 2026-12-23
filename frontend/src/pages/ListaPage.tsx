import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Mic, Plus, ScanBarcode, Search, ShoppingCart } from "lucide-react";
import Buscar from "../components/compra/Buscar";
import Changuito from "../components/compra/Changuito";
import Dictado from "../components/compra/Dictado";
import DondeComprar, { Totales } from "../components/compra/DondeComprar";
import EnElSuper from "../components/compra/EnElSuper";
import Ficha from "../components/compra/Ficha";
import Listado from "../components/compra/Listado";
import Respuesta from "../components/compra/Respuesta";
import { useAnotar, type Aviso } from "../components/compra/useAnotar";
import { useDeSiempre } from "../components/compra/useDeSiempre";
import { usePlan, type Plan } from "../components/compra/usePlan";
import BotonCompartir from "../components/BotonCompartir";
import BotonEscanear from "../components/BotonEscanear";
import AtribucionFotos from "../components/AtribucionFotos";
import FotoProducto from "../components/FotoProducto";
import Icono from "../components/Icono";
import ListaRecibida from "../components/ListaRecibida";
import PreguntaZona from "../components/PreguntaZona";
import { nombreCorto } from "../components/compra/nombres";
import "../components/compra/compra.css";
import { useCuenta } from "../contexto/cuenta";
import { useDictado } from "../contexto/useDictado";
import { useLista } from "../contexto/lista";
import { useZona } from "../contexto/zona";
import type { ItemLista } from "../types";
import { origenPublico } from "../utils/plataforma";
import { textoDelResultado } from "../utils/compartir";
import { formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import { dondeSeGuarda, listaALink, listaDelLink, MAXIMO_PRODUCTOS } from "../utils/lista";
import { rotuloZona } from "../utils/zona";

/*
  Mi compra (openspec mi-compra-con-buscar): la lista, buscar y el super en un
  solo lugar. Cada vista tiene su direccion, asi "atras" vuelve:
  /lista?buscar=yerba es la busqueda y /lista?super=1, "Estoy en el super".
*/
function ListaPage() {
  const { lista, sumar, reemplazar, vaciar } = useLista();
  const { cuenta } = useCuenta();
  const navegar = useNavigate();
  const [parametros, setParametros] = useSearchParams();
  const plan = usePlan(lista);
  const deSiempre = useDeSiempre();
  const [ficha, setFicha] = useState<string | null>(null);
  const [donde, setDonde] = useState(false);
  const [dictando, setDictando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const { anotar, anotando } = useAnotar(setAviso);
  const { disponible: conMicrofono } = useDictado(() => undefined);

  const enElSuper = parametros.get("super") === "1";
  const buscando = parametros.get("buscar");

  // Una lista compartida por link (openspec compartir-y-pegar-la-lista).
  const [recibidos] = useState(() => listaDelLink(parametros.get("l")));
  const [recibidaAbierta, setRecibidaAbierta] = useState(recibidos.length > 0);

  const poner = useCallback(
    (nombre: string, valor: string | null, reemplazar: boolean) =>
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          if (valor === null) nuevos.delete(nombre);
          else nuevos.set(nombre, valor);
          return nuevos;
        },
        { replace: reemplazar, state: reemplazar ? undefined : { desdeMiCompra: true } },
      ),
    [setParametros],
  );
  // Volver de la busqueda o del super: "atras" si se entro desde aca; si no, sacar el parametro.
  const volver = useCallback(
    (nombre: string) => {
      if ((window.history.state as { usr?: { desdeMiCompra?: boolean } } | null)?.usr?.desdeMiCompra) navegar(-1);
      else poner(nombre, null, true);
    },
    [navegar, poner],
  );
  const cerrarRecibida = useCallback(() => {
    setRecibidaAbierta(false);
    poner("l", null, true);
  }, [poner]);

  // Entre llaves: en los navegadores nuevos scrollTo devuelve una promesa, y un efecto no puede devolverla.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [enElSuper]);
  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), 8000);
    return () => clearTimeout(espera);
  }, [aviso]);

  const dictar = () => setDictando(true);
  const faltanDeSiempre = deSiempre.items.filter((i) => !lista.some((x) => x.id_producto === i.id_producto));
  const sumarDeSiempre = (items: ItemLista[], texto: string) => {
    const antes = lista;
    const nuevos = items.slice(0, Math.max(0, MAXIMO_PRODUCTOS - antes.length));
    sumar(nuevos);
    setAviso({ texto, deshacer: () => reemplazar(antes) });
  };
  const tachados = lista.filter((i) => i.tachado).length;

  return (
    <>
      {enElSuper ? (
        <EnElSuper plan={plan} onAtras={() => volver("super")} onFicha={setFicha} onTerminado={(texto) => { setAviso({ texto }); volver("super"); }} />
      ) : (
        <div className="compra dos-columnas">
          <div className="escena">
            <Respuesta plan={plan} onDonde={() => setDonde(true)} />
            <Changuito cosas={lista.map((i) => ({ id: i.id_producto, nombre: i.nombre, envase: plan.envaseDe(i.id_producto) }))} onTocar={setFicha} />
          </div>
          <div className="min-w-0">
            <div className="cuerpo-compra">
              {recibidaAbierta && <ListaRecibida recibidos={recibidos} onListo={cerrarRecibida} />}

              <div className="buscar">
                <button type="button" className="campo" onClick={() => poner("buscar", "", false)}>
                  <Icono de={Search} />
                  {lista.length === 0 ? "Yerba, leche, jabón…" : "¿Qué más falta?"}
                </button>
                {conMicrofono && (
                  <button type="button" onClick={dictar} aria-label="Dictar lo que falta" disabled={anotando}>
                    <Icono de={Mic} />
                  </button>
                )}
                <BotonEscanear icono={<Icono de={ScanBarcode} />} onEncontrado={setFicha} />
              </div>

              {faltanDeSiempre.length > 0 && (
                <section aria-labelledby="titulo-siempre">
                  <div className="titulo-compra">
                    <h2 id="titulo-siempre">{deSiempre.titulo}</h2>
                    {faltanDeSiempre.length > 1 && (
                      <button type="button" className="accion-texto" onClick={() => sumarDeSiempre(faltanDeSiempre, `Sumamos ${faltanDeSiempre.length} productos.`)}>
                        Sumar los {faltanDeSiempre.length}
                      </button>
                    )}
                  </div>
                  <div className="desliza">
                    {faltanDeSiempre.map((i) => (
                      <button key={i.id_producto} type="button" className="suelto" aria-label={`Sumar ${i.nombre}`} onClick={() => sumarDeSiempre([i], `Sumamos ${i.nombre}.`)}>
                        <span className="marco" aria-hidden="true">
                          <FotoProducto idProducto={i.id_producto} tam={72} />
                          <span className="mas">
                            <Icono de={Plus} tam={18} />
                          </span>
                        </span>
                        <span className="nombre">{i.nombre}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <PreguntaZona texto="Con tu zona te decimos qué súper conviene y las promos cerca." className="mt-4" />

              {lista.length > 0 && (
                <section aria-labelledby="titulo-lista">
                  <div className="titulo-compra">
                    <h2 id="titulo-lista">
                      Tu lista <span className="text-tinta-media">· {lista.length}</span>
                    </h2>
                    <Compartir plan={plan} />
                  </div>
                  <Listado plan={plan} onFicha={setFicha} />
                  <Notas plan={plan} />
                  <button type="button" className="accion-texto" onClick={vaciar}>
                    Vaciar la lista
                  </button>
                </section>
              )}

              {plan.r && !plan.cifra && plan.vista && lista.length > 0 && (
                <section aria-label="Total en cada cadena">
                  <h2 className="titulo-compra text-lg font-extrabold">Todas las cadenas</h2>
                  <Totales filas={[...plan.vista.completas, ...plan.vista.incompletas]} de={plan.r.productos.length} />
                </section>
              )}
              <p className="mt-5 text-xs text-tinta-suave">{dondeSeGuarda(cuenta !== null)}</p>
              <AtribucionFotos />
            </div>
            {lista.length > 0 && (
              <div className="pie-compra">
                <button type="button" className="boton" onClick={() => poner("super", "1", false)}>
                  <Icono de={ShoppingCart} />
                  {tachados > 0 ? `Seguir en el súper · ${tachados} de ${lista.length}` : "Estoy en el súper"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {buscando !== null && (
        <Buscar
          texto={buscando}
          onTexto={(texto) => poner("buscar", texto, true)}
          plan={plan}
          sugeridos={faltanDeSiempre}
          onFicha={setFicha}
          onAnotar={(texto) => anotar(texto, false)}
          onVolver={() => volver("buscar")}
        />
      )}
      {ficha && <Ficha id={ficha} onCerrar={() => setFicha(null)} sinCantidad={enElSuper} />}
      {donde && <DondeComprar plan={plan} onCerrar={() => setDonde(false)} />}
      {dictando && <Dictado onDicho={(texto) => void anotar(texto, true)} onCerrar={() => setDictando(false)} />}
      {aviso && (
        <div
          role="status"
          className="fixed inset-x-3 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[1400] flex items-center justify-between gap-3 rounded-2xl bg-tinta px-4 py-3 text-papel shadow-flotante sm:left-auto sm:right-6 sm:bottom-6 sm:w-96"
        >
          <span className="text-sm">{aviso.texto}</span>
          {aviso.deshacer && (
            <button
              type="button"
              className="min-h-11 shrink-0 px-1 text-sm font-bold underline underline-offset-2"
              onClick={() => {
                aviso.deshacer?.();
                setAviso(null);
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** Lo que no se consigue en la zona, dicho una sola vez. */
function Notas({ plan }: { plan: Plan }) {
  const { lista } = useLista();
  const afuera = plan.vista?.noEnZona ?? [];
  const sinPrecio = plan.alDia ? (plan.r?.no_encontrados.length ?? 0) : 0;
  const nombres = lista.filter((i) => afuera.includes(i.id_producto)).map((i) => i.nombre);
  return (
    <>
      {nombres.length > 0 && <p className="py-2 text-sm text-aviso">No se consigue en tu zona: {nombres.join(", ")}. No entra en la comparación.</p>}
      {sinPrecio > 0 && (
        <p className="py-2 text-sm text-aviso">
          {sinPrecio === 1 ? "Un producto de tu lista ya no tiene precio" : `${sinPrecio} productos de tu lista ya no tienen precio`} en dos o más cadenas.
        </p>
      )}
    </>
  );
}

function Compartir({ plan }: { plan: Plan }) {
  const { lista } = useLista();
  const { zona } = useZona();
  if (!plan.r) return null;
  return (
    <BotonCompartir
      copiarTexto
      clase="accion-texto"
      datos={() => ({
        titulo: "Mi compra",
        texto: textoDelResultado({
          items: lista,
          zona: zona ? rotuloZona(zona) : null,
          completas: plan.cifra ? plan.cifra.mismos : (plan.vista?.completas ?? []),
          comparados: lista.length - (plan.vista?.noEnZona.length ?? 0),
          fecha: plan.r?.fecha_datos ?? null,
          hoy: hoyEnArgentina(),
          formatearPesos,
          falta: lista.filter((i) => plan.cifra?.faltan.includes(i.id_producto)).map(nombreCorto),
        }),
        url: `${origenPublico()}/lista?l=${listaALink(lista)}`,
      })}
    />
  );
}

export default ListaPage;
