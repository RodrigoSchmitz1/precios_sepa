/*
  La casa del hogar (openspec cuentas-compartidas-con-estilo-nuevo, decision 14):
  una ventana prendida por persona, con su inicial. Cuatro ventanas hasta cuatro
  personas y ocho hasta el tope de un hogar. Los estilos estan en index.css.
*/
export default function Casa({ luces, etiqueta }: { luces: string[]; etiqueta: string }) {
  const ocho = luces.length > 4;
  const ancho = ocho ? 46 : 66;
  const columnas = ocho ? [90, 144, 198, 252] : [112, 212];
  const ventanas = [118, 202].flatMap((y) => columnas.map((x) => ({ x, y })));
  return (
    <svg className="casa mt-2 block h-[292px] w-full" viewBox="40 0 310 296" role="img" aria-label={etiqueta}>
      <path d="M268 60V22h32v66" fill="#8570ff" />
      <path d="M80 100h230v196H80z" fill="#5b3df5" />
      <path d="M195 14 336 108H54z" fill="#ff7657" />
      {ventanas.map(({ x, y }, i) => (
        <g key={i} className={i < luces.length ? "casa-prendida" : undefined}>
          <rect x={x} y={y} width={ancho} height="66" rx="5" fill="#2b2170" />
          <rect className="casa-luz" x={x} y={y} width={ancho} height="66" rx="5" fill="#ffc83d" />
          <text className="casa-inicial" x={x + ancho / 2} y={y + 41} textAnchor="middle" fontSize="21" fontWeight="800" fill="#14122b">
            {(luces[i] ?? "").charAt(0).toLocaleUpperCase("es")}
          </text>
        </g>
      ))}
      <path d="M0 294.5h400" stroke="#8570ff" strokeWidth="3" />
    </svg>
  );
}
