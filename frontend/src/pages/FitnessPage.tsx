import { Suspense, lazy } from "react";
import { Link, useLocation } from "react-router";
import AyudanteDeFitness from "../components/ayudante/AyudanteDeFitness";
import EsqueletoDeFitness from "../components/fitness/EsqueletoDeFitness";
import { PESTANAS, pestanaDe } from "../components/fitness/pestanas";
import { AL_TOCAR } from "../components/fitness/toque";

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
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-tinta mb-3">Fitness</h1>
      <nav role="tablist" aria-label="Fitness" className="flex gap-1 p-1 mb-4 rounded-2xl bg-white border border-linea">
        {PESTANAS.map((p) => (
          <Link
            key={p.id}
            to={p.ruta}
            role="tab"
            aria-selected={p.id === activa}
            replace
            className={`flex-1 grid place-items-center min-h-11 rounded-xl text-sm font-semibold ${AL_TOCAR} ${
              p.id === activa ? "bg-tinta text-white" : "text-tinta-suave"
            }`}
          >
            {p.texto}
          </Link>
        ))}
      </nav>
      <AyudanteDeFitness enHoy={activa === "hoy"} />
      <div key={activa} className="aparece">
        <Suspense fallback={<EsqueletoDeFitness />}>
          {activa === "hoy" && <Hoy />}
          {activa === "progreso" && <Progreso />}
          {activa === "alimentos" && <Alimentos />}
        </Suspense>
      </div>
    </div>
  );
}

export default FitnessPage;
