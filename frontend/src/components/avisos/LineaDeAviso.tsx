import { useEffect, useState, type ReactNode } from "react";
import { Bell, BellRing } from "lucide-react";
import Icono from "../Icono";
import HojaDeAviso, { type VistaDeAviso } from "./HojaDeAviso";
import { comoSeCobra, diaDe, enSuperCon, porcentaje } from "./textos";
import { useHoja } from "../../contexto/useHoja";
import type { useAvisoDePromo } from "../../contexto/useAvisoDePromo";
import { activarAviso } from "../../utils/avisoAcciones";
import { soporteDeAvisos } from "../../utils/avisoDelTelefono";

/*
  La linea del mejor dia en Inicio (openspec aviso-de-promo-bancaria): que dia,
  cuanto, donde y con que, y el boton para que el telefono avise. Con la funcion
  apagada no se dibuja nada, salvo para apagar un aviso que ya estaba prendido.
*/
const BOTON = "ml-auto flex min-h-11 shrink-0 items-center gap-1.5 rounded-[14px] bg-marca px-3.5 text-[15px] font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97] disabled:opacity-60";

function Frase({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <p className="min-w-[5.5em] flex-1 text-base font-extrabold leading-tight tracking-[-0.015em] text-tinta">
      {titulo}
      {children && <span className="mt-0.5 block text-[13px] font-semibold tracking-normal text-tinta-media">{children}</span>}
    </p>
  );
}

export default function LineaDeAviso({ datos }: { datos: ReturnType<typeof useAvisoDePromo> }) {
  const { estado, aviso, proximo, datos: aGuardar, zona } = datos;
  const { hoja, abrir, cerrar } = useHoja();
  const [vista, setVista] = useState<VistaDeAviso>("activar");
  const [marcha, setMarcha] = useState<"quieta" | "activando" | "error">("quieta");
  // El permiso se puede cambiar en Ajustes del telefono: al volver se mira de nuevo.
  const [, setVuelta] = useState(0);
  useEffect(() => {
    const volver = () => setVuelta((n) => n + 1);
    document.addEventListener("visibilitychange", volver);
    return () => document.removeEventListener("visibilitychange", volver);
  }, []);

  const apagada = estado !== null && !estado.activo;
  // Sin saber si esta prendida (sin conexion), solo se muestra lo que ya estaba activo.
  if (!proximo || !zona || (!aviso.activo && (!estado || apagada))) return null;

  const abrirEn = (cual: VistaDeAviso) => {
    setVista(cual);
    if (hoja !== "aviso") abrir("aviso");
  };

  function activar() {
    if (!estado?.clavePublica || !aGuardar) {
      setMarcha("error");
      return;
    }
    // La promesa arranca en el toque: el permiso del telefono lo exige.
    const pedido = activarAviso(estado.clavePublica, aGuardar);
    cerrar();
    setMarcha("activando");
    void pedido.then(
      (r) => setMarcha(r === "error" ? "error" : "quieta"),
      () => setMarcha("error"),
    );
  }

  const soporte = soporteDeAvisos();
  const { elegida, esHoy, yaAvisado } = proximo;
  const sinBancos = (datos.tarjetas.entidades.length === 0);
  const puesta = aviso.activo && !apagada && soporte === "ok";

  const campana = (etiqueta: string) => (
    <button type="button" onClick={() => abrirEn("ajustes")} aria-label={etiqueta} className="ml-auto grid size-11 shrink-0 place-items-center rounded-[14px] bg-papel-hundido text-marca">
      <Icono de={puesta ? BellRing : Bell} />
    </button>
  );
  const boton = (texto: string, alTocar: () => void, apagado = false) => (
    <button type="button" onClick={alTocar} disabled={apagado} className={BOTON}>
      <Icono de={Bell} tam={20} />
      {texto}
    </button>
  );

  const dia = elegida && (
    <div className="w-[58px] shrink-0 text-center">
      <span className="block text-[13px] font-bold leading-none text-tinta-media">{esHoy ? "hoy" : diaDe(elegida.fecha)}</span>
      <span className="cifra mt-1 block text-[38px] leading-[0.86] text-marca">{porcentaje(elegida.promo.porcentaje)}%</span>
    </div>
  );

  let contenido: ReactNode;
  if (marcha === "error") {
    contenido = (
      <>
        <Frase titulo="No se pudo activar el aviso">Revisá la conexión.</Frase>
        {boton("Reintentar", activar)}
      </>
    );
  } else if (apagada) {
    contenido = (
      <>
        <Frase titulo="Los avisos están en pausa">Lo guardado se puede borrar.</Frase>
        {campana("Cambiar o apagar el aviso")}
      </>
    );
  } else if (sinBancos) {
    contenido = (
      <>
        <span aria-hidden="true" className="cifra w-[58px] shrink-0 text-center text-[52px] leading-[0.86] text-marca">%</span>
        <Frase titulo="¿Con qué pagás?">{soporte === "sin-avisos" ? "Te decimos qué día te conviene" : "Te avisamos qué día te conviene"}</Frase>
        {boton("Elegir", () => abrirEn("bancos"))}
      </>
    );
  } else if (!elegida) {
    contenido = (
      <>
        <Frase titulo="Con lo que elegiste no hay promos esta semana">{puesta ? "Te avisamos cuando haya una" : "Podés cambiar con qué pagás o dónde comprás"}</Frase>
        {campana(puesta ? "Aviso prendido. Cambiarlo" : "Cambiar con qué pagás o dónde comprás")}
      </>
    );
  } else if (soporte === "negado") {
    contenido = (
      <>
        {dia}
        <Frase titulo={enSuperCon(elegida)}>Los avisos están apagados en tu teléfono</Frase>
        {boton("Prender", () => abrirEn("permiso"))}
      </>
    );
  } else if (puesta) {
    const cuando = yaAvisado ? "Ya te avisamos" : `Te avisamos ${esHoy ? "hoy" : `el ${diaDe(elegida.fecha)}`} a las 9`;
    contenido = (
      <>
        {dia}
        <Frase titulo={enSuperCon(elegida)}>{cuando}</Frase>
        {campana("Aviso prendido. Cambiarlo")}
      </>
    );
  } else {
    contenido = (
      <>
        {dia}
        <Frase titulo={enSuperCon(elegida)}>{comoSeCobra(elegida.promo.tipo)}</Frase>
        {soporte !== "sin-avisos" &&
          boton(marcha === "activando" ? "Activando…" : "Avisame", () => abrirEn(soporte === "iphone-sin-icono" ? "iphone" : "activar"), marcha === "activando")}
      </>
    );
  }

  return (
    <>
      <div role="status" data-linea-de-aviso className="flex flex-wrap items-center gap-3.5 border-b border-linea bg-papel px-5 py-3.5 max-[350px]:gap-2.5 max-[350px]:px-4">
        {contenido}
      </div>
      {hoja === "aviso" && <HojaDeAviso datos={datos} vista={vista} alCambiarVista={setVista} alActivar={activar} onCerrar={cerrar} />}
    </>
  );
}
