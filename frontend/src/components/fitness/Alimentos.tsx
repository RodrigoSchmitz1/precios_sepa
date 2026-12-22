import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { buscarProductos, obtenerCortes, obtenerFrutasYVerduras, obtenerNutricionDelProducto, obtenerPlatos } from "../../api/client";
import type { AlimentoFresco, CortesRespuesta, Nutriente } from "../../types";
import { leerPropios } from "../../utils/comidasGuardadas";
import { formatearValor } from "../../utils/nutricion";
import { nombreLegible } from "../../utils/texto";
import { ChevronRight, Search } from "lucide-react";
import Hoja from "../HojaDeFitness";
import Icono from "../Icono";
import Plato from "./Plato";
import { useColorDeFitness } from "./colorDeFitness";
import { type Alimento, deCorte, deFresco, dePropio, resumenDeAlimento } from "./datosDeAlimento";
import { FILTROS, coincide } from "./filtros";
import FichaDeAlimento from "./FichaDeAlimento";
import RankingDeProductos from "./RankingDeProductos";

/*
  Alimentos (openspec seccion-fitness): un buscador unico sobre cortes, frutas,
  verduras, platos, productos propios y productos del super con tabla, y los
  filtros de siempre. Los de ranking (proteina barata, liviana y fibra barata)
  llaman a la API; los de grupo (Frutas, Verduras, Platos) y el buscador andan
  en el telefono con las bases que ya baja.
*/

const RANKINGS: Record<string, Nutriente> = { proteina: "proteina", liviana: "proteina_liviana", fibra: "fibra" };
const GRUPOS: Record<string, string> = { frutas: "Frutas", verduras: "Verduras", platos: "Platos" };

type DelSuper = { id: string; nombre: string; kcal: number; proteinas: number };

const RESULTADOS_DEL_SUPER = 6;

export default function Alimentos() {
  useColorDeFitness("#17142e");
  const [params, setParams] = useSearchParams();
  const consulta = params.get("q") ?? "";
  const filtro = FILTROS.some((f) => f.id === params.get("filtro")) ? (params.get("filtro") as string) : "proteina";
  const categoria = params.get("categoria") ?? "";
  const [cortes, setCortes] = useState<CortesRespuesta | null>(null);
  const [frescos, setFrescos] = useState<AlimentoFresco[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const propios = useMemo(() => leerPropios(), []);

  useEffect(() => {
    let cancelado = false;
    obtenerCortes()
      .then((c) => !cancelado && setCortes(c))
      .catch((e: Error) => !cancelado && setError(e.message));
    // Sin las frutas, verduras y platos la pestaña anda igual, con lo que haya.
    obtenerFrutasYVerduras()
      .then((f) => !cancelado && setFrescos((antes) => [...f.alimentos, ...antes.filter((a) => a.grupo === "Platos")]))
      .catch(() => undefined);
    obtenerPlatos()
      .then((platos) => !cancelado && setFrescos((antes) => [...antes.filter((a) => a.grupo !== "Platos"), ...platos]))
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, []);

  const cambiar = (cambios: Record<string, string>) =>
    setParams(
      (actuales) => {
        const nuevos = new URLSearchParams(actuales);
        for (const [campo, valor] of Object.entries(cambios)) {
          if (valor) nuevos.set(campo, valor);
          else nuevos.delete(campo);
        }
        return nuevos;
      },
      { replace: true },
    );

  const todos: Alimento[] = useMemo(
    () => [...(cortes?.cortes ?? []).map(deCorte), ...frescos.map(deFresco), ...propios.map(dePropio)],
    [cortes, frescos, propios],
  );

  const buscando = consulta.trim().length > 0;
  const grupo = GRUPOS[filtro];
  const lista = buscando
    ? todos.filter((a) => coincide(`${a.nombre} ${a.grupo}`, consulta))
    : grupo
      ? todos.filter((a) => a.origen === "fresco" && a.grupo === grupo)
      : [];

  // Los del super con tabla que digan lo buscado (el mismo buscador de Mismo producto).
  const [delSuper, setDelSuper] = useState<{ consulta: string; filas: DelSuper[]; error?: boolean } | null>(null);
  useEffect(() => {
    const pedido = consulta.trim();
    if (pedido.length < 3) return;
    let cancelado = false;
    const espera = setTimeout(async () => {
      try {
        const encontrados = (await buscarProductos(pedido)).slice(0, 20);
        const filas = await Promise.all(
          encontrados.map(async (p) => {
            const n = await obtenerNutricionDelProducto(p.id_producto).catch(() => null);
            return n?.tabla ? { id: p.id_producto, nombre: nombreLegible(p.nombre ?? p.descripcion, p.marca), kcal: n.tabla.kcal, proteinas: n.tabla.proteinas } : null;
          }),
        );
        if (!cancelado) setDelSuper({ consulta, filas: filas.filter((f): f is DelSuper => f !== null).slice(0, RESULTADOS_DEL_SUPER) });
      } catch {
        if (!cancelado) setDelSuper({ consulta, filas: [], error: true });
      }
    }, 350);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [consulta]);
  const resultadosDelSuper = consulta.trim().length >= 3 && delSuper?.consulta === consulta ? delSuper : null;

  const elegido = abierto ? todos.find((a) => `${a.origen}:${a.clave}` === abierto) : undefined;

  const ranking = !buscando ? RANKINGS[filtro] : undefined;
  return (
    <div className="flex flex-col">
      <div className={`fit-escena fit-alim order-1 ${ranking ? "fit-sigue" : "pb-5"}`}>
        <label className="fit-buscar mx-5 mt-3">
          <Icono de={Search} />
          <input
            type="search"
            value={consulta}
            onChange={(e) => {
              setAbierto(null);
              cambiar({ q: e.target.value });
            }}
            placeholder="Pollo, banana, milanesa…"
            aria-label="Buscar un alimento"
          />
        </label>
      </div>

      <div role="group" aria-label="Filtro" className="fit-filtros order-3">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={!buscando && f.id === filtro}
            onClick={() => {
              setAbierto(null);
              // Un filtro nuevo suelta la categoria: puede no tener productos de ese ranking.
              cambiar({ filtro: f.id, q: "", categoria: "" });
            }}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="order-4 mx-5 sm:mx-1 text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2 mb-3">{error}</p>}

      {ranking && <RankingDeProductos nutriente={ranking} categoria={categoria} onCategoria={(c) => cambiar({ categoria: c })} />}

      {(buscando || grupo) && (
        <div className="order-4 px-5 sm:px-1">
          {!buscando && !cortes && !error && frescos.length === 0 && <p className="text-sm text-tinta-suave">Cargando…</p>}
          {lista.length > 0 && (
            <ul aria-label="Alimentos">
              {lista.map((a) => {
                const id = `${a.origen}:${a.clave}`;
                return (
                  <li key={id}>
                    <button type="button" aria-haspopup="dialog" aria-expanded={abierto === id} onClick={() => setAbierto(id)} className="fit-fila">
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-tinta break-words">{a.nombre}</span>
                        <span className="block text-[13.5px] text-tinta-media numero">{resumenDeAlimento(a)}</span>
                      </span>
                      <Icono de={ChevronRight} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {buscando && lista.length === 0 && !resultadosDelSuper?.filas.length && (
            <p className="text-sm text-tinta-media">{resultadosDelSuper || consulta.trim().length < 3 ? "No encontramos ese alimento." : "Buscando en el súper…"}</p>
          )}
          {elegido && (
            <Hoja etiqueta={elegido.nombre} onCerrar={() => setAbierto(null)}>
              <FichaDeAlimento alimento={elegido} onCerrar={() => setAbierto(null)} />
            </Hoja>
          )}
          {buscando && resultadosDelSuper && resultadosDelSuper.filas.length > 0 && (
            <>
              <h3 className="text-[17px] font-extrabold text-tinta mt-5 mb-1">Del súper, con tabla</h3>
              <ul>
                {resultadosDelSuper.filas.map((f) => (
                  <li key={f.id}>
                    <Link to={`/mismo-producto?p=${encodeURIComponent(f.id)}`} className="fit-fila">
                      <Plato id={f.id} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-tinta break-words">{f.nombre}</span>
                        <span className="block text-[13.5px] text-tinta-media numero">
                          {formatearValor(f.kcal)} kcal · {formatearValor(f.proteinas)} g de proteína cada 100 g
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {buscando && resultadosDelSuper?.error && <p className="text-sm text-tinta-suave mt-2">No pudimos buscar en el súper.</p>}
          <p className="mt-4 text-xs text-tinta-suave leading-relaxed">
            Valores cada 100 g de la parte que se come: USDA FoodData Central (dominio público). Los productos del súper, de Open Food Facts (ODbL).{" "}
            <Link to="/como-se-calcula" className="inline-block py-1.5 text-marca underline underline-offset-2">
              Cómo se calcula
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
