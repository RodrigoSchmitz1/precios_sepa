import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

/* El service worker de los avisos (openspec aviso-de-promo-bancaria). */
const CODIGO = readFileSync(new URL("../../public/sw-avisos.js", import.meta.url), "utf-8");
const ORIGEN = "https://changuito.test";

type Evento = { waitUntil: (p: Promise<unknown>) => void; data?: unknown; notification?: unknown };

function cargar(ventanas: { url: string; postMessage: ReturnType<typeof vi.fn>; focus: ReturnType<typeof vi.fn> }[] = []) {
  const oyentes: Record<string, (e: Evento) => void> = {};
  const self = {
    addEventListener: (tipo: string, f: (e: Evento) => void) => (oyentes[tipo] = f),
    skipWaiting: vi.fn(),
    location: { origin: ORIGEN },
    clients: { claim: vi.fn(), matchAll: vi.fn(async () => ventanas), openWindow: vi.fn(async () => null) },
    registration: { showNotification: vi.fn(async () => {}) },
  };
  new Function("self", CODIGO)(self);
  const disparar = async (tipo: string, evento: Partial<Evento>) => {
    const esperas: Promise<unknown>[] = [];
    oyentes[tipo]({ waitUntil: (p) => esperas.push(p), ...evento });
    await Promise.all(esperas);
  };
  return { self, oyentes, disparar };
}

const tocado = (url: unknown) => ({ notification: { close: vi.fn(), data: { url } } });

describe("sw-avisos.js", () => {
  it("no atiende los pedidos de la página ni usa caché", () => {
    expect(Object.keys(cargar().oyentes).sort()).toEqual(["activate", "install", "notificationclick", "push"]);
    expect(CODIGO).not.toContain("caches.");
  });

  it("todo push muestra un aviso, también uno roto", async () => {
    const { self, disparar } = cargar();
    await disparar("push", { data: { json: () => ({ titulo: "Hoy, 25 % en Coto con MODO", cuerpo: "c", url: "/?aviso=a" }) } });
    await disparar("push", { data: { json: () => { throw new Error("roto"); } } });
    await disparar("push", { data: null });
    expect(self.registration.showNotification).toHaveBeenCalledTimes(3);
    expect(self.registration.showNotification).toHaveBeenNthCalledWith(1, "Hoy, 25 % en Coto con MODO", expect.objectContaining({ body: "c", data: { url: "/?aviso=a" } }));
  });

  it("con la app cerrada la abre en la promo, una sola vez", async () => {
    const { self, disparar } = cargar();
    await disparar("notificationclick", tocado("/?aviso=coto&dia=2027-01-05"));
    expect(self.clients.openWindow).toHaveBeenCalledExactlyOnceWith("/?aviso=coto&dia=2027-01-05");
  });

  it("con la app abierta le pide que vaya, sin abrir otra", async () => {
    const ventana = { url: `${ORIGEN}/lista`, postMessage: vi.fn(), focus: vi.fn(async () => {}) };
    const { self, disparar } = cargar([ventana]);
    await disparar("notificationclick", tocado("/?aviso=coto"));
    expect(ventana.postMessage).toHaveBeenCalledExactlyOnceWith({ tipo: "abrir-aviso", url: "/?aviso=coto" });
    expect(ventana.focus).toHaveBeenCalled();
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("no abre direcciones de afuera", async () => {
    const { self, disparar } = cargar();
    await disparar("notificationclick", tocado("https://malo.com"));
    expect(self.clients.openWindow).toHaveBeenCalledWith("/");
  });
});
