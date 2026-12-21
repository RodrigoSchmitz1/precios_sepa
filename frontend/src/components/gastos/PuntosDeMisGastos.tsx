import { useEffect, useState } from "react";
import { useCuenta } from "../../contexto/cuenta";
import { estadoDePuntos, misPuntos, type EstadoDePuntos, type MisPuntos } from "../../api/puntos";
import { formatearPesos } from "../../utils/formato";

/*
  El saldo de puntos en Mis gastos (openspec puntos-changuito): una linea con el
  saldo y, al abrirla, los puntos por marca (y lo que aporto cada producto) y los
  movimientos. Sin rachas, niveles, insignias, canje ni vencimiento. Apagados,
  no se pinta nada. El nombre y el texto del canje vienen de la API.
*/
const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });
const numero = (n: number) => n.toLocaleString("es-AR");

export default function PuntosDeMisGastos({ revision = 0 }: { revision?: number }) {
  const { cuenta, activo } = useCuenta();
  const [estado, setEstado] = useState<EstadoDePuntos | null>(null);
  const [datos, setDatos] = useState<MisPuntos | null>(null);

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
    misPuntos()
      .then((d) => !cancelado && setDatos(d))
      .catch(() => !cancelado && setDatos(null));
    return () => {
      cancelado = true;
    };
  }, [estado, cuenta, revision]);

  if (!estado?.activo) return null;
  const nombre = estado.nombre.plural;
  if (!cuenta) {
    if (!activo) return null;
    return (
      <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos">
        <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
          Sumá {nombre}
        </h2>
        <p className="text-sm text-tinta-media mt-1">Con una cuenta, cada ticket de súper que subas suma 1 punto por cada {formatearPesos(estado.pesos_por_punto)} en una marca.</p>
        <p className="text-sm text-tinta-suave mt-2">{estado.texto_del_canje}</p>
      </section>
    );
  }
  if (!datos?.activo) return null;
  return (
    <section className="tarjeta p-5 mb-4" aria-labelledby="titulo-puntos">
      <h2 id="titulo-puntos" className="text-base font-bold text-tinta">
        {datos.nombre.plural[0].toUpperCase() + datos.nombre.plural.slice(1)}: {numero(datos.saldo)}
      </h2>
      <p className="text-sm text-tinta-media mt-1">
        1 punto por cada {formatearPesos(datos.pesos_por_punto)} en una marca, en tickets de súper. Si invitás a alguien y sube su primer ticket, sumás {datos.puntos_invitada}.
      </p>
      <details className="text-sm text-tinta-media">
        <summary className="cursor-pointer min-h-11 flex items-center font-semibold">Ver el detalle</summary>
        {datos.marcas.length > 0 && (
          <ul className="grid gap-2 mb-3">
            {datos.marcas.map((m) => (
              <li key={m.marca}>
                <details>
                  <summary className="cursor-pointer min-h-11 flex items-center justify-between gap-2">
                    <span className="font-semibold text-tinta">{m.marca}</span>
                    <span>{numero(m.puntos)} · {formatearPesos(m.resto)} para el próximo</span>
                  </summary>
                  <ul className="pl-3 grid gap-1">
                    {m.productos.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2">
                        <span>{p.nombre}</span>
                        <span>{formatearPesos(p.pesos)}</span>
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
            {datos.movimientos.slice(0, 20).map((m) => (
              <li key={m.fecha} className="flex justify-between gap-2">
                <span>
                  {FECHA.format(new Date(m.fecha))} · {m.motivo === "invitacion" ? "Invitaste a alguien" : "Ticket de súper"}
                  {m.doble ? " (doble)" : ""}
                </span>
                <span>+{numero(m.puntos)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-tinta-suave">{datos.texto_del_canje}</p>
      </details>
    </section>
  );
}
