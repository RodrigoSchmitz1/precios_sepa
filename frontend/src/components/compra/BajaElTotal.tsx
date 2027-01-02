import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { pedirParecidos, type ProductoConParecidos } from "../../api/client";
import { useAnotador } from "../../contexto/anotador";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import { cambiosPosibles, guardarDestildados, leerDestildados, type Cambio } from "../../utils/bajaElTotal";
import { formatearPesos } from "../../utils/formato";
import { nombreCadena } from "../../utils/nombres";
import { nombreLegible } from "../../utils/texto";
import FotoProducto from "../FotoProducto";
import Hoja from "../Hoja";
import Icono from "../Icono";
import type { Plan } from "./usePlan";

/*
  "Bajá el total" (openspec terminar-la-compra): otra marca del mismo producto y
  tamaño que sale menos en el super donde se compra. Nada cambia sin aceptarlo.
*/
export default function BajaElTotal({ plan }: { plan: Plan }) {
  const { lista, reemplazar } = useLista();
  const { zona } = useZona();
  const { avisar } = useAnotador();
  const [abierto, setAbierto] = useState<Cambio[] | null>(null);
  const [sin, setSin] = useState<Set<string>>(new Set());

  const donde = new Set(lista.map((i) => plan.superDe(i.id_producto)));
  // Comprando en un super que falta no hay precios de hoy contra que comparar.
  const cadenas = zona && !plan.viejo ? zona.cadenas.filter((c) => donde.has(nombreCadena(c))) : [];
  const clave = cadenas.length > 0 ? JSON.stringify([lista.map((i) => i.id_producto), cadenas]) : "";
  const [datos, setDatos] = useState<{ clave: string; productos: ProductoConParecidos[] } | null>(null);
  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    const espera = setTimeout(() => {
      const [ids, cuales] = JSON.parse(clave) as [string[], string[]];
      pedirParecidos(ids, cuales)
        .then((r) => vivo && setDatos({ clave, productos: r.productos }))
        // Es un agregado: si falla, Mi compra queda igual.
        .catch(() => undefined);
    }, 300);
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
  }, [clave]);

  const cambios = datos?.clave === clave ? cambiosPosibles(lista, datos.productos, plan.superDe, leerDestildados()) : [];
  const nombres = new Map(lista.map((i) => [i.id_producto, i.nombre]));
  const categorias = new Map(lista.map((i) => [i.id_producto, plan.categoriaDe(i)]));
  const sumar = (c: Cambio[]) => c.reduce((s, x) => s + x.ahorro, 0);
  const marcados = (abierto ?? []).filter((c) => !sin.has(c.id_producto));

  function aceptar() {
    const antes = lista;
    const antesSin = leerDestildados();
    const porViejo = new Map(marcados.map((c) => [c.id_producto, c]));
    guardarDestildados(new Set([...antesSin, ...sin]));
    reemplazar(
      lista.map((i) => {
        const c = porViejo.get(i.id_producto);
        return c
          ? { id_producto: c.por.id_producto, nombre: nombreLegible(c.por.nombre, c.por.marca ?? null), cantidad: i.cantidad, ...(c.por.categoria ? { categoria: c.por.categoria } : {}) }
          : i;
      }),
    );
    avisar({
      texto: `Cambiamos ${marcados.length === 1 ? "1 producto" : `${marcados.length} productos`}: ${formatearPesos(sumar(marcados))} menos.`,
      deshacer: () => {
        guardarDestildados(antesSin);
        reemplazar(antes);
      },
    });
    setAbierto(null);
  }

  return (
    <>
      {cambios.length > 0 && (
        <button
          type="button"
          className="baja"
          onClick={() => {
            setSin(new Set());
            setAbierto(cambios);
          }}
        >
          <span className="cifra">{formatearPesos(sumar(cambios))}</span>
          <span>menos cambiando {cambios.length === 1 ? "1 producto" : `${cambios.length} productos`}</span>
          <Icono de={ChevronRight} />
        </button>
      )}
      {abierto && (
        <Hoja titulo="Bajá el total" onCerrar={() => setAbierto(null)}>
          <div className="compra">
            <ul>
              {abierto.map((c) => (
                <li key={c.id_producto}>
                  <label className="cambio">
                    <FotoProducto idProducto={c.id_producto} categoria={categorias.get(c.id_producto)} tam={52} />
                    <span aria-hidden="true">→</span>
                    <FotoProducto idProducto={c.por.id_producto} categoria={c.por.categoria} tam={52} />
                    <span className="min-w-0">
                      <b>{formatearPesos(c.ahorro)} menos</b>
                      <small>
                        {nombreLegible(c.por.nombre, c.por.marca ?? null)} en vez de {nombres.get(c.id_producto)}
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      checked={!sin.has(c.id_producto)}
                      onChange={() =>
                        setSin((previos) => {
                          const nuevos = new Set(previos);
                          if (!nuevos.delete(c.id_producto)) nuevos.add(c.id_producto);
                          return nuevos;
                        })
                      }
                    />
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" className="boton mt-3" disabled={marcados.length === 0} onClick={aceptar}>
              Cambiar {marcados.length === 1 ? "el marcado" : `los ${marcados.length}`}, {formatearPesos(sumar(marcados))} menos
            </button>
            <button type="button" className="boton suave mt-2" onClick={() => setAbierto(null)}>
              Dejar como está
            </button>
          </div>
        </Hoja>
      )}
    </>
  );
}
