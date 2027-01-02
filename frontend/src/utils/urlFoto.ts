/*
  La direccion de la foto de un producto, servida por la API desde los
  catalogos de los super o sus genericas (openspec diseno-v2). Vive aparte del cliente de la API para que los
  tests que reemplazan ese cliente no tengan que conocerla.
*/
const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

// El telefono guarda 7 dias cada foto y 1 dia el "no hay". Subir este numero
// cuando cambie que foto le toca a un producto, para que se vea en el momento.
const VERSION = 2;

/** lado: 480 pide la mediana, para las destacadas de Inicio (openspec inicio-con-promos-destacadas). */
export function urlFoto(idProducto: string, lado?: 480): string {
  return `${API_BASE}/fotos/${encodeURIComponent(idProducto)}?${lado ? `lado=${lado}&` : ""}v=${VERSION}`;
}
