import { KCAL_POR_KG_Y_KM } from "../utils/actividad";
import type { ReactNode } from "react";
import { Link } from "react-router";
import Titular from "../components/Titular";
import { EVIDENCIA, NIVELES_EVIDENCIA } from "../utils/evidencia";
import { formatearNumero } from "../utils/formato";
import {
  AJUSTE_POR_OBJETIVO,
  DIAS_PARA_AJUSTE,
  DIAS_PARA_RITMO,
  EDAD_MINIMA,
  FACTORES_DE_ACTIVIDAD,
  FRACCION_DE_GRASAS,
  KCAL_POR_KILO,
  MAX_BAJADA_SEMANAL,
  MINIMO_KCAL,
  PESOS_PARA_TENDENCIA,
  PROTEINA_POR_KILO,
  UMBRAL_DE_AJUSTE,
  VENTANA_DE_AJUSTE,
} from "../utils/objetivo";

/*
  Como se calcula cada numero del sitio, en una sola pagina (2026-09-26).

  Cada seccion ya explica lo suyo en la bajada, pero corto: lo justo para leer
  el dato. Aca va lo que alguien que desconfia del numero quiere saber antes de
  creerlo: de donde sale, que se descarta y que no cubre. Esta escrita para
  quien no sabe que es SEPA ni que es una mediana, sin la historia de como se
  llego a cada regla: esa vive en el README.

  Las cifras de las reglas (6 observaciones, 3 sucursales, la mitad o el doble)
  son las de los modelos de dbt. Si cambia una, cambia aca.
*/

type Seccion = {
  ruta: string;
  nombre: string;
  parrafos: ReactNode[];
};

const SECCIONES: Seccion[] = [
  {
    ruta: "/",
    nombre: "Promos",
    parrafos: [
      "Una promo es un producto cuyo precio promocional está por debajo de su precio de lista en esa sucursal. El descuento es la diferencia entre los dos.",
      <>
        Cada promo dice con qué se sostiene su descuento:
        <ul className="mt-2 space-y-1.5 list-disc pl-5">
          {NIVELES_EVIDENCIA.map((nivel) => (
            <li key={nivel}>
              <strong className={`font-medium ${EVIDENCIA[nivel].color}`}>{EVIDENCIA[nivel].texto}</strong>:{" "}
              {EVIDENCIA[nivel].ayuda}
            </li>
          ))}
        </ul>
      </>,
      "Se descartan los valores que no son descuentos: algunas cadenas cargan en esa columna el valor de una cuota, y un colchón aparecía con 98% de descuento.",
    ],
  },
  {
    ruta: "/lista",
    nombre: "Mi compra",
    parrafos: [
      "Mi compra suma el precio de cada producto de tu lista, por la cantidad que pusiste, en cada cadena. El precio de un producto exacto es el de la cadena para todo el país: la mediana entre sus sucursales. Solo se comparan totales de cadenas que tienen todos los productos.",
      "Si contás quiénes viven en tu casa, una IA propone categorías y cantidades por mes a partir de la canasta básica del INDEC (una familia de dos adultos y dos chicos cuenta como 3,09 adultos equivalentes). Las cuentas las hace el sitio, y la marca de cada categoría la elegís vos.",
      "Dónde comprarla cerca prueba todas las combinaciones de hasta tres cadenas con sucursal en el radio y elige, para cada producto, la más barata del grupo. Primero cuenta cubrir más productos y después el total; la distancia solo desempata. La sucursal que se muestra es la más cercana de esa cadena.",
    ],
  },
  {
    ruta: "/quien-gana",
    nombre: "Más barato",
    parrafos: [
      "Se comparan productos idénticos, con el mismo código de barras, entre cadenas. Para cada producto gana la cadena con el precio más bajo.",
      "El porcentaje de una cadena es sobre los productos que ella vende, no sobre todos: una cadena con poco surtido no pierde por los productos que no tiene. Una celda vacía quiere decir que no hay 20 productos comparables, no que la cadena pierda siempre.",
    ],
  },
  {
    ruta: "/mismo-producto",
    nombre: "Mismo producto",
    parrafos: [
      "El precio de cada cadena es la mediana entre sus sucursales. Una diferencia se destaca solo si cada extremo sale de al menos 3 sucursales: con tres, una sucursal con el precio mal cargado no mueve la mediana.",
      "Un precio a menos de la mitad o a más del doble de lo que cobran las demás empresas no entra en la diferencia, salvo que otra empresa cobre casi lo mismo. Se muestra tachado, para que se vea que existe y por qué no cuenta.",
    ],
  },
  {
    ruta: "/fitness/alimentos",
    nombre: "Fitness · Alimentos",
    parrafos: [
      "La tabla nutricional de cada producto sale de Open Food Facts, una base abierta que carga la gente (licencia ODbL), cruzada por código de barras. Puede tener errores, y no todos los productos la tienen. Se descarta la que no cierra: un nutriente de más de 100 g cada 100 g, proteínas, hidratos y grasas que suman más de 105 g, o calorías que se alejan más de un 20% y más de 15 kcal de lo que dan esos tres, sumando la fibra a entre 0 y 2 kcal por gramo (según el país, la fibra se cuenta de una forma u otra).",
      "El precio de cada nutriente usa el precio más bajo entre las cadenas de súper (las de tu zona si elegiste una), sin mayoristas ni farmacias, y el peso o volumen del envase. Es el precio de la cadena en todo el país, no el de una sucursal. Para entrar en proteína un producto necesita 5 g cada 100 g y que la proteína aporte al menos el 20% de sus calorías (una harina tiene proteína, pero el 88% de sus calorías no lo es); para fibra, 3 g. Lo que se vende por unidad, sin peso, no entra.",
      "Proteína liviana ordena los mismos productos por los gramos de proteína que traen cada 100 kcal, de más a menos: un atún al natural (unos 22 g cada 100 kcal) va antes que un queso (unos 7). No ordena por precio, y no hay un ranking de calorías baratas: con un precio mal cargado, las calorías más baratas eran las del arroz a $ 190, no una buena noticia para quien cuida lo que come.",
      "La alternativa que se muestra en un producto es de la misma categoría, no cuesta más por kilo o litro y tiene al menos un 25% y 2 g más de proteína, o un 25% y 3 g menos de azúcar. Compara números: no dice que un producto sea más sano.",
    ],
  },
  {
    ruta: "/fitness",
    nombre: "Fitness · Hoy",
    parrafos: [
      "Los cortes de pollo y vaca salen de USDA FoodData Central (dominio público), cada 100 g crudos o cocidos. Son valores de referencia: la grasa real depende de cuánta grasa tenga la pieza. La carne cocida pesa menos que cruda, así que hay que decir cómo se pesó.",
      "Los productos del súper usan la tabla de Open Food Facts (ODbL), y los que cargás vos, la del envase, con las mismas reglas. Lo que anotás queda en tu teléfono: no se manda a ningún lado.",
      "Los platos (milanesa, fideos, puré, empanada, pizza y otros) salen de USDA FoodData Central, que no es una receta argentina: cada plato aclara en qué se parece y en qué no. Si contás con palabras qué comiste, una IA reconoce las partes y propone los gramos de una porción típica; si el plato está en nuestras bases, los valores salen de ahí; si no está, la IA estima los valores y la anotación queda marcada como estimada. Los gramos siempre son una estimación que revisás y editás antes de anotar.",
      "\"Lo que compraste\" son los productos de tus tickets de los últimos 14 días que pudimos vincular con un producto de SEPA y que tienen tabla. Se arma en tu teléfono. El costo es lo que pagaste por el renglón dividido la cantidad, por la parte del envase que anotás (sin repartir descuentos generales del ticket). Lo que queda del paquete es una estimación: descuenta solo lo que anotaste desde ahí, redondeado a cuartos.",
      "El costo de lo que comés: un producto del súper usa el precio por kilo de la cadena más barata y creíble de tu zona, el mismo de los rankings de Alimentos, guardado el día que lo anotás (el precio de un producto exacto es por cadena, no por sucursal). Para un corte, una fruta, una verdura o un producto tuyo, el precio es el que pusiste vos en \"¿Cuánto pagaste el kilo?\", y se recuerda por alimento. Se paga lo que se compra: en una fruta o verdura se suma la cáscara o el carozo (los gramos que comés divididos por la parte que se come), y una carne anotada cocida se lleva a su peso crudo con la proteína, que no se pierde al cocinar (gramos cocidos × proteína cocida ÷ proteína cruda). Es una aproximación: la merma real depende de la cocción, pero es mejor que ignorarla. Sin precio, la anotación no cuesta nada en la cuenta, y si menos de la mitad tiene precio, el total del día se dice parcial.",
      "En las presas de pollo, el osobuco y el asado de tira, el precio del kilo es con hueso: los gramos pagados suman el hueso que informa USDA SR28 (entre 27% y 38%). Del muslo no hay dato y se cuentan los gramos de carne. Lo que ya estaba anotado no se recalcula.",
    ],
  },
  {
    ruta: "/fitness/progreso",
    nombre: "Fitness · Progreso",
    parrafos: [
      `Las metas que te sugerimos son una estimación, no un consejo médico. El gasto diario sale de la fórmula de Mifflin-St Jeor (10 × kilos + 6,25 × centímetros − 5 × edad, más 5 en hombres y menos 161 en mujeres), por un factor de actividad de ${FACTORES_DE_ACTIVIDAD.map((f) => formatearNumero(f)).join(", ")} (de sedentaria a muy intensa). Para bajar se resta un ${Math.round((1 - AJUSTE_POR_OBJETIVO.bajar) * 100)}%, para mantener no se cambia y para subir se suma un ${Math.round((AJUSTE_POR_OBJETIVO.subir - 1) * 100)}%. Nunca sugerimos menos de ${formatearNumero(MINIMO_KCAL.hombre)} kcal en hombres ni de ${formatearNumero(MINIMO_KCAL.mujer)} en mujeres, ni bajar más del ${Math.round(MAX_BAJADA_SEMANAL * 100)}% del peso por semana. La proteína es ${formatearNumero(PROTEINA_POR_KILO)} g por kilo; las grasas, el ${Math.round(FRACCION_DE_GRASAS * 100)}% de las calorías; los hidratos, el resto. No calculamos metas para menores de ${EDAD_MINIMA} años ni durante el embarazo o la lactancia: en esos casos conviene consultar a un profesional. La sugerencia solo se aplica si la aceptás.`,
      `Las calorías de una caminata o una corrida son una estimación en terreno llano de lo gastado por encima del reposo: tus kilos × los kilómetros × ${formatearNumero(KCAL_POR_KG_Y_KM.caminar)} al caminar y × ${formatearNumero(KCAL_POR_KG_Y_KM.correr)} al correr (ecuaciones del Colegio Americano de Medicina del Deporte), con el último peso que anotaste. No se suman a tu meta: el nivel de actividad de tu perfil ya las cuenta.`,
      `La tendencia del peso es el promedio de tus últimos ${PESOS_PARA_TENDENCIA} pesos anotados: un día aislado no la mueve. El ritmo por semana es la pendiente de la tendencia de los últimos ${DIAS_PARA_RITMO} días, y hace falta tener esos ${DIAS_PARA_RITMO} días de pesos para decirlo. La fecha de llegada a tu peso meta es una cuenta a ese ritmo: si cambia el ritmo, cambia la fecha, y si vas al revés de tu objetivo no damos fecha.`,
      `El ajuste con tus datos estima cuánto gastás de verdad: lo que comiste en promedio, menos lo que cambió la tendencia del peso por ${formatearNumero(KCAL_POR_KILO)} kcal por kilo, dividido por los días. Se calcula con al menos ${DIAS_PARA_AJUSTE} días con peso y comidas anotados dentro de los últimos ${VENTANA_DE_AJUSTE}; los días sin anotar no se inventan: solo cuentan los anotados. Si difiere en más de ${UMBRAL_DE_AJUSTE} kcal del gasto que usó tu meta, te proponemos cambiarla con la cuenta a la vista. Anotar todo lo que comés hace que la cuenta sea mejor.`,
    ],
  },
  {
    ruta: "/fitness/alimentos?filtro=frutas",
    nombre: "Fitness · Frutas y verduras",
    parrafos: [
      "Los valores salen de USDA FoodData Central, SR Legacy (dominio público): cada 100 g de la parte que se come, con los hidratos disponibles (sin la fibra), como en los rótulos argentinos. Se controlaron contra las tablas argentinas ARGENFOODS (UNLu): coinciden dentro del 15% salvo en frutas que la UNLu pesa sin cáscara. Las unidades (una banana mediana, 118 g) son porciones comestibles del USDA.",
      "El desperdicio (cáscara, carozo, chala) sale de USDA SR28 y vale para lo que se compra crudo y entero. El peso con cáscara es los gramos que se comen divididos por la parte que se come: una banana mediana son 118 g que se comen y unos 184 g con cáscara. Sin ese dato no se calcula.",
      "No mostramos precios de frutas y verduras: SEPA no trae lo que se vende suelto, y las tiendas online de las cadenas no autorizan usar sus precios.",
    ],
  },
  {
    ruta: "/inflacion",
    nombre: "Inflación",
    parrafos: [
      "Cada día se compara contra el anterior usando solo los productos que están en las dos fechas, y los días se encadenan. Así, que una cadena agregue o saque productos no se confunde con una suba o una baja.",
      "La variación de una categoría es la media geométrica de las de sus productos, que es como lo calculan los índices oficiales. Solo aparecen las categorías que venden al menos 3 empresas distintas todos los días del mes: Carrefour, Market, Express y Maxi cuentan como una.",
    ],
  },
];

function ComoSeCalculaPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <Titular
        antetitulo="Cómo se calcula"
        bajada={
          <p>
            Todos los precios salen de SEPA, el sistema en el que los supermercados le informan a la Secretaría de
            Comercio el precio de cada producto en cada sucursal, todos los días: unos 14 millones de precios por día.
            El sitio se actualiza una vez por día.
          </p>
        }
      >
        De dónde sale cada número
      </Titular>

      <div className="space-y-10">
        {SECCIONES.map((seccion) => (
          <section key={seccion.ruta}>
            <h2 className="font-display text-2xl text-tinta mb-3">
              <Link to={seccion.ruta} className="hover:text-marca transition-colors">
                {seccion.nombre}
              </Link>
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-tinta-media max-w-2xl">
              {seccion.parrafos.map((parrafo, i) => (
                <div key={i}>{parrafo}</div>
              ))}
            </div>
          </section>
        ))}

        <section className="border-t border-linea pt-8">
          <h2 className="font-display text-2xl text-tinta mb-3">Lo que no cubre</h2>
          <div className="space-y-3 text-sm leading-relaxed text-tinta-media max-w-2xl">
            <p>
              Solo las cadenas que informan a SEPA. No hay carnicerías, verdulerías ni almacenes de barrio, así que
              la carne y la verdura que se cotizan son las del súper.
            </p>
            <p>
              Si una cadena deja de informar más de 7 días sale de todas las comparaciones, y sus últimos precios se
              siguen viendo, con su fecha, hasta 60 días después, donde tiene sucursal en tu zona. Esos precios no
              compiten: no son "el más bajo", no cambian qué súper te conviene y no entran en Más barato ni en
              Inflación. De sus ofertas solo se muestran las que dicen seguir vigentes.
            </p>
            <p>
              Son los precios que informa cada cadena, no los de la góndola: pueden diferir. Cuando un precio se
              aparta mucho del resto del mercado, el sitio lo marca en vez de publicarlo como dato.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ComoSeCalculaPage;
