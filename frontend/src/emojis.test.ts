/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
  Los iconos son de un solo juego (openspec estilo-nuevo-e-inicio). Estos
  archivos todavia tienen emojis: se van cuando le toque a su pantalla. La lista
  solo se achica: no se agrega nada nuevo.
*/
const TODAVIA_CON_EMOJIS: string[] = [
  "components/BloqueAvisos.tsx",
  "components/BotonAvisame.tsx",
  "components/BotonDeTicket.tsx",
  "components/BotonEscanear.tsx",
  "components/ConfirmarCompraOnline.tsx",
  "components/DatosAnonimos.tsx",
  "components/EmpezarConCanastaBasica.tsx",
  "components/LlevarAlSuper.tsx",
  "components/OtrasOpcionesHoy.tsx",
  "components/PreguntaZona.tsx",
  "components/Presentacion.tsx",
  "components/PromosCercaDelProducto.tsx",
  "components/TuLista.tsx",
  "components/VidrieraPromos.tsx",
  "components/comidas/Anotar.tsx",
  "components/comidas/ContarConPalabras.tsx",
  "components/comidas/FormularioProducto.tsx",
  "components/especial/TusEspeciales.tsx",
  "components/gastos/AnotarMonto.tsx",
  "components/gastos/CargarTicket.tsx",
  "components/gastos/ParaTuProximaCompra.tsx",
  "components/gastos/PresupuestoDelMes.tsx",
  "components/gastos/TicketDeComercio.tsx",
  "components/gastos/TicketGuardado.tsx",
  "components/tarjeta/ConsumoGuardado.tsx",
  "components/tarjeta/TusTarjetas.tsx",
  "pages/GastosPage.tsx",
  "pages/InflacionPage.tsx",
  "pages/ListaPage.tsx",
  "pages/MismoProductoPage.tsx",
  "pages/PromosRubroPage.tsx",
  "pages/PromosSuperPage.tsx",
  "pages/QuienGanaPage.tsx",
  "pages/TuMesPage.tsx",
  "utils/cifrasPortada.ts",
  "utils/compartir.ts",
  "utils/fueraDelSuper.ts",
  "utils/iconosRubro.ts",
  "utils/rubrosNoSuper.ts",
  "utils/tuMes.ts",
];

// Los pictogramas de Unicode, sin © ® ™ y ‼ ⁉, que son texto comun.
const EMOJI = /(?![©®™‼⁉])\p{Extended_Pictographic}/u;

const conEmojis = readdirSync("src", { recursive: true, encoding: "utf8" })
  .map((a) => a.replaceAll("\\", "/"))
  .filter((a) => /\.tsx?$/.test(a) && !/\.test\.tsx?$/.test(a))
  .filter((a) => EMOJI.test(readFileSync(`src/${a}`, "utf8")))
  .sort();

describe("emojis", () => {
  it("ningún archivo fuera de la lista tiene emojis: usá un icono de Lucide con <Icono>", () => {
    expect(conEmojis.filter((a) => !TODAVIA_CON_EMOJIS.includes(a))).toEqual([]);
  });

  it("un archivo que ya no tiene emojis sale de la lista", () => {
    expect(TODAVIA_CON_EMOJIS.filter((a) => !conEmojis.includes(a))).toEqual([]);
  });
});
