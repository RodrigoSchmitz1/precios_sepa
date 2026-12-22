import { lazy } from "react";

/*
  La ficha de la promo trae Motion, que no va en la descarga inicial: se baja
  cuando el navegador queda libre despues de pintar Inicio (openspec
  estilo-nuevo-e-inicio). Si se toca antes, aparece sin crecer.
*/
let cargada = false;

export const cargarFicha = () =>
  import("./FichaDePromo").then((modulo) => {
    cargada = true;
    return modulo;
  });

export const fichaCargada = () => cargada;

export const FichaDePromo = lazy(cargarFicha);
