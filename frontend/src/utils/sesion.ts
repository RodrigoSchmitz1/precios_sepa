/*
  Iniciar sesion con Google o con Apple (openspec gastos-compartidos, decision 1).

  Firebase Authentication se carga con import() recien cuando hace falta: con
  las cuentas apagadas, el SDK no se descarga. En la computadora usa una ventana
  emergente; en el celular, redireccion, porque Safari bloquea las ventanas.
  Cancelar no es un error: la app sigue sin cuenta.

  Para el recorrido local (tarea 4.10) hay un proveedor de prueba
  (VITE_CUENTAS_PRUEBA=1) que arma tokens "prueba:<uid>:<nombre>", los que la
  API acepta solo con el almacen en memoria.
*/

export type Proveedor = "google" | "apple";

export type Usuario = { uid: string; nombre: string };

export interface Sesion {
  /** Inicia sesion. null si la persona cancelo; con redireccion la pagina se va. */
  iniciar(proveedor: Proveedor): Promise<Usuario | null>;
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
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) ?? "proyecto-precios-504221.firebaseapp.com",
    projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? "proyecto-precios-504221",
    appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  };
}

export const esDePrueba = () => env.VITE_CUENTAS_PRUEBA === "1";

/** Apple queda listo pero oculto hasta que se configure (decision 1). */
export const appleListo = () => env.VITE_APPLE_ACTIVO === "1" || esDePrueba();

/** Se puede ofrecer la cuenta en este sitio (ademas del interruptor de la API). */
export const hayInicioDeSesion = () => esDePrueba() || configuracionFirebase() !== null;

/** Celular: pantalla tactil y angosta. Ahi la ventana emergente se bloquea. */
export function usarRedireccion(): boolean {
  try {
    return window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 900;
  } catch {
    return false;
  }
}

/** Errores de Firebase que son "la persona cerro la ventana", no fallas. */
const CANCELADO = new Set(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"]);

export function esCancelacion(error: unknown): boolean {
  const codigo = (error as { code?: string } | null)?.code;
  return typeof codigo === "string" && CANCELADO.has(codigo);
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
      const instancia = auth.getAuth(appFb);
      // Vuelve de una redireccion: el resultado llega por alCambiar; aca solo se
      // traga la cancelacion para que no quede un error sin atender.
      auth.getRedirectResult(instancia).catch(() => undefined);
      return { sdk: auth, instancia };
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
      try {
        if (usarRedireccion()) {
          await sdk.signInWithRedirect(instancia, p);
          return null;
        }
        const r = await sdk.signInWithPopup(instancia, p);
        return usuarioDe(r.user);
      } catch (error) {
        if (esCancelacion(error)) return null;
        throw error;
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
