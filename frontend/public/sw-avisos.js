/*
  El service worker de los avisos (openspec aviso-de-promo-bancaria). Hace dos
  cosas: mostrar el aviso que llega y abrir la app al tocarlo. No atiende los
  pedidos de la pagina ni guarda nada en cache: no puede dejar a nadie con una
  version vieja de la app. Se registra al activar el aviso, no al entrar.
*/
const INICIO = "/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// Todo push muestra un aviso, aunque venga roto: si no, Safari saca el permiso.
self.addEventListener("push", (e) => {
  let datos = {};
  try {
    datos = (e.data && e.data.json()) || {};
  } catch {
    // Sin datos legibles, el aviso generico.
  }
  e.waitUntil(
    self.registration.showNotification(datos.titulo || "Changuito", {
      body: datos.cuerpo || "Hay una promo para mirar.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "aviso-de-promo",
      data: { url: datos.url },
    }),
  );
});

// Solo se abren direcciones de la propia app con un aviso.
function destino(url) {
  return typeof url === "string" && url.startsWith("/?aviso=") ? url : INICIO;
}

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = destino(e.notification.data && e.notification.data.url);
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      // Con la app abierta se le pide que vaya, sin cargarla de nuevo; si no, se abre.
      const abierta = ventanas.find((v) => new URL(v.url).origin === self.location.origin);
      if (!abierta) return self.clients.openWindow(url);
      abierta.postMessage({ tipo: "abrir-aviso", url });
      return abierta.focus();
    }),
  );
});
