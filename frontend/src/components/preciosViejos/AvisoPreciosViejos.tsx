import { textoDePreciosViejos } from "../../utils/cadenasDeOtroDia";

/*
  El cartel de los precios de un super que dejo de publicar (openspec
  ultimo-precio-de-un-super-ausente): va antes de su primer precio.
*/
export default function AvisoPreciosViejos({ cadena, fecha, className = "" }: { cadena: string; fecha: string; className?: string }) {
  return (
    <p role="status" className={`rounded-2xl border border-aviso/30 bg-aviso-tenue px-4 py-3 text-sm font-semibold text-tinta ${className}`}>
      {textoDePreciosViejos(cadena, fecha)}
    </p>
  );
}
