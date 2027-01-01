/*
  Lo que sabe hacer el telefono con los avisos (openspec aviso-de-promo-bancaria).
  En iPhone los avisos web existen desde iOS 16.4 y solo entrando desde el icono
  del inicio; en Safari PushManager ni siquiera existe, asi que iOS se mira antes.
*/
import { esApp } from "./plataforma";

export type Soporte = "ok" | "negado" | "iphone-sin-icono" | "sin-avisos";

const SERVICE_WORKER = "/sw-avisos.js";

export function esIPhone(ua = navigator.userAgent, toques = navigator.maxTouchPoints): boolean {
  // El iPad se presenta como una Mac, pero tiene pantalla tactil.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1);
}

function iosViejo(ua = navigator.userAgent): boolean {
  const m = /OS (\d+)_(\d+)/.exec(ua);
  return !!m && (Number(m[1]) < 16 || (Number(m[1]) === 16 && Number(m[2]) < 4));
}

function desdeElIcono(): boolean {
  return (navigator as { standalone?: boolean }).standalone === true || window.matchMedia?.("(display-mode: standalone)").matches === true;
}

export function soporteDeAvisos(): Soporte {
  // La app de Android usa otro sistema de avisos: queda afuera de este cambio.
  if (esApp()) return "sin-avisos";
  if (esIPhone()) {
    if (iosViejo()) return "sin-avisos";
    if (!desdeElIcono()) return "iphone-sin-icono";
  }
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "sin-avisos";
  return Notification.permission === "denied" ? "negado" : "ok";
}

export const permisoDado = () => "Notification" in window && Notification.permission === "granted";

/** Solo en respuesta a un toque: el iPhone no acepta otra cosa. */
export const pedirPermiso = () => Notification.requestPermission();

function bytes(base64: string): Uint8Array<ArrayBuffer> {
  const texto = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(texto, (c) => c.charCodeAt(0));
}

/** La anotacion de este telefono en el servicio de avisos, si la hay. */
export async function anotacionActual(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registro = await navigator.serviceWorker.getRegistration(SERVICE_WORKER);
  return (await registro?.pushManager.getSubscription()) ?? null;
}

export async function anotarTelefono(clavePublica: string): Promise<PushSubscription> {
  await navigator.serviceWorker.register(SERVICE_WORKER);
  const registro = await navigator.serviceWorker.ready;
  return (
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(clavePublica) }))
  );
}

export async function darDeBaja(): Promise<void> {
  await (await anotacionActual())?.unsubscribe();
}
