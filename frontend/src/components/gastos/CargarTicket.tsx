import { useEffect, useRef, useState } from "react";
import { leerTicket, obtenerEstadoGastos } from "../../api/client";
import { estadoDePuntos, sumarTicket } from "../../api/puntos";
import { useCuenta } from "../../contexto/cuenta";
import { textoDeFalla, textoDelResultado, textoSinCuenta, ticketParaPuntos } from "../../utils/puntos";
import { hayInicioDeSesion } from "../../utils/sesion";
import type { ComercioLeido, Gasto, TicketLeido } from "../../types";
import { achicarFoto } from "../../utils/fotos";
import { aceptarAviso, avisoAceptado, gastoNoSuper, guardarConstantes, hoyEnArgentina } from "../../utils/gastos";
import { memoriaDeGastos } from "../../utils/memoriaDeGastos";
import { rubroPropuesto, type RubroNoSuper } from "../../utils/rubrosNoSuper";
import { confirmarMayor } from "../../utils/mayorDeEdad";
import TicketDeComercio from "./TicketDeComercio";
import RevisarTicket from "./RevisarTicket";

export const MAXIMO_FOTOS = 3;

export function TextoAviso() {
  return (
    <ul className="grid gap-2 text-sm text-tinta-media leading-relaxed list-disc pl-5">
      <li>
        La foto la lee <strong className="text-tinta">Google Gemini</strong>, en servidores de{" "}
        <strong className="text-tinta">Estados Unidos</strong>. <strong className="text-tinta">Changuito no la guarda</strong>; Google puede
        conservarla hasta 55 días, solo para detectar abusos.
      </li>
      <li>El DNI, la tarjeta y el nombre que figuren en el ticket se descartan. De un comprobante de pago, tampoco se guardan tu CVU, CBU ni alias.</li>
      <li>Tus gastos quedan <strong className="text-tinta">solo en este teléfono</strong>: no hace falta cuenta.</li>
    </ul>
  );
}

type Estado =
  | { paso: "inicio" }
  | { paso: "aviso" }
  | { paso: "leyendo" }
  | { paso: "error"; mensaje: string; fotos: string[] | null }
  | { paso: "ilegible" }
  | { paso: "revisar"; ticket: TicketLeido; fotos: string[] }
  | { paso: "comercio"; comercio: ComercioLeido };

/*
  Cargar un ticket desde fotos (openspec mis-gastos-y-barra-nueva): aviso la
  primera vez, de 1 a 3 fotos achicadas en el telefono, lectura en la API y
  revision antes de guardar. Nada se guarda sin que el usuario confirme. Un
  ticket de otro comercio va a su tarjeta corta (tickets-de-otros-comercios).
*/
export default function CargarTicket({
  gastos,
  rubros,
  rubrosDelSuper,
  onCambiarRubros,
  onGuardar,
  onAnotarAMano,
  onPuntos,
  onResultadoDePuntos,
  mensajePuntos = null,
}: {
  gastos: Gasto[];
  rubros: RubroNoSuper[];
  rubrosDelSuper: string[];
  onCambiarRubros: (lista: RubroNoSuper[]) => void;
  onGuardar: (gasto: Gasto, entidad?: string) => void;
  /** semilla: lo que ya se leyo de un comercio sin total. */
  onAnotarAMano: (semilla?: Gasto) => void;
  /** Avisa cuando la API termino de sumar los puntos de un ticket, para que el saldo se vuelva a pedir. */
  onPuntos?: () => void;
  /** Lo que los puntos dijeron de un ticket; null al empezar a sumar otro. */
  onResultadoDePuntos?: (r: { idGasto: string; texto: string; suma: boolean } | null) => void;
  /** El mensaje de puntos que toca mostrar aca, si no se vio en la pantalla del resultado. */
  mensajePuntos?: string | null;
}) {
  const [estado, setEstado] = useState<Estado>({ paso: "inicio" });
  const { cuenta } = useCuenta();
  // Lo que dicen los puntos se avisa a la pagina, atado al gasto: ella decide donde
  // se muestra (openspec resultado-del-ticket).
  const sumarPuntos = async (leido: TicketLeido, guardado: Gasto) => {
    const avisar = (texto: string | null, suma = false) => texto && onResultadoDePuntos?.({ idGasto: guardado.id, texto, suma });
    onResultadoDePuntos?.(null);
    const params = ticketParaPuntos(leido, guardado);
    try {
      const e = await estadoDePuntos();
      if (!e.activo) return;
      if (!cuenta) return avisar(textoSinCuenta(e.nombre.plural, hayInicioDeSesion()));
      if (!params) return avisar(`Este ticket no trae CUIT, comprobante y CAE legibles, así que no suma ${e.nombre.plural}.`);
      const r = await sumarTicket(params);
      avisar(textoDelResultado(r, e.nombre), r.activo && r.suma);
      onPuntos?.();
    } catch (error) {
      // Los puntos nunca traban guardar el gasto, pero la persona ve por que no sumaron.
      avisar(textoDeFalla(error));
    }
  };
  const entrada = useRef<HTMLInputElement>(null);
  // null mientras se pregunta. Sin respuesta, no se ofrece la foto: mejor
  // anotar a mano que mandar una foto que la API va a rechazar.
  const [fotosActivas, setFotosActivas] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelado = false;
    obtenerEstadoGastos()
      .then((e) => !cancelado && setFotosActivas(e.fotos))
      .catch(() => !cancelado && setFotosActivas(false));
    return () => {
      cancelado = true;
    };
  }, []);

  const elegirFotos = () => {
    if (!avisoAceptado()) {
      setEstado({ paso: "aviso" });
      return;
    }
    entrada.current?.click();
  };

  const mandar = async (fotos: string[]) => {
    setEstado({ paso: "leyendo" });
    try {
      const respuesta = await leerTicket(fotos);
      if (!respuesta.legible) setEstado({ paso: "ilegible" });
      else if (respuesta.tipo !== "comercio") {
        guardarConstantes(respuesta.constantes);
        setEstado({ paso: "revisar", ticket: respuesta.ticket, fotos });
      } else if (respuesta.comercio.total != null) setEstado({ paso: "comercio", comercio: respuesta.comercio });
      else {
        setEstado({ paso: "inicio" });
        onAnotarAMano(semillaDe(respuesta.comercio));
      }
    } catch (error) {
      setEstado({ paso: "error", mensaje: error instanceof Error ? error.message : "No se pudo leer el ticket.", fotos });
    }
  };

  // Sin total se anota a mano, con el comercio y el rubro ya puestos; rubro "" lo pide.
  const semillaDe = (comercio: ComercioLeido): Gasto => {
    const rubro = rubroPropuesto(comercio, rubros, memoriaDeGastos(gastos)) ?? "";
    const nombre = comercio.nombre ?? "";
    return { ...gastoNoSuper(rubro, hoyEnArgentina(), 0, nombre), cadena: rubro ? "" : nombre };
  };

  const alElegir = async (archivos: FileList | null) => {
    const elegidos = [...(archivos ?? [])].slice(0, MAXIMO_FOTOS);
    if (entrada.current) entrada.current.value = "";
    if (elegidos.length === 0) return;
    setEstado({ paso: "leyendo" });
    let fotos: string[];
    try {
      fotos = await Promise.all(elegidos.map(achicarFoto));
    } catch {
      setEstado({ paso: "error", mensaje: "No pudimos abrir la foto. Probá sacarla de nuevo con la cámara.", fotos: null });
      return;
    }
    await mandar(fotos);
  };

  return (
    <section className="tarjeta p-5 sm:p-6 mb-6" aria-live="polite">
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Fotos del ticket"
        onChange={(e) => alElegir(e.target.files)}
      />

      {estado.paso === "inicio" && fotosActivas === false && (
        <div className="grid gap-3">
          <button type="button" onClick={() => onAnotarAMano()} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-4">
            ✍️ Anotar un monto
          </button>
          <p className="text-sm text-tinta-suave">Muy pronto vas a poder sacarle una foto al ticket y ver el detalle de lo que compraste.</p>
        </div>
      )}
      {estado.paso === "inicio" && fotosActivas !== false && (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={elegirFotos}
            disabled={fotosActivas === null}
            className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-4 disabled:opacity-60"
          >
            📷 Sacar foto del ticket
          </button>
          <button type="button" onClick={() => onAnotarAMano()} className="bg-marca-tenue text-marca font-bold rounded-2xl min-h-12 px-4">
            ✍️ Anotar un monto
          </button>
          <p className="sm:col-span-2 text-xs text-tinta-suave">
            Ticket, nota o comprobante de cualquier comercio. Si es largo, podés mandar hasta {MAXIMO_FOTOS} fotos: de arriba hacia abajo.
          </p>
        </div>
      )}

      {estado.paso === "aviso" && (
        <div>
          <h2 className="text-lg font-bold text-tinta mb-3">Antes de la primera foto</h2>
          <TextoAviso />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5"
              onClick={() => {
                aceptarAviso();
                confirmarMayor();
                setEstado({ paso: "inicio" });
                entrada.current?.click();
              }}
            >
              Soy mayor de 18 y acepto
            </button>
            <button type="button" className="text-tinta-media font-semibold min-h-12 px-3" onClick={() => setEstado({ paso: "inicio" })}>
              Ahora no
            </button>
          </div>
        </div>
      )}

      {estado.paso === "leyendo" && <p className="text-base text-tinta">Leyendo el ticket…</p>}

      {estado.paso === "ilegible" && (
        <div>
          <p className="text-base text-tinta font-semibold">No pudimos leer el ticket.</p>
          <p className="text-sm text-tinta-media mt-1">Probá con más luz, el ticket estirado y la foto de frente.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={elegirFotos} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
              Sacar otra foto
            </button>
            <button type="button" onClick={() => onAnotarAMano()} className="bg-marca-tenue text-marca font-bold rounded-2xl min-h-12 px-5">
              Anotar el monto
            </button>
          </div>
        </div>
      )}

      {estado.paso === "error" && (
        <div>
          <p className="text-base text-tinta font-semibold">{estado.mensaje}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {estado.fotos && (
              <button type="button" onClick={() => mandar(estado.fotos!)} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
                Probar de nuevo
              </button>
            )}
            <button type="button" onClick={() => onAnotarAMano()} className="bg-marca-tenue text-marca font-bold rounded-2xl min-h-12 px-5">
              Anotar el monto
            </button>
            <button type="button" onClick={() => setEstado({ paso: "inicio" })} className="text-tinta-media font-semibold min-h-12 px-3">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {estado.paso === "comercio" && (
        <TicketDeComercio
          comercio={estado.comercio}
          gastos={gastos}
          rubros={rubros}
          rubrosDelSuper={rubrosDelSuper}
          onCambiarRubros={onCambiarRubros}
          onGuardar={(g) => {
            onGuardar(g);
            setEstado({ paso: "inicio" });
          }}
          onOtraFoto={elegirFotos}
          onCancelar={() => setEstado({ paso: "inicio" })}
        />
      )}
      {estado.paso === "revisar" && (
        <RevisarTicket
          ticket={estado.ticket}
          fotos={estado.fotos}
          gastos={gastos}
          onGuardar={(g, entidad) => {
            onGuardar(g, entidad);
            void sumarPuntos(estado.ticket, g);
            setEstado({ paso: "inicio" });
          }}
          onOtraFoto={elegirFotos}
          onCancelar={() => setEstado({ paso: "inicio" })}
        />
      )}
      <p className={estado.paso === "inicio" && mensajePuntos ? "text-sm font-semibold text-tinta mt-3" : "sr-only"} role="status">
        {estado.paso === "inicio" ? mensajePuntos : null}
      </p>
    </section>
  );
}
