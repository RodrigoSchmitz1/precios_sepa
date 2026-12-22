import { useRef, type PointerEvent } from "react";
import { nombreDelMes, ultimaCuota, type CuotaDelMes, type MesAPagar } from "../../utils/tarjetaCredito";
import { colorDeCompra } from "./colorDeCompra";
import { pesosYDolares } from "./formato";

/*
  Los meses en bloques (openspec gastos-y-tarjetas-con-estilo-nuevo): una columna
  por mes y un bloque por compra, con el alto segun los pesos y el mismo color en
  todos los meses. Las que terminan mas tarde van abajo. Los dolares no suman a
  los bloques: un mes solo en dolares lleva una marca.
*/
export const ALTO_DE_MESES = 138;
const MAXIMO_BLOQUES = 8;

function bloques(cuotas: CuotaDelMes[]) {
  const enPesos = cuotas.filter((q) => q.consumo.moneda === "ARS"); // ya vienen de mayor a menor
  const sueltas = enPesos.length > MAXIMO_BLOQUES ? enPesos.slice(0, MAXIMO_BLOQUES - 1) : enPesos;
  const juntas = enPesos.slice(sueltas.length).reduce((s, q) => s + q.monto, 0);
  const ordenadas = sueltas
    .slice()
    .sort((a, b) => ultimaCuota(a.consumo).localeCompare(ultimaCuota(b.consumo)))
    .map((q) => ({ clave: q.consumo.id, monto: q.monto, color: colorDeCompra(q.consumo.id) }));
  return juntas > 0 ? [{ clave: "otras", monto: juntas, color: "rgb(255 255 255 / 0.45)" }, ...ordenadas] : ordenadas;
}

export default function Meses({ meses, mesActual, elegido, onElegir }: { meses: MesAPagar[]; mesActual: string; elegido: string; onElegir: (mes: string) => void }) {
  const fila = useRef<HTMLUListElement>(null);
  const tocando = useRef(false);
  const maximo = Math.max(...meses.map((m) => m.pesos), 1);
  const anio = Number(mesActual.slice(0, 4));

  const elegirEn = (e: PointerEvent) => {
    const columnas = [...fila.current!.children] as HTMLElement[];
    const i = columnas.findIndex((c) => e.clientX < c.getBoundingClientRect().right);
    const mes = meses[i < 0 ? meses.length - 1 : i]?.mes;
    if (mes && mes !== elegido) onElegir(mes);
  };

  return (
    <ul
      ref={fila}
      aria-label="Meses"
      className="flex touch-pan-y items-end gap-[3px]"
      onPointerDown={(e) => {
        tocando.current = true;
        elegirEn(e);
      }}
      onPointerMove={(e) => tocando.current && elegirEn(e)}
      onPointerUp={() => void (tocando.current = false)}
      onPointerCancel={() => void (tocando.current = false)}
      onPointerLeave={() => void (tocando.current = false)}
    >
      {meses.map((m) => {
        const nombre = nombreDelMes(m.mes, anio);
        const este = m.mes === elegido;
        const soloDolares = m.pesos <= 0 && m.dolares > 0;
        const corto = nombre.slice(0, 3);
        return (
          <li key={m.mes} className="min-w-0 max-w-14 flex-1">
            <button
              type="button"
              aria-pressed={este}
              // Empieza por lo que se ve, para que quien dicta "feb" lo encuentre.
              aria-label={`${soloDolares ? "US$ " : ""}${corto} · ${nombre}: ${pesosYDolares(m.pesos, m.dolares)}`}
              onClick={() => onElegir(m.mes)}
              className={`flex w-full flex-col items-stretch justify-end gap-[2px] rounded-lg px-[1px] pt-1 pb-1.5 ${este ? "bg-white/15" : ""}`}
              style={{ minHeight: ALTO_DE_MESES + 30 }}
            >
              {soloDolares && (
                <span data-solo-dolares className="text-center text-[10px] font-extrabold">
                  US$
                </span>
              )}
              {bloques(m.cuotas).map((b) => {
                const alto = Math.max(4, Math.round((b.monto / maximo) * ALTO_DE_MESES));
                return <span key={b.clave} data-bloque={b.clave} data-alto={alto} className="block rounded-[4px]" style={{ height: alto, background: b.color }} />;
              })}
              <span className={`mt-1 block text-center text-[11px] capitalize ${este ? "font-extrabold" : "font-semibold text-white/80"}`}>{corto}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
