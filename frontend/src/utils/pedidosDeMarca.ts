/*
  La cola de los pedidos de desafio: de a uno y separados, para que dos marcas no
  lleguen juntas. Lo que no se pudo mandar espera a otra visita o a que vuelva la
  conexion, sin error en pantalla.
*/
import { mandarPedido } from "../api/marcas";
import { guardarMarcas, leerMarcas, type Pedido } from "./misMarcas";

/** Se espera antes de mandar (da tiempo a arrepentirse) y entre uno y otro. */
export const PAUSA_MS = 4000;

let reloj: ReturnType<typeof setTimeout> | undefined;
let mandando = false;
let escuchando = false;

const pendiente = () => leerMarcas().pedidos.find((p) => p.estado !== "mandado");

function cambiar(id: string, hacer: (p: Pedido) => Pedido | null) {
  const d = leerMarcas();
  const pedidos = d.pedidos.flatMap((p) => {
    if (p.id !== id) return [p];
    const queda = hacer(p);
    return queda ? [queda] : [];
  });
  guardarMarcas({ ...d, pedidos });
}

async function mandarUno(): Promise<void> {
  const pedido = pendiente();
  if (!pedido || mandando) return;
  mandando = true;
  const sacar = pedido.estado === "por-sacar";
  cambiar(pedido.id, (p) => ({ ...p, intentado: true }));
  const resultado = await mandarPedido(pedido.id, pedido.numero, sacar);
  mandando = false;
  // "despues": sin red, apagado o con el tope lleno.
  if (resultado === "despues") return;
  cambiar(pedido.id, (p) => {
    // Cambio de idea mientras viajaba: queda para la proxima vuelta.
    if ((p.estado === "por-sacar") !== sacar) return p;
    return resultado === "ok" && !sacar ? { ...p, estado: "mandado" } : null;
  });
  if (pendiente()) programarPedidos();
}

export function programarPedidos(): void {
  if (!escuchando) {
    escuchando = true;
    window.addEventListener("online", programarPedidos);
  }
  clearTimeout(reloj);
  reloj = setTimeout(() => void mandarUno(), PAUSA_MS);
}
