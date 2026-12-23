/*
  La fisica del changuito (openspec mi-compra-con-buscar), separada del dibujo
  para probarla sin pantalla. Cada producto son dos puntas unidas y un medio,
  que chocan como circulos contra los otros y contra tres paredes. Las medidas
  son las del dibujo: 390 x 250.
*/
export const ANCHO = 390;
export const ALTO = 250;
export const MAXIMO_A_LA_VISTA = 24;
export const ALTO_MINIMO = 24;
export const ALTO_MAXIMO = 138;
/** Nada sigue moviendose despues de esto (estilo-visual). */
export const DURACION_MAXIMA_MS = 3000;

/** El alto del dibujo segun el tamano del envase (g o cc). */
export function altoDeEnvase(cantidad: number | null | undefined): number {
  if (!cantidad || cantidad <= 0) return 80;
  return Math.round(Math.min(ALTO_MAXIMO, Math.max(ALTO_MINIMO, 24 + 76 * Math.cbrt(cantidad / 1000))));
}

type Punta = { x: number; y: number; px: number; py: number };

export type Cuerpo = {
  id: string;
  w: number;
  h: number;
  parado: boolean;
  r0: number;
  l0: number;
  r: number;
  a: Punta;
  b: Punta;
};

type Pared = { x: number; y: number; nx: number; ny: number };

function pared(x1: number, y1: number, x2: number, y2: number): Pared {
  const largo = Math.hypot(x2 - x1, y2 - y1);
  const p = { x: x1, y: y1, nx: -(y2 - y1) / largo, ny: (x2 - x1) / largo };
  // La normal mira hacia adentro del changuito.
  return p.nx * (213 - p.x) + p.ny * (100 - p.y) < 0 ? { ...p, nx: -p.nx, ny: -p.ny } : p;
}

const PAREDES = [pared(86, 194, 52, 62), pared(340, 194, 86, 194), pared(374, 62, 340, 194)];
const BORDE = 62;

/** Un numero entre 0 y 1 que depende solo del id: la caida se repite igual. */
function azar(id: string, semilla: number): number {
  let h = 2166136261 ^ semilla;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export class Changuito {
  cuerpos: Cuerpo[] = [];
  escala = 1;
  private meta = 1;
  private calma = 0;
  private transcurrido = 0;
  private tomado: { cuerpo: Cuerpo; punta: "a" | "b"; x: number; y: number } | null = null;

  tiene(id: string): boolean {
    return this.cuerpos.some((c) => c.id === id);
  }

  agregar(id: string, w: number, h: number, x = 130 + azar(id, 1) * 170, y = -70): void {
    if (this.tiene(id)) return this.saltar(id);
    const parado = h >= w;
    const l0 = Math.max(Math.max(w, h) / 2 - Math.min(w, h) / 2, 4);
    const giro = (azar(id, 2) - 0.5) * 1.1 + (parado ? Math.PI / 2 : 0);
    const dx = Math.cos(giro) * l0 * this.escala;
    const dy = Math.sin(giro) * l0 * this.escala;
    const punta = (px: number, py: number): Punta => ({ x: px, y: py, px, py });
    this.cuerpos.push({ id, w, h, parado, r0: Math.min(w, h) / 2, l0, r: 0, a: punta(x - dx, y - dy), b: punta(x + dx, y + dy) });
    this.medir();
    this.despertar();
  }

  /** La foto llego con otra forma: cambia el tamano sin moverlo de lugar. */
  cambiarForma(id: string, w: number, h: number): void {
    const c = this.cuerpos.find((x) => x.id === id);
    if (!c) return;
    c.w = w;
    c.h = h;
    c.r0 = Math.min(w, h) / 2;
    c.l0 = Math.max(Math.max(w, h) / 2 - Math.min(w, h) / 2, 4);
    this.medir();
    this.despertar();
  }

  sacar(id: string): void {
    this.cuerpos = this.cuerpos.filter((c) => c.id !== id);
    if (this.tomado?.cuerpo.id === id) this.tomado = null;
    this.medir();
    this.despertar();
  }

  vaciar(): void {
    this.cuerpos = [];
    this.tomado = null;
    this.meta = this.escala = 1;
    this.despertar();
  }

  saltar(id: string): void {
    const c = this.cuerpos.find((x) => x.id === id);
    if (!c) return;
    c.a.py += 2.1;
    c.b.py += 1.7;
    c.a.px += 0.5;
    this.despertar();
  }

  /** Agarrar de la punta mas cercana al dedo. */
  tomar(id: string, x: number, y: number): void {
    const cuerpo = this.cuerpos.find((c) => c.id === id);
    if (!cuerpo) return;
    const punta = Math.hypot(cuerpo.a.x - x, cuerpo.a.y - y) < Math.hypot(cuerpo.b.x - x, cuerpo.b.y - y) ? "a" : "b";
    this.tomado = { cuerpo, punta, x, y };
    this.despertar();
  }

  arrastrar(x: number, y: number): void {
    if (!this.tomado) return;
    this.tomado.x = x;
    this.tomado.y = Math.max(-60, y);
  }

  soltar(): void {
    this.tomado = null;
    this.despertar();
  }

  despertar(): void {
    this.calma = 0;
    this.transcurrido = 0;
  }

  /** Avanza `ms` de tiempo. Falso cuando ya no hay nada que dibujar. */
  cuadro(ms: number): boolean {
    const dt = Math.min(ms, 34);
    this.transcurrido += dt;
    this.escala += (this.meta - this.escala) * 0.09;
    const pasos = Math.max(1, Math.round(dt / 4.17));
    // Cerca del limite se frena de a poco, para que quede apoyado y no congelado en el aire.
    const freno = this.transcurrido > 2200 ? 0.9 : 0.9975;
    for (let i = 0; i < pasos; i++) this.paso(freno);
    let movimiento = Math.abs(this.meta - this.escala) * 50;
    for (const c of this.cuerpos) {
      for (const p of [c.a, c.b]) movimiento = Math.max(movimiento, Math.abs(p.x - p.px) + Math.abs(p.y - p.py));
    }
    this.calma = movimiento < 0.09 && !this.tomado ? this.calma + 1 : 0;
    return this.tomado !== null || (this.calma <= 24 && this.transcurrido < DURACION_MAXIMA_MS);
  }

  /** Sin recorrido ("Reducir movimiento"): todo ya acomodado. */
  acomodar(): void {
    this.escala = this.meta;
    for (let i = 0; i < 900; i++) this.paso(i > 700 ? 0.9 : 0.9975);
  }

  /** Donde y como se dibuja: el angulo en radianes y la esquina sin girar. */
  posicion(c: Cuerpo): { x: number; y: number; giro: number } {
    return {
      x: (c.a.x + c.b.x - c.w) / 2,
      y: (c.a.y + c.b.y - c.h) / 2,
      giro: Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x) - (c.parado ? Math.PI / 2 : 0),
    };
  }

  /** Si no entran, se achican todos juntos. */
  private medir(): void {
    const area = this.cuerpos.reduce((s, c) => s + c.w * c.h, 0);
    this.meta = Math.min(1, Math.sqrt(43000 / (area || 1)));
  }

  private paso(freno: number): void {
    for (const c of this.cuerpos) {
      for (const p of [c.a, c.b]) {
        let vx = (p.x - p.px) * freno;
        let vy = (p.y - p.py) * freno;
        const v = Math.hypot(vx, vy);
        if (v > 7) {
          vx *= 7 / v;
          vy *= 7 / v;
        }
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + 0.042;
      }
    }
    if (this.tomado) {
      const p = this.tomado.cuerpo[this.tomado.punta];
      p.x += (this.tomado.x - p.x) * 0.16;
      p.y += (this.tomado.y - p.y) * 0.16;
    }
    for (const c of this.cuerpos) {
      const largo = c.l0 * 2 * this.escala;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = (d - largo) / d / 2;
      c.a.x += dx * k;
      c.a.y += dy * k;
      c.b.x -= dx * k;
      c.b.y -= dy * k;
      c.r = c.r0 * this.escala * 0.98;
    }
    for (let i = 0; i < this.cuerpos.length; i++) {
      for (let j = i + 1; j < this.cuerpos.length; j++) this.chocar(this.cuerpos[i], this.cuerpos[j]);
    }
    for (const c of this.cuerpos) {
      for (const p of [c.a, c.b]) this.contener(p, c.r);
    }
  }

  private chocar(a: Cuerpo, b: Cuerpo): void {
    const lejos = a.r + b.r + (a.l0 + b.l0) * this.escala;
    const x = (a.a.x + a.b.x - b.a.x - b.b.x) / 2;
    const y = (a.a.y + a.b.y - b.a.y - b.b.y) / 2;
    if (x * x + y * y > lejos * lejos) return;
    for (const p of bolas(a)) {
      for (const q of bolas(b)) {
        const dx = q.x() - p.x();
        const dy = q.y() - p.y();
        const d2 = dx * dx + dy * dy;
        const minimo = a.r + b.r;
        if (d2 >= minimo * minimo || !d2) continue;
        const d = Math.sqrt(d2);
        const e = ((minimo - d) / d) * 0.42;
        p.mover(-dx * e, -dy * e);
        q.mover(dx * e, dy * e);
      }
    }
  }

  private contener(p: Punta, r: number): void {
    for (const w of PAREDES) {
      if (p.y < BORDE && w.ny > -0.9) continue;
      const d = (p.x - w.x) * w.nx + (p.y - w.y) * w.ny - 5;
      if (d >= r) continue;
      const e = r - d;
      p.x += w.nx * e;
      p.y += w.ny * e;
      const t = (p.x - p.px) * -w.ny + (p.y - p.py) * w.nx;
      p.px += -w.ny * t * 0.12;
      p.py += w.nx * t * 0.12;
    }
    // Arriba del borde no hay paredes inclinadas, pero tampoco se escapa por los costados.
    if (p.y < BORDE) p.x = Math.max(56 + r * 0.8, Math.min(370 - r * 0.8, p.x));
  }
}

type Bola = { x: () => number; y: () => number; mover: (dx: number, dy: number) => void };

/** Las puntas y, en un producto alargado, el medio, que reparte el empuje entre las dos. */
function bolas(c: Cuerpo): Bola[] {
  const punta = (p: Punta): Bola => ({
    x: () => p.x,
    y: () => p.y,
    mover: (dx, dy) => {
      p.x += dx;
      p.y += dy;
    },
  });
  const extremos = [punta(c.a), punta(c.b)];
  if (c.l0 <= c.r0 * 0.6) return extremos;
  const medio: Bola = {
    x: () => (c.a.x + c.b.x) / 2,
    y: () => (c.a.y + c.b.y) / 2,
    mover: (dx, dy) => {
      extremos[0].mover(dx, dy);
      extremos[1].mover(dx, dy);
    },
  };
  return [extremos[0], medio, extremos[1]];
}
