import { startTransition, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Mic, Plus, ScanBarcode, Search, ShoppingCart } from "lucide-react";
import BajaElTotal from "../components/compra/BajaElTotal";
import Buscar from "../components/compra/Buscar";
import ComoTerminar from "../components/compra/ComoTerminar";
import ComprasEnCurso from "../components/compra/ComprasEnCurso";
import Changuito from "../components/compra/Changuito";
import DondeComprar, { Totales } from "../components/compra/DondeComprar";
import EnElSuper from "../components/compra/EnElSuper";
import Ficha from "../components/compra/Ficha";
import Listado from "../components/compra/Listado";
import Respuesta from "../components/compra/Respuesta";
import { useCompras } from "../components/compra/useCompras";
import { useDeSiempre, type Sugerido } from "../components/compra/useDeSiempre";
import { useConfirmarPago } from "../components/compra/useConfirmarPago";
import YaPagaste from "../components/compra/YaPagaste";
import { usePlan, type Plan } from "../components/compra/usePlan";
import { delDia } from "../utils/cadenasDeOtroDia";
import BotonCompartir from "../components/BotonCompartir";
import BotonEscanear from "../components/BotonEscanear";
import AtribucionFotos from "../components/AtribucionFotos";
import FotoProducto from "../components/FotoProducto";
import Icono from "../components/Icono";
import ListaRecibida from "../components/ListaRecibida";
import PreguntaZona from "../components/PreguntaZona";
import { nombreCorto } from "../components/compra/nombres";
import "../components/compra/compra.css";
import { useAnotador } from "../contexto/anotador";
import { useCuenta } from "../contexto/cuenta";
import { useLista } from "../contexto/lista";
import { constructorDeVoz } from "../contexto/useDictado";
import { useZona } from "../contexto/zona";
import { origenPublico } from "../utils/plataforma";
import { textoDelResultado } from "../utils/compartir";
import { formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import { dondeSeGuarda, listaALink, listaDelLink, MAXIMO_PRODUCTOS } from "../utils/lista";
import { rotuloZona } from "../utils/zona";
import { empezarEnPersona, terminarEnPersona } from "../utils/terminarCompra";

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
  const deSiempre = useDeSiempre(lista);
  const { pendiente } = useCompras();
  const { confirmar, error: errorAlPagar } = useConfirmarPago();
  // Abrir y cerrar la hoja van en startTransition: el dibujo y el foco no caen en el mismo cuadro.
  const [terminando, setTerminando] = useState(false);
  const preguntar = pendiente && !pendiente.sin ? pendiente : null;
  // La pregunta esta arriba: al volver del super se la tiene que ver.
  const porPreguntar = preguntar?.id ?? preguntar?.llevada;
  useEffect(() => {
    if (porPreguntar) window.scrollTo(0, 0);
  }, [porPreguntar]);
  const [ficha, setFicha] = useState<string | null>(null);
  const [donde, setDonde] = useState(false);
  const { anotar, avisar, dictar } = useAnotador();

  const enElSuper = parametros.get("super") === "1";
  const buscando = parametros.get("buscar");

  // /lista?cadena=Día, desde la promo del aviso (openspec aviso-de-promo-bancaria):
  // ese super primero, con sus mismos totales. Si no compite, no cambia nada.
  const pedida = parametros.get("cadena");
  const { cifra, cargando, elegir } = plan;
  useEffect(() => {
    if (pedida === null || (lista.length > 0 && (cargando || !cifra))) return;
    if (cifra?.orden.some((o) => o.cadena.cadena === pedida)) elegir([pedida]);
    setParametros((p) => {
      const nuevos = new URLSearchParams(p);
      nuevos.delete("cadena");
      return nuevos;
    }, { replace: true });
  }, [pedida, cifra, cargando, elegir, lista.length, setParametros]);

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
  // Antes de dibujar: si no, el super se ve un instante a la altura de la lista.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [enElSuper]);

  const faltanDeSiempre = deSiempre.items;
  const sumarDeSiempre = (items: Sugerido[], texto: string) => {
    const antes = lista;
    const nuevos = items.slice(0, Math.max(0, MAXIMO_PRODUCTOS - antes.length)).map((i) => ({ id_producto: i.id_producto, nombre: i.nombre, cantidad: i.cantidad }));
    sumar(nuevos);
    avisar({ texto, deshacer: () => reemplazar(antes) });
  };
  const tachados = lista.filter((i) => i.tachado).length;
  const irAlSuper = () => {
    empezarEnPersona(plan.nombre);
    poner("super", "1", false);
  };

  return (
    <>
      {enElSuper ? (
        <EnElSuper plan={plan} onAtras={() => volver("super")} onFicha={setFicha} onTerminado={(texto) => { terminarEnPersona(); avisar({ texto }); volver("super"); }} />
      ) : (
        <div className="compra dos-columnas">
          <div className="escena">
            {preguntar ? <YaPagaste compra={preguntar} /> : <Respuesta plan={plan} onDonde={() => setDonde(true)} />}
            <Changuito cosas={lista.map((i) => ({ id: i.id_producto, nombre: i.nombre, envase: plan.envaseDe(i.id_producto) }))} tapado={buscando !== null} onTocar={setFicha} />
          </div>
          <div className="min-w-0">
            <div className="cuerpo-compra">
              {recibidaAbierta && <ListaRecibida recibidos={recibidos} onListo={cerrarRecibida} />}

              <ComprasEnCurso onPagar={() => pendiente && confirmar(pendiente)} />
              {errorAlPagar && (
                <p role="alert" className="mb-3 text-sm text-alerta">
                  {errorAlPagar}
                </p>
              )}

              <div className="buscar">
                <button type="button" className="campo" onClick={() => poner("buscar", "", false)}>
                  <Icono de={Search} />
                  {lista.length === 0 ? "Yerba, leche, jabón…" : "¿Qué más falta?"}
                </button>
                {constructorDeVoz() && (
                  <button type="button" className="dictar" aria-label="Dictar lo que falta" onClick={dictar}>
                    <Icono de={Mic} />
                  </button>
                )}
                <BotonEscanear icono={<Icono de={ScanBarcode} />} onEncontrado={setFicha} />
              </div>

              {lista.length > 0 && <BajaElTotal plan={plan} />}

              {lista.length === 0 && deSiempre.ultima && (
                <button
                  type="button"
                  className="boton suave mt-3"
                  onClick={() => sumarDeSiempre(deSiempre.ultima!, `Sumamos ${deSiempre.ultima!.length} productos.`)}
                >
                  Repetir la última compra · {deSiempre.ultima.length} productos
                </button>
              )}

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
                      <button key={i.id_producto} type="button" className="suelto relative" onClick={() => sumarDeSiempre([i], `Sumamos ${i.nombre}.`)}>
                        <span className="marco" aria-hidden="true">
                          <FotoProducto idProducto={i.id_producto} categoria={i.categoria} tam={72} />
                          <span className="mas">
                            <Icono de={Plus} tam={18} />
                          </span>
                        </span>
                        <span className="sr-only">Sumar </span>
                        <span className="nombre">{i.nombre}</span>
                        {i.detalle && <span className="hace">{i.detalle}</span>}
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
                <button type="button" className="boton" onClick={() => (tachados > 0 ? irAlSuper() : startTransition(() => setTerminando(true)))}>
                  <Icono de={ShoppingCart} />
                  {tachados > 0 ? `Seguir en el súper · ${tachados} de ${lista.length}` : "Terminar la compra"}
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
      {terminando && lista.length > 0 && (
        <ComoTerminar
          plan={plan}
          onCerrar={() => setTerminando(false)}
          onVoy={() =>
            startTransition(() => {
              setTerminando(false);
              poner("super", "1", false);
            })
          }
        />
      )}
    </>
  );
}

/** Lo que no se consigue en la zona, dicho una sola vez. */
function Notas({ plan }: { plan: Plan }) {
  const { lista } = useLista();
  const afuera = plan.vista?.noEnZona ?? [];
  // Lo que solo tiene un super que dejo de publicar se dice aparte, con su fecha.
  const soloViejos = plan.r?.solo_viejos ?? [];
  const sinPrecio = plan.alDia ? (plan.r?.no_encontrados.filter((id) => !soloViejos.some((s) => s.id_producto === id)).length ?? 0) : 0;
  const nombres = lista.filter((i) => afuera.includes(i.id_producto)).map((i) => i.nombre);
  return (
    <>
      {nombres.length > 0 && <p className="py-2 text-sm text-aviso">No se consigue en tu zona: {nombres.join(", ")}. No entra en la comparación.</p>}
      {soloViejos.map((s) => (
        <p key={s.id_producto} className="py-2 text-sm text-aviso">
          {lista.find((i) => i.id_producto === s.id_producto)?.nombre ?? s.nombre ?? s.descripcion}: solo {s.precios_viejos?.[0].cadena} tiene precio,{" "}
          {formatearPesos(s.precios_viejos?.[0].precio_mediano ?? 0)} {delDia(s.precios_viejos?.[0].fecha_precio ?? "")}. No entra en la comparación.
        </p>
      ))}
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
