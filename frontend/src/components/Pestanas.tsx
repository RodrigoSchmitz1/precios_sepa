import { NavLink } from "react-router";

/*
  "Gastos" y "Tarjetas", una al lado de la otra (openspec
  gastos-y-tarjetas-con-estilo-nuevo). Son direcciones: "atras" y los enlaces
  directos andan.
*/
export default function Pestanas({ sobreNoche = false }: { sobreNoche?: boolean }) {
  return (
    <nav aria-label="Gastos y tarjetas" className="mb-1 flex gap-4">
      {(
        [
          ["/gastos", "Gastos"],
          ["/tarjeta", "Tarjetas"],
        ] as const
      ).map(([ruta, nombre]) => (
        <NavLink
          key={ruta}
          to={ruta}
          className={({ isActive }) =>
            `inline-flex min-h-11 items-center text-[27px] font-extrabold tracking-[-0.035em] ${
              sobreNoche ? (isActive ? "text-white" : "text-white/60") : isActive ? "text-tinta" : "text-tinta-media/80"
            }`
          }
        >
          {nombre}
        </NavLink>
      ))}
    </nav>
  );
}
