import type { Placa } from "./marioneta/marioneta.js";

/*
  Sin mascota la barra queda sola en el piso (openspec fitness-con-estilo-nuevo):
  los mismos discos, con el tamaño segun las calorias, dibujados de frente.
*/

const LINEA = "#1a1233";

export default function BarraSola({ placas }: { placas: Placa[] }) {
  const discos = placas.reduce<{ p: Placa; x: number; alto: number; ancho: number }[]>((ya, p) => {
    const parte = Math.min(1, p.kcal / 900);
    const antes = ya.at(-1);
    return [...ya, { p, x: antes ? antes.x + antes.ancho + 2 : 74, alto: 46 + parte * 62, ancho: 10 + parte * 9 }];
  }, []);
  return (
    <svg viewBox="-200 -70 400 140" className="absolute inset-x-0 bottom-2 w-full" role="img" aria-label="Una barra con un disco por comida">
      <rect x="-186" y="-5" width="372" height="10" rx="4" fill="#c9cad8" stroke={LINEA} strokeWidth="2" />
      {[-1, 1].map((lado) => (
        <g key={lado} transform={`scale(${lado} 1)`}>
          <rect x="62" y="-16" width="10" height="32" rx="3" fill="#a9abbd" stroke={LINEA} strokeWidth="2" />
          {discos.map(({ p, x, alto, ancho }) => (
            <rect key={p.id} x={x} y={-alto / 2} width={ancho} height={alto} rx="6" fill={p.color} stroke={LINEA} strokeWidth="2.5" />
          ))}
        </g>
      ))}
    </svg>
  );
}
