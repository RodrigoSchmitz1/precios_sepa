import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Share } from "lucide-react";
import { Arriba, BOTON_TINTA } from "../components/especial/comunes";
import Icono from "../components/Icono";
import { useCuenta } from "../contexto/cuenta";
import { compartir } from "../utils/compartir";
import { crearEspecial, FallaEspecial, leerEspecial, leerMisEspeciales, linkDelEspecial, recordarEspecial, rutaDelEspecial } from "../utils/especial";
import { useSinBarra } from "../utils/pantallaSola";

/*
  Crear un gasto especial con dos datos: su nombre y el propio (openspec
  cuentas-compartidas-con-estilo-nuevo). Los demas se suman al abrir el link.
*/
const CAMPO = "min-h-[60px] w-full rounded-[17px] bg-white px-[18px] text-[19px] font-bold text-[#14122b] placeholder:font-semibold placeholder:text-[#68647f]";

export default function EspecialNuevoPage() {
  const { cuenta } = useCuenta();
  const navegar = useNavigate();
  const [nombre, setNombre] = useState("");
  const [yo, setYo] = useState(() => cuenta?.nombre?.split(" ")[0] ?? "");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const creando = useRef(false);
  const tocado = useRef(false);
  useSinBarra();

  // Sin cuenta, el nombre del ultimo gasto especial de este telefono: se lee de ahi, no se guarda aparte.
  const deLaCuenta = !!cuenta?.nombre;
  useEffect(() => {
    if (deLaCuenta) return;
    const ultimo = leerMisEspeciales().find((e) => e.yo);
    if (!ultimo) return;
    let vigente = true;
    leerEspecial(ultimo.id, ultimo.clave).then(
      (e) => {
        const mio = e.participantes.find((p) => p.id === ultimo.yo)?.nombre;
        if (vigente && mio && !tocado.current) setYo(mio);
      },
      () => undefined,
    );
    return () => {
      vigente = false;
    };
  }, [deLaCuenta]);

  const mio = yo.trim().replace(/\s+/g, " ");
  const completo = nombre.trim() !== "" && mio !== "";

  async function crear() {
    if (!completo || creando.current) return;
    creando.current = true;
    setOcupado(true);
    setError(null);
    try {
      const r = await crearEspecial(nombre.trim(), [mio]);
      recordarEspecial({ id: r.id, clave: r.clave, nombre: r.especial.nombre, yo: r.especial.participantes[0]?.id ?? null, cerrado: false });
      navegar(rutaDelEspecial(r.id, r.clave), { replace: true });
      // El navegador puede no dejar abrir el menu despues de esperar al servidor: queda el boton.
      void compartir({ titulo: r.especial.nombre, texto: `Anotemos los gastos de «${r.especial.nombre}» acá:`, url: linkDelEspecial(r.id, r.clave) }, navigator, { copiar: false });
    } catch (e) {
      setError(e instanceof FallaEspecial ? e.message : "No se pudo crear. Probá de nuevo en un rato.");
      creando.current = false;
      setOcupado(false);
    }
  }

  return (
    <section className="cielo mx-auto flex min-h-dvh max-w-xl flex-col sm:min-h-[36rem] sm:rounded-[26px]">
      <Arriba />
      <form
        className="flex flex-1 flex-col px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          void crear();
        }}
      >
        <h1 className="text-balance text-[38px] font-extrabold leading-[1.03] tracking-[-0.045em]">¿Qué van a compartir?</h1>
        <p className="mt-3 max-w-[32ch] font-semibold">Un viaje, un asado, un regalo. Va aparte de tus gastos del mes.</p>
        <label className="mt-5 grid gap-2 font-extrabold">
          Nombre
          <input value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} className={CAMPO} placeholder="Bariloche" autoComplete="off" />
        </label>
        <label className="mt-5 grid gap-2 font-extrabold">
          Tu nombre
          <input
            value={yo}
            maxLength={30}
            onChange={(e) => {
              tocado.current = true;
              setYo(e.target.value);
            }}
            className={CAMPO}
            autoComplete="given-name"
          />
        </label>
        <div className="mt-auto grid gap-2 pt-6">
          {error && (
            <p role="alert" className="rounded-2xl bg-white p-3 text-sm font-semibold text-[#14122b]">
              {error}
            </p>
          )}
          <button type="submit" disabled={!completo || ocupado} className={BOTON_TINTA}>
            <Icono de={Share} />
            {ocupado ? "Creando…" : "Crear y mandar el link"}
          </button>
          <p className="text-center text-[15px] font-semibold">Los demás se anotan solos al abrirlo.</p>
          <p className="text-center text-sm font-semibold">Se guarda en el servidor de Changuito y quien tenga el link puede ver y anotar gastos.</p>
        </div>
      </form>
    </section>
  );
}
