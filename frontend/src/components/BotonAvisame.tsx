import { useState } from "react";
import { Bell } from "lucide-react";
import Icono from "./Icono";
import { alternarAviso, MAXIMO_AVISOS, useAvisos, type ResultadoAviso } from "../utils/avisos";
import { hoyEnArgentina } from "../utils/gastos";
import { senal } from "../utils/senales";
import { useZona } from "../contexto/zona";

/*
  "Avisame cuando este de oferta" (openspec promos-navegables-y-mes-en-gastos).

  Es el unico lugar donde se pide un aviso: el detalle de un producto y cada
  promo de una pagina de categoria usan este boton. Cuando se enciendan las
  senales anonimas para Changuito Empresas, se instrumenta aca y en ningun
  otro lado.
*/
function BotonAvisame({
  producto,
  compacto = false,
  soloCampana = false,
}: {
  producto: { id_producto: string; descripcion: string };
  compacto?: boolean;
  soloCampana?: boolean;
}) {
  const avisos = useAvisos();
  const { zona } = useZona();
  const [problema, setProblema] = useState<Extract<ResultadoAviso, "tope" | "sin-guardar"> | null>(null);
  const activo = avisos.some((a) => a.id_producto === producto.id_producto);
  const lleno = !activo && avisos.length >= MAXIMO_AVISOS;

  function tocar() {
    const resultado = alternarAviso(producto, hoyEnArgentina());
    setProblema(resultado === "tope" || resultado === "sin-guardar" ? resultado : null);
    // Señal anonima (openspec senales-anonimas): este boton es el unico lugar donde se pide un aviso.
    if (resultado === "agregado") senal({ tipo: "aviso_pedido", id_producto: producto.id_producto }, zona);
    if (resultado === "sacado") senal({ tipo: "aviso_quitado", id_producto: producto.id_producto }, zona);
  }

  const boton = {
    type: "button" as const,
    onClick: tocar,
    "aria-pressed": activo,
    "aria-label": "Avisame cuando esté de oferta",
    title: activo ? "Tocá para dejar de avisarte" : "Te avisamos acá cuando esté en promo cerca de tu zona",
  };
  const problemas = (
    <>
      {(problema === "tope" || lleno) && problema !== "sin-guardar" && (
        <span role="status" className="basis-full text-xs text-tinta-suave">
          Llegaste al tope de {MAXIMO_AVISOS} avisos: sacá alguno desde Promos para sumar otro.
        </span>
      )}
      {problema === "sin-guardar" && (
        <span role="status" className="basis-full text-xs text-alerta">
          Este navegador no deja guardar el aviso (¿modo incógnito?).
        </span>
      )}
    </>
  );
  const campana = <Icono de={Bell} tam={compacto ? 14 : 22} className={activo ? "fill-current" : undefined} />;
  const texto = activo ? "Te avisamos" : "Avisame";

  // En el detalle el boton va en la fila de "Sumar" y el problema, debajo de la fila.
  if (!compacto) {
    return (
      <>
        <button {...boton} className="avisa">
          {campana}
          {!soloCampana && <span className="avisa-texto">{texto}</span>}
        </button>
        {problemas}
      </>
    );
  }
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        {...boton}
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border transition-colors text-xs px-2.5 py-1 min-h-[28px] ${
          activo ? "border-ahorro-borde bg-ahorro-tenue text-ahorro" : "border-linea-fuerte text-tinta-media hover:bg-papel-hundido"
        }`}
      >
        {campana}
        {texto}
      </button>
      {problemas}
    </span>
  );
}

export default BotonAvisame;
