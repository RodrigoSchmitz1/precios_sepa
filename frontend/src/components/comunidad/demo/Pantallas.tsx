/* Las pantallas de adentro: publicacion, desafio, sumar un video, persona y marca. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowUpRight, Check, ChevronRight, Heart, ReceiptText, ScanLine } from "lucide-react";
import Icono from "../../Icono";
import { estadoDePuntos, type EstadoDePuntos } from "../../../api/puntos";
import { RUTA_CARGAR_TICKET } from "../../../utils/secciones";
import { nombreSegun } from "../../../utils/puntos";
import { vibrar } from "../../../utils/app/vibrar";
import Capa from "../Capa";
import { useComunidad, type DesafioDeHoy } from "./contexto";
import type { Marca, Persona, Publicacion } from "./ejemplos";
import { Cara, Dibujo, Escena } from "./Dibujos";
import { estiloDeMarca } from "./figura";
import { animar, SALE } from "../movimiento";
import type { Entrada } from "../navegacion";
import type { Ruta } from "./rutas";
import { BotonSeguir, Llave, Logo, MiniaturaDeVideo, type Ir } from "./Piezas";
import { fechaCorta, textoDeCierre, validarLink } from "./reglas";

export type PropsDePantalla = {
  entrada: Entrada<Ruta>;
  tapada: boolean;
  ir: Ir;
  volver: () => void;
  salio: () => void;
  /** Cambia la pantalla de sumar por "Para vos". */
  publicado: () => void;
  decir: (texto: string) => void;
};

type Marco = Pick<PropsDePantalla, "volver" | "salio" | "tapada"> & { saliendo: boolean; desde: HTMLElement | null };

/** Los puntos siguen su interruptor: apagados, no se nombran. */
function usePuntos(): Extract<EstadoDePuntos, { activo: true }> | null {
  const [estado, setEstado] = useState<EstadoDePuntos | null>(null);
  useEffect(() => {
    let vivo = true;
    void estadoDePuntos().then((e) => vivo && setEstado(e));
    return () => {
      vivo = false;
    };
  }, []);
  return estado?.activo ? estado : null;
}

/** La chispa del corazon: ocho puntos que salen una vez. */
function chispa(sobre: Element) {
  const o = sobre.getBoundingClientRect();
  const caja = document.createElement("span");
  caja.className = "com com-chispa";
  caja.setAttribute("aria-hidden", "true");
  caja.style.left = `${o.left + o.width / 2}px`;
  caja.style.top = `${o.top + o.height / 2}px`;
  caja.innerHTML = "<i></i>".repeat(8);
  document.body.appendChild(caja);
  [...caja.children].forEach((punto, n) =>
    animar(punto, [{ transform: `rotate(${n * 45}deg) translateY(-10px) scale(1)` }, { transform: `rotate(${n * 45}deg) translateY(-27px) scale(0)` }], { duration: 420, easing: SALE, fill: "forwards" }),
  );
  setTimeout(() => caja.remove(), 450);
}

function Video({ video, marco, ir, decir }: { video: Publicacion; marco: Marco; ir: Ir; decir: (t: string) => void }) {
  const c = useComunidad();
  const persona = c.persona(video.personaId)!;
  const desafio = c.desafio(video.desafioId)!;
  const marca = c.marca(desafio.marcaId);
  const gusta = c.gustadas.includes(video.id);
  const otros = c.publicaciones.filter((p) => p.personaId === persona.id && p.id !== video.id);
  return (
    <Capa
      nombre={video.titulo}
      {...marco}
      cabecera={
        <div className="heroe">
          <Escena personaId={persona.id} dibujo={video.dibujo} />
          <button type="button" className="vidrio" onClick={(e) => ir(`/comunidad/demo/persona/${persona.id}`, e.currentTarget)}>
            <Cara id={persona.id} />
            <span>
              <b>{persona.nombre}</b>
              <small>{persona.ciudad}</small>
            </span>
            <Icono de={ChevronRight} />
          </button>
        </div>
      }
    >
      <h2 className="titulo">{video.titulo}</h2>
      {video.elegida && persona.gano && (
        <p className="parrafo">
          {marca.nombre} eligió este video y le regaló {persona.gano.premio}.
        </p>
      )}
      <div className="junto">
        {video.link ? (
          <a className="boton" href={video.link} target="_blank" rel="noopener noreferrer">
            Ver en {video.red}
            <Icono de={ArrowUpRight} />
          </a>
        ) : (
          <button type="button" className="boton" onClick={() => decir(`Es un ejemplo: no hay un video en ${video.red}.`)}>
            Ver en {video.red}
            <Icono de={ArrowUpRight} />
          </button>
        )}
        <button
          type="button"
          className="gusta"
          aria-pressed={gusta}
          aria-label={`Me gusta, ${video.meGusta + (gusta ? 1 : 0)}`}
          onClick={(e) => {
            c.gustar(video.id);
            if (gusta) return;
            const corazon = e.currentTarget.querySelector("svg")!;
            animar(corazon, [{ transform: "scale(.6)" }, { transform: "scale(1)" }], { duration: 240, easing: SALE });
            chispa(corazon);
            void vibrar();
          }}
        >
          <Icono de={Heart} />
          <span>{video.meGusta + (gusta ? 1 : 0)}</span>
        </button>
      </div>
      <button type="button" className="prueba" onClick={(e) => ir(`/comunidad/demo/marca/${marca.id}`, e.currentTarget)}>
        <Icono de={ReceiptText} />
        <span>Compró {marca.nombre}, con ticket</span>
        <Icono de={ChevronRight} />
      </button>
      <h3>El desafío</h3>
      <button type="button" className="fila" onClick={(e) => ir(`/comunidad/demo/desafio/${desafio.id}`, e.currentTarget)}>
        <Logo marca={marca} />
        <span>
          {desafio.premio}
          <small>{textoDeCierre(desafio.faltan)}</small>
        </span>
        <Icono de={ChevronRight} />
      </button>
      {otros.length > 0 && (
        <>
          <h3>Más de {persona.nombre}</h3>
          <div className="tomas">
            {otros.map((p) => (
              <MiniaturaDeVideo key={p.id} video={p} ir={ir} sola />
            ))}
          </div>
        </>
      )}
    </Capa>
  );
}

/** El titulo sube tras una mascara y el premio se arma por piezas, una vez por apertura. */
function Encabezado({ desafio, marca, ir }: { desafio: DesafioDeHoy; marca: Marca; ir: Ir }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = caja.current!;
    const hechas: (Animation | null)[] = [];
    h.querySelectorAll("h2 i").forEach((q, n) => hechas.push(animar(q, [{ transform: "translateY(115%)" }, { transform: "none" }], { duration: 460, delay: 140 + n * 55, easing: SALE, fill: "backwards" })));
    const piezas = h.querySelectorAll(".pz");
    const paso = Math.min(110, 420 / piezas.length);
    piezas.forEach((q, n) => hechas.push(animar(q, [{ transform: "translateY(-54px)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 190 + n * paso, easing: "cubic-bezier(.34,1.4,.55,1)", fill: "backwards" })));
    return () => hechas.forEach((a) => a?.cancel());
  }, []);
  const palabras = desafio.premio.split(" ");
  return (
    <div ref={caja} className="heroe encab" style={estiloDeMarca(marca)}>
      <button type="button" className="de" onClick={(e) => ir(`/comunidad/demo/marca/${marca.id}`, e.currentTarget)}>
        <Logo marca={marca} />
        {marca.nombre}
        <Icono de={ChevronRight} />
      </button>
      <span className="ejemplo">Ejemplo</span>
      <h2 aria-label={desafio.premio}>
        {palabras.map((palabra, i) => (
          <span key={i} aria-hidden="true">
            <i>{palabra}</i>
            {i < palabras.length - 1 ? " " : ""}
          </span>
        ))}
      </h2>
      <Dibujo piezas={desafio.dibujo} ancho={desafio.dibujo.length > 6 ? 218 : 296} porPiezas />
    </div>
  );
}

function Elegidos({ personas, ir }: { personas: Persona[]; ir: Ir }) {
  return personas.map((p) => (
    <button key={p.id} type="button" className="fila" onClick={(e) => ir(`/comunidad/demo/persona/${p.id}`, e.currentTarget)}>
      <Cara id={p.id} />
      <span>
        {p.nombre}
        <small>Ganó {p.gano?.premio}</small>
      </span>
      <Icono de={ChevronRight} />
    </button>
  ));
}

function Pasos({ desafio, marca, ir }: { desafio: DesafioDeHoy; marca: Marca; ir: Ir }) {
  const puntos = usePuntos();
  const compro = desafio.compra !== null;
  const va = desafio.participa;
  const tilde = <Icono de={Check} tam={20} className="tilde" />;
  return (
    <ol className="pasos">
      <li className={compro || va ? "hecho" : "ahora"} aria-current={compro || va ? undefined : "step"}>
        {(compro || va) && tilde}
        <b>{compro || va ? "Ya lo compraste" : `Comprá ${desafio.producto}`}</b>
        <p>{desafio.compra ? `Lo dice tu ticket de ${desafio.compra.super} del ${fechaCorta(desafio.compraFecha!)}.` : "Tu ticket es la prueba."}</p>
        {!compro && !va && (
          <Link className="boton" to={RUTA_CARGAR_TICKET}>
            <Icono de={ScanLine} />
            Escanear el ticket
          </Link>
        )}
      </li>
      <li className={va ? "hecho" : compro ? "ahora" : ""} aria-current={compro && !va ? "step" : undefined}>
        {va && tilde}
        <b>{va ? "Sumaste tu video" : "Subí el video a tu red y sumalo acá"}</b>
        <p>{va ? "Ya se ve en Para vos." : `En Instagram o TikTok, nombrando a @changuito y a ${marca.arroba}. Marcalo como publicidad.`}</p>
        {compro && !va && (
          <button type="button" className="boton" onClick={(e) => ir(`/comunidad/demo/sumar/${desafio.id}`, e.currentTarget)}>
            Sumar mi video
          </button>
        )}
      </li>
      <li className={va ? "ahora" : ""} aria-current={va ? "step" : undefined}>
        <b>
          {marca.nombre} elige el {fechaCorta(desafio.elige)}
        </b>
        <p>Te avisamos ese día.{puntos ? ` Sumás ${puntos.nombre.plural} te elijan o no.` : ""}</p>
      </li>
    </ol>
  );
}

function PantallaDeDesafio({ desafio, marco, ir }: { desafio: DesafioDeHoy; marco: Marco; ir: Ir }) {
  const c = useComunidad();
  const marca = c.marca(desafio.marcaId);
  const videos = c.publicaciones.filter((p) => p.desafioId === desafio.id).slice(0, 6);
  const elegidos = (desafio.elegidos ?? []).map((id) => c.persona(id)!);
  const { ver } = c;
  useEffect(() => ver(desafio.id), [ver, desafio.id]);
  const avance = Math.round((1 - Math.max(0, desafio.faltan) / desafio.dura) * 100);

  return (
    <Capa nombre={desafio.premio} {...marco} cabecera={<Encabezado desafio={desafio} marca={marca} ir={ir} />}>
      <h3 className="primero">En qué consiste</h3>
      <p className="parrafo fuerte">{desafio.pide}</p>
      <h3>Qué ganás</h3>
      <p className="parrafo">
        {desafio.gana} Eligen a {desafio.eligen} personas y el premio es entero para vos.
      </p>
      {desafio.abierto ? (
        <>
          <p className="plazo" style={{ "--p": `${avance}%` } as React.CSSProperties}>
            <span>
              <span>{textoDeCierre(desafio.faltan)}</span>
              <span>{fechaCorta(desafio.cierra)}</span>
            </span>
            <i aria-hidden="true" />
          </p>
          <h3>Cómo participás</h3>
          <Pasos desafio={desafio} marca={marca} ir={ir} />
        </>
      ) : (
        <>
          <p className="plazo">Cerrado el {fechaCorta(desafio.cierra)}.</p>
          {elegidos.length > 0 && (
            <>
              <h3>A quiénes eligieron</h3>
              <Elegidos personas={elegidos} ir={ir} />
            </>
          )}
        </>
      )}
      {videos.length > 0 ? (
        <>
          <h3>
            {desafio.abierto ? "Ya participan" : "Participaron"} {desafio.participan + (desafio.participa ? 1 : 0)}
          </h3>
          <div className="tomas">
            {videos.map((p) => (
              <MiniaturaDeVideo key={p.id} video={p} ir={ir} sola />
            ))}
          </div>
        </>
      ) : (
        <>
          <h3>Recién empieza</h3>
          <p className="parrafo suave">Todavía no hay videos. El primero puede ser el tuyo.</p>
        </>
      )}
    </Capa>
  );
}

function Sumar({ desafio, marco, publicado }: { desafio: DesafioDeHoy; marco: Marco; publicado: () => void }) {
  const c = useComunidad();
  const marca = c.marca(desafio.marcaId);
  const [link, setLink] = useState("");
  const [titulo, setTitulo] = useState("");
  const [error, setError] = useState("");
  const campo = useRef<HTMLInputElement>(null);

  const publicar = (e: FormEvent) => {
    e.preventDefault();
    const video = validarLink(link);
    if (!video) {
      setError(link.trim() ? "Tiene que ser el link de un video de Instagram o TikTok" : "Pegá el link de tu video.");
      campo.current?.focus();
      return;
    }
    c.sumar(desafio.id, titulo, video);
    void vibrar("exito");
    publicado();
  };

  return (
    <Capa nombre="Sumar mi video" {...marco}>
      <h2 className="titulo">Sumá tu video</h2>
      <p className="parrafo">
        Participás por {desafio.premio[0].toLowerCase() + desafio.premio.slice(1)}, de {marca.nombre}.
      </p>
      <form noValidate onSubmit={publicar}>
        <label htmlFor="com-link">Link de Instagram o TikTok</label>
        <input ref={campo} id="com-link" type="url" inputMode="url" autoComplete="off" placeholder="instagram.com/reel/…" value={link} aria-invalid={error !== ""} aria-describedby="com-error" onChange={(e) => setLink(e.target.value)} />
        <p id="com-error" role="alert">
          {error}
        </p>
        <label htmlFor="com-titulo">Ponele un título</label>
        <input id="com-titulo" type="text" maxLength={28} autoComplete="off" placeholder="Mate en el balcón" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <button type="submit" className="boton">
          Publicar
        </button>
      </form>
      <p className="parrafo suave">El video queda en tu red. Acá se ve la miniatura, tu nombre y que lo compraste.</p>
    </Capa>
  );
}

function PantallaDePersona({ persona, marco, ir }: { persona: Persona; marco: Marco; ir: Ir }) {
  const c = useComunidad();
  const puntos = usePuntos();
  const propio = persona.id === c.yo.id;
  const videos = c.publicaciones.filter((p) => p.personaId === persona.id);
  const gano = persona.gano;
  return (
    <Capa
      nombre={persona.nombre}
      {...marco}
      cabecera={
        <div className="heroe">
          <Escena personaId={persona.id} dibujo={{ alto: 104, paisaje: "disco", persona: [14, 0.84], objeto: "mate", x: 0, y: 0, escala: 0 }} />
          <div className="vidrio">
            <span>
              <h2>{persona.nombre}</h2>
              <small>
                {persona.ciudad}
                {puntos && ` · ${persona.puntos.toLocaleString("es-AR")} ${nombreSegun(persona.puntos, puntos.nombre)}`}
              </small>
            </span>
          </div>
        </div>
      }
    >
      {gano && (
        <>
          <h3 className="primero">Premio que ganó</h3>
          <button type="button" className="fila" onClick={(e) => ir(`/comunidad/demo/marca/${gano.marcaId}`, e.currentTarget)}>
            <Logo marca={c.marca(gano.marcaId)} />
            <span>
              {gano.premio[0].toUpperCase() + gano.premio.slice(1)}
              <small>{c.marca(gano.marcaId).nombre}</small>
            </span>
            <Icono de={ChevronRight} />
          </button>
        </>
      )}
      {propio ? (
        <>
          <h3 className="primero">Lo que más comprás</h3>
          <Llave
            encendida={c.muestraCompra}
            titulo={c.muestraCompra ? c.yo.miCompra : "No se lo mostrás a nadie"}
            detalle={c.muestraCompra ? "Lo ven las marcas y quien entra a tu perfil." : "Mostrarlo ayuda a que una marca te elija."}
            cambiar={c.cambiarMuestraCompra}
          />
        </>
      ) : (
        persona.compra && (
          <>
            <h3>Lo que más compra</h3>
            <p className="parrafo">{persona.compra}</p>
          </>
        )
      )}
      <h3>{propio ? "Tus videos" : "Videos"}</h3>
      {videos.length > 0 ? (
        <div className="tomas">
          {videos.map((p) => (
            <MiniaturaDeVideo key={p.id} video={p} ir={ir} sola />
          ))}
        </div>
      ) : (
        <p className="parrafo suave">{propio ? "Cuando participes por un premio, tu video aparece acá." : "Su video está en camino."}</p>
      )}
      {propio && puntos && <p className="parrafo suave">{puntos.texto_del_canje}</p>}
    </Capa>
  );
}

function PantallaDeMarca({ marca, marco, ir }: { marca: Marca; marco: Marco; ir: Ir }) {
  const c = useComunidad();
  const desafio = c.desafios.find((d) => d.abierto && d.marcaId === marca.id);
  const elegidos = c.personas.filter((p) => p.gano?.marcaId === marca.id);
  return (
    <Capa
      nombre={marca.nombre}
      {...marco}
      cabecera={
        <div className="heroe de-marca" style={estiloDeMarca(marca)}>
          {desafio && <Dibujo piezas={desafio.dibujo} ancho={190} />}
          <span className="ejemplo">Ejemplo</span>
          <h2>{marca.nombre}</h2>
        </div>
      }
    >
      <div className="junto seguir">
        <p>{c.siguiendo.includes(marca.id) ? "Te avisa cuando carga un desafío" : "Seguila y te avisa cuando cargue un desafío"}</p>
        <BotonSeguir marca={marca} />
      </div>
      {desafio && (
        <>
          <h3>Su desafío</h3>
          <button type="button" className="fila" onClick={(e) => ir(`/comunidad/demo/desafio/${desafio.id}`, e.currentTarget)}>
            <span>
              {desafio.premio}
              <small>{textoDeCierre(desafio.faltan)}</small>
            </span>
            <Icono de={ChevronRight} />
          </button>
        </>
      )}
      <h3>En oferta hoy</h3>
      {marca.ofertas.map((o) => (
        <div key={o.nombre} className="fila">
          <span>
            {o.nombre}
            <small>{o.detalle}</small>
          </span>
          <b className="precio">{o.precio}</b>
        </div>
      ))}
      {elegidos.length > 0 && (
        <>
          <h3>A quiénes eligió</h3>
          <Elegidos personas={elegidos} ir={ir} />
        </>
      )}
    </Capa>
  );
}

export default function Pantalla({ entrada, tapada, ir, volver, salio, publicado, decir }: PropsDePantalla) {
  const c = useComunidad();
  const { tipo, id } = entrada.ruta;
  const marco: Marco = { tapada, volver, salio, saliendo: entrada.saliendo, desde: entrada.desde };
  if (tipo === "video") return <Video video={c.publicaciones.find((p) => String(p.id) === id)!} marco={marco} ir={ir} decir={decir} />;
  if (tipo === "persona") return <PantallaDePersona persona={c.persona(Number(id))!} marco={marco} ir={ir} />;
  if (tipo === "marca") return <PantallaDeMarca marca={c.marca(id)} marco={marco} ir={ir} />;
  if (tipo === "desafio") return <PantallaDeDesafio desafio={c.desafio(id)!} marco={marco} ir={ir} />;
  return <Sumar desafio={c.desafio(id)!} marco={marco} publicado={publicado} />;
}
