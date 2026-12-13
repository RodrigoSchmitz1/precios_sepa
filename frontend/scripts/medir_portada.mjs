/*
  Cuanto tarda la portada (openspec portada-rapida-en-el-celular). Se corre
  despues de cada deploy, ver DEPLOY.md.

    node scripts/medir_portada.mjs [URL]     (sin URL, produccion)

  Abre la portada a 375 px y a 1280 px, dos veces cada una con el navegador
  vacio. La primera visita paga lo que la API tenga sin calcular (en frio, si
  la instancia es nueva: recien desplegada o despues de un rato sin trafico);
  la segunda la encuentra caliente. Sale con error si en la segunda las promos
  del dia tardan mas que el umbral, o si la portada descarga algo del mapa.

  Solo lee: no toca ningun boton ni manda datos.
*/
import { chromium } from "@playwright/test";

const URL_PORTADA = process.argv[2] ?? "https://precios-sepa-api-803135877045.us-central1.run.app/";
/** Desde que se pide la pagina hasta que llegan las promos del dia. */
const UMBRAL_PROMOS_MS = 2500;
const PROMOS = "/api/promos/vidriera";
const PANTALLAS = [
  { nombre: "celular 375 px", opciones: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
  { nombre: "escritorio 1280 px", opciones: { viewport: { width: 1280, height: 800 } } },
];

const segundos = (ms) => `${(ms / 1000).toFixed(2).replace(".", ",")} s`;

async function medir(navegador, opciones) {
  const contexto = await navegador.newContext(opciones);
  const pagina = await contexto.newPage();
  const delMapa = new Set();
  const cuerpos = [];
  let estadoPromos;

  pagina.on("request", (pedido) => {
    const { hostname, pathname } = new URL(pedido.url());
    if (/(^|\.)tile\./.test(hostname) || /leaflet/i.test(pathname)) delMapa.add(pedido.url());
  });
  // Si algun dia la biblioteca queda metida en otro archivo, el nombre no alcanza.
  pagina.on("response", (respuesta) => {
    const { pathname } = new URL(respuesta.url());
    if (pathname.endsWith(PROMOS)) estadoPromos = respuesta.status();
    if (pathname.endsWith(".js")) {
      cuerpos.push(
        respuesta
          .text()
          .then((texto) => texto.includes("leaflet-tile") && delMapa.add(respuesta.url()))
          .catch(() => {}),
      );
    }
  });

  await pagina.goto(URL_PORTADA, { waitUntil: "networkidle", timeout: 60_000 });
  await Promise.all(cuerpos);
  const { carga, pedidos } = await pagina.evaluate(() => ({
    carga: performance.getEntriesByType("navigation")[0].loadEventEnd,
    pedidos: performance
      .getEntriesByType("resource")
      .filter((r) => new URL(r.name).pathname.startsWith("/api/"))
      .map((r) => {
        const { pathname, search } = new URL(r.name);
        return { pedido: pathname + search, inicio: r.startTime, duracion: r.duration, fin: r.responseEnd };
      }),
  }));
  await contexto.close();
  return { carga, pedidos, delMapa: [...delMapa], estadoPromos };
}

const fallas = [];
const navegador = await chromium.launch();
try {
  console.log(`Portada: ${URL_PORTADA}`);
  for (const { nombre, opciones } of PANTALLAS) {
    for (const visita of ["1ª visita", "2ª visita (API caliente)"]) {
      const r = await medir(navegador, opciones);
      console.log(`\n${nombre}, ${visita}: pagina cargada en ${segundos(r.carga)}`);
      console.table(
        r.pedidos.map((p) => ({
          pedido: p.pedido.length > 60 ? `${p.pedido.slice(0, 57)}...` : p.pedido,
          empieza: segundos(p.inicio),
          tardo: segundos(p.duracion),
          listo: segundos(p.fin),
        })),
      );
      const donde = `${nombre}, ${visita}`;
      const promos = r.pedidos.find((p) => new URL(p.pedido, URL_PORTADA).pathname === PROMOS);
      if (!promos || r.estadoPromos !== 200) {
        fallas.push(`${donde}: las promos del dia no llegaron (estado ${r.estadoPromos ?? "sin pedido"})`);
      } else if (visita !== "1ª visita" && promos.fin > UMBRAL_PROMOS_MS) {
        fallas.push(`${donde}: las promos tardaron ${segundos(promos.fin)}, el umbral es ${segundos(UMBRAL_PROMOS_MS)}`);
      }
      for (const url of r.delMapa) fallas.push(`${donde}: la portada descargo algo del mapa: ${url}`);
    }
  }
} finally {
  await navegador.close();
}

if (fallas.length > 0) {
  console.error(`\nFALLA:\n- ${fallas.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log(`\nBIEN: promos en menos de ${segundos(UMBRAL_PROMOS_MS)} con la API caliente y nada del mapa.`);
}
