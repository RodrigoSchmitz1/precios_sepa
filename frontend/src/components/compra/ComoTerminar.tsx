import { useEffect, useState } from "react";
import { delDia } from "../../utils/cadenasDeOtroDia";
import { llevarAlSuper, type CarritoDelSuper } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import { textoEnCurso } from "../../utils/comprasDelHogar";
import { formatearPesos } from "../../utils/formato";
import { nombreCadena } from "../../utils/nombres";
import { salidas, supersConCarrito, type ModoDeEnvio, type Salida } from "../../utils/salidas";
import { empezarEnPersona, llevarAlSitio } from "../../utils/terminarCompra";
import { listarConY } from "../../utils/texto";
import Hoja from "../Hoja";
import { nombreCorto } from "./nombres";
import { useCompras } from "./useCompras";
import type { Plan } from "./usePlan";

/*
  "¿Como la terminas?" (openspec terminar-la-compra): retirarla, que la traigan
  o ir en persona, cada una con su super y su total. Los pedidos a la API salen
  al abrir, asi el link ya esta armado cuando se toca "Pagar".
*/
type Pedido = { clave: string; datos: Map<string, CarritoDelSuper>; listo: boolean; fallo: boolean };

/** Los que piden entrar a una cuenta antes de mostrar el carrito (visto el 29-12-2026). */
const PIDEN_SESION = new Set(["Carrefour"]);

const TITULO: Record<ModoDeEnvio, string> = { retira: "La retiro", traen: "Me la traen" };

export default function ComoTerminar({ plan, onVoy, onCerrar }: { plan: Plan; onVoy: () => void; onCerrar: () => void }) {
  const { lista } = useLista();
  const { zona } = useZona();
  const { deOtros, nombreDe } = useCompras();
  const [modo, setModo] = useState<ModoDeEnvio | null>(null);
  const [elegido, setElegido] = useState<string | null>(null);

  const items = lista.map((i) => ({ id_producto: i.id_producto, cantidad: i.cantidad }));
  const supers = zona && plan.cifra ? supersConCarrito(plan.cifra.orden, zona.cadenas, nombreCadena) : [];
  const clave = supers.length > 0 ? JSON.stringify([supers.map((s) => [s.sitio, s.cadena]), items, zona?.latitud, zona?.longitud]) : "";
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const sinRed = typeof navigator !== "undefined" && navigator.onLine === false;

  useEffect(() => {
    if (!clave || sinRed) return;
    let vivo = true;
    const [pares, mismos, latitud, longitud] = JSON.parse(clave) as [[string, string][], typeof items, number, number];
    Promise.all(
      pares.map(([sitio, cadena]) =>
        llevarAlSuper(cadena, mismos, { latitud, longitud })
          .then((datos) => [sitio, datos] as const)
          .catch(() => null),
      ),
    ).then((r) => {
      const llegaron = r.filter((x) => x !== null);
      if (vivo) setPedido({ clave, datos: new Map(llegaron), listo: true, fallo: llegaron.length === 0 });
    });
    return () => {
      vivo = false;
    };
  }, [clave, sinRed]);

  const actual = pedido?.clave === clave ? pedido : null;
  const porId = new Map((plan.r?.productos ?? []).map((p) => [p.id_producto, p]));
  const precio = (id: string, cadena: string) => porId.get(id)?.precios?.[cadena];
  const preferido = plan.eleccion?.cadenas.length === 1 ? plan.eleccion.cadenas[0] : null;
  const porModo = (m: ModoDeEnvio) => (actual ? salidas(m, supers, actual.datos, items, precio, preferido) : []);
  // Mientras llega la cotizacion no se sabe que supers hay: se reserva el lugar.
  const buscando = !sinRed && (plan.cargando || (supers.length > 0 && !actual));

  const nombres = new Map(lista.map((i) => [i.id_producto, nombreCorto(i)]));
  const nombrar = (ids: string[]) => listarConY(ids.map((id) => nombres.get(id) ?? id));
  const sinEllos = (ids: string[]) => (ids.length === 0 ? "" : ids.length > 2 ? `sin ${ids.length} productos` : `sin ${nombrar(ids)}`);

  function voy() {
    empezarEnPersona(plan.nombre);
    onVoy();
  }

  if (modo) {
    const lasSalidas = porModo(modo);
    const salida = lasSalidas.find((s) => s.sitio === elegido) ?? lasSalidas[0];
    if (salida) {
      return (
        <Pago
          salida={salida}
          otras={lasSalidas}
          onElegir={setElegido}
          faltan={nombrar(salida.faltan)}
          nombrar={nombrar}
          plan={plan}
          onCerrar={onCerrar}
          onAtras={() => setModo(null)}
        />
      );
    }
  }

  return (
    <Hoja titulo="¿Cómo la terminás?" onCerrar={onCerrar}>
      <div className="compra">
        {deOtros.map((c) => (
          <p key={c.id} className="mb-3 rounded-2xl bg-papel-hundido px-4 py-3 text-sm font-bold">
            Ojo: {textoEnCurso(c, nombreDe(c))}.
          </p>
        ))}
        {(["retira", "traen"] as const).map((m) => {
          const mejor = porModo(m)[0];
          if (!mejor) return buscando ? <div key={m} className="como hueco" aria-hidden="true" /> : null;
          const faltan = sinEllos(mejor.faltan);
          return (
            <button
              key={m}
              type="button"
              className={`como ${m}`}
              onClick={() => {
                setElegido(null);
                setModo(m);
              }}
            >
              <b>{TITULO[m]}</b>
              <span className="cifra">{formatearPesos(mejor.total)}</span>
              <small>
                {m === "retira" ? "en " : "de "}
                {mejor.sitio}
                {faltan && `, ${faltan}`}
                {mejor.extra === null && " + envío"}
              </small>
            </button>
          );
        })}
        <button type="button" className="como" onClick={voy}>
          <b>Voy yo</b>
          {plan.total !== null && <span className="cifra">{formatearPesos(plan.total)}</span>}
          <small>
            {plan.nombre ? `a ${plan.nombre}` : "con la lista en la mano"}
            {plan.viejo && `, con precios ${delDia(plan.viejo.fecha_precio)}`}
          </small>
        </button>
        {buscando && (
          <p role="status" className="sr-only">
            Buscando retiro y envío…
          </p>
        )}
        {sinRed || actual?.fallo ? (
          <p className="text-sm text-tinta-media">
            {sinRed ? "Para pedirla hace falta internet." : "No pudimos consultar a los súper. Probá de nuevo en un rato."}
          </p>
        ) : null}
      </div>
    </Hoja>
  );
}

/** "La retiras en Dia": el total con el retiro o el envio y "Pagar en {super}". */
function Pago({
  salida,
  otras,
  onElegir,
  faltan,
  plan,
  onCerrar,
  onAtras,
  nombrar,
}: {
  salida: Salida;
  otras: Salida[];
  onElegir: (sitio: string) => void;
  faltan: string;
  plan: Plan;
  onCerrar: () => void;
  onAtras: () => void;
  nombrar: (ids: string[]) => string;
}) {
  const { lista } = useLista();
  const { sitio, datos, modo } = salida;
  const pantalla = salida.opcion.cadena.cadena;

  function recordar() {
    const porId = new Map((plan.r?.productos ?? []).map((p) => [p.id_producto, p]));
    const items = lista
      .filter((i) => !salida.faltan.includes(i.id_producto))
      .map((i) => ({
        id_producto: i.id_producto,
        nombre: i.nombre,
        cantidad: i.cantidad,
        precio_unitario: porId.get(i.id_producto)?.precios?.[pantalla] ?? 0,
        categoria: porId.get(i.id_producto)?.categoria ?? null,
      }));
    if (items.length > 0) llevarAlSitio({ cadena: pantalla, cadenas_sepa: [salida.cadena], sitio, modo, items, total: Math.round(salida.total) });
    onCerrar();
  }

  return (
    <Hoja titulo={modo === "retira" ? `La retirás en ${sitio}` : `Te la trae ${sitio}`} onCerrar={onCerrar}>
      <div className="compra">
        <button type="button" className="accion-texto" onClick={onAtras}>
          Cambiar cómo
        </button>
        {otras.length > 1 && (
          <div className="elige" role="group" aria-label="En qué súper">
            {otras.map((o) => (
              <button key={o.sitio} type="button" aria-pressed={o.sitio === sitio} onClick={() => onElegir(o.sitio)}>
                {o.sitio}
                <small>{formatearPesos(o.total)}</small>
              </button>
            ))}
          </div>
        )}
        <p className="gordo cifra">{formatearPesos(salida.total)}</p>
        <p className="cuenta">
          <span>Tu compra</span>
          <span>{formatearPesos(salida.compra)}</span>
        </p>
        <p className="cuenta">
          <span>{modo === "retira" ? "Retiro en sucursal" : "Envío"}</span>
          <span>{salida.extra === null ? `Lo informa ${sitio}` : salida.extra === 0 ? "Sin cargo" : formatearPesos(salida.extra)}</span>
        </p>
        {salida.lugar && <p className="text-sm text-tinta-media">Sucursal {salida.lugar}</p>}
        {salida.faltan.length > 0 && (
          <p className="quedan">
            {sitio} no tiene {faltan}. Queda{salida.faltan.length === 1 ? "" : "n"} en tu lista.
          </p>
        )}
        {datos.corregir && datos.corregir.length > 0 && (
          <p className="quedan">Ahora va de a uno cada producto: en el carrito poné la cantidad de {nombrar(datos.corregir)}.</p>
        )}
        <a href={datos.url!} target="_blank" rel="noreferrer" onClick={recordar} className="boton mt-3">
          Pagar en {sitio}
        </a>
        <p className="mt-2 text-xs text-tinta-suave">
          Se abre {sitio} con todo cargado{PIDEN_SESION.has(sitio) && ", pero antes te pide iniciar sesión"}. Ahí {modo === "retira" ? "elegís “Retiro”, el horario y pagás" : "elegís el horario y pagás"}. El precio online
          puede no ser el de la sucursal.{modo === "retira" && " Tené a mano el comprobante para retirar."}
        </p>
      </div>
    </Hoja>
  );
}
