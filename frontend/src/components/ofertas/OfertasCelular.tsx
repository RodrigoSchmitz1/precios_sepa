import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ChevronDown, Map as IconoMapa, MapPin, Search, X } from "lucide-react";
import Icono from "../Icono";
import AtribucionFotos from "../AtribucionFotos";
import Hoja from "../Hoja";
import PreguntaZona from "../PreguntaZona";
import PromosBancariasHoy from "../PromosBancariasHoy";
import AvisoPreciosViejos from "../preciosViejos/AvisoPreciosViejos";
import { useSuperAusente } from "../preciosViejos/useSuperAusente";
import BancoDeHoy from "./BancoDeHoy";
import Estantes from "./Estantes";
import FichaDeOferta from "./FichaDeOferta";
import { useOfertas } from "./useOfertas";
import { obtenerOfertasDeSucursales, type PedidoDeOfertas } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useAusentesDeLaZona } from "../../contexto/useCadenasAusentes";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { useHoja } from "../../contexto/useHoja";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { useVidriera } from "../../contexto/useVidriera";
import { useZona } from "../../contexto/zona";
import type { Oferta, SucursalConOfertas } from "../../types";
import { aclaracionesDeCompra } from "../../utils/aclaracionesDePromo";
import { textoDeAusente } from "../../utils/cadenasDeOtroDia";
import { compraHabitual } from "../../utils/compraHabitual";
import { formatearNumero, formatearPesos } from "../../utils/formato";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { nombreCadena } from "../../utils/nombres";
import { aclaracionesDeOfertaVieja, lineaDeOfertaVieja } from "../../utils/preciosViejos";
import { direccionSucursal, nombreCorto, nombreDeOferta, recordarSucursal, sucursalElegida, textoDistancia } from "../../utils/ofertas";
import { textoPocoInforman } from "../../utils/promosDeLista";
import { rubroDesdeSlug, slugRubro } from "../../utils/rubros";
import { senal } from "../../utils/senales";
import { rotuloZona } from "../../utils/zona";
import almacen from "../../assets/gondolas/almacen.webp";
import bebes from "../../assets/gondolas/bebes.webp";
import bebidas from "../../assets/gondolas/bebidas.webp";
import carnes from "../../assets/gondolas/carnes.webp";
import comprado from "../../assets/gondolas/comprado.webp";
import desayuno from "../../assets/gondolas/desayuno.webp";
import hogar from "../../assets/gondolas/hogar.webp";
import lacteos from "../../assets/gondolas/lacteos.webp";
import limpieza from "../../assets/gondolas/limpieza.webp";
import mascotas from "../../assets/gondolas/mascotas.webp";
import panaderia from "../../assets/gondolas/panaderia.webp";
import perfumeria from "../../assets/gondolas/perfumeria.webp";
import verduleria from "../../assets/gondolas/verduleria.webp";
import "./ofertas.css";

/*
  Ofertas en una sola pantalla, en el celular (openspec ofertas-en-una-pantalla;
  maqueta docs/maquetas/ofertas-estilo): se elige el super, se ve lo de su
  sucursal mas cercana por gondola, y lo demas pasa sin salir de aca.
*/
const MapaDeSucursales = lazy(() => import("./MapaDeSucursales"));

/** El dibujo de cada gondola, por la clave que manda la API. "Otros" no tiene. */
const DIBUJOS: Record<string, string> = {
  tuyo: comprado, almacen, lacteos, carnes, "verduleria-y-frutas": verduleria, bebidas, panaderia,
  "infusiones-y-azucares": desayuno, limpieza, higiene: perfumeria, bebes, mascotas, "no-alimentario": hogar,
};

// Siempre el mismo objeto: las posiciones de las gondolas dependen de el.
const NINGUNA_ABIERTA: Record<string, Oferta[] | "cargando"> = {};

type Seccion = { clave: string; nombre: string; titulo: string; cantidad: number; ofertas: Oferta[]; sinCuenta?: boolean };
type EstadoDePantalla = { super?: string; mapa?: boolean; busqueda?: string; hoja?: string };

const ofertasDe = (n: number) => `${formatearNumero(n)} ${n === 1 ? "oferta" : "ofertas"}`;

/* El producto salta al changuito de la barra, sin frenar otro toque. */
function saltarALaCompra(foto: Element) {
  const destino = document.querySelector("[data-changuito]");
  if (!destino || typeof (foto as HTMLElement).animate !== "function") return;
  const a = foto.getBoundingClientRect();
  const c = destino.getBoundingClientRect();
  if (!a.width || !c.width) return;
  const copia = foto.cloneNode() as HTMLImageElement;
  copia.style.cssText = `position:fixed;left:0;top:0;z-index:1500;pointer-events:none;width:${a.width}px;height:${a.height}px;object-fit:contain`;
  document.body.append(copia);
  const x1 = c.left + c.width / 2 - a.width / 2;
  const y1 = c.top + c.height / 2 - a.height / 2;
  copia.animate(
    [
      { transform: `translate(${a.left}px,${a.top}px)`, easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: `translate(${(a.left * 2 + x1) / 3}px,${a.top - 46}px) scale(.8) rotate(-7deg)`, offset: 0.38, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: `translate(${x1}px,${y1}px) scale(.16) rotate(16deg)`, opacity: 0.7 },
    ],
    { duration: 460 },
  ).finished.catch(() => {}).then(() => copia.remove());
}

/* Las gondolas de abajo entran de a una por cuadro: lo primero no espera al resto. */
function useDeAUna(clave: string, total: number) {
  const [estado, setEstado] = useState({ clave, montadas: 1 });
  const montadas = estado.clave === clave ? estado.montadas : 1;
  useEffect(() => {
    if (montadas >= total) return;
    const cuadro = requestAnimationFrame(() => setEstado({ clave, montadas: montadas + 1 }));
    return () => cancelAnimationFrame(cuadro);
  }, [clave, montadas, total]);
  const completar = useCallback(() => setEstado({ clave, montadas: Number.MAX_SAFE_INTEGER }), [clave]);
  return { montadas, completar };
}

type Props = {
  /** El slug del super de la direccion (/promos/super/:cadena). */
  superInicial?: string;
  /** El slug de la categoria de la direccion (/promos/:rubro). */
  gondolaInicial?: string;
};

export default function OfertasCelular({ superInicial, gondolaInicial }: Props) {
  const { zona, lista: zonaLista, previa } = useZona();
  const lugar = zonaLista ? zona : previa;
  const navegar = useNavigate();
  const location = useLocation();
  const estadoRuta = (location.state ?? {}) as EstadoDePantalla;
  const quieto = useMovimientoReducido();
  const tiendaOnline = useCadenasTiendaOnline();
  const { enLista, agregar, quitar, lista } = useLista();
  const { hoja, abrir, cerrar } = useHoja();

  // El super que se mira va en el historial: al volver de un producto se sigue en el mismo.
  const superSlug = estadoRuta.super ?? superInicial ?? "";
  const [texto, setTexto] = useState(() => estadoRuta.busqueda ?? "");
  const busqueda = texto.trim();
  const [productos] = useState(() => compraHabitual(leerGastos(), hoyEnArgentina()).map((p) => p.id_producto));
  const [, setEleccion] = useState(0);
  const zonaClave = lugar ? `${lugar.latitud},${lugar.longitud}` : "";
  const elegida = superSlug ? sucursalElegida(zonaClave, superSlug) : null;

  const pedido: PedidoDeOfertas | null = lugar
    ? {
        latitud: lugar.latitud,
        longitud: lugar.longitud,
        ...(superSlug ? { cadena: superSlug } : {}),
        ...(elegida ? { elegidas: [elegida] } : {}),
        ...(productos.length ? { productos } : {}),
      }
    : null;
  const clave = pedido ? JSON.stringify({ ...pedido, ...(gondolaInicial ? { gondola: gondolaInicial } : {}) }) : "";
  const base = useOfertas(clave);
  const hallazgo = useOfertas(pedido && busqueda ? JSON.stringify({ ...pedido, busqueda }) : "", 250);
  const datos = base.datos;

  // Sin zona, las promos fuertes de todo el pais, sin nombrar una sucursal.
  const sinZona = lugar === null;
  const pais = useVidriera(sinZona);
  const delPais = useMemo<Oferta[]>(
    () => (pais.vidriera?.fuertes ?? []).map((p) => ({ ...p, sucursal: "", vigente_hasta: p.vigente_hasta ?? null })),
    [pais.vidriera],
  );

  // Los supers quedan a la vista mientras se pide otro.
  const [ultimos, setUltimos] = useState(datos);
  if (datos && datos !== ultimos) setUltimos(datos);
  const supers = useMemo(() => ultimos?.supers ?? [], [ultimos]);
  const ausentes = useAusentesDeLaZona().filter((a) => !supers.some((s) => slugRubro(s.cadena) === slugRubro(nombreCadena(a.cadena))));
  const ausente = ausentes.find((a) => slugRubro(nombreCadena(a.cadena)) === superSlug);
  // Un super que falta y del que quedaron precios: la pantalla muestra lo suyo, con su fecha.
  const conPrecios = !!ausente?.con_precios;
  const pedidoSuyo = conPrecios && lugar ? { latitud: lugar.latitud, longitud: lugar.longitud, cadena: superSlug, ...(elegida ? { elegidas: [elegida] } : {}) } : null;
  const suyo = useSuperAusente(pedidoSuyo ? JSON.stringify(pedidoSuyo) : "");
  const suHallazgo = useSuperAusente(pedidoSuyo && busqueda ? JSON.stringify({ ...pedidoSuyo, busqueda }) : "", 250);
  const sucursales = useMemo(() => (conPrecios ? (suyo.datos?.sucursales ?? []) : (ultimos?.sucursales ?? [])), [conPrecios, suyo.datos, ultimos]);

  const porCodigo = useMemo(() => new Map(sucursales.map((s) => [s.sucursal, s])), [sucursales]);
  const unico = supers.length === 1 ? supers[0].cadena : null;
  const cadenaActual = conPrecios ? nombreCadena(ausente!.cadena) : (datos?.cadena ?? (datos && unico ? unico : null));
  const elegidas = (conPrecios ? suyo.datos?.elegidas : datos?.elegidas) ?? [];
  const mostrada = cadenaActual ? porCodigo.get(elegidas[0] ?? "") : undefined;
  const conTodos = supers.filter((s) => !s.mayorista).length > 0 && supers.length > 1;
  const noEsta = !conPrecios && !!superSlug && !!datos && datos.cadena === null;
  const enFlojas = datos?.poco_informan.find((c) => slugRubro(nombreCadena(c)) === superSlug);

  /* ---- las gondolas ---- */
  const [abiertas, setAbiertas] = useState<{ clave: string; ofertas: Record<string, Oferta[] | "cargando"> }>({ clave: "", ofertas: {} });
  const enteras = abiertas.clave === clave ? abiertas.ofertas : NINGUNA_ABIERTA;
  const secciones = useMemo<Seccion[]>(() => {
    if (conPrecios) {
      const ofertas = suyo.datos?.ofertas ?? [];
      const comunes = suyo.datos?.a_precio_de_lista ?? [];
      return [
        { clave: "vigentes", nombre: "Ofertas", titulo: "Siguen vigentes", cantidad: ofertas.length, ofertas },
        { clave: "lista", nombre: "Precio de lista", titulo: "A precio de lista", cantidad: comunes.length, ofertas: comunes, sinCuenta: true },
      ].filter((s) => s.cantidad > 0);
    }
    if (!datos?.gondolas) return [];
    const habituales = datos.habituales ?? [];
    return [
      ...(habituales.length ? [{ clave: "tuyo", nombre: "Lo tuyo", titulo: "Lo que comprás", cantidad: habituales.length, ofertas: habituales }] : []),
      ...datos.gondolas.map((g) => ({ clave: g.gondola, nombre: g.nombre, titulo: g.nombre, cantidad: g.cantidad, ofertas: g.ofertas })),
    ];
  }, [datos, conPrecios, suyo.datos]);
  const { montadas, completar } = useDeAUna(clave, secciones.length);

  async function verTodas(gondola: string) {
    if (!pedido) return;
    const de = clave;
    const anotar = (valor: Oferta[] | "cargando" | undefined) =>
      setAbiertas((antes) => {
        const ofertas = { ...(antes.clave === de ? antes.ofertas : {}) };
        if (valor) ofertas[gondola] = valor;
        else delete ofertas[gondola];
        return { clave: de, ofertas };
      });
    anotar("cargando");
    try {
      const r = await obtenerOfertasDeSucursales({ ...pedido, gondola });
      const todas = r.gondolas?.find((g) => g.gondola === gondola)?.ofertas;
      const desde = document.querySelector(`#g-${gondola}`)?.querySelectorAll("[data-oferta]").length ?? 0;
      flushSync(() => anotar(todas));
      // El boton desaparece: el foco sigue en la primera que aparecio.
      document.querySelector(`#g-${gondola}`)?.querySelectorAll<HTMLElement>("[data-oferta]")[desde]?.focus({ preventScroll: true });
    } catch {
      anotar(undefined);
    }
  }

  /* ---- la barra fija ---- */
  const cabeza = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const nombres = useRef<HTMLElement>(null);
  const topes = useRef<[string, number][] | null>(null);
  const [fija, setFija] = useState(false);
  const [marcada, setMarcada] = useState("");
  const yendo = useRef(0);
  useLayoutEffect(() => {
    topes.current = null;
  }, [montadas, secciones, enteras]);
  useEffect(() => {
    let cuadro = 0;
    const mirar = () => {
      cuadro = 0;
      const alto = cabeza.current?.offsetHeight ?? 0;
      const ve = !busqueda && secciones.length > 0 && alto > 0 && window.scrollY > alto - 30;
      setFija(ve);
      if (!ve || performance.now() < yendo.current) return;
      // Las posiciones se miden una vez, no en cada cuadro.
      topes.current ??= [...(contenido.current?.querySelectorAll<HTMLElement>("[data-gondola]") ?? [])].map((s) => [
        s.dataset.gondola!,
        s.getBoundingClientRect().top + window.scrollY,
      ]);
      const y = window.scrollY + 90;
      let actual = topes.current[0]?.[0] ?? "";
      for (const [g, tope] of topes.current) if (tope <= y) actual = g;
      setMarcada(actual);
    };
    const alBajar = () => {
      cuadro ||= requestAnimationFrame(mirar);
    };
    const alCambiar = () => {
      topes.current = null;
      alBajar();
    };
    window.addEventListener("scroll", alBajar, { passive: true });
    window.addEventListener("resize", alCambiar);
    alBajar();
    return () => {
      window.removeEventListener("scroll", alBajar);
      window.removeEventListener("resize", alCambiar);
      cancelAnimationFrame(cuadro);
    };
  }, [busqueda, secciones]);
  useEffect(() => {
    const nav = nombres.current;
    const boton = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (nav && boton) nav.scrollTo?.({ left: boton.offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + boton.offsetWidth / 2, behavior: quieto ? "auto" : "smooth" });
  }, [marcada, fija, quieto]);

  // Una señal anonima por categoria elegida (openspec senales-anonimas): bajar no manda ninguna.
  const enviadas = useRef(new Set<string>());
  const avisarVista = useCallback(
    (rubro: string) => {
      if (rubro === "tuyo" || enviadas.current.has(rubro)) return;
      enviadas.current.add(rubro);
      senal({ tipo: "vista_rubro", rubro }, zona);
    },
    [zona],
  );
  useEffect(() => {
    if (zonaLista && gondolaInicial) avisarVista(gondolaInicial);
  }, [zonaLista, gondolaInicial, avisarVista]);

  const bajarA = useCallback((gondola: string) => {
    flushSync(completar);
    const seccion = document.getElementById(`g-${gondola}`);
    if (!seccion) return;
    yendo.current = performance.now() + 120;
    seccion.scrollIntoView?.({ block: "start" });
    seccion.querySelector("h2")?.focus({ preventScroll: true });
    setMarcada(gondola);
  }, [completar]);

  function irA(gondola: string) {
    if (busqueda) flushSync(() => setTexto(""));
    bajarA(gondola);
    avisarVista(gondola);
  }

  // /promos/limpieza abre en Limpieza, una sola vez.
  const yaBajo = useRef(false);
  const pedidaEnLaDireccion = datos?.gondola ?? null;
  useEffect(() => {
    if (yaBajo.current || !pedidaEnLaDireccion) return;
    const despues = window.setTimeout(() => {
      yaBajo.current = true;
      bajarA(pedidaEnLaDireccion);
    }, 0);
    return () => window.clearTimeout(despues);
  }, [pedidaEnLaDireccion, bajarA]);

  /* ---- elegir super, sucursal y mapa ---- */
  const aqui = { pathname: location.pathname, search: location.search };
  function elegirSuper(slug: string) {
    navegar(aqui, { replace: true, state: { super: slug } });
  }
  function elegirSucursal(s: SucursalConOfertas) {
    const slug = slugRubro(s.cadena);
    recordarSucursal(zonaClave, slug, s.sucursal);
    setEleccion((n) => n + 1);
    // Se cierra el mapa volviendo atras, y en esa entrada queda el super elegido.
    pendiente.current = slug;
    cerrar();
    window.scrollTo(0, 0);
  }
  /** La misma eleccion, desde la pantalla y sin pasar por el mapa. */
  function verSucursal(s: SucursalConOfertas) {
    recordarSucursal(zonaClave, slugRubro(s.cadena), s.sucursal);
    setEleccion((n) => n + 1);
    window.scrollTo(0, 0);
  }
  const pendiente = useRef<string | null>(null);
  useEffect(() => {
    if (hoja !== null || pendiente.current === null) return;
    const slug = pendiente.current;
    pendiente.current = null;
    navegar(aqui, { replace: true, state: { super: slug } });
  });

  // ?mapa=1 de antes: se abre apenas hay sucursales, y "atras" lo cierra.
  const quiereMapa = !!estadoRuta.mapa && !!datos;
  const mapaAbierto = useRef(false);
  useEffect(() => {
    if (!quiereMapa || mapaAbierto.current) return;
    mapaAbierto.current = true;
    navegar(aqui, { replace: true, state: { super: superSlug } });
    navegar(aqui, { state: { super: superSlug, hoja: "mapa" } });
  });

  /* ---- sumar y la ficha ---- */
  const puestas = useMemo(() => new Set(lista.map((i) => i.id_producto)), [lista]);
  const listaRef = useRef({ enLista, agregar, quitar });
  useEffect(() => {
    listaRef.current = { enLista, agregar, quitar };
  });
  const sumar = useCallback(
    (o: Oferta, desde: Element | null = null) => {
      const id = o.id_producto;
      if (!id) return;
      if (listaRef.current.enLista(id)) return listaRef.current.quitar(id);
      listaRef.current.agregar({ id_producto: id, nombre: nombreDeOferta(o), cantidad: 1, categoria: o.categoria });
      navigator.vibrate?.(10);
      if (desde && !quieto) saltarALaCompra(desde);
    },
    [quieto],
  );
  const [tocada, setTocada] = useState<Oferta | null>(null);
  const abrirRef = useRef(abrir);
  useEffect(() => {
    abrirRef.current = abrir;
  });
  const verFicha = useCallback((o: Oferta) => {
    setTocada(o);
    abrirRef.current("oferta");
  }, []);

  const enTodos = !cadenaActual;
  const linea = useCallback(
    (o: Oferta) => {
      if (o.fecha_precio) return lineaDeOfertaVieja(o);
      if (!o.sucursal) return nombreCorto(o.cadena);
      const s = porCodigo.get(o.sucursal);
      if (enTodos) return s ? `${nombreCorto(o.cadena)}, a ${textoDistancia(s.distancia_km)}` : nombreCorto(o.cadena);
      return `Antes ${formatearPesos(o.precio_lista)}`;
    },
    [enTodos, porCodigo],
  );
  const aclaraciones = useCallback(
    (o: Oferta) =>
      o.fecha_precio
        ? aclaracionesDeOfertaVieja(o, tiendaOnline)
        : aclaracionesDeCompra({ ...o, mayorista: o.unidades_bulto !== undefined }, tiendaOnline).join(" · "),
    [tiendaOnline],
  );
  const estantes = (ofertas: Oferta[]) => (
    <Estantes ofertas={ofertas} puestas={puestas} linea={linea} aclaraciones={aclaraciones} alAbrir={verFicha} alSumar={sumar} />
  );

  // Entrando derecho por un link no hay a donde volver: se va a Inicio.
  const [directo] = useState(() => location.key === "default");
  const volver = () => (directo ? navegar("/", { replace: true }) : navegar(-1));

  /* La raya bajo el super elegido. */
  const tira = useRef<HTMLDivElement>(null);
  const [raya, setRaya] = useState({ x: 0, ancho: 0 });
  useLayoutEffect(() => {
    const boton = tira.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (boton) setRaya({ x: boton.offsetLeft, ancho: boton.offsetWidth });
  }, [superSlug, supers, cadenaActual, ausentes.length]);

  const total = (conPrecios ? suyo.datos?.total : datos?.total) ?? 0;
  const sinNinguno = !conPrecios && !!datos && datos.supers.length === 0;
  const hayPantalla = conPrecios ? !!suyo.datos : !!datos && !sinNinguno;
  // La sucursal de un super que falta que no informo ofertas: se dice, y se
  // ofrece la mas cercana que si (vienen ordenadas por distancia).
  const sinOfertasPropias = conPrecios && !!suyo.datos && total === 0;
  const conOfertas = sinOfertasPropias ? sucursales.find((s) => s.cantidad > 0) : undefined;

  return (
    <div className="ofertas bg-papel pb-6">
      <header ref={cabeza} className="bg-campo pt-2 pb-3.5 text-white">
        <div className="flex min-h-12 items-center gap-1 pr-5 pl-2.5">
          <button type="button" onClick={volver} aria-label="Volver" className="grid size-11 place-items-center">
            <Icono de={ArrowLeft} />
          </button>
          <h1 className="flex-1 text-[21px] font-extrabold tracking-[-0.03em]">Ofertas</h1>
          {sucursales.length > 0 && (
            <button type="button" onClick={() => abrir("mapa")} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/15 pr-3.5 pl-3 text-[15px] font-bold">
              <Icono de={IconoMapa} />
              Mapa
            </button>
          )}
        </div>

        {supers.length + ausentes.length > 0 && (
          <div ref={tira} role="group" aria-label="Supermercados" className="relative flex gap-[22px] overflow-x-auto px-5 [scrollbar-width:none] max-[385px]:gap-4">
            {[...(conTodos ? [{ cadena: "" }] : []), ...supers, ...ausentes.map((a) => ({ cadena: nombreCadena(a.cadena) }))].map((s) => {
              const slug = s.cadena ? slugRubro(s.cadena) : "";
              const puesto = ausente ? slug === superSlug : s.cadena ? s.cadena === cadenaActual : !cadenaActual;
              return (
                <button
                  key={s.cadena || "todos"}
                  type="button"
                  aria-pressed={puesto}
                  onClick={() => elegirSuper(slug)}
                  className={`min-h-[46px] min-w-11 shrink-0 text-[17px] font-extrabold ${puesto ? "" : "opacity-85"}`}
                >
                  {s.cadena ? nombreCorto(s.cadena) : "Todos"}
                  {"mayorista" in s && s.mayorista && <span className="ml-1 text-xs font-bold">mayorista</span>}
                </button>
              );
            })}
            <span
              aria-hidden="true"
              className="absolute bottom-[5px] left-0 h-1 bg-current transition-[translate,width] duration-300 ease-[var(--mueve)] motion-reduce:transition-none"
              style={{ translate: `${raya.x}px 0`, width: raya.ancho }}
            />
          </div>
        )}

        {hayPantalla && lugar && (
          <button type="button" onClick={() => abrir("mapa")} className="mx-5 mt-1 mb-2.5 flex min-h-12 w-[calc(100%-2.5rem)] items-center gap-2 text-left text-[15px] font-bold leading-tight">
            <Icono de={MapPin} />
            <span className="flex-1">
              {mostrada ? direccionSucursal(mostrada) : rotuloZona(lugar)}
              <small className="block text-[13px] font-semibold">
                {mostrada ? `A ${textoDistancia(mostrada.distancia_km)}. Cambiar de sucursal` : `${elegidas.length} súper cerca`}
              </small>
            </span>
            {!sinOfertasPropias && (
              <>
                <b className="cifra text-4xl text-lima">{formatearNumero(total)}</b>
                <span className="text-[13px]">{total === 1 ? "oferta" : "ofertas"}</span>
              </>
            )}
          </button>
        )}

        {!conPrecios && secciones.length > 0 && !busqueda && (
          <nav aria-label="Góndolas" className="flex gap-1 overflow-x-auto px-3.5 [scrollbar-width:none]">
            {secciones.map((s) => (
              <button key={s.clave} type="button" onClick={() => irA(s.clave)} className="grid w-[82px] shrink-0 justify-items-center gap-0.5 rounded-[14px] pt-1 pb-1.5 text-[13px] font-bold transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-95">
                {DIBUJOS[s.clave] ? <img src={DIBUJOS[s.clave]} alt="" width={74} height={74} decoding="async" className="size-[74px]" /> : <span aria-hidden="true" className="size-[74px]" />}
                {s.nombre}
              </button>
            ))}
          </nav>
        )}
      </header>

      {fija && (
        <div className="fixed inset-x-0 top-0 z-[1200] flex h-[52px] items-center border-b border-linea bg-papel text-tinta">
          <button
            type="button"
            aria-label={`${cadenaActual ? nombreCorto(cadenaActual) : "Todos"}. Cambiar de súper`}
            onClick={() => window.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" })}
            className="flex h-[52px] shrink-0 items-center gap-1 border-r border-linea pr-2 pl-4 font-extrabold"
          >
            {cadenaActual ? nombreCorto(cadenaActual) : "Todos"}
            <Icono de={ChevronDown} tam={18} />
          </button>
          <nav ref={nombres} aria-label="Ir a una góndola" className="flex h-[52px] flex-1 overflow-x-auto px-2.5 [scrollbar-width:none]">
            {secciones.map((s) => (
              <button
                key={s.clave}
                type="button"
                aria-current={marcada === s.clave ? "true" : undefined}
                onClick={() => irA(s.clave)}
                className={`h-[52px] shrink-0 px-2.5 text-[15px] font-bold ${marcada === s.clave ? "text-[var(--marca-texto)] shadow-[inset_0_-4px_currentColor]" : "text-tinta-media"}`}
              >
                {s.nombre}
              </button>
            ))}
          </nav>
        </div>
      )}

      <PreguntaZona texto="Con tu zona ves las ofertas de la sucursal que te queda cerca." className="mx-5 mt-4" />

      {lugar && (
        <label className="mx-5 mt-4 flex h-[52px] items-center gap-2.5 rounded-[14px] bg-papel-hundido pr-1 pl-3.5 text-tinta focus-within:outline-3 focus-within:outline-marca">
          <Icono de={Search} />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={80}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscá en las ofertas"
            aria-label="Buscar en las ofertas"
            className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold placeholder:text-tinta-media focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {texto && (
            <button type="button" onClick={() => setTexto("")} aria-label="Borrar" className="grid size-11 place-items-center">
              <Icono de={X} />
            </button>
          )}
        </label>
      )}

      {conPrecios && <AvisoPreciosViejos cadena={ausente!.cadena} fecha={ausente!.ultimo_precio} className="mx-5 mt-4" />}
      {sinOfertasPropias && !busqueda && (
        <div className="mx-5 mt-4">
          <p role="status" className="text-lg font-bold">
            Este {nombreCorto(cadenaActual!)} no informó ofertas
          </p>
          {conOfertas && (
            <button type="button" onClick={() => verSucursal(conOfertas)} className="mt-2.5 min-h-[54px] w-full rounded-2xl fondo-marca px-4 py-2 font-extrabold text-balance text-white">
              Ver {formatearNumero(conOfertas.cantidad)} en {direccionSucursal(conOfertas)}, a {textoDistancia(conOfertas.distancia_km)}
            </button>
          )}
        </div>
      )}
      {conPrecios && !suyo.datos && !suyo.error && (
        <p role="status" className="px-5 pt-8 text-sm text-tinta-media">
          Cargando ofertas…
        </p>
      )}
      {conPrecios && suyo.error && (
        <div className="px-5 pt-8">
          <p role="alert" className="text-sm text-alerta">No pudimos traer sus precios: {suyo.error}</p>
          <button type="button" onClick={suyo.reintentar} className="mt-3 min-h-12 w-full rounded-2xl fondo-marca font-extrabold text-white">
            Reintentar
          </button>
        </div>
      )}

      {cadenaActual && <BancoDeHoy cadena={cadenaActual} alTocar={() => abrir("banco")} />}

      {noEsta && (
        <p role="status" className="mx-5 mt-4 text-sm font-semibold text-tinta-media">
          {ausente
            ? `${textoDeAusente(ausente)} Mientras, te mostramos las ofertas de los demás.`
            : enFlojas
            ? `${nombreCadena(enFlojas)} casi no informa ofertas. Te mostramos las demás.`
            : `No encontramos ofertas de ${rubroDesdeSlug(superSlug)} cerca. Te mostramos las demás.`}
        </p>
      )}

      {lugar && !datos && !base.error && (
        <p role="status" className="px-5 pt-8 text-sm text-tinta-media">
          Cargando ofertas…
        </p>
      )}
      {base.error && (
        <div className="px-5 pt-8">
          <p role="alert" className="text-sm text-alerta">No se pudieron cargar las ofertas: {base.error}</p>
          <button type="button" onClick={base.reintentar} className="mt-3 min-h-12 w-full rounded-2xl fondo-marca font-extrabold text-white">
            Reintentar
          </button>
        </div>
      )}
      {sinNinguno && lugar && (
        <p className="px-5 pt-8 text-lg font-bold">Hoy no hay ofertas de súper a menos de 3 km de {rotuloZona(lugar)}.</p>
      )}

      {sinZona && (
        <>
          {pais.error && <p role="alert" className="px-5 pt-6 text-sm text-alerta">No se pudieron cargar las ofertas: {pais.error}</p>}
          {delPais.length > 0 && (
            <section className="pt-6">
              <h2 className="cifra px-5 pb-2.5 text-[34px] uppercase text-[var(--marca-texto)]">En todo el país</h2>
              {estantes(delPais)}
            </section>
          )}
        </>
      )}

      {busqueda && lugar ? (
        <Resultados
          busqueda={busqueda}
          resultados={conPrecios ? suHallazgo.datos?.resultados : hallazgo.datos?.resultados}
          error={conPrecios ? suHallazgo.error : hallazgo.error}
          reintentar={conPrecios ? suHallazgo.reintentar : hallazgo.reintentar}
          donde={cadenaActual ? `en ${nombreCorto(cadenaActual)}` : "cerca"}
          alBuscarEnTodos={cadenaActual && conTodos ? () => elegirSuper("") : null}
          estantes={estantes}
          conPrecios={conPrecios}
        />
      ) : (
        <div ref={contenido}>
          {secciones.slice(0, montadas).map((s) => {
            const entera = enteras[s.clave];
            const ofertas = Array.isArray(entera) ? entera : s.ofertas;
            return (
              <section key={s.clave} id={`g-${s.clave}`} data-gondola={s.clave} className="ofertas-gondola pt-6">
                <div className="flex items-end justify-between gap-3 px-5 pb-2.5">
                  <h2 tabIndex={-1} className="cifra text-[42px] whitespace-normal uppercase text-[var(--marca-texto)] outline-none">
                    {s.titulo}
                  </h2>
                  {!s.sinCuenta && <span className="shrink-0 pb-px text-sm font-semibold text-tinta-media">{ofertasDe(s.cantidad)}</span>}
                </div>
                {estantes(ofertas)}
                {ofertas.length < s.cantidad && (
                  <button
                    type="button"
                    disabled={entera === "cargando"}
                    onClick={() => void verTodas(s.clave)}
                    className="mx-5 mt-3 min-h-12 w-[calc(100%-2.5rem)] rounded-[14px] bg-papel-hundido text-[15px] font-extrabold text-[var(--marca-texto)]"
                  >
                    {entera === "cargando" ? "Cargando…" : `Ver las ${formatearNumero(s.cantidad)}`}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}

      {!conPrecios && datos && !sinNinguno && (
        <div className="px-5 pt-6 text-xs text-tinta-media">
          {datos.poco_informan.length > 0 && <p className="mb-2">{textoPocoInforman(datos.poco_informan.map(nombreCadena), true)}</p>}
          <p>Precios y ofertas informados por los súper a SEPA; el local puede tener otra cosa.</p>
          <AtribucionFotos />
        </div>
      )}

      {hoja === "oferta" && tocada && (
        <FichaDeOferta
          oferta={tocada}
          sucursal={porCodigo.get(tocada.sucursal) ?? null}
          aclaraciones={aclaraciones(tocada)}
          puesta={!!tocada.id_producto && puestas.has(tocada.id_producto)}
          alSumar={(o) => sumar(o)}
          onCerrar={cerrar}
        />
      )}
      {hoja === "mapa" && lugar && sucursales.length > 0 && (
        <Suspense fallback={null}>
          <MapaDeSucursales
            sucursales={sucursales}
            centro={[lugar.latitud, lugar.longitud]}
            cadena={cadenaActual}
            elegida={mostrada?.sucursal ?? null}
            lugar={zona ? rotuloZona(zona) : "vos"}
            alElegir={elegirSucursal}
            onCerrar={cerrar}
          />
        </Suspense>
      )}
      {hoja === "banco" && (
        <Hoja titulo={cadenaActual ? `Con qué pagar en ${nombreCorto(cadenaActual)}` : "Con qué pagar"} onCerrar={cerrar}>
          <PromosBancariasHoy cadena={cadenaActual || undefined} />
        </Hoja>
      )}
    </div>
  );
}

function Resultados({
  busqueda,
  resultados,
  error,
  reintentar,
  donde,
  alBuscarEnTodos,
  estantes,
  conPrecios,
}: {
  conPrecios: boolean;
  busqueda: string;
  resultados: Oferta[] | undefined;
  error: string | null;
  reintentar: () => void;
  donde: string;
  alBuscarEnTodos: (() => void) | null;
  estantes: (o: Oferta[]) => React.ReactNode;
}) {
  if (error) {
    return (
      <div className="px-5 pt-8">
        <p role="alert" className="text-sm text-alerta">No pudimos buscar: {error}</p>
        <button type="button" onClick={reintentar} className="mt-3 min-h-12 w-full rounded-2xl fondo-marca font-extrabold text-white">
          Reintentar
        </button>
      </div>
    );
  }
  if (!resultados) return <p role="status" className="px-5 pt-8 text-sm text-tinta-media">Buscando…</p>;
  if (resultados.length === 0) {
    return (
      <div className="px-5 pt-8">
        <h2 className="mb-4 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-balance">
          {conPrecios ? "No encontramos" : "Hoy no hay ofertas de"} “{busqueda}” {donde}
        </h2>
        {alBuscarEnTodos && (
          <button type="button" onClick={alBuscarEnTodos} className="mt-2.5 min-h-[54px] w-full rounded-2xl fondo-marca font-extrabold text-white">
            Buscar en todos los súper
          </button>
        )}
        <Link to={`/lista?buscar=${encodeURIComponent(busqueda)}`} className="mt-2.5 flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-papel-hundido font-extrabold text-[var(--marca-texto)]">
          Buscar en Mi compra
        </Link>
      </div>
    );
  }
  return (
    <section className="pt-6">
      <div className="flex items-end justify-between gap-3 px-5 pb-2.5">
        <h2 className="text-[22px] font-extrabold break-all text-[var(--marca-texto)]">“{busqueda}”</h2>
        {!conPrecios && <span className="shrink-0 text-sm font-semibold text-tinta-media">{ofertasDe(resultados.length)}</span>}
      </div>
      {estantes(resultados)}
    </section>
  );
}
