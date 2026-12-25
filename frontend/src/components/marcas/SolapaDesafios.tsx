/* "Desafios" todavia vacio: el escalon, a que marca pedirle el primero y como van a ser. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { marcasDeProductos, type Listado, type Marca } from "../../api/marcas";
import { compraHabitual } from "../../utils/compraHabitual";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { alternarPedido, estaPedida, useMisMarcas } from "../../utils/misMarcas";
import { programarPedidos } from "../../utils/pedidosDeMarca";
import { animar } from "../comunidad/movimiento";
import Icono from "../Icono";
import { Foto, useAcciones, useEnVista, useFotoDeMarca, Imagen } from "./comun";
import { useHabituales } from "./habituales";

const CONOCIDAS = ["playadito", "quilmes", "pedigree", "milka", "arcor", "cocacola", "dove", "pampers", "laserenisima", "cocinero", "lucchetti"];
const CUANTAS = 12;
const CAIDA: Keyframe[] = [
  { transform: "translateY(-260px) rotate(-14deg)", easing: "cubic-bezier(.5,0,.9,.6)" },
  { transform: "none", offset: 0.5, easing: "cubic-bezier(.1,.6,.4,1)" },
  { transform: "translateY(-34px) rotate(4deg)", offset: 0.68, easing: "cubic-bezier(.6,0,.9,.5)" },
  { transform: "none", offset: 0.84 },
  { transform: "translateY(-7px)", offset: 0.92 },
  { transform: "none" },
];

function ParaPedir({ marca, pedida, tocar }: { marca: Marca; pedida: boolean; tocar: () => void }) {
  const { ref, visto } = useEnVista();
  const { foto, estilo } = useFotoDeMarca(marca.id, marca.producto, visto);
  return (
    <button ref={ref} type="button" aria-pressed={pedida} style={estilo} onClick={tocar}>
      <span>
        <Imagen foto={foto} />
      </span>
      {marca.nombre}
      <i aria-hidden="true">
        <Icono de={Check} tam={17} />
      </i>
    </button>
  );
}

export default function SolapaDesafios({ listado }: { listado: Listado }) {
  const mis = useMisMarcas();
  const { decir } = useAcciones();
  const habituales = useHabituales(listado, () => compraHabitual(leerGastos(), hoyEnArgentina()), marcasDeProductos);
  // La lista se arma con lo que se seguia al entrar: tocar no la reordena.
  const [seguidas] = useState(() => mis.seguidas.map((s) => s.id));
  const marcas = useMemo(() => {
    const ids = [...seguidas, ...habituales.map((m) => m.id), ...CONOCIDAS, ...listado.pared];
    return [...new Set(ids)].flatMap((id) => listado.porId.get(id) ?? []).filter((m) => m.pedible).slice(0, CUANTAS);
  }, [seguidas, habituales, listado]);
  const pedidas = mis.pedidos.filter((p) => p.estado !== "por-sacar");
  const [ultima, setUltima] = useState<string | null>(() => pedidas.at(-1)?.id ?? null);
  const elegida = ultima && estaPedida(mis, ultima) ? listado.porId.get(ultima) : listado.porId.get(pedidas.at(-1)?.id ?? "");
  const sube = useRef<HTMLSpanElement>(null);
  const [caidas, setCaidas] = useState(0);
  useEffect(() => {
    if (caidas) animar(sube.current, CAIDA, { duration: 720 });
  }, [caidas]);
  useEffect(programarPedidos, []);

  const tocar = (m: Marca) => {
    const queda = alternarPedido(m.id);
    if (queda === null) return decir("Este navegador no deja guardar. Probá salir del modo incógnito.");
    programarPedidos();
    setUltima(queda ? m.id : null);
    if (queda) setCaidas((n) => n + 1);
  };

  return (
    <>
      <div className="escalon">
        <span className="luz" />
        <svg className="base" viewBox="0 0 300 116" aria-hidden="true">
          <path d="M20 20v96h260V20z" fill="#241180" />
          <path d="M20 20v96h130V20z" fill="#3a21bd" />
          <ellipse cx="150" cy="20" rx="130" ry="18" fill="#a493ff" />
          <ellipse cx="150" cy="17" rx="130" ry="17" fill="#cfc5ff" />
        </svg>
        {!elegida && (
          <span className="hueco" aria-hidden="true">
            ?
          </span>
        )}
        <span ref={sube} className="sube">
          {elegida && <Foto key={elegida.id} producto={elegida.producto} />}
        </span>
        <p role="status">{elegida ? `Anotamos tu pedido a ${elegida.nombre}` : "Todavía no hay desafíos"}</p>
      </div>
      <h3>¿A qué marca le pedimos el primero?</h3>
      <div className="pedir">
        {marcas.map((m) => (
          <ParaPedir key={m.id} marca={m} pedida={estaPedida(mis, m.id)} tocar={() => tocar(m)} />
        ))}
      </div>
      <p className="suave">A la marca le mostramos cuánta gente lo pidió, no quién.</p>
      <h3>Cómo van a ser</h3>
      <ol className="pasos">
        <li>Comprás el producto y escaneás el ticket</li>
        <li>Subís un video a Instagram o TikTok</li>
        <li>La marca elige, y el premio entero es para vos</li>
      </ol>
    </>
  );
}
