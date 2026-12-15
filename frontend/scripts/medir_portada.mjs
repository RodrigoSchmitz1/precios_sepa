/*
  Cuanto tarda la portada (openspec portada-rapida-en-el-celular). Se corre
  despues de cada deploy, ver DEPLOY.md.

    node scripts/medir_portada.mjs [URL]           (sin URL, produccion)
    node scripts/medir_portada.mjs --frio [URL]    (instancia recien levantada)

  Abre la portada a 375 px y a 1280 px, dos veces cada una con el navegador
  vacio. La primera visita paga lo que la API tenga sin calcular (en frio, si
  la instancia es nueva: recien desplegada o despues de un rato sin trafico);
  la segunda la encuentra caliente. Sale con error si en la segunda las promos
  del dia tardan mas que el umbral, o si la portada descarga algo del mapa.

  Con --frio (openspec arranque-en-frio-rapido) hace una sola visita a 375 px,
  para correrlo contra una revision que todavia no recibio visitas, y sale con
  error si el HTML o las promos del dia superan los umbrales de la primera
  visita.

  Solo lee: no toca ningun boton ni manda datos.
*/
import { chromium } from "@playwright/test";

const argumentos = process.argv.slice(2);
const EN_FRIO = argumentos.includes("--frio");
const URL_PORTADA = argumentos.find((a) => !a.startsWith("--")) ?? "https://precios-sepa-api-803135877045.us-central1.run.app/";
/** Desde que se pide la pagina hasta que llegan las promos del dia. */
const UMBRAL_PROMOS_MS = 2500;
/** Primera visita a una instancia nueva: el HTML y las promos del dia. */
const UMBRAL_FRIO_HTML_MS = 5000;
const UMBRAL_FRIO_PROMOS_MS = 10000;
const PROMOS = "/api/promos/vidriera";
/** En frio, lo que sale de los indices guardados (openspec mismo-producto-rapido-en-frio). */
const UMBRALES_FRIO_PEDIDOS_MS = {
  "/api/mismo-producto/buscar": 20000,
  "/api/canasta-personalizada/por-cadena": 22000,
};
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

  await pagina.goto(URL_PORTADA, { waitUntil: "networkidle", timeout: EN_FRIO ? 180_000 : 60_000 });
  await Promise.all(cuerpos);
  const { carga, html, tramos, pedidos } = await pagina.evaluate(() => ({
    carga: performance.getEntriesByType("navigation")[0].loadEventEnd,
    html: performance.getEntriesByType("navigation")[0].responseEnd,
    // En que se va el HTML: conectarse, esperar el primer byte y bajarlo.
    tramos: (({ domainLookupStart, connectEnd, requestStart, responseStart, responseEnd }) => ({
      conexion: connectEnd - domainLookupStart,
      espera: responseStart - requestStart,
      descarga: responseEnd - responseStart,
    }))(performance.getEntriesByType("navigation")[0]),
    pedidos: performance
      .getEntriesByType("resource")
      .filter((r) => new URL(r.name).pathname.startsWith("/api/"))
      .map((r) => {
        const { pathname, search } = new URL(r.name);
        return { pedido: pathname + search, inicio: r.startTime, duracion: r.duration, fin: r.responseEnd };
      }),
  }));
  await contexto.close();
  return { carga, html, tramos, pedidos, delMapa: [...delMapa], estadoPromos };
}

const fallas = [];
const navegador = await chromium.launch();
try {
  console.log(`Portada: ${URL_PORTADA}`);
  // En frio va una sola visita: la segunda ya no lo es.
  const pantallas = EN_FRIO ? PANTALLAS.slice(0, 1) : PANTALLAS;
  const visitas = EN_FRIO ? ["en frío"] : ["1ª visita", "2ª visita (API caliente)"];
  for (const { nombre, opciones } of pantallas) {
    for (const visita of visitas) {
      const r = await medir(navegador, opciones);
      console.log(`\n${nombre}, ${visita}: HTML en ${segundos(r.html)}, pagina cargada en ${segundos(r.carga)}`);
      console.log(
        `HTML: conexion ${segundos(r.tramos.conexion)}, espera ${segundos(r.tramos.espera)}, descarga ${segundos(r.tramos.descarga)}`,
      );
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
      } else {
        console.log(`Promos del dia listas en ${segundos(promos.fin)}`);
        const umbral = EN_FRIO ? UMBRAL_FRIO_PROMOS_MS : UMBRAL_PROMOS_MS;
        if (visita !== "1ª visita" && promos.fin > umbral) {
          fallas.push(`${donde}: las promos tardaron ${segundos(promos.fin)}, el umbral es ${segundos(umbral)}`);
        }
      }
      if (EN_FRIO && r.html > UMBRAL_FRIO_HTML_MS) {
        fallas.push(`${donde}: el HTML tardo ${segundos(r.html)}, el umbral es ${segundos(UMBRAL_FRIO_HTML_MS)}`);
      }
      for (const [ruta, umbral] of EN_FRIO ? Object.entries(UMBRALES_FRIO_PEDIDOS_MS) : []) {
        const p = r.pedidos.find((x) => new URL(x.pedido, URL_PORTADA).pathname === ruta);
        if (!p) fallas.push(`${donde}: la portada no pidio ${ruta}`);
        else if (p.fin > umbral) fallas.push(`${donde}: ${ruta} tardo ${segundos(p.fin)}, el umbral es ${segundos(umbral)}`);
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
} else if (EN_FRIO) {
  console.log(
    `\nBIEN: en frio, HTML en menos de ${segundos(UMBRAL_FRIO_HTML_MS)} y promos en menos de ${segundos(UMBRAL_FRIO_PROMOS_MS)}, la busqueda y la canasta dentro de su umbral, y nada del mapa.`,
  );
} else {
  console.log(`\nBIEN: promos en menos de ${segundos(UMBRAL_PROMOS_MS)} con la API caliente y nada del mapa.`);
}
