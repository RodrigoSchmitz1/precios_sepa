import { useEffect, useState } from "react";
import { useCuenta } from "../../contexto/cuenta";
import * as api from "../../api/cuentas";
import { aplicarResumen, entrarAlHogar, sincronizar, volverAPersonal } from "../../utils/sincronizar";
import { leerGastos } from "../../utils/gastos";
import { BotonesInicio } from "../cuenta/SeccionCuenta";
import { linkDeInvitacion } from "../../utils/reparto";

/*
  El hogar compartido (openspec gastos-compartidos): sin hogar, la tarjeta
  "Compartir con mi hogar"; con hogar, una seccion plegada con los miembros,
  invitar (link, QR y compartir), las invitaciones activas, sacar, salir y borrar.
*/

const mensajeDe = (e: unknown) =>
  e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No se pudo completar. Probá de nuevo con conexión.";

export function TarjetaCompartir() {
  const { activo, cuenta, recargar } = useCuenta();
  const [paso, setPaso] = useState<"inicio" | "preguntar" | "creando" | "pide_cuenta">("inicio");
  const [error, setError] = useState<string | null>(null);
  if (activo !== true || cuenta?.hogar) return null;
  const anteriores = leerGastos().filter((g) => !g.solo_en_telefono).length;

  const crear = async (sumar: boolean) => {
    setPaso("creando");
    setError(null);
    try {
      // Lo que falte subir va antes: el servidor copia lo que tiene.
      await sincronizar();
      const r = await api.crearHogar(sumar);
      entrarAlHogar(r, sumar, true);
      recargar();
    } catch (e) {
      setError(mensajeDe(e));
      setPaso("inicio");
    }
  };

  return (
    <section aria-labelledby="titulo-compartir" className="tarjeta p-5 sm:p-6 mb-4">
      <h2 id="titulo-compartir" className="text-base font-bold text-tinta">
        Compartir con mi hogar
      </h2>
      <p className="text-sm text-tinta-media mt-1 mb-3 leading-relaxed">
        Cargan los gastos entre todos, cada uno desde su teléfono, y la app lleva quién pagó y cuánto le debe uno al otro. Sin Excel.
      </p>
      {error && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-3">
          {error}
        </p>
      )}
      {!cuenta && paso === "pide_cuenta" ? (
        <>
          <p className="text-sm text-tinta mb-2">Para compartir hace falta una cuenta: así cada uno ve los gastos del hogar desde su teléfono.</p>
          <BotonesInicio />
        </>
      ) : !cuenta ? (
        <button type="button" onClick={() => setPaso("pide_cuenta")} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
          Compartir con mi hogar
        </button>
      ) : paso === "preguntar" ? (
        <div className="grid gap-2">
          <p className="text-sm text-tinta">
            ¿Sumás tus {anteriores} gastos anteriores al hogar? Quedan con "Pagó {cuenta.nombre}" y a tu cargo; después podés repartir cada uno.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void crear(true)} className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4">
              Sí, sumarlos
            </button>
            <button type="button" onClick={() => void crear(false)} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
              No, empezar de cero
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={paso === "creando"}
          onClick={() => (anteriores > 0 ? setPaso("preguntar") : void crear(false))}
          className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-60"
        >
          {paso === "creando" ? "Creando…" : "Crear un hogar"}
        </button>
      )}
    </section>
  );
}

type Invitacion = { id: string; invita: string; vence: number };

function venceEn(ms: number): string {
  const dias = Math.max(1, Math.ceil((ms - Date.now()) / 86_400_000));
  return dias === 1 ? "vence mañana" : `vence en ${dias} días`;
}

export function SeccionHogar() {
  const { activo, cuenta, recargar } = useCuenta();
  const [nueva, setNueva] = useState<{ codigo: string; vence: number } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [activas, setActivas] = useState<Invitacion[] | null>(null);
  const [confirmar, setConfirmar] = useState<{ tipo: "sacar"; uid: string; nombre: string } | { tipo: "salir" } | { tipo: "borrar" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (!nueva) return;
    let cancelado = false;
    import("qrcode")
      .then((m) => m.toDataURL(linkDeInvitacion(nueva.codigo), { margin: 1, width: 220 }))
      .then((url) => !cancelado && setQr(url))
      .catch(() => !cancelado && setQr(null));
    return () => {
      cancelado = true;
    };
  }, [nueva]);

  useEffect(() => {
    if (!abierto || !cuenta?.hogar) return;
    let cancelado = false;
    api
      .invitaciones()
      .then((r) => !cancelado && setActivas(r.invitaciones))
      .catch(() => !cancelado && setActivas(null));
    return () => {
      cancelado = true;
    };
  }, [abierto, cuenta?.hogar, nueva]);

  if (activo !== true || !cuenta?.hogar) return null;
  const miembros = cuenta.hogar.miembros.filter((m) => !m.ex);

  const accion = async (hacer: () => Promise<void>) => {
    setOcupado(true);
    setError(null);
    try {
      await hacer();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };

  const invitar = () =>
    accion(async () => {
      const r = await api.invitar();
      setQr(null);
      setNueva({ codigo: r.codigo, vence: r.vence });
      setCopiado(false);
    });

  const compartir = async (codigo: string) => {
    const url = linkDeInvitacion(codigo);
    const datos = { title: "Changuito", text: `${cuenta.nombre} te invita a compartir los gastos del hogar en Changuito.`, url };
    try {
      if (navigator.share) await navigator.share(datos);
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
      }
    } catch {
      /* cancelar el menu de compartir no es un error */
    }
  };

  const confirmarAccion = () =>
    accion(async () => {
      if (!confirmar) return;
      if (confirmar.tipo === "sacar") {
        const r = await api.sacarMiembro(confirmar.uid);
        // Sigue en el mismo hogar: solo cambian los miembros.
        aplicarResumen(r);
      } else {
        const r = confirmar.tipo === "salir" ? await api.salirDelHogar() : await api.borrarHogar();
        volverAPersonal(r);
      }
      setConfirmar(null);
      recargar();
    });

  return (
    <details className="tarjeta p-5 sm:p-6 mb-4 group" onToggle={(e) => setAbierto((e.currentTarget as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
        Tu hogar · {miembros.length} {miembros.length === 1 ? "persona" : "personas"}
        <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">
          ＋
        </span>
      </summary>
      <div className="mt-3 grid gap-4">
        {error && (
          <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
            {error}
          </p>
        )}
        <ul className="divide-y divide-linea" aria-label="Miembros">
          {miembros.map((m) => (
            <li key={m.uid} className="flex items-center justify-between gap-2 min-h-12">
              <span className="font-semibold text-tinta truncate">
                {m.nombre}
                {m.uid === cuenta.uid && <span className="text-tinta-suave font-normal"> (vos)</span>}
              </span>
              {m.uid !== cuenta.uid && (
                <button type="button" onClick={() => setConfirmar({ tipo: "sacar", uid: m.uid, nombre: m.nombre })} className="text-sm font-semibold text-tinta-media min-h-11 px-2">
                  Sacar
                </button>
              )}
            </li>
          ))}
        </ul>

        {confirmar && (
          <div role="alertdialog" aria-label="Confirmar" className="rounded-2xl bg-alerta-tenue p-3 grid gap-2">
            <p className="text-sm text-tinta leading-relaxed">
              {confirmar.tipo === "sacar"
                ? `¿Sacar a ${confirmar.nombre} del hogar? Deja de ver los gastos del hogar; lo que cargó le queda en su cuenta y sigue acá, para que el saldo no cambie.`
                : confirmar.tipo === "salir"
                  ? "¿Salir del hogar? Dejás de ver los gastos de los demás. Los que cargaste te quedan en tu cuenta y siguen en el hogar, para que el saldo no cambie."
                  : "¿Borrar el hogar? Se borran del servidor los gastos del hogar y los pagos entre ustedes. Cada uno conserva en su cuenta los gastos que cargó."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={ocupado} onClick={() => void confirmarAccion()} className="bg-alerta text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50">
                {confirmar.tipo === "sacar" ? "Sí, sacarlo" : confirmar.tipo === "salir" ? "Sí, salir" : "Sí, borrar el hogar"}
              </button>
              <button type="button" onClick={() => setConfirmar(null)} className="text-tinta-media font-semibold min-h-11 px-2">
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-2">
          <button type="button" disabled={ocupado} onClick={() => void invitar()} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 justify-self-start disabled:opacity-60">
            Invitar a alguien
          </button>
          {nueva && (
            <div className="rounded-2xl border border-linea p-3 grid gap-2 justify-items-start">
              <p className="text-sm text-tinta">
                Mandale este link o mostrale el QR. Sirve para una sola persona y {venceEn(nueva.vence)}.
              </p>
              {qr && <img src={qr} alt="QR de la invitación" width={220} height={220} className="rounded-xl border border-linea" />}
              <p className="text-xs text-tinta-suave break-all max-w-full">{linkDeInvitacion(nueva.codigo)}</p>
              <button type="button" onClick={() => void compartir(nueva.codigo)} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
                {copiado ? "Link copiado" : "Compartir el link"}
              </button>
            </div>
          )}
          {activas && activas.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-tinta mt-2">Invitaciones sin usar</h3>
              <ul className="divide-y divide-linea">
                {activas.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2 min-h-12">
                    <span className="text-sm text-tinta-media">
                      De {i.invita} · {venceEn(i.vence)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void accion(async () => {
                          await api.anularInvitacion(i.id);
                          setActivas((a) => a?.filter((x) => x.id !== i.id) ?? null);
                          if (nueva && activas.length === 1) setNueva(null);
                        })
                      }
                      className="text-sm font-semibold text-tinta-media min-h-11 px-2"
                    >
                      Anular
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-linea">
          <button type="button" onClick={() => setConfirmar({ tipo: "salir" })} className="text-sm font-semibold text-tinta-media min-h-11 px-1">
            Salir del hogar
          </button>
          <button type="button" onClick={() => setConfirmar({ tipo: "borrar" })} className="text-sm font-semibold text-alerta min-h-11 px-1">
            Borrar el hogar
          </button>
        </div>
      </div>
    </details>
  );
}
