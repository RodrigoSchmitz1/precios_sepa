import { Navigate, useParams } from "react-router";
import AcordeonDeMarcas from "../components/comunidad/AcordeonDeMarcas";
import DesafioExpandido from "../components/comunidad/DesafioExpandido";
import { DESAFIOS_DE_EJEMPLO, ELEGIDOS_DE_EJEMPLO } from "../utils/comunidad";

/** Comunidad: las marcas que premian y a quienes eligieron. comunidad/:id es un desafio. */
export default function ComunidadPage() {
  const { "*": id } = useParams();
  if (id) {
    const desafio = DESAFIOS_DE_EJEMPLO.find((d) => d.id === id);
    return desafio ? <DesafioExpandido key={id} desafio={desafio} /> : <Navigate to="/comunidad" replace />;
  }
  return (
    <div className="-mx-5 -mt-10 bg-[#0b0b12] pb-10 text-[#f4f2ff]">
      <div className="mx-auto max-w-md">
        <header className="px-6 pt-8 pb-4">
          <p className="mb-3 inline-block rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider">Ejemplo</p>
          <h1 className="text-[46px] font-extrabold leading-[.95] tracking-tighter">
            Marcas que
            <br />
            te <span className="text-[#c8ff4d]">premian</span>
          </h1>
          <p className="mt-2.5 text-sm text-[#9d9ab5]">Comprás, probás, contás. La marca elige.</p>
        </header>
        <AcordeonDeMarcas desafios={DESAFIOS_DE_EJEMPLO} />
        <h2 className="px-6 pt-8 pb-3 text-[22px] font-bold tracking-tight">Elegidos</h2>
        <ul className="flex gap-2.5 overflow-x-auto px-6">
          {ELEGIDOS_DE_EJEMPLO.map((e) => (
            <li
              key={e.nombre}
              style={{ background: e.color }}
              className="relative flex aspect-[9/15] w-[150px] shrink-0 flex-col justify-end overflow-hidden rounded-3xl p-3.5 text-[#0b0b12]"
            >
              <span aria-hidden="true" className="absolute -top-6 -right-2 text-[170px] font-extrabold leading-none tracking-tighter opacity-20">
                {e.nombre[0]}
              </span>
              <span className="text-[26px] font-extrabold leading-none tracking-tight">{e.nombre}</span>
              <span className="mb-2.5 text-[11px] font-bold opacity-70">{e.ciudad}</span>
              <span className="border-t-2 border-[#0b0b12]/25 pt-2 text-[13px] font-extrabold leading-tight">Ganó {e.gano}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
