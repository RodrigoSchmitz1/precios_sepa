import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { ChevronRight, Plus, Share } from "lucide-react";
import * as api from "../api/cuentas";
import { Arriba, BOTON_CLARO, BOTON_MARCA } from "../components/especial/comunes";
import Casa from "../components/hogar/Casa";
import Hoja from "../components/Hoja";
import Icono from "../components/Icono";
import { useCuenta } from "../contexto/cuenta";
import { useHoja } from "../contexto/useHoja";
import { etiquetaDeLaCasa } from "../utils/casa";
import { compartir } from "../utils/compartir";
import { linkDeInvitacion } from "../utils/reparto";
import { aplicarResumen, volverAPersonal } from "../utils/sincronizar";

/*
  "Tu hogar" (openspec cuentas-compartidas-con-estilo-nuevo): quienes estan,
  invitar por link o QR, las invitaciones sin usar, sacar, salir y borrar. Sin
  las cuentas prendidas o sin hogar, lleva a Mis gastos.
*/

const mensajeDe = (e: unknown) =>
  e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No se pudo completar. Probá de nuevo con conexión.";

type Invitacion = { id: string; invita: string; vence: number };
type Confirmar = { tipo: "sacar"; uid: string; nombre: string } | { tipo: "salir" } | { tipo: "borrar" };

function venceEn(ms: number): string {
  const dias = Math.max(1, Math.ceil((ms - Date.now()) / 86_400_000));
  return dias === 1 ? "vence mañana" : `vence en ${dias} días`;
}

export default function HogarPage() {
  const { activo, cuenta, consultar, recargar } = useCuenta();
  const { hoja, abrir, cerrar } = useHoja();
  const [nueva, setNueva] = useState<{ codigo: string; vence: number } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [activas, setActivas] = useState<Invitacion[] | null>(null);
  const [confirmar, setConfirmar] = useState<Confirmar | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const hayHogar = !!cuenta?.hogar;

  useEffect(() => consultar(), [consultar]);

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
    if (activo !== true || !hayHogar) return;
    let cancelado = false;
    api
      .invitaciones()
      .then((r) => !cancelado && setActivas(r.invitaciones))
      .catch(() => !cancelado && setActivas(null));
    return () => {
      cancelado = true;
    };
  }, [activo, hayHogar, nueva]);

  if (activo === null) return <p className="py-16 text-center text-tinta-media">Cargando…</p>;
  if (!activo || !cuenta?.hogar) return <Navigate to="/gastos" replace />;
  const miembros = [...cuenta.hogar.miembros.filter((m) => !m.ex)].sort((a, b) => Number(b.uid === cuenta.uid) - Number(a.uid === cuenta.uid));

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
      setCopiado(false);
      setNueva({ codigo: r.codigo, vence: r.vence });
      abrir("invitar");
    });

  const mandar = async (codigo: string) => {
    const r = await compartir({ titulo: "Changuito", texto: `${cuenta.nombre} te invita a compartir los gastos del hogar en Changuito.`, url: linkDeInvitacion(codigo) });
    if (r === "copiado") setCopiado(true);
  };

  const pedir = (c: Confirmar) => {
    setError(null);
    setConfirmar(c);
  };

  const confirmarAccion = () =>
    accion(async () => {
      if (!confirmar) return;
      if (confirmar.tipo === "sacar") {
        // Sigue en el mismo hogar: solo cambian los miembros.
        aplicarResumen(await api.sacarMiembro(confirmar.uid));
      } else {
        volverAPersonal(confirmar.tipo === "salir" ? await api.salirDelHogar() : await api.borrarHogar());
      }
      setConfirmar(null);
      recargar();
    });

  const problema = error && (
    <p role="alert" className="mb-3 rounded-2xl bg-alerta-tenue p-3 text-sm text-tinta">
      {error}
    </p>
  );

  return (
    <div className="mx-auto max-w-xl pb-6">
      <section className="nochecita sm:rounded-[26px]">
        <Arriba />
        <h1 tabIndex={-1} className="px-5 pt-2 text-[33px] font-extrabold leading-[1.05] tracking-[-0.04em]">
          Tu hogar
        </h1>
        <Casa luces={miembros.map((m) => m.nombre)} etiqueta={etiquetaDeLaCasa(miembros.map((m) => (m.uid === cuenta.uid ? "vos" : m.nombre)))} />
      </section>

      <div className="px-5 pt-4">
        {!hoja && !confirmar && problema}
        <button type="button" disabled={ocupado} onClick={() => void invitar()} className={BOTON_MARCA}>
          <Icono de={Plus} />
          Invitar a alguien
        </button>
        <ul aria-label="Miembros" className="pt-3">
          {miembros.map((m) => (
            <li key={m.uid} className="flex min-h-[72px] items-center gap-3 border-t border-linea font-bold first:border-0">
              <span aria-hidden="true" className="grid size-[42px] shrink-0 place-items-center rounded-[13px] bg-[#ffc83d] font-extrabold text-[#14122b]">
                {m.nombre.charAt(0).toLocaleUpperCase("es")}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {m.nombre}
                {m.uid === cuenta.uid && <span className="font-medium text-tinta-media"> (vos)</span>}
              </span>
              {m.uid !== cuenta.uid && (
                <button type="button" onClick={() => pedir({ tipo: "sacar", uid: m.uid, nombre: m.nombre })} aria-label={`Sacar a ${m.nombre}`} className="min-h-12 shrink-0 rounded-[14px] bg-papel-hundido px-4 font-extrabold">
                  Sacar
                </button>
              )}
            </li>
          ))}
        </ul>

        {activas && activas.length > 0 && (
          <section className="pt-3">
            <h2 className="font-extrabold">Invitaciones sin usar</h2>
            <ul>
              {activas.map((i) => (
                <li key={i.id} className="flex min-h-12 items-center justify-between gap-2 border-t border-linea first:border-0">
                  <span className="text-sm text-tinta-media">
                    De {i.invita} · {venceEn(i.vence)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void accion(async () => {
                        await api.anularInvitacion(i.id);
                        setActivas((a) => a?.filter((x) => x.id !== i.id) ?? null);
                      })
                    }
                    className="min-h-11 px-2 font-bold"
                  >
                    Anular
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <button type="button" onClick={() => abrir("salir")} className="mt-3 flex min-h-[62px] w-full items-center justify-between gap-3 border-y border-linea py-2 text-left font-bold leading-tight">
          <span>
            Salir o borrar el hogar
            <small className="block text-sm font-medium text-tinta-media">Lo que anotaste te queda a vos</small>
          </span>
          <Icono de={ChevronRight} />
        </button>
      </div>

      {hoja === "invitar" && nueva && (
        <Hoja titulo="Invitar a alguien" onCerrar={cerrar}>
          <div className="mx-auto mb-4 grid size-[224px] place-items-center rounded-[18px] bg-white">{qr && <img src={qr} alt="Código QR de la invitación" width={196} height={196} />}</div>
          <button type="button" onClick={() => void mandar(nueva.codigo)} className={BOTON_MARCA}>
            <Icono de={Share} />
            {copiado ? "Link copiado" : "Mandar el link"}
          </button>
          <p className="pt-3 text-sm text-tinta-media">Que lo escanee o mandale el link. Sirve para una sola persona y {venceEn(nueva.vence)}.</p>
          <p className="max-w-full break-all pt-2 text-xs text-tinta-suave">{linkDeInvitacion(nueva.codigo)}</p>
        </Hoja>
      )}

      {hoja === "salir" && !confirmar && (
        <Hoja titulo="¿Qué querés hacer?" onCerrar={cerrar}>
          <button type="button" onClick={() => pedir({ tipo: "salir" })} className={BOTON_CLARO}>
            Salir yo
          </button>
          <p className="pb-4 pt-2 text-sm text-tinta-media">Dejás de ver los gastos de los demás. Las cuentas del hogar no cambian.</p>
          <button type="button" onClick={() => pedir({ tipo: "borrar" })} className={BOTON_CLARO}>
            Borrar el hogar para todos
          </button>
          <p className="pt-2 text-sm text-tinta-media">Cada uno conserva los gastos que anotó.</p>
        </Hoja>
      )}

      {confirmar && (
        <Hoja titulo={confirmar.tipo === "sacar" ? `¿Sacar a ${confirmar.nombre}?` : confirmar.tipo === "salir" ? "¿Salir del hogar?" : "¿Borrar el hogar?"} onCerrar={() => setConfirmar(null)}>
          <p className="pb-4 font-semibold">
            {confirmar.tipo === "sacar"
              ? "Deja de ver los gastos del hogar; lo que cargó le queda en su cuenta y sigue acá, para que el saldo no cambie."
              : confirmar.tipo === "salir"
                ? "Dejás de ver los gastos de los demás. Los que cargaste te quedan en tu cuenta y siguen en el hogar, para que el saldo no cambie."
                : "Se borran del servidor los gastos del hogar y los pagos entre ustedes. Cada uno conserva en su cuenta los gastos que cargó."}
          </p>
          {problema}
          <button type="button" disabled={ocupado} onClick={() => void confirmarAccion()} className={`${BOTON_CLARO} !bg-alerta !text-white`}>
            {confirmar.tipo === "sacar" ? `Sí, sacar a ${confirmar.nombre}` : confirmar.tipo === "salir" ? "Sí, salir" : "Sí, borrar el hogar"}
          </button>
          <button type="button" onClick={() => setConfirmar(null)} className="mt-1 min-h-11 w-full font-bold text-tinta-media">
            Cancelar
          </button>
        </Hoja>
      )}
    </div>
  );
}
