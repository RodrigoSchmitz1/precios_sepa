import { Suspense, lazy, useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router";
import AyudanteDeFitness from "../components/ayudante/AyudanteDeFitness";
import EsqueletoDeFitness from "../components/fitness/EsqueletoDeFitness";
import { PESTANAS, pestanaDe } from "../components/fitness/pestanas";
import { AL_TOCAR } from "../components/fitness/toque";
import { ColorDeFitness } from "../components/fitness/colorDeFitness";
import { cargarLetra } from "../components/fitness/letra";
import "../components/fitness/fitness.css";

/*
  Fitness (openspec seccion-fitness): una sola puerta para todo lo de comida.
  Tres pestañas con direccion propia: /fitness (Hoy), /fitness/progreso y
  /fitness/alimentos. Cada una se descarga recien al abrirla.
*/

const Hoy = lazy(() => import("../components/fitness/Hoy"));
const Progreso = lazy(() => import("../components/fitness/Progreso"));
const Alimentos = lazy(() => import("../components/fitness/Alimentos"));

function FitnessPage() {
  const { pathname } = useLocation();
  const activa = pestanaDe(pathname);
  // El color del texto sobre la pestaña abierta: las pestañas van encima.
  const [sobre, setSobre] = useState("#17142e");
  useEffect(cargarLetra, []);
  return (
    // En el celular va de borde a borde, pegado al encabezado.
    <div className="fit-raiz max-w-2xl -mx-5 sm:mx-auto first:-mt-10 sm:first:mt-0">
      <h1 className="sr-only">Fitness</h1>
      <AyudanteDeFitness enHoy={activa === "hoy"}>
        <nav role="tablist" aria-label="Fitness" className="fit-tabs" style={{ "--sobre-tabs": sobre } as CSSProperties}>
          {PESTANAS.map((p) => (
            <Link key={p.id} to={p.ruta} role="tab" aria-selected={p.id === activa} replace className={AL_TOCAR}>
              {p.texto}
            </Link>
          ))}
        </nav>
        {/* Sin .aparece: un transform en los padres desacomoda las hojas. */}
        <ColorDeFitness.Provider value={setSobre}>
          <div key={activa}>
            <Suspense fallback={<EsqueletoDeFitness pestana={activa} />}>
              {activa === "hoy" && <Hoy />}
              {activa === "progreso" && <Progreso />}
              {activa === "alimentos" && <Alimentos />}
            </Suspense>
          </div>
        </ColorDeFitness.Provider>
      </AyudanteDeFitness>
    </div>
  );
}

export default FitnessPage;
