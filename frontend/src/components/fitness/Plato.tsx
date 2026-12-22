import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { urlFoto } from "../../utils/urlFoto";
import Icono from "../Icono";

/* La foto de un producto sobre un plato redondo; sin foto, un icono del mismo tamaño. */
export default function Plato({ id }: { id: string }) {
  const [fallo, setFallo] = useState(false);
  return (
    <span className="fit-plato" aria-hidden="true">
      {fallo ? <Icono de={UtensilsCrossed} /> : <img src={urlFoto(id)} alt="" loading="lazy" decoding="async" onError={() => setFallo(true)} />}
    </span>
  );
}
