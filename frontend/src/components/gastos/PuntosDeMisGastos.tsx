import { useEffect, useState } from "react";
import { useCuenta } from "../../contexto/cuenta";
import { estadoDePuntos, misPuntos, type EstadoDePuntos, type MisPuntos } from "../../api/puntos";
import { formatearPesos } from "../../utils/formato";
import { capitalizar, nombreSegun } from "../../utils/puntos";

/*
  El saldo de puntos en Mis gastos (openspec puntos-changuito): una linea con el
  saldo y, al abrirla, los puntos por marca (y lo que aporto cada producto) y los
  movimientos. Sin rachas, niveles, insignias, canje ni vencimiento. Apagados,
  no se pinta nada. El nombre y el texto del canje vienen de la API.
*/
const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });
const numero = (n: number) => n.toLocaleString("es-AR");

type Carga = { paso: "cargando" } | { paso: "apagado" } | { paso: "error" } | { paso: "listo"; datos: MisPuntos; uid: string | null };

export default function PuntosDeMisGastos({ revision = 0 }: { revision?: number }) {
  const { cuenta, activo } = useCuenta();
  const uid = (cuenta as { uid?: string } | null)?.uid ?? null;
  const [estado, setEstado] = useState<EstadoDePuntos | null>(null);
  const [carga, setCarga] = useState<Carga>({ paso: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    estadoDePuntos().then((e) => !cancelado && setEstado(e));
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (!estado?.activo || !cuenta) return;
    let cancelado = false;
    // Al volver a pedir (un ticket nuevo) se mantiene lo que ya se ve, pero solo si es de la misma cuenta.
    misPuntos()
      // El servidor apagado contesta 200 con { activo: false }: no es un error, la tarjeta no va.
      .then((d) => !cancelado && setCarga(d.activo ? { paso: "listo", datos: d, uid } : { paso: "apagado" }))
      .catch((e) => {
        if (cancelado) return;
        if ((e as { motivo?: string }).motivo === "apagado") return setCarga({ paso: "apagado" });
        setCarga((c) => (c.paso === "listo" && c.uid === uid ? c : { paso: "error" }));
      });
    return () => {
      cancelado = true;
    };
  }, [estado, cuenta, uid, revision, intento]);

  if (!estado?.activo) return null;
  const nombre = estado.nombre.plural;
  if (!cuenta) {
    if (!activo) return null;
    return (
      <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos">
        <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
          Sumá {nombre}
        </h2>
        <p className="text-sm text-tinta-media mt-1">Con una cuenta, cada ticket de súper que subas suma 1 {nombreSegun(1, estado.nombre)} por cada {formatearPesos(estado.pesos_por_punto)} en una marca.</p>
        <p className="text-sm text-tinta-suave mt-2">{estado.texto_del_canje}</p>
        <a href="#cuenta" className="inline-flex items-center min-h-11 text-sm font-bold text-marca">
          Crear mi cuenta →
        </a>
      </section>
    );
  }
  if (carga.paso === "apagado") return null;
  // Lo que se ve es de otra cuenta (se cambio de sesion): hasta que llegue el pedido nuevo, se espera.
  if (carga.paso === "cargando" || (carga.paso === "listo" && carga.uid !== uid)) {
    return (
      <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos" aria-busy="true">
        <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
          {capitalizar(nombre)}
        </h2>
        <p className="text-sm text-tinta-suave mt-1">Cargando…</p>
      </section>
    );
  }
  if (carga.paso === "error") {
    return (
      <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos">
        <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
          {capitalizar(nombre)}
        </h2>
        <p className="text-sm text-tinta-media mt-1">No pudimos traer tus {nombre}.</p>
        <button
          type="button"
          onClick={() => {
            setCarga({ paso: "cargando" });
            setIntento((n) => n + 1);
          }} className="inline-flex items-center min-h-11 text-sm font-bold text-marca">
          Probar de nuevo
        </button>
      </section>
    );
  }
  const datos = carga.datos;
  if (!datos.activo) return null;
  return (
    <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos">
      <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
        {capitalizar(datos.nombre.plural)}: {numero(datos.saldo)}
      </h2>
      <p className="text-sm text-tinta-media mt-1">
        1 {nombreSegun(1, datos.nombre)} por cada {formatearPesos(datos.pesos_por_punto)} en una marca, en tickets de súper. Si sumás a tu hogar a alguien que no usaba la app y sube su primer ticket, sumás {datos.puntos_invitada}.
      </p>
      <details className="text-sm text-tinta-media">
        <summary className="cursor-pointer min-h-11 flex items-center font-semibold">Ver el detalle</summary>
        {datos.marcas.length > 0 && (
          <ul className="grid gap-2 mb-3">
            {datos.marcas.map((m) => (
              <li key={m.marca}>
                <details>
                  <summary className="cursor-pointer min-h-11 flex flex-col justify-center gap-0.5 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                    <span className="font-semibold text-tinta break-words">{m.marca}</span>
                    <span className="sm:text-right">
                      {numero(m.puntos)} {nombreSegun(m.puntos, datos.nombre)} · te faltan {formatearPesos(Math.max(1, datos.pesos_por_punto - m.resto))} para el próximo
                    </span>
                  </summary>
                  <ul className="pl-3 grid gap-1">
                    {m.productos.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span className="min-w-0 break-words">{p.nombre}</span>
                        <span className="shrink-0">{formatearPesos(p.pesos)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        )}
        {datos.movimientos.length > 0 && (
          <ul className="grid gap-1 mb-3">
            {datos.movimientos.slice(0, 20).map((m, i) => (
              <li key={`${m.fecha}-${i}`} className="flex justify-between gap-2">
                <span className="min-w-0 break-words">
                  {FECHA.format(new Date(m.fecha))} · {m.motivo === "invitacion" ? "Invitaste a alguien" : "Ticket de súper"}
                  {m.doble ? " (doble)" : ""}
                </span>
                <span className="shrink-0">+{numero(m.puntos)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-tinta-suave">{datos.texto_del_canje}</p>
      </details>
    </section>
  );
}
