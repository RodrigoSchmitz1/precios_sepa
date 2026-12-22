/*
  Los datos y las acciones de Comunidad, en memoria (openspec
  comunidad-como-red-social): duran la visita, no se mandan a ningun servidor y
  al recargar vuelve el ejemplo. Cuando haya una marca, esto lo llena la API.
*/
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ContextoComunidad, type Comunidad, type DesafioDeHoy } from "./contexto";
import { EJEMPLOS, type Desafio, type Ejemplos, type Publicacion } from "./ejemplos";
import { recordar, recuperar } from "./memoria";
import { hoyEnBuenosAires, sumarDias } from "./reglas";

type Estado = {
  siguiendo: string[];
  mudas: string[];
  avisos: boolean;
  vistos: string[];
  gustadas: number[];
  muestraCompra: boolean;
  nuevas: Publicacion[];
  recien: number | null;
  cargado: boolean;
  aviso: boolean;
};

const inicial = (e: Ejemplos): Estado => ({
  siguiendo: e.siguiendo,
  mudas: [],
  avisos: true,
  vistos: [],
  gustadas: [],
  muestraCompra: false,
  nuevas: [],
  recien: null,
  cargado: false,
  aviso: false,
});

const alternar = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

export default function ProveedorComunidad({ ejemplos = EJEMPLOS, children }: { ejemplos?: Ejemplos; children: ReactNode }) {
  const [hoy] = useState(() => hoyEnBuenosAires());
  const [estado, setEstado] = useState<Estado>(() => recuperar<Estado>(ejemplos) ?? inicial(ejemplos));
  useEffect(() => {
    recordar(ejemplos, estado);
  }, [ejemplos, estado]);

  const cambiar = useCallback((f: (e: Estado) => Partial<Estado>) => setEstado((e) => ({ ...e, ...f(e) })), []);

  const acciones = useMemo(
    () => ({
      seguir: (id: string) => cambiar((e) => ({ siguiendo: alternar(e.siguiendo, id) })),
      avisar: (id: string) => cambiar((e) => ({ mudas: alternar(e.mudas, id) })),
      cambiarAvisos: () => cambiar((e) => ({ avisos: !e.avisos })),
      ver: (id: string) => cambiar((e) => (e.vistos.includes(id) ? {} : { vistos: [...e.vistos, id] })),
      gustar: (id: number) => cambiar((e) => ({ gustadas: alternar(e.gustadas, id) })),
      cambiarMuestraCompra: () => cambiar((e) => ({ muestraCompra: !e.muestraCompra })),
      sumar: (desafioId: string, titulo: string, video: { link: string; red: Publicacion["red"] }) =>
        cambiar((e) => {
          const nueva: Publicacion = {
            id: 1000 + e.nuevas.length,
            personaId: ejemplos.yo.id,
            titulo: titulo.trim() || "Mi video",
            desafioId,
            red: video.red,
            link: video.link,
            meGusta: 0,
            elegida: false,
            dibujo: { alto: 136, paisaje: "ventana", persona: [16, 0.98], objeto: "mate", x: 0, y: 76, escala: 56 },
          };
          return { nuevas: [nueva, ...e.nuevas], recien: nueva.id };
        }),
      confirmado: () => cambiar(() => ({ recien: null })),
      cargarDesafio: () =>
        cambiar((e) => {
          const marcaId = ejemplos.porCargar.marcaId;
          return { cargado: true, aviso: e.siguiendo.includes(marcaId) && e.avisos && !e.mudas.includes(marcaId) };
        }),
      cerrarAviso: () => cambiar(() => ({ aviso: false })),
    }),
    [cambiar, ejemplos],
  );

  const valor = useMemo<Comunidad>(() => {
    const conFechas = (d: Desafio): DesafioDeHoy => {
      const cierra = sumarDias(hoy, d.cierraEn);
      return {
        ...d,
        faltan: d.cierraEn,
        cierra,
        elige: sumarDias(cierra, 5),
        compraFecha: d.compra ? sumarDias(hoy, -d.compra.hace) : null,
        abierto: d.cierraEn >= 0,
        participa: estado.nuevas.some((p) => p.desafioId === d.id),
      };
    };
    const desafios = [...(estado.cargado ? [ejemplos.porCargar] : []), ...ejemplos.desafios].map(conFechas);
    return {
      ...acciones,
      marcas: ejemplos.marcas,
      desafios,
      personas: ejemplos.personas,
      yo: ejemplos.yo,
      publicaciones: [...estado.nuevas, ...ejemplos.publicaciones],
      siguiendo: estado.siguiendo,
      mudas: estado.mudas,
      avisos: estado.avisos,
      vistos: estado.vistos,
      gustadas: estado.gustadas,
      muestraCompra: estado.muestraCompra,
      recien: estado.recien,
      yaCargo: estado.cargado,
      aviso: estado.aviso ? (desafios.find((d) => d.id === ejemplos.porCargar.id) ?? null) : null,
      persona: (id) => (id === ejemplos.yo.id ? ejemplos.yo : ejemplos.personas.find((p) => p.id === id)),
      marca: (id) => ejemplos.marcas.find((m) => m.id === id)!,
      desafio: (id) => desafios.find((d) => d.id === id),
    };
  }, [acciones, ejemplos, estado, hoy]);

  return <ContextoComunidad.Provider value={valor}>{children}</ContextoComunidad.Provider>;
}
