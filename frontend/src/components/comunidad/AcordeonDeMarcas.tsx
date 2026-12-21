import { useState } from "react";
import { useNavigate } from "react-router";
import type { Desafio } from "../../utils/comunidad";
import { vibrar } from "../../utils/app/vibrar";
import { FOTOS } from "./fotos";

/*
  Las marcas como franjas de foto: tocar una la abre; tocar la abierta entra al
  desafio. Adaptado de "Interactive Image Accordion" (21st.dev, minhxthanh), con
  toque ademas del mouse.
*/
export default function AcordeonDeMarcas({ desafios }: { desafios: Desafio[] }) {
  const [abierta, setAbierta] = useState(0);
  const navegar = useNavigate();

  return (
    <div className="flex gap-2 h-[430px] px-3.5">
      {desafios.map((d, i) => {
        const activa = i === abierta;
        return (
          <button
            key={d.id}
            type="button"
            aria-expanded={activa}
            aria-label={activa ? `Participar en ${d.premio}, de ${d.marca}` : `Ver ${d.marca}`}
            onClick={() => {
              if (!activa) return setAbierta(i);
              void vibrar();
              navegar(`/comunidad/${d.id}`, { viewTransition: true });
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setAbierta(i);
            }}
            className={`relative min-w-0 overflow-hidden rounded-[26px] text-left text-white transition-[flex-grow,flex-basis] duration-700 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none ${activa ? "grow basis-0" : "grow-0 shrink-0 basis-[46px]"}`}
          >
            <img src={FOTOS[d.id]} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-black/85" />
            <span
              aria-hidden="true"
              className={`absolute bottom-24 left-1/2 -translate-x-1/2 rotate-90 whitespace-nowrap text-[15px] font-bold transition-opacity ${activa ? "opacity-0" : ""}`}
            >
              {d.marca}
            </span>
            <span
              aria-hidden="true"
              className={`absolute bottom-4 left-4 block w-[148px] transition duration-300 motion-reduce:transition-none ${activa ? "opacity-100 delay-200" : "translate-y-3 opacity-0"}`}
            >
              <span className="block text-[11px] font-extrabold uppercase tracking-[.14em] text-[#c8ff4d]">{d.marca}</span>
              <span className="mt-1.5 mb-2.5 block text-2xl font-extrabold leading-none tracking-tight">{d.premio}</span>
              <span className="inline-block rounded-full bg-white px-4 py-2.5 text-[13px] font-extrabold text-[#0b0b12]">Participar →</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
