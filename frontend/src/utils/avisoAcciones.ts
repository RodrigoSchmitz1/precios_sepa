/*
  Activar, mantener al dia y apagar el aviso (openspec aviso-de-promo-bancaria).
  Los pedidos al servidor van de a uno, y apagar le gana a cualquiera que este
  a medias: ese no escribe nada y lo que haya llegado a guardar se borra despues.
*/
import { borrarAviso, guardarAviso, miAviso } from "../api/avisos";
import { anotacionActual, anotarTelefono, darDeBaja, pedirPermiso, permisoDado } from "./avisoDelTelefono";
import { cambiarAviso, leerAviso, type Enviado } from "./avisoGuardado";

let cola: Promise<unknown> = Promise.resolve();
function enCola<T>(tarea: () => Promise<T>): Promise<T> {
  const turno = cola.then(tarea, tarea);
  cola = turno.catch(() => undefined);
  return turno;
}

const ordenado = (e: Enviado): Enviado => ({ bancos: [...e.bancos].sort(), segmentos: [...e.segmentos].sort(), cadenas: [...e.cadenas].sort(), dia: e.dia });
const distinto = (a: Enviado | null, b: Enviado) => !a || JSON.stringify(ordenado(a)) !== JSON.stringify(ordenado(b));

/** Responde si desde ahora no se toco apagar (tampoco en otra pestaña). */
function sinApagar(): () => boolean {
  const antes = leerAviso().apagados;
  return () => leerAviso().apagados === antes;
}

const anotarParaBorrar = (direccion: string) => cambiarAviso({ porBorrar: [...new Set([...leerAviso().porBorrar, direccion])] });

/** false si se apago antes o durante el pedido. */
async function mandar(sub: PushSubscription, datos: Enviado, sigue: () => boolean): Promise<boolean> {
  if (!sigue()) {
    // Se anoto el telefono mientras se apagaba: no tiene que quedar.
    await darDeBaja().catch(() => undefined);
    return false;
  }
  const { keys } = sub.toJSON();
  const anterior = leerAviso().direccion;
  let ultimoAviso: string | null;
  try {
    ({ ultimo_aviso: ultimoAviso } = await guardarAviso({
      direccion: sub.endpoint,
      claves: { p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" },
      ...ordenado(datos),
      reemplaza: anterior && anterior !== sub.endpoint ? anterior : null,
    }));
  } finally {
    // Aunque falle la respuesta, el servidor pudo haberlo guardado.
    if (!sigue()) anotarParaBorrar(sub.endpoint);
  }
  if (!sigue()) return false;
  cambiarAviso({ direccion: sub.endpoint, enviado: ordenado(datos), ultimoAviso, porBorrar: leerAviso().porBorrar.filter((d) => d !== sub.endpoint) });
  return true;
}

export type Activacion = "activo" | "sin-permiso" | "negado" | "error";

/** Se llama desde el toque: el permiso se pide antes de cualquier otra cosa. */
export function activarAviso(clavePublica: string, datos: Enviado): Promise<Activacion> {
  const permiso = pedirPermiso();
  const sigue = sinApagar();
  return permiso.then((respuesta) => {
    if (respuesta === "denied") return "negado" as const;
    if (respuesta !== "granted") return "sin-permiso" as const;
    return enCola(async () => {
      try {
        if (await mandar(await anotarTelefono(clavePublica), datos, sigue)) cambiarAviso({ activo: true });
        return "activo" as const;
      } catch {
        return "error" as const;
      }
    });
  });
}

/** Borra del servidor lo que quedo pendiente; lo que no se pudo queda para despues. */
export function borrarPendientes(): Promise<void> {
  return enCola(async () => {
    for (const direccion of leerAviso().porBorrar) {
      // Volver a activar la pudo haber sacado de la lista.
      if (!leerAviso().porBorrar.includes(direccion)) continue;
      try {
        await borrarAviso(direccion);
        cambiarAviso({ porBorrar: leerAviso().porBorrar.filter((d) => d !== direccion) });
      } catch {
        return;
      }
    }
  });
}

export async function apagarAviso(): Promise<void> {
  const { direccion, porBorrar, apagados } = leerAviso();
  // Primero en el telefono: desde aca la pantalla dice que esta apagado, haya o no conexion.
  cambiarAviso({ activo: false, direccion: null, enviado: null, ultimoAviso: null, porBorrar: direccion ? [...porBorrar, direccion] : porBorrar, apagados: apagados + 1 });
  try {
    await darDeBaja();
  } catch {
    // Sin baja en el telefono igual se borra del servidor, que es quien manda.
  }
  await borrarPendientes();
}

/** Guarda un cambio (bancos, super, dia) de un aviso prendido. */
export function guardarCambios(datos: Enviado): Promise<void> {
  return enCola(async () => {
    const aviso = leerAviso();
    if (!aviso.activo || !distinto(aviso.enviado, datos)) return;
    const sigue = sinApagar();
    try {
      const sub = await anotacionActual();
      if (sub) await mandar(sub, datos, sigue);
    } catch {
      // Queda distinto de lo enviado: se reintenta al volver la conexion o al abrir.
    }
  });
}

let revisado = false;
/** Ya se reviso en esta apertura de la app: de aca en mas solo van los cambios. */
export const yaSeReviso = () => revisado;
export function reiniciarRevisionParaTests() {
  revisado = false;
}

/**
 * Al abrir la app con el aviso prendido: renovar, anotar de nuevo si el telefono
 * se perdio y el permiso sigue, y traer la fecha del ultimo aviso.
 */
export function revisarAlAbrir(clavePublica: string, datos: Enviado): Promise<void> {
  revisado = true;
  return enCola(async () => {
    if (!leerAviso().activo || !permisoDado()) return;
    const sigue = sinApagar();
    const guardar = (sub: PushSubscription) => mandar(sub, datos, sigue);
    try {
      let sub = await anotacionActual();
      if (!sub) {
        if (!sigue()) return;
        sub = await anotarTelefono(clavePublica);
      }
      if (sub.endpoint !== leerAviso().direccion) return void (await guardar(sub));
      const mio = await miAviso(sub.endpoint);
      if (!sigue()) return;
      if (!mio.existe) return void (await guardar(sub));
      cambiarAviso({ ultimoAviso: mio.ultimo_aviso });
      if (distinto(leerAviso().enviado, datos)) await guardar(sub);
    } catch {
      // Sin conexion: la proxima vez.
    }
  });
}
