import { normalizar } from "../texto";
import type { PreguntaId } from "./consejos";
import { entender } from "./preguntas";

/*
  Que hacer con lo que se le dijo al ayudante (openspec ayudante-fitness). Todo en
  el telefono: una pregunta conocida se responde; lo demas es comida para anotar,
  que la persona revisa antes de mandarla a leer.
*/

export type Pedido = { tipo: "preguntar"; pregunta: PreguntaId } | { tipo: "anotar"; texto: string };

const ES_ANOTAR = /^(anot|apunt|sum|agreg|carg|comi |me comi|desayune|almorce|merende|cene|tome )/;

export function entenderPedido(dicho: string): Pedido {
  if (!ES_ANOTAR.test(normalizar(dicho))) {
    const r = entender(dicho);
    if (r.tipo === "una") return { tipo: "preguntar", pregunta: r.id };
  }
  // "Anotá dos huevos" -> "dos huevos": la orden no es parte de la comida.
  const texto = dicho.replace(/^\s*(anot|apunt|sum|agreg|carg)\S*\s+/i, "").trim();
  return { tipo: "anotar", texto };
}
