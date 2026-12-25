/* La pagina de una marca: sus ofertas cerca y sus productos, para sumar a Mi compra. */
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, Plus } from "lucide-react";
import { obtenerMarca, type Listado, type Marca, type PaginaDeMarca, type ProductoDeMarca } from "../../api/marcas";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import { CONTACTO } from "../../utils/contacto";
import { MAXIMO_PRODUCTOS } from "../../utils/lista";
import { alternarPedido, claveDeOferta, estaPedida, marcarVistas, useMisMarcas } from "../../utils/misMarcas";
import { programarPedidos } from "../../utils/pedidosDeMarca";
import { nombreLegible } from "../../utils/texto";
import { cadenasVisibles } from "../../utils/zona";
import Capa from "../comunidad/Capa";
import Icono from "../Icono";
import { Foto, Imagen, km, latido, precio, useAcciones, useFotoDeMarca, useSeguir } from "./comun";
import { useOfertasDeUna } from "./ofertas";
import { precioDe } from "./orden";

function Sumar({ id, nombre }: { id: string; nombre: string }) {
  const { lista, agregar, quitar } = useLista();
  const { decir } = useAcciones();
  const esta = lista.some((i) => i.id_producto === id);
  return (
    <button
      type="button"
      className="suma"
      aria-pressed={esta}
      aria-label={`Sumar ${nombre} a Mi compra`}
      onClick={(e) => {
        if (esta) quitar(id);
        else if (lista.length >= MAXIMO_PRODUCTOS) return decir(`Mi compra está llena: entran ${MAXIMO_PRODUCTOS} productos.`);
        else agregar({ id_producto: id, nombre, cantidad: 1 });
        decir(esta ? "Sacado de Mi compra" : "Sumado a Mi compra");
        latido(e.currentTarget);
      }}
    >
      <Icono de={esta ? Check : Plus} />
    </button>
  );
}

function Fila({ id, nombre, detalle, children }: { id: string; nombre: string; detalle?: string; children: React.ReactNode }) {
  return (
    <li className="item">
      <Foto producto={id} className="foto" />
      <Link to={`/mismo-producto?p=${encodeURIComponent(id)}`} className="que">
        {nombre}
        {detalle && <small>{detalle}</small>}
      </Link>
      {children}
      <Sumar id={id} nombre={nombre} />
    </li>
  );
}

function Encabezado({ marca, productos }: { marca: Marca; productos: ProductoDeMarca[] }) {
  const { foto, estilo } = useFotoDeMarca(marca.id, marca.producto, true);
  const otros = productos.filter((p) => p.id_producto !== marca.producto).slice(0, 2);
  const larga = Math.max(...marca.nombre.split(" ").map((t) => t.length));
  return (
    <div className="heroe encab" style={{ ...estilo, "--tam": `${larga > 10 ? 40 : 48}px` } as React.CSSProperties}>
      <h2>{marca.nombre}</h2>
      <span className="pro">
        <Imagen foto={foto} />
        {otros.map((p) => (
          <Foto key={p.id_producto} producto={p.id_producto} />
        ))}
      </span>
    </div>
  );
}

function Cuerpo({ marca, pagina }: { marca: Marca; pagina: PaginaDeMarca }) {
  const { zona } = useZona();
  const mis = useMisMarcas();
  const { decir } = useAcciones();
  const { sigue, alternar } = useSeguir(marca);
  const pedida = estaPedida(mis, marca.id);
  const ofertas = useOfertasDeUna(zona, marca.id);
  const lista = ofertas.datos?.lista ?? [];
  const enOferta = new Set(lista.map((o) => o.id_producto));
  const resto = pagina.productos.filter((p) => !enOferta.has(p.id_producto));
  const cadenas = zona ? cadenasVisibles(zona) : null;

  // Si la sigue, verlas aca las da por vistas.
  useEffect(() => {
    if (sigue && ofertas.datos?.lista) marcarVistas(ofertas.datos.lista.map(claveDeOferta));
  }, [sigue, ofertas.datos]);

  return (
    <>
      <div className="doble">
        <button type="button" className="boton" aria-pressed={sigue} onClick={alternar}>
          {sigue ? "Siguiendo" : "Seguir"}
        </button>
        {marca.pedible && (
          <button
            type="button"
            className="boton claro"
            aria-pressed={pedida}
            onClick={() => {
              const queda = alternarPedido(marca.id);
              if (queda === null) return decir("Este navegador no deja guardar.");
              programarPedidos();
              if (queda) decir(`Anotamos tu pedido a ${marca.nombre}`);
            }}
          >
            {pedida ? "Ya lo pediste" : "Pedir desafío"}
          </button>
        )}
      </div>
      {marca.pedible && <p className="suave">A la marca le mostramos cuánta gente pidió un desafío, no quién.</p>}
      {ofertas.error && (
        <p className="suave">
          No pudimos ver las ofertas.{" "}
          <button type="button" className="link" onClick={ofertas.reintentar}>
            Reintentar
          </button>
        </p>
      )}
      {lista.length > 0 && (
        <>
          <h3>En oferta cerca</h3>
          <ul>
            {lista.map((o) => (
              <Fila
                key={o.id_producto}
                id={o.id_producto}
                nombre={nombreLegible(o.nombre ?? o.descripcion, marca.nombre)}
                detalle={`${o.cadena}, a ${km(o.distancia_km)}${o.requiere_compra_multiple ? ". Llevando más de uno" : ""}`}
              >
                <span className="precio baja">
                  <s>{precio(o.precio_lista)}</s>
                  {precio(o.precio_promo)}
                </span>
              </Fila>
            ))}
          </ul>
        </>
      )}
      {resto.length > 0 && (
        <>
          <h3>{lista.length ? "Más de la marca" : "Sus productos"}</h3>
          <ul>
            {resto.map((p) => {
              const v = precioDe(p, cadenas);
              return (
                <Fila key={p.id_producto} id={p.id_producto} nombre={nombreLegible(p.nombre, marca.nombre)}>
                  {v && (
                    <span className="precio">
                      <small>{v.rotulo}</small>
                      {precio(v.valor)}
                    </span>
                  )}
                </Fila>
              );
            })}
          </ul>
        </>
      )}
      {pagina.total > pagina.productos.length && (
        <div className="todos">
          <Link className="boton claro" to={`/lista?buscar=${encodeURIComponent(marca.nombre)}`}>
            Ver más en Mi compra
          </Link>
        </div>
      )}
      <p className="suave aviso">Armada por Changuito con precios públicos. No es una página oficial de {marca.nombre}.</p>
      <p className="suave">
        <a className="link" href={`mailto:${CONTACTO}?subject=${encodeURIComponent(`Trabajo en ${marca.nombre}`)}`}>
          ¿Trabajás en la marca?
        </a>
      </p>
    </>
  );
}

type Props = { id: string; listado: Listado; saliendo: boolean; tapada: boolean; volver: () => void; salio: () => void };

export default function PaginaMarca({ id, listado, ...marco }: Props) {
  const marca = listado.porId.get(id)!;
  const [pagina, setPagina] = useState<PaginaDeMarca | "error" | null>(null);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vigente = true;
    obtenerMarca(id)
      .then((p) => vigente && setPagina(p ?? "error"))
      .catch(() => vigente && setPagina("error"));
    return () => {
      vigente = false;
    };
  }, [id, intento]);
  const lista = pagina && pagina !== "error" ? pagina : null;
  return (
    <Capa nombre={marca.nombre} clase="mar" desde={null} {...marco} cabecera={<Encabezado marca={marca} productos={lista?.productos ?? []} />}>
      {lista ? (
        <Cuerpo marca={marca} pagina={lista} />
      ) : pagina === "error" ? (
        <p className="nada">
          No pudimos abrir la marca.{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              setPagina(null);
              setIntento((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </p>
      ) : (
        <p className="nada" role="status">
          Cargando…
        </p>
      )}
    </Capa>
  );
}
