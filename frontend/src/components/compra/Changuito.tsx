import { useEffect, useRef, type PointerEvent as Puntero } from "react";
import { altoDeEnvase, ANCHO, Changuito as Mundo, MAXIMO_A_LA_VISTA, type Cuerpo } from "../../utils/changuito";
import { pedirFigurita, type Figurita } from "../../utils/figurita";

/*
  El changuito (openspec mi-compra-con-buscar): adorno de la lista, oculto para
  un lector de pantalla. React solo dice que productos van adentro; el dibujo se
  mueve con transform, sin volver a dibujar la pantalla en cada cuadro, y se
  apaga cuando todo queda quieto, fuera de la vista o en segundo plano.
*/
export type CosaDelCarro = { id: string; nombre: string; envase: number | null };

/** Si la foto tarda mas que esto, cae el paquete liso y se cambia al llegar. */
export const ESPERA_DE_FOTO_MS = 1000;
const FORMA_SIN_FOTO = 0.7;

const sinRecorrido = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Elemento = { el: HTMLDivElement; soltar: () => void };

type Motor = {
  mundo: Mundo;
  elementos: Map<string, Elemento>;
  despertar: () => void;
  poner: (cosa: CosaDelCarro, orden: number) => void;
  sacar: (id: string) => void;
  apagar: () => void;
  visible: boolean;
};

function crearMotor(cosas: HTMLDivElement): Motor {
  const mundo = new Mundo();
  const elementos = new Map<string, Elemento>();
  let cuadro = 0;
  let antes = 0;

  const pintar = () => {
    for (const c of mundo.cuerpos) {
      const el = elementos.get(c.id)?.el;
      if (!el) continue;
      const { x, y, giro } = mundo.posicion(c);
      el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${giro.toFixed(4)}rad) scale(${mundo.escala.toFixed(3)})`;
    }
  };
  const seguir = (t: number) => {
    const sigue = mundo.cuadro(t - antes);
    antes = t;
    pintar();
    cuadro = sigue ? requestAnimationFrame(seguir) : 0;
  };
  // Cae uno por cuadro: varias fotos listas a la vez no se arman en el mismo.
  const cola: (() => void)[] = [];
  let turno = 0;
  const siguiente = () => {
    cola.shift()?.();
    turno = cola.length > 0 ? requestAnimationFrame(siguiente) : 0;
  };
  const encolar = (caida: () => void) => {
    cola.push(caida);
    if (!turno) turno = requestAnimationFrame(siguiente);
  };
  const motor: Motor = {
    mundo,
    elementos,
    visible: true,
    despertar() {
      if (sinRecorrido()) {
        mundo.acomodar();
        pintar();
        return;
      }
      mundo.despertar();
      if (cuadro || !motor.visible || document.hidden) return;
      antes = performance.now();
      cuadro = requestAnimationFrame(seguir);
    },
    apagar() {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    },
    poner(cosa, orden) {
      const el = document.createElement("div");
      el.dataset.id = cosa.id;
      const alto = altoDeEnvase(cosa.envase);
      let cayo = false;
      const medidas = (forma: number) => {
        const w = Math.min(alto * forma, 180);
        el.style.width = `${w}px`;
        el.style.height = `${alto}px`;
        return w;
      };
      const caerYa = (forma: number) => {
        // Se saco antes de que le tocara.
        if (!elementos.has(cosa.id)) return;
        const w = medidas(forma);
        if (cayo) {
          mundo.cambiarForma(cosa.id, w, alto);
        } else {
          cayo = true;
          cosas.append(el);
          mundo.agregar(cosa.id, w, alto, 110 + ((orden * 97) % 220), -60 - (orden % 6) * 40);
        }
        motor.despertar();
      };
      const caer = (forma: number) => encolar(() => caerYa(forma));
      const paquete = () => {
        el.className = "cosa paquete";
        el.textContent = cosa.nombre;
        caer(FORMA_SIN_FOTO);
      };
      const espera = setTimeout(paquete, ESPERA_DE_FOTO_MS);
      const conFoto = (figurita: Figurita) => {
        clearTimeout(espera);
        if (figurita === "sin-foto") return paquete();
        const img = new Image();
        img.alt = "";
        img.draggable = false;
        el.className = figurita.recortada ? "cosa" : "cosa entera";
        el.replaceChildren(img);
        const lista = () => caer(img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : FORMA_SIN_FOTO);
        img.onerror = paquete;
        img.src = figurita.src;
        // Se decodifica antes de entrar, fuera del cuadro que la dibuja.
        if (typeof img.decode === "function") img.decode().then(lista, paquete);
        else img.onload = lista;
      };
      const dejar = pedirFigurita(cosa.id, conFoto, false, 160);
      elementos.set(cosa.id, {
        el,
        soltar: () => {
          clearTimeout(espera);
          dejar();
        },
      });
    },
    sacar(id) {
      const e = elementos.get(id);
      if (!e) return;
      e.soltar();
      e.el.remove();
      elementos.delete(id);
      mundo.sacar(id);
      motor.despertar();
    },
  };
  return motor;
}

export default function Changuito({ cosas, tapado = false, onTocar }: {
  cosas: CosaDelCarro[];
  /** Con otra pantalla encima no se arma ni se anima nada: lo nuevo cae al volver. */
  tapado?: boolean;
  onTocar?: (id: string) => void;
}) {
  const zona = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const toque = useRef<{ id: string; x: number; y: number; movio: boolean } | null>(null);

  useEffect(() => {
    const m = crearMotor(zona.current!);
    motor.current = m;
    const alCambiar = () => (document.hidden ? m.apagar() : m.despertar());
    document.addEventListener("visibilitychange", alCambiar);
    const observador =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entrada]) => {
            m.visible = entrada.isIntersecting;
            if (entrada.isIntersecting) m.despertar();
            else m.apagar();
          })
        : null;
    observador?.observe(zona.current!);
    return () => {
      document.removeEventListener("visibilitychange", alCambiar);
      observador?.disconnect();
      for (const id of [...m.elementos.keys()]) m.sacar(id);
      m.apagar();
      motor.current = null;
    };
  }, []);

  // Solo la diferencia: lo que se sumo cae y lo que se saco se va, sea de aca o del hogar.
  const clave = JSON.stringify(cosas.slice(-MAXIMO_A_LA_VISTA));
  useEffect(() => {
    if (tapado) return;
    const m = motor.current!;
    const quedan = JSON.parse(clave) as CosaDelCarro[];
    const ids = new Set(quedan.map((c) => c.id));
    for (const id of [...m.elementos.keys()]) if (!ids.has(id)) m.sacar(id);
    quedan.filter((c) => !m.elementos.has(c.id)).forEach((c, i) => m.poner(c, i));
  }, [clave, tapado]);

  const lugar = (e: Puntero) => {
    const r = zona.current!.getBoundingClientRect();
    const k = r.width / ANCHO || 1;
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k] as const;
  };
  const alApretar = (e: Puntero) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>(".cosa")?.dataset.id;
    const m = motor.current;
    if (!id || !m?.mundo.cuerpos.some((c: Cuerpo) => c.id === id)) return;
    const [x, y] = lugar(e);
    toque.current = { id, x, y, movio: false };
    zona.current!.setPointerCapture?.(e.pointerId);
    if (!sinRecorrido()) {
      m.mundo.tomar(id, x, y);
      m.despertar();
    }
  };
  const alMover = (e: Puntero) => {
    const t = toque.current;
    if (!t) return;
    const [x, y] = lugar(e);
    if (Math.hypot(x - t.x, y - t.y) > 8) t.movio = true;
    motor.current!.mundo.arrastrar(x, y);
  };
  const alSoltar = (tocar: boolean) => {
    const t = toque.current;
    toque.current = null;
    motor.current?.mundo.soltar();
    motor.current?.despertar();
    if (t && tocar && !t.movio) onTocar?.(t.id);
  };

  return (
    <div className="carro-caja" aria-hidden="true">
      <div className="carro">
        <svg viewBox="0 0 390 250" stroke="#4a2de0">
          <path d="M58 70H368" strokeWidth="5" opacity=".45" />
          <path d="M110 236l-18-38M104 222H336l12-24" strokeWidth="7" />
        </svg>
        <div
          ref={zona}
          className="cosas"
          onPointerDown={alApretar}
          onPointerMove={alMover}
          onPointerUp={() => alSoltar(true)}
          onPointerCancel={() => alSoltar(false)}
        />
        <svg viewBox="0 0 390 250" stroke="#5b3df5">
          <path d={REJA} strokeWidth="2.2" opacity=".62" />
          <path d="M52 62L86 194H340L374 62Z" strokeWidth="7" />
          <path d="M52 62L34 28H10" strokeWidth="8" />
          <path d="M28 28H8" stroke="#14122b" strokeWidth="13" />
          {[112, 326].map((x) => (
            <g key={x}>
              <circle cx={x} cy="236" r="11" fill="#14122b" stroke="#14122b" strokeWidth="3" />
              <path d={`M${x - 5} 236h10M${x} 231v10`} stroke="#fff" strokeWidth="2.4" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

const REJA = (() => {
  let trazo = "";
  for (let i = 1; i < 11; i++) trazo += `M${52 + (322 * i) / 11} 62L${86 + (254 * i) / 11} 194`;
  for (let i = 1; i < 4; i++) trazo += `M${52 + (34 * i) / 4} ${62 + (132 * i) / 4}H${374 - (34 * i) / 4}`;
  return trazo;
})();
