import { useState } from "react";
import { Link } from "react-router";
import type { Desafio } from "../../utils/comunidad";
import { FOTOS } from "./fotos";

/* El desafio de una marca: su foto, el premio, los cupos y como se gana. */
export default function DesafioDeMarca({ desafio }: { desafio: Desafio }) {
  const [aviso, setAviso] = useState("");

  return (
    <div className="fixed inset-0 z-[1400] overflow-y-auto bg-[#0b0b12] text-[#f4f2ff]">
      <div className="sticky top-0 z-10 h-0">
        <Link
          to="/comunidad"
          viewTransition
          className="absolute left-4 top-[calc(1rem+env(safe-area-inset-top))] rounded-full bg-white/90 px-3.5 py-2.5 text-[13px] font-extrabold text-[#0b0b12]"
        >
          ← Comunidad
        </Link>
      </div>
      <div className="relative mx-auto max-w-md">
        <img src={FOTOS[desafio.id]} alt="" className="h-[52vh] w-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-50% to-[#0b0b12]" />
        <h1 className="absolute inset-x-6 bottom-0 text-5xl font-extrabold leading-[.95] tracking-tighter text-white">{desafio.premio}</h1>
      </div>
      <div className="mx-auto max-w-md px-6 pt-7 pb-16">
        <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#9d9ab5]">Ejemplo · {desafio.marca}</p>
        <p className="mt-2 text-[92px] font-extrabold leading-[.9] tracking-tighter text-[#c8ff4d] numero">{desafio.cupos}</p>
        <p className="text-[15px] leading-relaxed text-[#9d9ab5]">
          cupos para ganar {desafio.premio.toLowerCase()}. Cierra el {desafio.cierra} y ya participan {desafio.participan} personas.
        </p>
        <h2 className="mt-8 mb-2 text-[22px] font-bold tracking-tight">Cómo se gana</h2>
        <ol>
          {[
            "Comprá el producto. Tu ticket en Changuito lo comprueba.",
            "Publicá un video corto en Instagram o TikTok, mencionando a @changuito y a la marca.",
            "Pegá el link. La marca elige a quienes ganan.",
          ].map((paso, i) => (
            <li key={paso} className="flex gap-4 border-t border-white/10 py-4">
              <span aria-hidden="true" className="min-w-8 text-3xl font-extrabold leading-none tracking-tighter text-[#7c63ff]">{i + 1}</span>
              <span className="text-[15px] leading-relaxed text-[#9d9ab5]">{paso}</span>
            </li>
          ))}
        </ol>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAviso("Es un ejemplo: todavía no se pueden enviar videos.");
          }}
        >
          <input
            type="url"
            aria-label="Link de tu video"
            placeholder="https://www.instagram.com/reel/…"
            className="mt-2 w-full rounded-2xl border border-[#2b2a3a] bg-[#17161f] p-4 text-base"
          />
          <button type="submit" className="mt-3 w-full rounded-full bg-[#c8ff4d] p-4 text-base font-extrabold text-[#0b0b12]">
            Enviar mi video
          </button>
          <p role="status" className="mt-3 text-center text-sm text-[#9d9ab5]">{aviso}</p>
        </form>
      </div>
    </div>
  );
}
