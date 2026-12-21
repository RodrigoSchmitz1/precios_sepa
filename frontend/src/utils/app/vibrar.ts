import { esApp } from "../plataforma";

/*
  Una vibracion corta al tocar lo importante (guia del rediseño). Solo en la app
  de Android: en la web, y sobre todo en el iPhone, no hace nada. El plugin se
  baja recien dentro de la app, asi la web no lo descarga. Si falla, no pasa nada.
*/
export async function vibrar(tipo: "toque" | "exito" = "toque"): Promise<void> {
  if (!esApp()) return;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
    if (tipo === "exito") await Haptics.notification({ type: NotificationType.Success });
    else await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Sin vibracion: el gesto funciona igual.
  }
}
