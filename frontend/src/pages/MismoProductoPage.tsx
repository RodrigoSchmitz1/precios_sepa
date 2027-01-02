import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigationType, useSearchParams } from "react-router";
import { Ticket } from "lucide-react";
import { obtenerProducto } from "../api/client";
import AvisoCadenasDeOtroDia from "../components/AvisoCadenasDeOtroDia";
import BloqueMayoristas from "../components/BloqueMayoristas";
import Icono from "../components/Icono";
import NutricionDelProducto from "../components/NutricionDelProducto";
import { Arriba, Pieza } from "../components/producto/Cara";
import Precio from "../components/producto/Precio";
import Sumar from "../components/producto/Sumar";
import { Lista, OtrasOfertas, Plegado, Resto } from "../components/producto/Supers";
import PreciosViejos from "../components/preciosViejos/PreciosViejos";
import { preciosViejosDeLaZona } from "../utils/preciosViejos";
import { abrirSelectorDeZona } from "../utils/eventoZona";
import { volarAlChanguito } from "../components/producto/volar";
import { useCadenasTiendaOnline } from "../contexto/useCadenasTiendaOnline";
import { usePromosCerca } from "../contexto/usePromosCerca";
import { useZona } from "../contexto/zona";
import type { ProductoDetalle } from "../types";
import { detalleDeProducto, fraseParaCompartir, ultimaCompra } from "../utils/detalleDeProducto";
import { fechaCorta, fechaEnPalabras, formatearPesos, tamanoQueFalta } from "../utils/formato";
import { hoyEnArgentina, leerGastos } from "../utils/gastos";
import { listarConY, nombreLegible, normalizar } from "../utils/texto";
import { cadenasDelDetalle, rotuloZona } from "../utils/zona";
import "../components/producto/producto.css";

/*
  El detalle de un producto (openspec detalle-de-producto): el mismo codigo de
  barras en cada cadena. Arriba el producto, el precio mas bajo y donde esta; lo
  demas, mas abajo o plegado. La cuenta vive en utils/detalleDeProducto.

  El producto elegido va en la URL (?p=codigo) para que se pueda compartir.
*/

const SIN_MARCA = /^(sin marca|s\/m|s\/d|gen[eé]ric[oa]|vari[oa]s|otr[oa]s)$/i;

/** El nombre, y debajo la marca y el tamaño. */
function comoSeLlama(p: ProductoDetalle) {
  const crudo = p.nombre ?? p.descripcion;
  const conMarca = nombreLegible(crudo, p.marca);
  // nombreLegible agrega "· Marca" si el nombre no la dice: aca va en su propia linea.
  const nombre = crudo.includes("·") ? conMarca : conMarca.split(" · ")[0];
  // Si el nombre ya la dice, debajo no se repite.
  const yaEnElNombre = normalizar(nombre).includes(normalizar(p.marca ?? ""));
  const marca = p.marca && !yaEnElNombre && !SIN_MARCA.test(p.marca.trim()) ? nombreLegible(p.marca.toLowerCase(), p.marca) : "";
  const tamano = tamanoQueFalta(p.descripcion, p.cantidad_normalizada, p.unidad_normalizada);
  return {
    nombre,
    detalle: [marca, tamano].filter(Boolean).join(", "),
    enLista: tamano ? `${conMarca} (${tamano})` : conMarca,
  };
}

/* Por que un precio queda fuera de la comparacion, con los numeros. */
function explicarDescartes(p: ProductoDetalle): string | null {
  const fuera = p.precios.filter((x) => !x.precio_creible);
  if (fuera.length === 0) return null;
  const porPrecio = new Map<number, string[]>();
  for (const x of fuera) porPrecio.set(x.precio_mediano, [...(porPrecio.get(x.precio_mediano) ?? []), x.cadena]);
  const ref = p.precio_referencia;
  const partes = [...porPrecio].map(([precio, cadenas]) => {
    const quien = `${listarConY(cadenas)} ${cadenas.length > 1 ? "informan" : "informa"} ${formatearPesos(precio)}`;
    if (!ref) return quien;
    return `${quien}, ${precio < ref ? "menos de la mitad" : "más del doble"} de lo que cobran las demás (${formatearPesos(ref)} en la mediana)`;
  });
  const varios = porPrecio.size > 1;
  return (
    `${partes.join("; ")}. Ninguna otra cadena ${varios ? "confirma esos precios" : "confirma ese precio"}: ` +
    `puede ser una oferta o un error de carga, así que ${varios ? "se muestran" : "se muestra"} pero no ${varios ? "entran" : "entra"} en la diferencia.`
  );
}

function Sobre({ p }: { p: ProductoDetalle }) {
  const descartes = explicarDescartes(p);
  return (
    <Plegado titulo="Sobre este precio">
      <div className="nota">
        <p>Código de barras {p.id_producto}.</p>
        {p.nombre && p.nombre !== p.descripcion && <p>En SEPA figura como: {p.descripcion}.</p>}
        <p>El precio de cada cadena es la mediana entre sus sucursales de todo el país.</p>
        {p.precio_mas_alto > p.precio_mas_bajo && !p.extremos_respaldados && (
          <p>El precio más bajo o el más alto sale de muy pocas sucursales: la diferencia puede deberse a un precio mal cargado.</p>
        )}
        {descartes && <p>{descartes}</p>}
      </div>
    </Plegado>
  );
}

function VistaProducto({ p, onElegir }: { p: ProductoDetalle; onElegir: (id: string) => void }) {
  const { zona, lista: zonaLista, previa } = useZona();
  const promos = usePromosCerca(zona ? p.id_producto : null, zona);
  const tiendaOnline = useCadenasTiendaOnline();
  const foto = useRef<HTMLImageElement>(null);
  const gastos = useMemo(() => leerGastos(), []);

  // El precio grande espera a saber la zona y sus ofertas: asi no cambia delante de la persona.
  const esperando = (!zonaLista && previa !== null) || (!!zona && promos === null);
  const d = detalleDeProducto(p, { cadenasZona: zona ? cadenasDelDetalle(zona) : null, promos, tiendaOnline: new Set(tiendaOnline) });
  const { nombre, detalle, enLista } = comoSeLlama(p);
  const antes = esperando ? null : ultimaCompra(gastos, p.id_producto, hoyEnArgentina(), d.arriba.precio);
  const rotulo = zona ? rotuloZona(zona) : null;

  return (
    <article className="producto">
      <div className="izquierda">
        <div className="cara">
          <Arriba
            compartir={
              esperando
                ? undefined
                : () => ({
                    titulo: `${nombre} · Changuito`,
                    texto: fraseParaCompartir(enLista, d, rotulo),
                    url: window.location.href,
                  })
            }
          />
          <Pieza id={p.id_producto} nombre={nombre} detalle={detalle} categoria={p.categoria} referencia={foto} />
        </div>
        {esperando ? (
          <div className="respuesta cargando" role="status">
            <i />
            <p>Buscando el precio en tu zona…</p>
          </div>
        ) : (
          <Precio d={d} hayZona={!!zona} />
        )}
        <Sumar
          item={{ id_producto: p.id_producto, nombre: enLista, cantidad: 1, categoria: p.categoria ?? undefined }}
          aviso={{ id_producto: p.id_producto, descripcion: p.nombre ?? p.descripcion }}
          onSumar={() => volarAlChanguito(foto.current)}
        />
        {antes && (
          <p className="antes">
            <Icono de={Ticket} />
            <span>
              La última vez salió {formatearPesos(antes.precio)}
              {antes.conDescuentos ? " antes de descuentos" : ""} en {antes.cadena}, el {fechaCorta(antes.fecha)}.
              {antes.menos !== null && (
                <>
                  {" "}
                  Hoy sale <b>{formatearPesos(antes.menos)} menos</b>
                </>
              )}
            </span>
          </p>
        )}
      </div>

      <div className="derecha">
        {!esperando && (
          <>
            <AvisoCadenasDeOtroDia className="mx-5 mt-6" />
            <Lista d={d} zona={rotulo} />
            <PreciosViejos precios={preciosViejosDeLaZona(p.precios_viejos, zona ? cadenasDelDetalle(zona) : null)} className="mx-5" />
            <div className="plegados">
              <OtrasOfertas promos={d.otrasOfertas} />
              <Resto d={d} hayZona={!!zona} />
              <BloqueMayoristas mayoristas={p.mayoristas} precioSuper={d.precioSuper} deZona={d.deZona} cercanos={zona?.mayoristas ?? null} />
              <Sobre p={p} />
            </div>
            {/* La tabla nutricional se pide aparte: si falla, el detalle queda igual. */}
            <NutricionDelProducto idProducto={p.id_producto} cadenas={zona?.cadenas} onElegir={onElegir} />
            <p className="pie">
              Precios de lista del {fechaEnPalabras(p.fecha_datos)}. Son los de cada cadena en todo el país: en tu sucursal
              pueden variar.
            </p>
          </>
        )}
      </div>
    </article>
  );
}

/* Solo lo vende un super que dejo de publicar: no hay nada que comparar ni un precio "mas bajo". */
function VistaSoloViejos({ p }: { p: ProductoDetalle }) {
  const { zona, lista: zonaLista, previa } = useZona();
  const foto = useRef<HTMLImageElement>(null);
  const { nombre, detalle, enLista } = comoSeLlama(p);
  const precios = preciosViejosDeLaZona(p.precios_viejos, zona ? cadenasDelDetalle(zona) : null);
  const esperando = !zonaLista && previa !== null;

  return (
    <article className="producto">
      <div className="izquierda">
        <div className="cara">
          <Arriba />
          <Pieza id={p.id_producto} nombre={nombre} detalle={detalle} categoria={p.categoria} referencia={foto} />
        </div>
        {esperando ? (
          <div className="respuesta cargando" role="status">
            <i />
            <p>Buscando el precio en tu zona…</p>
          </div>
        ) : precios.length > 0 ? (
          <PreciosViejos precios={precios} className="mx-5" />
        ) : (
          <div className="respuesta">
            <p>{zona ? "Cerca tuyo ningún súper informa su precio" : "Elegí tu zona para ver si algún súper cerca lo tiene"}</p>
            <button type="button" className="elegir" onClick={abrirSelectorDeZona}>
              {zona ? "Cambiar de zona" : "Elegir mi zona"}
            </button>
          </div>
        )}
        <Sumar
          item={{ id_producto: p.id_producto, nombre: enLista, cantidad: 1, categoria: p.categoria ?? undefined }}
          aviso={{ id_producto: p.id_producto, descripcion: p.nombre ?? p.descripcion }}
          onSumar={() => volarAlChanguito(foto.current)}
        />
      </div>
    </article>
  );
}

type Estado = { clave: string; producto?: ProductoDetalle; problema?: "no-existe" | "fallo" };

/* Cargando o sin poder traerlo: la misma cara, con volver andando. */
function SinProducto({ problema, onReintentar }: { problema?: Estado["problema"]; onReintentar: () => void }) {
  return (
    <article className="producto">
      <div className="izquierda">
        <div className="cara">
          <Arriba />
          <div className="pieza" />
        </div>
        {!problema ? (
          <div className="respuesta cargando" role="status">
            <i />
            <p>Cargando…</p>
          </div>
        ) : (
          <div className="respuesta" role="alert">
            <p>{problema === "no-existe" ? "No encontramos este producto." : "No pudimos traer este producto."}</p>
            {problema === "no-existe" ? (
              <Link to="/lista?buscar=" className="elegir inline-flex items-center">
                Buscarlo por nombre
              </Link>
            ) : (
              <button type="button" className="elegir" onClick={onReintentar}>
                Probar de nuevo
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function MismoProductoPage() {
  const [params, setParams] = useSearchParams();
  const navegacion = useNavigationType();
  const id = params.get("p");
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<Estado | null>(null);
  const clave = `${id}|${intento}`;

  useEffect(() => {
    if (!id) return;
    let cancelado = false;
    obtenerProducto(id)
      .then((producto) => {
        if (!cancelado) setEstado({ clave, producto });
      })
      .catch((err) => {
        if (!cancelado) setEstado({ clave, problema: err?.name === "ProductoNoEncontrado" ? "no-existe" : "fallo" });
      });
    return () => {
      cancelado = true;
    };
  }, [id, clave]);

  // Al abrir un producto se empieza arriba; al volver, el navegador deja donde estaba.
  const llego = useRef(navegacion);
  useEffect(() => {
    llego.current = navegacion;
  });
  useEffect(() => {
    if (llego.current !== "POP") window.scrollTo?.(0, 0);
  }, [id]);

  // Buscar vive en Mi compra (openspec mi-compra-con-buscar): las direcciones
  // viejas llevan alla con lo buscado y la zona.
  if (!id) {
    const destino = new URLSearchParams(params);
    destino.set("buscar", destino.get("q") ?? "");
    destino.delete("q");
    return <Navigate to={`/lista?${destino}`} replace />;
  }

  const elegir = (idProducto: string) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set("p", idProducto);
    setParams(nuevos);
  };

  const actual = estado?.clave === clave ? estado : null;
  if (!actual?.producto) return <SinProducto problema={actual?.problema} onReintentar={() => setIntento((n) => n + 1)} />;
  if (actual.producto.precios.length === 0) return <VistaSoloViejos key={id} p={actual.producto} />;
  return <VistaProducto key={id} p={actual.producto} onElegir={elegir} />;
}

export default MismoProductoPage;
