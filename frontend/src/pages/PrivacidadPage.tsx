import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import Titular from "../components/Titular";
import { COMUNIDAD_VISIBLE } from "../utils/comunidad";
import { CONTACTO } from "../utils/contacto";
import { estadoDePuntos } from "../api/puntos";
import { activarPrueba } from "../api/cuentas";
import { useCuenta } from "../contexto/cuenta";
import { consultarActivos } from "../utils/especial";
import { useEstadoDeAvisos } from "../contexto/useAvisoDePromo";

/*
  Privacidad (openspec pagina-de-privacidad): la informacion que pide la Ley
  25.326 (art. 6) en palabras de quien usa la app. Tiene que decir la verdad
  sobre lo que hace el sitio: si cambia lo que se guarda o adonde va, cambia
  aca. Lo que esta apagado en el servicio (fotos de tickets, señales anonimas)
  se describe igual, aclarando que solo funciona cuando esta prendido.
*/

const RESPONSABLE = "Rodrigo Schmitz";
const ACTUALIZADA = "1 de enero de 2027";
const NO_ACTIVA = "Esta función todavía no está activa.";

/** Las secciones, con lo que dicen de la cuenta segun este prendida o no (gastos-compartidos). */
const secciones = (cuentasActivas: boolean, especialesNoActivos = true, puntosActivos = false, avisosActivos = false): { id?: string; titulo: string; parrafos: ReactNode[] }[] => [
  {
    titulo: "Quién es el responsable",
    parrafos: [
      <>
        Changuito lo hace {RESPONSABLE}. Para cualquier consulta sobre tus datos escribí a{" "}
        <a className="underline" href={`mailto:${CONTACTO}`}>
          {CONTACTO}
        </a>
        .
      </>,
    ],
  },
  {
    titulo: "Lo que queda solo en tu teléfono",
    parrafos: [
      "Sin cuenta, tu zona, Mi compra, Mis gastos, tus avisos de oferta y tu presupuesto se guardan en el navegador de tu teléfono y no se mandan a ningún servidor para guardarse (salvo tus bancos y los súper de tu zona si activás el aviso de promo bancaria). Buscar precios, las promos y cargar gastos en el teléfono no necesitan cuenta.",
      "Para mostrarte precios y promos cerca, la app le pide a nuestro servidor los datos de tu zona (el centro del barrio o la localidad que elegiste, no tu ubicación exacta) o los productos de tu lista, y el servidor contesta sin guardarlos en ninguna base.",
      "Podés borrar todo esto cuando quieras: en Mis gastos con \"Borrar todos mis gastos\", o borrando los datos del sitio en tu navegador.",
    ],
  },
  {
    // openspec aviso-de-promo-bancaria.
    id: "aviso-de-promo",
    titulo: "El aviso de promo bancaria",
    parrafos: [
      "Si activás el aviso, para saber qué avisarte guardamos en el servidor de Changuito: tus bancos y billeteras, los segmentos que hayas marcado (por ejemplo, jubilados), los súper de tu zona, el día que elegiste, las fechas del último aviso y de la última vez que abriste la app, y el código para avisarle a ese teléfono. No guardamos tu nombre, tu dirección, tu zona ni tus compras, y no hace falta cuenta.",
      "Se guarda en Firestore de Google, en Estados Unidos. El aviso llega cifrado por el servicio de avisos de tu teléfono (Apple, Google, Mozilla o Microsoft).",
      "Se borra al tocar \"Apagar el aviso y borrar lo guardado\", en la campana de Inicio. También si tu teléfono deja de aceptar avisos o si pasan 180 días sin abrir la app.",
      ...(avisosActivos ? [] : [NO_ACTIVA]),
    ],
  },
  {
    id: "marcas",
    titulo: "Tus marcas en Comunidad",
    parrafos: [
      ...(COMUNIDAD_VISIBLE ? [] : ["Comunidad todavía no está activa."]),
      "Las marcas que seguís quedan en tu teléfono. Viajan a nuestro servidor solo para buscar sus ofertas en tu zona, igual que los productos que comprás seguido viajan para reconocer su marca, y no se guardan.",
      "Si le pedís un desafío a una marca, guardamos la marca, la fecha y un número al azar distinto para cada marca. No sabemos de quién es, y a la marca se le muestra solo cuánta gente lo pidió. Para deshacerlo, tocá de nuevo la marca: el pedido deja de contarse.",
    ],
  },
  {
    id: "tu-mes",
    titulo: "Tu mes",
    parrafos: [
      "Tu mes (lo que te queda, la agenda, el calendario, tu ahorro y el distintivo de socio fundador) se calcula en tu teléfono con lo que ya cargaste y no se comparte con nadie. No te pedimos tu ingreso. El historial no es dinero ni se canjea, y para compartirlo con marcas antes te vamos a pedir permiso aparte.",
      "Con cada ticket se guarda cuánto salían sus productos en el súper más caro y en el más barato de tu zona, para sumar tu ahorro. Va junto con ese gasto: con cuenta se copia a tu cuenta como el resto, y se borra al borrar el gasto. Para calcularlo, la app le manda a nuestro servidor los códigos de esos productos y las cadenas de tu zona.",
      "Con cuenta, se guarda además en tu cuenta el mes desde el que sos socio fundador, para que no lo pierdas al cambiar de teléfono.",
      "Si compartís tu ahorro, es una imagen con la cifra, desde cuándo y el link a Changuito, sin gastos, productos ni súper.",
    ],
  },
  {
    id: "comidas",
    titulo: "Mis comidas",
    parrafos: [
      "Lo que anotás en Mis comidas (tus comidas de cada día, tus metas, tus productos y tus comidas guardadas) queda en tu teléfono. Sin cuenta no sale de ahí.",
      "Con cuenta, se copia además a tu espacio personal en el servidor de Changuito (Firestore de Google, en Estados Unidos), para que no lo pierdas si cambiás de teléfono. Lo ves solo vos: no se copia nunca al espacio de tu hogar, no lo ven sus miembros y no se mezcla con tus gastos.",
      "Tu peso, tus caminatas y corridas, tu objetivo y tu perfil (sexo, año de nacimiento, altura y nivel de actividad; y si estás embarazada o en lactancia, solo si lo marcás) son datos de salud: los usamos para sugerirte metas y mostrarte tu progreso. Quedan en tu teléfono y, con cuenta, solo en tu espacio personal: nunca en el de un hogar, y nadie más los ve. No los usamos para nada más ni los compartimos.",
      "Con \"Borrar todo lo de Mis comidas\" se borra de tu teléfono y de tu cuenta. Con \"Borrar mi cuenta\" se borra junto con el resto.",
      ...(cuentasActivas ? [] : [NO_ACTIVA]),
    ],
  },
  {
    id: "tarjeta",
    titulo: "Tu tarjeta de crédito",
    parrafos: [
      "Las tarjetas y los consumos que anotás en Tarjeta quedan solo en este teléfono, con o sin cuenta: no se mandan a ningún servidor ni se comparten con tu hogar. No te pedimos el número de la tarjeta, solo un nombre para reconocerla y el día de cierre.",
      "Un consumo pasa a Mis gastos solo si tocás \"Sumar a Mis gastos\". Desde ahí es un gasto más: con cuenta se guarda en tu cuenta como el resto de tus gastos.",
      "Para borrarlos, sacá la tarjeta en \"Tus tarjetas\" o borrá los datos del sitio en tu navegador.",
    ],
  },
  {
    id: "especiales",
    titulo: "Gastos especiales",
    parrafos: [
      "Un gasto especial (un viaje o una salida con amigos) se guarda en el servidor de Changuito, en Firestore de Google, en Estados Unidos: el nombre del gasto especial, los nombres de los participantes y los gastos y pagos que anotan.",
      "Lo ve y lo edita cualquiera que tenga el link, así que compartilo solo con quienes participan. No te pedimos cuenta, mail ni teléfono. La clave del link va después del # y no queda en los registros del servidor.",
      "Un gasto especial que nadie abre ni cambia durante 180 días se borra.",
      ...(especialesNoActivos ? [NO_ACTIVA] : []),
    ],
  },
  {
    titulo: "Fotos de tickets",
    parrafos: [
      "Si sacás una foto de un ticket, se manda a leer a Google Gemini, en servidores de Estados Unidos. Changuito no la guarda; Google puede conservarla hasta 55 días, solo para detectar abusos. De lo leído se descartan el DNI, la tarjeta, el nombre y el número de cliente; lo demás vuelve a tu teléfono y queda ahí. Antes de la primera foto te lo pedimos con \"Soy mayor de 18 y acepto\".",
      "Lo mismo vale para la foto de la tabla de un envase: se manda a Google Gemini para leerla y Changuito no la guarda.",
      "Leer fotos y contar con palabras lo que comiste es solo para mayores de 18 años, porque así lo exige Google. Te pedimos que lo confirmes la primera vez; no guardamos tu edad por eso.",
      "En la app de Android las fotos se tratan igual que en el sitio. La app pide tu ubicación solo si tocás usar tu ubicación.",
      "En Fitness no hay foto del plato. Si contás con palabras qué comiste, ese texto se manda a Google Gemini para reconocer las partes. Changuito no lo guarda; Google puede conservarlo hasta 55 días, solo para detectar abusos.",
      "\"Lo que compraste\" (Fitness) sale de los tickets guardados en tu teléfono. Para mostrar las tablas, la página le pide a Changuito los códigos de esos productos, sin precios, fechas ni datos tuyos, y no los guarda. Lo que marcás como \"Ya no tengo\" queda en el teléfono.",
      "La lectura de fotos todavía no está activa: por ahora podés anotar el monto a mano.",
    ],
  },
  {
    // dictar-la-lista: la voz la procesa el navegador, no Changuito.
    id: "dictado",
    titulo: "Dictar con la voz",
    parrafos: [
      "Cuando dictás lo que te falta en Mi compra, un gasto compartido o le hablás a tu ayudante en Fitness, la voz la pasa a texto el navegador de tu teléfono, no Changuito: Chrome usa servidores de Google y Safari los de Apple, cada uno con su propia política de privacidad. El micrófono escucha solo mientras el botón está rojo.",
      "Changuito no recibe ni guarda audio: recibe solo el texto, lo usa para buscar los productos y no lo guarda en ninguna base.",
      "De un gasto dictado, el texto se interpreta en tu teléfono y se guarda solo el monto y la descripción que confirmás al tocar \"Anotar\", nunca el audio.",
    ],
  },
  {
    // openspec terminar-la-compra: que recibe el super y que ven los demas de la casa.
    id: "terminar-la-compra",
    titulo: "Terminar la compra",
    parrafos: [
      "Cuando tocás “Terminar la compra”, Changuito le pregunta a cada súper con tienda online cuánto sale retirarla o recibirla: le manda los productos, sus cantidades y la zona aproximada que elegiste, sin tu nombre ni tu cuenta.",
      "Lo que cargues y pagues en el sitio del súper lo recibe el súper: Changuito no cobra ni ve tus datos de pago. Qué productos llevaste y cuánto salían queda en tu teléfono hasta que confirmás que pagaste.",
      "Si tenés un hogar, los demás ven quién está haciendo la compra, en qué súper, si hay algo para retirar o por llegar, y quién pidió cada producto de la lista.",
    ],
  },
  {
    id: "cuenta",
    titulo: "Tu cuenta y tu hogar",
    parrafos: [
      "Sin cuenta, tus gastos no salen de tu teléfono.",
      "Si entrás con Google o con Apple, tus gastos se guardan en el servidor de Changuito y solo los ven vos y los miembros de tu hogar. De Google o de Apple recibimos tu nombre, tu mail y un identificador; nunca tu contraseña. Tu nombre lo ven los demás miembros del hogar y lo podés cambiar.",
      "Con cuenta, tu lista del súper también se guarda en el servidor de Changuito (Firestore de Google, en Estados Unidos): cada producto, su cantidad, si está tachado y quién lo cambió por última vez. La ven y la cambian los miembros de tu hogar. Sin cuenta, la lista queda solo en tu navegador.",
      "Los datos de la cuenta se guardan en Google Cloud, en Estados Unidos. Nadie los consulta a mano y solo se llega a ellos a través de la app, que revisa que seas miembro del hogar.",
      "Cualquier miembro del hogar puede sacar a otro o borrar el hogar. Quien sale, o es sacado, conserva en su cuenta los gastos que cargó.",
      "Con \"Borrar mi cuenta\" se borran tu cuenta, tus gastos y tu consentimiento de los estudios, en el momento o, si algo falla, en menos de 30 días; la app te dice cuál de los dos pasó. En el hogar, los gastos que cargaron otros quedan, con \"Ex miembro\" en lugar de tu nombre, para que las cuentas sigan cerrando. Una cuenta sin uso durante 2 años se borra sola.",
      ...(cuentasActivas ? [] : [NO_ACTIVA]),
    ],
  },
  ...(puntosActivos
    ? [
        {
          id: "puntos",
          titulo: "Puntos",
          parrafos: [
            "Con cuenta, cada ticket de súper que confirmás suma puntos según lo que gastaste en cada marca. Guardamos tu saldo, tus movimientos (fecha, motivo y cantidad) y, por marca, cuántos pesos aportó cada producto. No guardamos en qué comercio compraste.",
            "Para que un ticket no sume dos veces guardamos un resumen irreversible de su CUIT y comprobante y otro de su CAE: de ahí no se puede recuperar ningún dato del ticket. Esos resúmenes quedan aunque borres tu cuenta, para que el mismo ticket no vuelva a sumar.",
            "Con \"Borrar mi cuenta\" se borran tu saldo, tu historial y el detalle por marca. Los puntos no tienen valor en dinero y no se transfieren.",
          ],
        },
      ]
    : []),
  {
    id: "estudios",
    titulo: "Estudios de Changuito",
    parrafos: [
      "Sumar tus gastos a los estudios de Changuito es opcional: se acepta aparte de entrar con tu cuenta, viene apagado y lo podés retirar cuando quieras desde Tu cuenta. No aceptarlo no cambia nada de la app.",
      "Con los gastos de quienes aceptan armamos informes para empresas (marcas, supermercados, fabricantes). Las empresas reciben solo informes agregados, nunca datos de una persona, y cada número publicado reúne al menos un mínimo de hogares, para que ningún hogar se pueda reconocer.",
      "Cada vez que aceptás o retirás, queda registrado con la fecha y la versión del texto que viste. Si el texto cambia, te lo volvemos a pedir, y hasta que lo aceptes tus gastos no se usan.",
      ...(cuentasActivas ? [] : [NO_ACTIVA]),
    ],
  },
  {
    titulo: "Datos anónimos para estadísticas",
    parrafos: [
      "Cuando estén activos, Changuito va a contar de forma anónima qué categorías de promos se miran, qué se busca (solo la categoría, nunca lo que escribís) y qué productos se piden en los avisos, con la provincia y la localidad de tu zona. Cada teléfono usa un identificador al azar que cambia todos los días, así que no se puede saber qué hizo una misma persona de un día para otro. Sirve para armar estadísticas agrupadas para marcas y supermercados; un grupo de pocas personas no se muestra. Los vas a poder apagar en un toque desde el menú.",
    ],
  },
  {
    titulo: "Registros técnicos del servidor",
    parrafos: [
      "Como cualquier sitio, el servidor (Google Cloud) registra cada pedido con la dirección IP, la dirección pedida (que puede incluir las coordenadas del centro de tu zona) y el tipo de navegador. Esos registros sirven para que el sitio funcione y para detectar abusos, no se usan para otra cosa y se borran solos a los 30 días. Los pedidos de la cuenta no registran tus gastos: solo la dirección pedida, si salió bien y una parte de tu identificador.",
    ],
  },
  {
    titulo: "Tus derechos",
    parrafos: [
      <>
        Podés pedir acceso, rectificación o supresión de tus datos escribiendo a{" "}
        <a className="underline" href={`mailto:${CONTACTO}`}>
          {CONTACTO}
        </a>
        . Sin cuenta, casi todo queda en tu teléfono y lo más rápido es borrarlo desde la app; con cuenta, podés borrarla desde Tu cuenta.
      </>,
      "La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.",
    ],
  },
];

function PrivacidadPage() {
  const { activo, consultar } = useCuenta();
  const avisos = useEstadoDeAvisos();
  useEffect(() => consultar(), [consultar]);
  const [especiales, setEspeciales] = useState(false);
  const [puntos, setPuntos] = useState(false);
  useEffect(() => {
    let vigente = true;
    void estadoDePuntos().then((e) => vigente && setPuntos(e.activo));
    return () => {
      vigente = false;
    };
  }, []);
  useEffect(() => {
    let vigente = true;
    void consultarActivos().then((a) => vigente && setEspeciales(a));
    return () => {
      vigente = false;
    };
  }, []);
  // Cinco toques en el titulo de la cuenta ofrecen la prueba en este telefono (ver activarPrueba).
  const toques = useRef(0);
  const tocarTitulo = () => {
    toques.current += 1;
    if (toques.current !== 5) return;
    activarPrueba();
    window.location.assign("/gastos#cuenta");
  };
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: "start" });
  }, [hash]);
  return (
    <div className="max-w-3xl mx-auto">
      <Titular antetitulo="Privacidad" compacto>
        Qué pasa con tus datos en Changuito
      </Titular>
      <p className="text-sm text-tinta-suave mb-6">Actualizada el {ACTUALIZADA}.</p>
      <div className="space-y-6">
        {secciones(activo === true, !especiales, puntos, avisos?.activo === true).map((s) => (
          <section key={s.titulo} id={s.id} className="tarjeta p-5 sm:p-6 scroll-mt-24">
            <h2 className="text-lg font-bold text-tinta mb-2 touch-manipulation" onClick={s.id === "cuenta" && activo === false ? tocarTitulo : undefined}>
              {s.titulo}
            </h2>
            <div className="space-y-2 text-base text-tinta-media leading-relaxed">
              {s.parrafos.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export default PrivacidadPage;
