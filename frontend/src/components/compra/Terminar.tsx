import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useLista } from "../../contexto/lista";
import { useCuenta } from "../../contexto/cuenta";
import { useFotosActivas } from "../../contexto/useFotosActivas";
import type { Gasto, ItemLista, LineaGasto } from "../../types";
import { vibrar } from "../../utils/app/vibrar";
import { formatearPesos } from "../../utils/formato";
import { gastoAMano, hoyEnArgentina } from "../../utils/gastos";
import { RUTA_CARGAR_TICKET } from "../../utils/secciones";
import { quitarGastos, sumarGastoDesdeAfuera } from "../../utils/sumarGasto";
import Hoja from "../Hoja";
import AvisoPreciosViejos from "../preciosViejos/AvisoPreciosViejos";
import type { Plan } from "./usePlan";

/*
  "¿Cuanto pagaste?" (openspec mi-compra-con-buscar): la suma de lo tachado ya
  escrita, un gasto por cada super y, por unos segundos, todo se deshace.
*/
type Parte = { cadena: string; items: ItemLista[]; suma: number };

const UNIDAD = (plan: Plan, id: string) => {
  const precio = plan.precioDe(id);
  if (precio !== undefined) return precio;
  const p = plan.r?.productos.find((x) => x.id_producto === id);
  return p?.precio_mas_bajo ?? 0;
};

function partesDe(plan: Plan, tachados: ItemLista[]): Parte[] {
  const porCadena = new Map<string, ItemLista[]>();
  for (const i of tachados) {
    const cadena = plan.superDe(i.id_producto) ?? "";
    porCadena.set(cadena, [...(porCadena.get(cadena) ?? []), i]);
  }
  const partes = [...porCadena].map(([cadena, items]) => ({
    cadena,
    items,
    suma: Math.round(items.reduce((s, i) => s + (plan.precioDe(i.id_producto) ?? 0) * i.cantidad, 0)),
  }));
  return partes.length > 0 ? partes : [{ cadena: plan.opcion?.cadena.cadena ?? "", items: [], suma: 0 }];
}

function gastoDe(plan: Plan, parte: Parte, total: number, ahora: number): Gasto {
  const lineas: LineaGasto[] = parte.items.map((i) => {
    const unidad = UNIDAD(plan, i.id_producto);
    return {
      descripcion: i.nombre,
      cantidad: i.cantidad,
      precio_unitario: unidad,
      importe: Math.round(unidad * i.cantidad * 100) / 100,
      codigo: i.id_producto,
      id_producto: i.id_producto,
      nombre: i.nombre,
      categoria: plan.categoriaDe(i) || "Otros",
      vinculo: "codigo",
    };
  });
  const sepa = plan.r?.zona ? (plan.cifra?.orden ?? []).filter((o) => o.cadena.cadena === parte.cadena).map((o) => o.cadena.cadena) : [];
  return { ...gastoAMano(parte.cadena || "Supermercado", hoyEnArgentina(), total, ahora), cadenas_sepa: sepa, lineas };
}

export default function Terminar({ plan, onCerrar, onTerminado }: { plan: Plan; onCerrar: () => void; onTerminado: (texto: string) => void }) {
  const { lista, terminarCompra } = useLista();
  const { cuenta } = useCuenta();
  const fotos = useFotosActivas();
  const navegar = useNavigate();
  // Lo de la compra se fija al abrir: al terminar, la lista cambia debajo.
  const [partes] = useState(() => partesDe(plan, lista.filter((i) => i.tachado)));
  const [montos, setMontos] = useState(() => partes.map((p) => (p.suma > 0 ? String(p.suma) : "")));
  const [fallo, setFallo] = useState("");

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const totales = montos.map((m) => Number(m.replace(/\D/g, "")));
    if (totales.some((t) => !(t > 0))) return setFallo("Escribí cuánto pagaste.");
    const ahora = Date.now();
    const cuentaActiva = cuenta;
    const ids: string[] = [];
    for (let i = 0; i < partes.length; i++) {
      const r = sumarGastoDesdeAfuera(gastoDe(plan, partes[i], totales[i], ahora + i), cuentaActiva);
      if (!r.ok) {
        quitarGastos(ids, cuentaActiva);
        return setFallo(r.motivo === "lleno" ? "Mis gastos está lleno: borrá algunos y probá de nuevo." : "No se pudo guardar en este teléfono.");
      }
      ids.push(r.gasto.id);
    }
    void vibrar("exito");
    terminarCompra(() => quitarGastos(ids, cuentaActiva));
    onTerminado("Guardado en Gastos.");
  };

  const terminarSinGuardar = () => {
    terminarCompra();
    onTerminado("Compra terminada.");
  };

  return (
    <Hoja titulo="¿Cuánto pagaste?" onCerrar={onCerrar}>
      <form onSubmit={guardar} className="compra">
        {plan.viejo && <AvisoPreciosViejos cadena={plan.viejo.cadena} fecha={plan.viejo.fecha_precio} className="mb-3" />}
        {partes.map((p, i) => (
          <label key={p.cadena} className="mb-3 block">
            {partes.length > 1 && <span className="mb-1 block font-bold">{p.cadena}</span>}
            <span className="flex items-center gap-1 rounded-2xl bg-papel-hundido px-4">
              <span aria-hidden="true" className="cifra text-4xl">
                $
              </span>
              <input
                inputMode="numeric"
                value={montos[i]}
                onChange={(e) => setMontos((m) => m.map((x, j) => (j === i ? e.target.value : x)))}
                aria-label={partes.length > 1 ? `Cuánto pagaste en ${p.cadena}` : "Cuánto pagaste"}
                className="cifra w-full min-w-0 bg-transparent py-2 text-5xl"
              />
            </span>
          </label>
        ))}
        <p className="mb-3 text-sm text-tinta-media">
          {partes[0].items.length === 0
            ? "No tachaste nada: la lista queda como está."
            : `Ya está escrita la suma de lo tachado (${formatearPesos(partes.reduce((s, p) => s + p.suma, 0))}). Cambiala por lo que pagaste.`}
        </p>
        {fallo && (
          <p role="alert" className="mb-3 text-sm font-semibold text-alerta">
            {fallo}
          </p>
        )}
        <button type="submit" className="boton mb-2">
          Guardar en Gastos
        </button>
        {fotos && (
          <button
            type="button"
            className="boton suave mb-2"
            onClick={() => {
              terminarCompra();
              navegar(RUTA_CARGAR_TICKET);
            }}
          >
            Escanear el ticket
          </button>
        )}
        <button type="button" className="boton suave" onClick={terminarSinGuardar}>
          Terminar sin guardar
        </button>
      </form>
    </Hoja>
  );
}
