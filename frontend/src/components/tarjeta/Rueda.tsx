import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import type { TarjetaCredito } from "../../utils/tarjetaCredito";
import { colorDeTarjeta } from "./colores";
import { textoDeCierre } from "./cierre";

/*
  Las tarjetas paradas sobre un cilindro (openspec
  gastos-y-tarjetas-con-estilo-nuevo): una al frente y las vecinas a los
  costados. Se gira deslizando de costado, con los puntos o con las flechas;
  deslizar para arriba o abajo sigue siendo de la pagina (touch-action: pan-y).
  Tocar la del frente la da vuelta. Con "Reducir movimiento" cambia sin girar.

  Ideas de "3D Card Carousel" (Jainil / UI HUB) y "Holo Card" (romanvasnev), de
  21st.dev (MIT), reescritas.
*/
const RADIO = 340;
const GRADOS = 48;
const PIXELES_POR_TARJETA = 210;

const resto = (n: number, m: number) => ((n % m) + m) % m;

/** Curvas de nivel: cada tarjeta tiene las suyas. */
function trama(n: number): string {
  let d = "";
  for (let i = -2; i < 17; i++) {
    d += `M-10 ${i * 14}`;
    for (let x = 0; x <= 310; x += 10) {
      d += `L${x} ${(i * 14 + Math.sin(x / (46 + (n % 3) * 17) + n * 2 + i * 0.16) * 22 + Math.sin(x / 23 + i * 0.3) * (3 + (n % 3) * 2)).toFixed(1)}`;
    }
  }
  return d;
}

function Trama({ n }: { n: number }) {
  const d = useMemo(() => trama(n), [n]);
  return (
    <svg aria-hidden="true" viewBox="0 0 292 184" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
      <path d={d} fill="none" stroke="rgb(255 255 255 / 0.13)" />
    </svg>
  );
}

export default function Rueda({
  tarjetas,
  frente,
  onFrente,
  onCambiar,
  hoy,
  ejemplo = false,
}: {
  tarjetas: TarjetaCredito[];
  frente: number;
  onFrente: (i: number) => void;
  /** Sin onCambiar (el ejemplo) el dorso no ofrece cambiar nada. */
  onCambiar?: () => void;
  hoy: string;
  ejemplo?: boolean;
}) {
  const n = tarjetas.length;
  // Con dos tarjetas se repiten, para que siempre haya una a cada lado.
  const total = n === 2 ? 4 : n;
  const reducido = useMovimientoReducido();
  // En que vuelta de la rueda estamos: el resto por n es la tarjeta del frente.
  const [meta, setMeta] = useState(frente);
  const [vuelta, setVuelta] = useState(false);
  if (resto(meta, n) !== frente) {
    let d = resto(frente - meta, n);
    if (d > n / 2) d -= n;
    setMeta(meta + d);
    setVuelta(false);
  }

  const grupo = useRef<HTMLDivElement>(null);
  const piezas = useRef<(HTMLDivElement | null)[]>([]);
  // La primera vez entra girando.
  const pos = useRef(meta - (n > 1 ? 1.4 : 0.3));
  const velocidad = useRef(0);
  const cuadro = useRef(0);
  const gesto = useRef<{ x: number; base: number; ultimaX: number; t: number; v: number; movio: boolean } | null>(null);
  const movio = useRef(false);

  const girar = () => {
    for (let i = 0; i < total; i++) {
      const p = piezas.current[i];
      if (!p) continue;
      let d = total === 1 ? i - pos.current : resto(i - pos.current, total);
      if (total > 1 && d > total / 2) d -= total;
      const a = Math.abs(d);
      p.style.visibility = a > 1.5 ? "hidden" : "visible";
      p.style.zIndex = a < 0.5 ? "1" : "0";
      p.style.transform = `rotateX(-9deg) rotateZ(-5deg) translateZ(${-RADIO}px) rotateY(${d * GRADOS}deg) translateZ(${RADIO}px) rotateY(${-9 * Math.max(0, 1 - a)}deg)`;
      p.style.setProperty("--sombra", String(Math.min(a, 1) * 0.5));
    }
  };

  const animar = (destino: number) => {
    cancelAnimationFrame(cuadro.current);
    if (reducido || typeof requestAnimationFrame !== "function") {
      pos.current = destino;
      girar();
      return;
    }
    let antes: number | null = null;
    const paso = (ahora: number) => {
      const dt = Math.min(Math.max((ahora - (antes ?? ahora - 16)) / 1000, 0), 0.032);
      antes = ahora;
      velocidad.current += ((destino - pos.current) * 130 - velocidad.current * 17) * dt;
      pos.current += velocidad.current * dt;
      if (Math.abs(destino - pos.current) < 0.001 && Math.abs(velocidad.current) < 0.01) {
        pos.current = destino;
        velocidad.current = 0;
        girar();
        return;
      }
      girar();
      cuadro.current = requestAnimationFrame(paso);
    };
    cuadro.current = requestAnimationFrame(paso);
  };

  useLayoutEffect(girar);
  useEffect(() => {
    animar(meta);
    return () => cancelAnimationFrame(cuadro.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, reducido, total]);

  const ir = (nueva: number) => {
    if (nueva === meta) return animar(meta);
    setMeta(nueva);
    setVuelta(false);
    onFrente(resto(nueva, n));
  };

  const alApretar = (e: PointerEvent) => {
    movio.current = false;
    gesto.current = { x: e.clientX, base: pos.current, ultimaX: e.clientX, t: e.timeStamp, v: 0, movio: false };
  };
  const alMover = (e: PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.movio && Math.abs(dx) <= 6) return;
    if (!g.movio) {
      g.movio = movio.current = true;
      cancelAnimationFrame(cuadro.current);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    g.v = (e.clientX - g.ultimaX) / Math.max(e.timeStamp - g.t, 1);
    g.ultimaX = e.clientX;
    g.t = e.timeStamp;
    // Con una sola, se inclina y vuelve.
    pos.current = n === 1 ? meta - Math.sign(dx) * Math.min(Math.abs(dx) / 600, 0.3) : g.base - dx / PIXELES_POR_TARJETA;
    velocidad.current = 0;
    girar();
  };
  const alSoltar = () => {
    const g = gesto.current;
    gesto.current = null;
    if (!g?.movio) return;
    if (n === 1) return animar(meta);
    velocidad.current = -g.v * 3;
    const desde = Math.round(g.base);
    ir(Math.max(desde - 1, Math.min(desde + 1, Math.round(pos.current - g.v * 0.5))));
  };

  const alTeclear = (e: KeyboardEvent) => {
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && n > 1) {
      e.preventDefault();
      grupo.current?.focus({ preventScroll: true });
      ir(meta + (e.key === "ArrowRight" ? 1 : -1));
    } else if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      setVuelta(!vuelta);
    }
  };

  const alFrente = resto(meta, total);

  return (
    <div>
      <div
        ref={grupo}
        tabIndex={0}
        role="group"
        aria-label={n > 1 ? "Tus tarjetas. Deslizá o usá las flechas para cambiar, y tocá para ver el dorso." : "Tu tarjeta. Tocá para ver el dorso."}
        onKeyDown={alTeclear}
        onPointerDown={alApretar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        className="relative h-[236px] touch-pan-y select-none rounded-2xl [perspective:900px]"
      >
        <div className="absolute left-1/2 top-[26px] h-[184px] w-[min(292px,80vw)] -translate-x-1/2 [transform-style:preserve-3d]">
          {Array.from({ length: total }, (_, k) => {
            const i = k % n;
            const t = tarjetas[i];
            const esta = k === alFrente;
            const dada = esta && vuelta;
            const cierra = ejemplo ? "Ejemplo" : textoDeCierre(hoy, t.cierre);
            return (
              <div
                key={k}
                ref={(e) => void (piezas.current[k] = e)}
                data-pieza
                inert={!esta}
                aria-hidden={esta ? undefined : true}
                className="absolute inset-0 text-white [transform-style:preserve-3d]"
              >
                <article aria-label={ejemplo ? "Tarjeta de ejemplo" : t.nombre} className="absolute inset-0 [transform-style:preserve-3d]">
                  <div
                    className="absolute inset-0 transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none"
                    style={{ transform: dada ? "rotateY(180deg)" : "none" }}
                  >
                    {[-1, -3].map((z) => (
                      <div key={z} aria-hidden="true" className="absolute inset-0 rounded-[18px] brightness-50" style={{ background: colorDeTarjeta(i), transform: `translateZ(${z}px)` }} />
                    ))}
                    <button
                      type="button"
                      inert={dada}
                      onClick={() => !movio.current && setVuelta(true)}
                      className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[18px] p-[18px] text-left [backface-visibility:hidden]"
                      style={{ background: colorDeTarjeta(i) }}
                    >
                      <Trama n={i} />
                      <span className="relative flex items-start justify-between gap-3">
                        <b className="min-w-0 break-words text-lg font-extrabold leading-tight">{t.nombre}</b>
                        <span aria-hidden="true" className="h-7 w-9 shrink-0 rounded-md bg-gradient-to-br from-[#f6e3a1] to-[#b8952e]" />
                      </span>
                      <span className="relative text-sm font-semibold">{cierra}</span>
                      <span className="sr-only">. Ver el dorso</span>
                      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black opacity-[var(--sombra,0)]" />
                    </button>
                    <div
                      inert={!dada}
                      onClick={() => !movio.current && setVuelta(false)}
                      className="absolute inset-0 flex flex-col justify-between rounded-[18px] p-[18px] [backface-visibility:hidden]"
                      style={{ background: colorDeTarjeta(i), transform: "rotateY(180deg) translateZ(4px)" }}
                    >
                      <dl className="grid gap-2 text-sm font-semibold">
                        <div>
                          <dt>Cierra</dt>
                          <dd className="text-xl font-extrabold">el {t.cierre} de cada mes</dd>
                        </div>
                        {t.vence && (
                          <div>
                            <dt>Vence</dt>
                            <dd className="text-xl font-extrabold">el {t.vence}</dd>
                          </div>
                        )}
                      </dl>
                      <span className="flex gap-4 font-extrabold">
                        {onCambiar && (
                          <button type="button" onClick={(e) => { e.stopPropagation(); onCambiar(); }} className="min-h-11 underline underline-offset-2">
                            Cambiar
                          </button>
                        )}
                        <button type="button" className="min-h-11 underline underline-offset-2">
                          Volver
                        </button>
                      </span>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
      {n > 1 && (
        <div className="flex justify-center gap-1">
          {tarjetas.map((t, i) => (
            <button
              key={t.id}
              type="button"
              aria-label={`Ver ${t.nombre}`}
              aria-current={i === frente}
              onClick={() => onFrente(i)}
              className="grid size-9 place-items-center"
            >
              <span aria-hidden="true" className={`block h-2 rounded-full ${i === frente ? "w-5 bg-white" : "w-2 bg-white/40"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
