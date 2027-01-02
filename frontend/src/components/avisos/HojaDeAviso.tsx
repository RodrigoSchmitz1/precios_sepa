import { Link } from "react-router";
import { Bell, Share, SquarePlus } from "lucide-react";
import Hoja from "../Hoja";
import Icono from "../Icono";
import { comoSeCobra, diaDe, porcentaje } from "./textos";
import type { useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { apagarAviso } from "../../utils/avisoAcciones";
import { mejorDeCadaDia } from "../../utils/avisoDePromo";
import { esIPhone } from "../../utils/avisoDelTelefono";
import { cambiarAviso } from "../../utils/avisoGuardado";
import { hoyEnArgentina } from "../../utils/gastos";
import { familiaDeSuper } from "../../utils/lineaDeAviso";
import { nombreCadena } from "../../utils/nombres";
import { DIAS_SEMANA, diaDeLaSemana, entidadesDePromos, nombreDia, segmentosDePromos, type DiaSemana } from "../../utils/promosBancarias";
import { alternar, cambiarTarjetas } from "../../utils/tarjetas";

/*
  Las hojas del aviso de promo bancaria (openspec aviso-de-promo-bancaria):
  activar, elegir bancos, los ajustes y los pasos cuando el telefono no puede.
*/
export type VistaDeAviso = "activar" | "bancos" | "ajustes" | "iphone" | "permiso";

const SEMANA: DiaSemana[] = [...DIAS_SEMANA.slice(1), DIAS_SEMANA[0]];
const BOTON = "mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-[17px] bg-marca text-[17px] font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97] disabled:opacity-45";

function Chips({ opciones, marcadas, alTocar, nombre }: { opciones: { valor: string; texto: string }[]; marcadas: (v: string) => boolean; alTocar: (v: string) => void; nombre: string }) {
  return (
    <ul aria-label={nombre} className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <li key={o.valor}>
          <button
            type="button"
            aria-pressed={marcadas(o.valor)}
            onClick={() => alTocar(o.valor)}
            className={`min-h-11 rounded-[14px] px-4 text-[15px] font-bold ${marcadas(o.valor) ? "bg-marca text-white" : "bg-papel-hundido text-tinta"}`}
          >
            {o.texto}
          </button>
        </li>
      ))}
    </ul>
  );
}

const Subtitulo = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2.5 mt-5 text-base font-extrabold tracking-[-0.01em]">{children}</h3>;

type Props = {
  datos: ReturnType<typeof useAvisoDePromo>;
  vista: VistaDeAviso;
  alCambiarVista: (v: VistaDeAviso) => void;
  alActivar: () => void;
  onCerrar: () => void;
};

export default function HojaDeAviso({ datos, vista, alCambiarVista, alActivar, onCerrar }: Props) {
  const { aviso, promos, prefs, proximo, tarjetas, zona, estado } = datos;
  const elegida = proximo?.elegida ?? null;

  const bancos = [...new Set([...entidadesDePromos(promos ?? []), ...tarjetas.entidades])].sort((a, b) => a.localeCompare(b, "es"));
  const segmentos = [...new Set([...segmentosDePromos(promos ?? []), ...tarjetas.segmentos])];
  const chipsDeBancos = (
    <>
      {bancos.length === 0 ? (
        <p className="text-[15px] font-semibold text-tinta-media">Todavía no hay promos cargadas.</p>
      ) : (
        <Chips
          nombre="Bancos y billeteras"
          opciones={bancos.map((b) => ({ valor: b, texto: b }))}
          marcadas={(b) => tarjetas.entidades.includes(b)}
          alTocar={(b) => cambiarTarjetas({ ...tarjetas, entidades: alternar(tarjetas.entidades, b) })}
        />
      )}
      {segmentos.length > 0 && (
        <>
          <p className="mb-2 mt-3 text-[13px] font-semibold text-tinta-media">Si corresponde (opcional):</p>
          <Chips
            nombre="Si corresponde"
            opciones={segmentos.map((s) => ({ valor: s, texto: s }))}
            marcadas={(s) => tarjetas.segmentos.includes(s)}
            alTocar={(s) => cambiarTarjetas({ ...tarjetas, segmentos: alternar(tarjetas.segmentos, s) })}
          />
        </>
      )}
    </>
  );

  if (vista === "activar" && elegida) {
    const semana = mejorDeCadaDia(promos ?? [], prefs, elegida.fecha < hoyEnArgentina() ? elegida.fecha : hoyEnArgentina());
    // La elegida puede caer despues de esta semana (recien hubo un aviso).
    const porDia = new Map(semana.map((d) => [diaDeLaSemana(d.fecha), d.mejor]));
    porDia.set(diaDeLaSemana(elegida.fecha), elegida);
    return (
      <Hoja titulo={`Un aviso por semana, el ${diaDe(elegida.fecha)}`} onCerrar={onCerrar}>
        <ol aria-label="Lo mejor de cada día" className="mt-4 grid h-[124px] grid-cols-7 items-end gap-[5px]">
          {SEMANA.map((d) => {
            const mejor = porDia.get(d);
            const es = d === diaDeLaSemana(elegida.fecha);
            return (
              <li key={d} className={`flex h-full flex-col justify-end text-center text-[13px] ${es ? "font-extrabold text-tinta" : "font-bold text-tinta-media"}`}>
                <span
                  className={`cifra mb-1.5 block rounded-t-[9px] rounded-b-[4px] pt-2 text-[21px] ${es ? "bg-marca text-white" : "bg-papel-hundido text-tinta"}`}
                  style={{ height: mejor ? Math.min(100, 30 + mejor.promo.porcentaje * 2.3) : 30 }}
                >
                  {mejor ? `${porcentaje(mejor.promo.porcentaje)}%` : "·"}
                </span>
                {nombreDia(d).slice(0, 3)}
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[15px] font-semibold text-tinta-media text-pretty">
          {aviso.dia ? `Es el día que elegiste: ` : `Es el día que más te devuelven: `}
          {porcentaje(elegida.promo.porcentaje)} % en {nombreCadena(elegida.cadena)} con {elegida.promo.entidad} ({comoSeCobra(elegida.promo.tipo).toLowerCase()}). Si cambia la promo, cambia el día.
        </p>
        <button type="button" className={BOTON} onClick={alActivar}>
          <Icono de={Bell} />
          Activar el aviso
        </button>
        <p className="mt-3.5 text-[13.5px] font-semibold text-tinta-media">
          Para avisarte guardamos tus bancos{tarjetas.segmentos.length > 0 ? `, lo que marcaste (${tarjetas.segmentos.join(", ")})` : ""} y los súper de tu zona.
          Tu nombre, tu dirección y tus compras, no.{" "}
          <Link to="/privacidad#aviso-de-promo" className="inline-block py-1 underline underline-offset-2">
            Privacidad
          </Link>
        </p>
      </Hoja>
    );
  }

  if (vista === "bancos") {
    return (
      <Hoja titulo="¿Con qué pagás?" onCerrar={onCerrar}>
        <div className="mt-3">{chipsDeBancos}</div>
        <button type="button" className={BOTON} disabled={tarjetas.entidades.length === 0} onClick={() => (elegida ? alCambiarVista("activar") : onCerrar())}>
          {elegida ? "Seguir" : "Listo"}
        </button>
      </Hoja>
    );
  }

  if (vista === "iphone") {
    const pasos = [
      { icono: Share, texto: "Tocá Compartir, abajo" },
      { icono: SquarePlus, texto: "Elegí Agregar a inicio" },
      { icono: Bell, texto: "Abrilo desde el ícono y tocá Avisame" },
    ];
    return (
      <Hoja titulo="Primero poné Changuito en tu inicio" onCerrar={onCerrar}>
        <p className="mt-1 text-[15px] font-semibold text-tinta-media">En iPhone los avisos llegan solo si entrás desde el ícono.</p>
        <ol className="mt-2">
          {pasos.map((p) => (
            <li key={p.texto} className="flex items-center gap-3.5 border-b border-linea py-3 font-bold">
              <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-papel-hundido text-marca">
                <Icono de={p.icono} />
              </span>
              {p.texto}
            </li>
          ))}
        </ol>
        <button type="button" className={BOTON} onClick={onCerrar}>
          Entendido
        </button>
      </Hoja>
    );
  }

  if (vista === "permiso") {
    const pasos = esIPhone()
      ? ["Abrí Ajustes y entrá en Notificaciones", "Buscá Changuito", "Prendé Permitir notificaciones"]
      : ["Tocá el candado junto a la dirección", "Entrá en Permisos", "Permití las notificaciones"];
    return (
      <Hoja titulo="Prendelos en tu teléfono" onCerrar={onCerrar}>
        <ol className="mt-2">
          {pasos.map((p, i) => (
            <li key={p} className="flex items-center gap-3.5 border-b border-linea py-3 font-bold">
              <span className="cifra grid size-11 shrink-0 place-items-center rounded-[13px] bg-papel-hundido text-[25px] text-marca">{i + 1}</span>
              {p}
            </li>
          ))}
        </ol>
        <button type="button" className={BOTON} onClick={onCerrar}>
          Entendido
        </button>
      </Hoja>
    );
  }

  // Los ajustes (tambien si se pidio activar y ya no hay promo).
  const supers = [...new Set([...(zona?.cadenas ?? []).map(familiaDeSuper), ...aviso.sacados])];
  const dias = [{ valor: "", texto: "El que más devuelve" }, ...SEMANA.map((d) => ({ valor: d as string, texto: nombreDia(d).slice(0, 3) }))];
  const apagable = aviso.activo;
  const pausa = estado !== null && !estado.activo;
  return (
    <Hoja titulo="Tu aviso" onCerrar={onCerrar}>
      <p role="status" className="text-[15px] font-semibold text-tinta-media">
        {pausa
          ? "Los avisos están en pausa."
          : elegida
            ? `${aviso.activo ? "El próximo" : "Sería"}: ${proximo?.esHoy ? "hoy" : `el ${diaDe(elegida.fecha)}`}, ${porcentaje(elegida.promo.porcentaje)} % en ${nombreCadena(elegida.cadena)} con ${elegida.promo.entidad}.`
            : "Con lo que elegiste no hay promos esta semana."}
      </p>
      <Subtitulo>Qué día</Subtitulo>
      <Chips nombre="Qué día" opciones={dias} marcadas={(d) => (aviso.dia ?? "") === d} alTocar={(d) => cambiarAviso({ dia: (d || null) as DiaSemana | null })} />
      <Subtitulo>Con qué pagás</Subtitulo>
      {chipsDeBancos}
      {supers.length > 0 && (
        <>
          <Subtitulo>Dónde comprás</Subtitulo>
          <Chips nombre="Dónde comprás" opciones={supers.map((s) => ({ valor: s, texto: s }))} marcadas={(s) => !aviso.sacados.includes(s)} alTocar={(s) => cambiarAviso({ sacados: alternar(aviso.sacados, s) })} />
        </>
      )}
      {apagable ? (
        <button
          type="button"
          className="mt-5 min-h-12 w-full text-center font-extrabold text-tinta-media"
          onClick={() => {
            void apagarAviso();
            onCerrar();
          }}
        >
          Apagar el aviso y borrar lo guardado
        </button>
      ) : (
        <button type="button" className={BOTON} onClick={onCerrar}>
          Listo
        </button>
      )}
    </Hoja>
  );
}
