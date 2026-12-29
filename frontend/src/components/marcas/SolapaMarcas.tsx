/* "Marcas": las que la persona compra seguido, el buscador, los rubros y la grilla. */
import { memo, startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Search } from "lucide-react";
import { marcasDeProductos, obtenerMarca, type Listado, type Marca } from "../../api/marcas";
import { compraHabitual } from "../../utils/compraHabitual";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { seguirVarias, useMisMarcas } from "../../utils/misMarcas";
import Icono from "../Icono";
import { BotonMas, Foto, Imagen, useAcciones, useEnVista, useFotoDeMarca } from "./comun";
import { DE_A, TANDA, buscar, elegido, ordenar } from "./orden";
import { useHabituales } from "./habituales";

const Tarjeta = memo(function Tarjeta({ marca, ancha, ofertas }: { marca: Marca; ancha: boolean; ofertas: number }) {
  const { ir } = useAcciones();
  const { ref, visto } = useEnVista();
  const { foto, estilo } = useFotoDeMarca(marca.id, marca.producto, visto);
  // La ancha muestra un segundo producto: se pide recien cuando esta por verse.
  const [otro, setOtro] = useState<string | null>(null);
  useEffect(() => {
    if (!ancha || !visto) return;
    let vigente = true;
    void obtenerMarca(marca.id)
      .then((p) => vigente && setOtro(p?.productos.find((x) => x.id_producto !== marca.producto)?.id_producto ?? null))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [ancha, visto, marca.id, marca.producto]);
  return (
    <li ref={ref} className={ancha ? "marca ancha" : "marca"} style={estilo}>
      <button type="button" className="entra" onClick={(e) => ir(`/comunidad/marca/${marca.id}`, e.currentTarget)}>
        {marca.nombre}
      </button>
      <span className="pro">
        <Imagen foto={foto} />
        {ancha && visto && otro && <Foto producto={otro} />}
      </span>
      {ofertas > 0 && <span className="oferta">{ofertas} en oferta</span>}
      <BotonMas marca={marca} />
    </li>
  );
});

function LasTuyas({ listado }: { listado: Listado }) {
  const { ir, decir } = useAcciones();
  const navegar = useNavigate();
  const seguidas = useMisMarcas().seguidas;
  const habituales = useHabituales(listado, () => compraHabitual(leerGastos(), hoyEnArgentina()), marcasDeProductos);
  if (habituales.length < 2 || habituales.every((m) => seguidas.some((s) => s.id === m.id))) return null;
  return (
    <section className="tuyas">
      <p>Estas las comprás seguido</p>
      <div className="monton">
        {habituales.map((m, i) => (
          <button key={m.id} type="button" aria-label={m.nombre} style={{ "--g": `${[-7, 4, -2, 5, -4][i]}deg` } as React.CSSProperties} onClick={(e) => ir(`/comunidad/marca/${m.id}`, e.currentTarget)}>
            <Foto producto={m.producto} />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="boton"
        onClick={() => {
          const r = seguirVarias(habituales, hoyEnArgentina());
          if (r === "agregado") void navegar("/comunidad?v=siguiendo");
          else decir(r === "tope" ? "Llegaste al tope de marcas seguidas." : "Este navegador no deja guardar.");
        }}
      >
        Seguir a las {habituales.length}
      </button>
    </section>
  );
}

export default function SolapaMarcas({ listado, cuantas }: { listado: Listado; cuantas: Record<string, number> }) {
  const [texto, setTexto] = useState(elegido.texto);
  const [rubro, setRubro] = useState(elegido.rubro);
  const [tope, setTope] = useState(elegido.cuantas);
  useEffect(() => {
    Object.assign(elegido, { texto, rubro, cuantas: tope });
  }, [texto, rubro, tope]);

  const ordenadas = useMemo(() => ordenar(listado.marcas, cuantas), [listado, cuantas]);
  const rubros = useMemo(() => ["Todas", ...listado.rubros.filter((r) => ordenadas.some((m) => m.rubro === r))], [listado, ordenadas]);
  const encontradas = useMemo(
    () => (texto.trim() ? buscar(listado.marcas, texto) : rubro === "Todas" ? ordenadas : ordenadas.filter((m) => m.rubro === rubro)),
    [listado, ordenadas, texto, rubro],
  );
  const hayMas = encontradas.length > tope;
  const mas = useCallback((el: Element | null) => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && startTransition(() => setTope((t) => t + TANDA)), { rootMargin: "1200px" });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <>
      <LasTuyas listado={listado} />
      <label className="busca">
        <Icono de={Search} />
        <span className="sr-only">Buscar una marca</span>
        <input
          type="search"
          placeholder="Buscar una marca"
          enterKeyHint="search"
          autoComplete="off"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setTope(DE_A);
          }}
        />
      </label>
      <div className="rubros" role="group" aria-label="Rubros">
        {rubros.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={r === rubro}
            onClick={() => {
              setRubro(r);
              setTope(DE_A);
            }}
          >
            {r}
          </button>
        ))}
      </div>
      {encontradas.length === 0 ? (
        <p className="nada">No encontramos esa marca en los precios de hoy.</p>
      ) : (
        // Se rearma al cambiar lo buscado, para que cada tarjeta empiece de nuevo.
        <ul className="grilla">
          {encontradas.slice(0, tope).map((m, i) => (
            <Tarjeta key={m.id} marca={m} ancha={i % 7 === 6} ofertas={cuantas[m.id] ?? 0} />
          ))}
        </ul>
      )}
      {/* La llave cambia con el tope: si sigue a la vista, vuelve a avisar. */}
      {hayMas && <div key={tope} ref={mas} className="mas-abajo" aria-hidden="true" />}
    </>
  );
}
