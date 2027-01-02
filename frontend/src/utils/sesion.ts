/*
  Iniciar sesion con Google o con Apple (openspec gastos-compartidos, decision 1).

  Firebase Authentication se carga con import() recien cuando hace falta: con
  las cuentas apagadas, el SDK no se descarga. Con ventana emergente, tambien en
  el celular: la redireccion con firebaseapp.com necesita almacenamiento de
  terceros, que Safari y Chrome bloquean. Cancelar no es un error: la app sigue
  sin cuenta.

  La excepcion es el icono del iPhone: ahi la ventana se abre pero nunca
  contesta, y se entra con redireccion. Para eso authDomain es nuestro dominio y
  la API reenvia /__/auth/ a firebaseapp.com (api/reenvio_firebase.py; opcion 3
  de la guia de Firebase "signInWithRedirect best practices"). Cada dominio del
  sitio tiene que estar como URI de redireccion: https://<dominio>/__/auth/handler.

  Para el recorrido local (tarea 4.10) hay un proveedor de prueba
  (VITE_CUENTAS_PRUEBA=1) que arma tokens "prueba:<uid>:<nombre>", los que la
  API acepta solo con el almacen en memoria.
*/

import { esApp, esIconoDeIOS } from "./plataforma";

export type Proveedor = "google" | "apple";

export type Usuario = { uid: string; nombre: string };

export interface Sesion {
  /** Inicia sesion. null si la persona cancelo. */
  iniciar(proveedor: Proveedor): Promise<Usuario | null>;
  /** Lo que dejo una redireccion (ver hayVuelta). null si no se termino de entrar. */
  volver?(): Promise<Usuario | null>;
  cerrar(): Promise<void>;
  /** El token vigente; forzar=true lo renueva (despues de un 401). null sin sesion. */
  token(forzar?: boolean): Promise<string | null>;
  /** Avisa el usuario actual al empezar y en cada cambio. Devuelve con que dejar de escuchar. */
  alCambiar(aviso: (usuario: Usuario | null) => void): () => void;
}

const env = import.meta.env;

/** Las variables de Firebase son publicas: van en el bundle (no son secretos). */
export function configuracionFirebase() {
  const apiKey = env.VITE_FIREBASE_API_KEY as string | undefined;
  if (!apiKey) return null;
  return {
    apiKey,
    authDomain: esIconoDeIOS()
      ? window.location.host
      : ((env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) ?? "proyecto-precios-504221.firebaseapp.com"),
    projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? "proyecto-precios-504221",
    appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  };
}

export const esDePrueba = () => env.VITE_CUENTAS_PRUEBA === "1";

/** Apple queda listo pero oculto hasta que se configure (decision 1). */
export const appleListo = () => env.VITE_APPLE_ACTIVO === "1" || esDePrueba();

/** Se puede ofrecer la cuenta en este sitio (ademas del interruptor de la API). */
// En la app de Android no: Google no permite su ventana dentro de un WebView (openspec app-nativa).
export const hayInicioDeSesion = () => !esApp() && (esDePrueba() || configuracionFirebase() !== null);

/** Errores de Firebase que son "la persona cerro la ventana", no fallas. */
const CANCELADO = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"]);

export function esCancelacion(error: unknown): boolean {
  const codigo = (error as { code?: string } | null)?.code;
  return typeof codigo === "string" && CANCELADO.has(codigo);
}

/** El navegador no dejo abrir la ventana (pasa en los navegadores dentro de otras apps). */
export function esVentanaBloqueada(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "auth/popup-blocked";
}

/* La marca de "me fui a entrar", para reconocer la vuelta. En localStorage: el
   iPhone puede cerrar la app mientras la persona esta en Google. */
const CLAVE_VUELTA = "changuito.entrando.v1";
const VIDA_DE_LA_MARCA_MS = 10 * 60_000;
/** Cuanto se espera antes de destrabar el boton si la pagina sigue aca. */
export const ESPERA_DE_IDA_MS = 15_000;
export const ESPERA_DE_VUELTA_MS = 30_000;

export function hayVuelta(ahora = Date.now()): boolean {
  try {
    const desde = Number(window.localStorage.getItem(CLAVE_VUELTA) ?? 0);
    return desde > 0 && ahora - desde < VIDA_DE_LA_MARCA_MS;
  } catch {
    return false;
  }
}

function marcarIda(si: boolean): void {
  try {
    if (si) window.localStorage.setItem(CLAVE_VUELTA, String(Date.now()));
    else window.localStorage.removeItem(CLAVE_VUELTA);
  } catch {
    /* sin almacenamiento: se entra igual, sin volver solo a Mis gastos */
  }
}

/** No se pudo entrar, sin un codigo de Firebase que lo explique. */
export class NoSeEntro extends Error {
  code = "changuito/no-se-entro";
}

/** Corta una promesa que no contesta. */
export function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolver, rechazar) => {
    const reloj = setTimeout(() => rechazar(new NoSeEntro("sin respuesta")), ms);
    promesa.then(resolver, rechazar).finally(() => clearTimeout(reloj));
  });
}

/*
  La ida a Google. Si sale bien la pagina se descarga y esto no termina nunca.
  Si la pagina sigue o vuelve tal como estaba (atras, o se cerro la hoja que abre
  iOS), hay que destrabar el boton.
*/
function irConRedireccion(ida: () => Promise<unknown>): Promise<never> {
  return new Promise((_, rechazar) => {
    const terminar = (error: unknown) => {
      clearTimeout(reloj);
      window.removeEventListener("pageshow", alVolver);
      rechazar(error);
    };
    // persisted: el navegador mostro de nuevo la pagina guardada, o sea que se volvio sin entrar.
    const alVolver = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      marcarIda(false);
      terminar(new NoSeEntro("se volvio sin entrar"));
    };
    // Por tiempo, la marca queda: la persona puede seguir en Google.
    const reloj = setTimeout(() => terminar(new NoSeEntro("sin respuesta")), ESPERA_DE_IDA_MS);
    window.addEventListener("pageshow", alVolver);
    ida().catch((error) => {
      marcarIda(false);
      terminar(error);
    });
  });
}

type Auth = typeof import("firebase/auth");

/** El SDK real. `cargar` se puede reemplazar en los tests por un modulo simulado. */
export function sesionFirebase(cargar: () => Promise<{ auth: Auth; app: typeof import("firebase/app") }> = cargarFirebase): Sesion {
  let listo: Promise<{ sdk: Auth; instancia: import("firebase/auth").Auth }> | null = null;
  const preparar = () => {
    listo ??= cargar().then(({ auth, app }) => {
      const config = configuracionFirebase();
      if (!config) throw new Error("Falta la configuración de Firebase");
      const appFb = app.getApps()[0] ?? app.initializeApp(config);
      return { sdk: auth, instancia: auth.getAuth(appFb) };
    });
    return listo;
  };
  const usuarioDe = (u: import("firebase/auth").User | null): Usuario | null =>
    u ? { uid: u.uid, nombre: u.displayName || u.email?.split("@")[0] || "Sin nombre" } : null;

  return {
    async iniciar(proveedor) {
      const { sdk, instancia } = await preparar();
      const p = proveedor === "google" ? new sdk.GoogleAuthProvider() : new sdk.OAuthProvider("apple.com");
      if (proveedor === "apple") {
        (p as import("firebase/auth").OAuthProvider).addScope("email");
        (p as import("firebase/auth").OAuthProvider).addScope("name");
      }
      if (esIconoDeIOS()) {
        marcarIda(true);
        return irConRedireccion(() => sdk.signInWithRedirect(instancia, p));
      }
      try {
        const r = await sdk.signInWithPopup(instancia, p);
        return usuarioDe(r.user);
      } catch (error) {
        if (esCancelacion(error)) return null;
        throw error;
      }
    },
    async volver() {
      try {
        return await conLimite(
          preparar().then(async ({ sdk, instancia }) => {
            const r = await sdk.getRedirectResult(instancia);
            await instancia.authStateReady();
            return usuarioDe(r?.user ?? instancia.currentUser);
          }),
          ESPERA_DE_VUELTA_MS,
        );
      } catch (error) {
        if (esCancelacion(error)) return null;
        throw error;
      } finally {
        marcarIda(false);
      }
    },
    async cerrar() {
      const { sdk, instancia } = await preparar();
      await sdk.signOut(instancia);
    },
    async token(forzar = false) {
      const { instancia } = await preparar();
      await instancia.authStateReady();
      return instancia.currentUser ? instancia.currentUser.getIdToken(forzar) : null;
    },
    alCambiar(aviso) {
      let cancelado = false;
      let soltar = () => {};
      preparar()
        .then(({ sdk, instancia }) => {
          if (!cancelado) soltar = sdk.onAuthStateChanged(instancia, (u) => aviso(usuarioDe(u)));
        })
        .catch(() => aviso(null));
      return () => {
        cancelado = true;
        soltar();
      };
    },
  };
}

async function cargarFirebase() {
  const [app, auth] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  return { app, auth };
}

/*
  Proveedor de prueba: pide un nombre y arma el uid con el. Guarda la sesion en
  sessionStorage, asi cada pestaña (cada "telefono" del recorrido) tiene la suya.
*/
const CLAVE_PRUEBA = "changuito.sesion-prueba.v1";

export function sesionDePrueba(pedirNombre: () => string | null = () => window.prompt("Nombre de prueba")): Sesion {
  const avisos = new Set<(u: Usuario | null) => void>();
  const leer = (): Usuario | null => {
    try {
      return JSON.parse(window.sessionStorage.getItem(CLAVE_PRUEBA) ?? "null");
    } catch {
      return null;
    }
  };
  const avisar = () => avisos.forEach((a) => a(leer()));
  return {
    async iniciar() {
      const nombre = pedirNombre()?.trim();
      if (!nombre) return null;
      const usuario = { uid: nombre.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 20) || "prueba", nombre };
      window.sessionStorage.setItem(CLAVE_PRUEBA, JSON.stringify(usuario));
      avisar();
      return usuario;
    },
    async cerrar() {
      window.sessionStorage.removeItem(CLAVE_PRUEBA);
      avisar();
    },
    async token() {
      const u = leer();
      // encodeURIComponent: el token va en un encabezado HTTP, que no admite tildes.
      return u ? `prueba:${u.uid}:${encodeURIComponent(u.nombre)}` : null;
    },
    alCambiar(aviso) {
      avisos.add(aviso);
      aviso(leer());
      return () => avisos.delete(aviso);
    },
  };
}

let unica: Sesion | null = null;

/** La sesion de la app. Los tests la reemplazan con usarSesion. */
export function sesion(): Sesion {
  unica ??= esDePrueba() ? sesionDePrueba() : sesionFirebase();
  return unica;
}

export function usarSesion(s: Sesion | null): void {
  unica = s;
}
