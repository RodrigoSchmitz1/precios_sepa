/** Una sucursal del mapa. La respuesta las trae una sola vez, por numero. */
export type SucursalMapa = {
  cadena: string;
  nombre_sucursal: string;
  calle: string;
  numero: string;
  barrio: string | null;
  localidad: string;
  provincia: string;
  latitud: number;
  longitud: number;
  /** Solo en un mayorista (openspec sumar-mayoristas): precios y promos por
   *  unidad comprando el bulto. */
  mayorista?: boolean;
};

/** Un producto basico del armado rapido de Tu lista (openspec lista-en-el-centro). */
export type Basico = { grupo: string; nombre: string; producto: ProductoComparado };

/** Un renglon de una lista pegada (openspec compartir-y-pegar-la-lista): el
 *  texto original, la cantidad leida y hasta 3 productos, el primero el elegido. */
export type RenglonInterpretado = {
  texto: string;
  busqueda: string;
  cantidad: number;
  candidatos: ProductoComparado[];
};

/** Tu lista en una sucursal de una cadena, con sus promos vigentes
 *  (openspec total-con-promos-cerca). */
export type ListaConPromos = SucursalMapa & {
  distancia_km: number;
  total_con_promos: number;
  total_lista: number;
  productos_en_promo: number;
  /** La vigencia mas corta de las promos usadas, o null. */
  vigente_hasta: string | null;
};

export type PromosDeLista = {
  /** De la mas barata a la mas cara con promos; una sucursal por cadena. */
  cadenas: ListaConPromos[];
  /** Cadenas pedidas que casi no informan promos en SEPA (nombres de la API). */
  poco_informan: string[];
  radio_km: number;
};

/** Una localidad o barrio al que el buscador de arriba del mapa puede llevar. */
export type LugarMapa = {
  nombre: string;
  provincia: string | null;
  latitud: number;
  longitud: number;
  /** Sucursales con datos en ese lugar: ordena las sugerencias. */
  sucursales: number;
};

export type PromoMapa = {
  /** Para "Avisame cuando este de oferta" (openspec promos-navegables-y-mes-en-gastos). */
  id_producto: string | null;
  descripcion: string;
  /** La descripcion con las abreviaturas de SEPA desplegadas (openspec
   *  abreviaturas-de-sepa). Opcional: una API anterior no lo manda. */
  nombre?: string;
  marca: string;
  categoria: string | null;
  rubro: string | null;
  cadena: string;
  nombre_sucursal: string;
  calle: string;
  numero: string;
  localidad: string;
  provincia: string;
  latitud: number;
  longitud: number;
  precio_lista: number;
  precio_promo: number;
  descuento_pct: number;
  leyenda: string;
  nivel_evidencia: "leyenda" | "mercado" | "sin_verificar";
  /** Numeros de TODAS las sucursales de la zona donde rige. Los datos de cada
   *  una estan en la tabla "sucursales" de la respuesta. */
  sucursales: number[];
  total_sucursales: number;
  /** Solo en un mayorista (openspec sumar-mayoristas). */
  mayorista?: boolean;
  /** Mayoristas: la promo es por unidad comprando el bulto de estas unidades. */
  unidades_bulto?: number;
};

export type QuienGana = {
  categoria: string;
  rubro: string;
  cadena: string;
  productos_ganados: number;
  /** Comparables que ESTA cadena ofrece. Es el denominador correcto para medir
   *  precio: total_productos_categoria mide ademas amplitud de surtido. */
  productos_ofrecidos: number;
  total_productos_categoria: number;
  /** ganados / ofrecidos: cuando la cadena tiene el producto, cuan seguido es
   *  la mas barata. Es la tasa por la que se ordena. */
  pct_gana_cuando_compite: number;
  /** ganados / total comparables. Se conserva por continuidad del historico,
   *  pero mezcla precio con surtido: no usar para rankear. */
  pct_victorias: number;
};

export type InflacionResumen = {
  categoria: string;
  /** Variacion del mercado: media geometrica de los factores encadenados de
   *  todas las series (cadena x unidad) de la categoria. Sin datos de volumen
   *  de ventas no hay con qué ponderar, asi que cada cadena pesa igual. */
  variacion_pct: number;
  /** Sobre cuantas series y cuantas cadenas se calculo. Se muestran para que el
   *  lector pueda pesar un -2,9% sobre 7 cadenas contra uno sobre 14. */
  series: number;
  /** Cadenas (banderas) del dia con menos cobertura. Informativo: el minimo
   *  para entrar se cuenta en empresas. */
  cadenas: number;
  /** Empresas del dia con menos cobertura; el minimo para entrar es 3
   *  (2026-10-28): las banderas de una empresa cuentan una vez. */
  empresas: number;
  /** La variacion es de un mes calendario (2026-10-27). Primer dia del mes. */
  mes: string;
  /** Falso si un hueco en los datos corto la serie despues del primero del
   *  mes: entonces el periodo arranca en fecha_inicio y no en el mes anterior. */
  desde_inicio_de_mes: boolean;
  fecha_inicio: string;
  fecha_fin: string;
};

/** Como fija sus precios una bandera respecto de su hermana de la misma empresa. */
export type ReglaDePrecio = {
  cadena: string;
  referencia: string;
  /** Productos que venden las dos. */
  productos: number;
  pct_mas_barata: number;
  pct_igual: number;
  pct_mas_cara: number;
  /** Los descuentos mas comunes, en puntos enteros, sobre todos los productos. */
  escalones: { descuento_pct: number; pct_productos: number }[];
};

/** Cuanto conviene comparar: ahorro tipico por categoria y quien es mas barato. */
export type AhorroPorCategoria = {
  productos: number;
  /** Mediana del ahorro contra el precio tipico; null si no hay comparables. */
  ahorro_mediano_pct: number | null;
  categorias: {
    categoria: string;
    productos: number;
    ahorro_mediano_pct: number;
    cadena_mas_barata: string;
    /** Todas las empatadas en el tope (2026-10-29); opcional mientras la API
     *  desplegada sea anterior. */
    cadenas_mas_baratas?: string[];
    pct_mas_barata: number;
  }[];
  mas_baratas: { cadena: string; productos: number; pct: number }[];
  reglas: ReglaDePrecio[];
  fecha_datos?: string;
};

/** Cuanto aporta cada categoria de la canasta basica a su variacion en el mes. */
export type IncidenciaCanasta = {
  mes: string;
  fecha_inicio: string;
  fecha_fin: string;
  desde_inicio_de_mes: boolean;
  /** Nula si ninguna categoria de la canasta se pudo encadenar en el mes. */
  variacion_canasta_pct: number | null;
  /** Que parte del gasto de la canasta tiene indice. Bajo 100, la variacion es
   *  la de esa parte, no la de la canasta entera. */
  cobertura_pct: number;
  categorias: {
    categoria: string;
    peso_pct: number;
    variacion_pct: number;
    /** Puntos de la variacion de la canasta; suman variacion_canasta_pct. */
    incidencia_pp: number;
    cadenas: number;
  }[];
  /** Con precio pero sin indice en el mes: estan en el denominador de la cobertura. */
  sin_indice: string[];
  /** Sin precio para pesarlas: no entran ni en la cobertura (2026-10-28).
   *  Opcional mientras la API desplegada sea anterior. */
  sin_precio?: string[];
};

export type Inflacion = {
  categoria: string;
  cadena: string;
  /** Parte del grano: una cadena puede aparecer dos veces en la misma categoria
   *  con unidades distintas (ej. jugos en cc y en unidad). */
  unidad_normalizada: string;
  /** Nivel de precios observado en la fecha final. Es un dato de contexto: no
   *  guarda relacion aritmetica con variacion_pct, que se mide encadenando los
   *  cambios diarios sobre productos pareados y no restando dos niveles. */
  precio_actual: number | null;
  variacion_pct: number;
  fecha_inicio: string;
  fecha_fin: string;
};

export type ItemCanastaIA = {
  categoria: string;
  cantidad: number;
  unidad: string;
  gama: string;
  razon: string;
};

/** Categoria que se puede agregar a mano a Tu canasta. */
export type CategoriaCanasta = {
  categoria: string;
  /** Unidad en la que se cotiza: "g", "cc" o "unidad". */
  unidad: string;
  cantidad_sugerida: number;
};

export type ItemCanastaCalculado = ItemCanastaIA & {
  precio_unitario: number;
  costo_categoria: number;
  muestras: number;
  /** "provincia" cuando la zona elegida no junta datos de la categoria y se
   *  uso el precio de su provincia. Opcional por compatibilidad con la API
   *  anterior, que no lo mandaba. */
  origen_precio?: "zona" | "provincia";
};

export type ResultadoCanastaPersonalizada = {
  items: ItemCanastaCalculado[];
  costo_total: number;
  categorias_calculadas: number;
  categorias_pedidas: number;
  categorias_provinciales?: number;
};

/** Que tiene la canasta basica, agrupado para mostrar. Cantidades por adulto
 *  equivalente y por mes, como las publica el INDEC. */
export type GrupoComposicion = {
  grupo: string;
  items: { categoria: string; cantidad: number; unidad: "g" | "cc" | "unidad" }[];
};

export type LocalidadOpcion = {
  localidad: string;
  provincia: string;
};

/** Un producto con precio en dos o mas cadenas, para el buscador y las listas. */
export type ProductoComparado = {
  /** Codigo de barras, como texto: los ceros a la izquierda importan. */
  id_producto: string;
  descripcion: string;
  /** La descripcion con las abreviaturas de SEPA desplegadas (openspec
   *  abreviaturas-de-sepa). Opcional: una API anterior no lo manda. */
  nombre?: string;
  /** No tiene todas las palabras buscadas: se muestra aparte. */
  parecido?: boolean;
  marca: string | null;
  categoria: string | null;
  cadenas: number;
  /** Empresas distintas, que no es lo mismo que cadenas: Carrefour tiene cuatro
   *  banderas. Es lo que decide si un producto puede destacarse. */
  empresas: number;
  /** Extremos entre las medianas de cada cadena, no entre sucursales sueltas. */
  precio_mas_bajo: number;
  precio_mas_alto: number;
  diferencia_pct: number;
  /** Tamano del envase normalizado a g, cc o unidades. null si la fuente no
   *  trae una unidad reconocible o si el mart todavia no tiene la columna. */
  cantidad_normalizada: number | null;
  unidad_normalizada: "g" | "cc" | "unidad" | null;
  /** Cuantos precios se dejaron fuera del calculo por contradecir al mercado. */
  cadenas_descartadas: number;
  /** Si el precio mas bajo y el mas alto salen de 3 o mas sucursales. Sin eso
   *  la diferencia puede depender de un precio mal cargado: se muestra, pero no
   *  se destaca. */
  extremos_respaldados: boolean;
  /** En super de la zona que dejaron de publicar: su ultimo precio, que no
   *  entra en ninguna comparacion (openspec ultimo-precio-de-un-super-ausente). */
  precios_viejos?: PrecioViejo[];
};

export type PrecioViejo = {
  cadena: string;
  precio_mediano: number;
  precio_minimo: number;
  precio_maximo: number;
  sucursales: number;
  fecha_precio: string;
};

/** El ultimo cambio de precio de un producto en una cadena, si es reciente y
 *  de 3% o mas (mart_cambio_precio, openspec historia-de-precio). */
export type CambioDePrecio = {
  precio_anterior: number;
  /** "AAAA-MM-DD": el dia en que la cadena informo el precio nuevo. */
  fecha: string;
  /** Con signo: negativo es una baja. */
  pct: number;
};

export type PrecioEnCadena = {
  cadena: string;
  /** Mediana entre las sucursales de la cadena. */
  precio_mediano: number;
  precio_minimo: number;
  precio_maximo: number;
  sucursales: number;
  /** false cuando el precio esta a menos de la mitad o a mas del doble de la
   *  mediana entre empresas y ninguna otra cadena lo confirma. Se muestra
   *  igual, marcado, pero no cuenta para la brecha del producto. */
  precio_creible: boolean;
  /** De que dia es el precio. Distinto de fecha_datos solo en una cadena que
   *  SEPA no publico en el ultimo dia y se muestra con su precio mas reciente.
   *  Opcional: una API anterior no lo manda. */
  fecha_precio?: string;
  /** Opcional: una API anterior no lo manda. null sin cambio para mostrar. */
  cambio?: CambioDePrecio | null;
  /** Solo en una farmacia (Farmacity): compara el producto, pero no compite en
   *  Tu lista (openspec comercios-regionales-y-farmacity). */
  farmacia?: boolean;
};

/** El precio de un producto en un mayorista (openspec sumar-mayoristas): por
 *  unidad comprando el bulto. Va aparte de los precios de los super: no cuenta
 *  para la mas barata, la brecha ni Tu lista. */
export type PrecioMayorista = {
  cadena: string;
  /** Por unidad comprando el bulto, con IVA: la mediana entre sus sucursales. */
  precio_mediano: number;
  precio_minimo: number;
  precio_maximo: number;
  sucursales: number;
  /** false si contradice a la referencia de los super (precio mal cargado). */
  precio_creible: boolean;
  fecha_precio?: string;
  /** Unidades por bulto (1 si vende por unidad). */
  unidades_bulto: number | null;
  precio_bulto: number | null;
  /** Su ultimo cambio de precio que vale la pena contar, como en los super. */
  cambio?: CambioDePrecio | null;
};

export type ProductoDetalle = ProductoComparado & {
  fecha_datos: string;
  /** Mediana entre empresas contra la que se juzga cada precio. Null con menos
   *  de 3 empresas, donde no se juzga a nadie. */
  precio_referencia?: number | null;
  /** De menor a mayor precio. */
  precios: PrecioEnCadena[];
  /** Mayoristas que lo venden, de menor a mayor precio por unidad. Opcional:
   *  una API anterior no lo manda. */
  mayoristas?: PrecioMayorista[];
};

/*
  Optimizacion de la compra entre sucursales cercanas (Fase 4).
  La distancia viaja para informar, no para ponderar: no se le pone precio a un
  kilometro, porque no sabemos como se mueve cada persona.
*/

/** Un item de la canasta ya asignado a una sucursal. */
export type ItemComprado = {
  categoria: string;
  gama: string;
  unidad: string;
  cantidad: number;
  precio_unitario: number;
  costo: number;
};

export type SucursalOpcion = {
  id: string;
  cadena: string;
  nombre_sucursal: string;
  direccion: string | null;
  localidad: string;
  provincia: string;
  latitud: number;
  longitud: number;
  distancia_km: number;
  /** Cuantas otras sucursales de la zona tienen exactamente los mismos precios:
   *  sin esto, la elegida parece unica cuando hay varias iguales. */
  equivalentes: number;
  subtotal: number;
  items: ItemComprado[];
};

export type OpcionCompra = {
  /** 1, 2 o 3: en cuantas sucursales se divide la compra. */
  max_sucursales: number;
  total: number;
  items_cubiertos: number;
  distancia_suma_km: number;
  sucursales: SucursalOpcion[];
};

export type ResultadoOptimizacion = {
  fecha_datos: string;
  radio_km: number;
  sucursales_en_zona: number;
  sucursales_candidatas: number;
  items_sin_precio: { categoria: string; gama: string; unidad: string }[];
  opciones: OpcionCompra[];
};

/** Un producto de Tu lista, como se guarda en el navegador. */
export type ItemLista = {
  id_producto: string;
  /** El nombre legible al momento de agregarlo, para mostrar la lista sin
   *  esperar a la API. */
  nombre: string;
  cantidad: number;
  /** La categoria, para saber que ya se eligio la marca de esa categoria de Tu
   *  canasta. Opcional: las listas guardadas antes no la tienen. */
  categoria?: string | null;
  /** En un hogar, quien lo pidio (uid); lo pone el servidor y no viaja en el link (openspec terminar-la-compra). */
  autor?: string;
  /** El grupo de basicos (Almacen, Lacteos...), solo en la compra de ejemplo:
   *  lo usan los chips para sacar un grupo entero (ejemplo-para-empezar). */
  grupo?: string;
  /** Lo que dijo o escribio la persona al anotarlo ("Fideos"), en Mi compra
   *  arriba del producto (openspec dictar-la-lista). Opcional: las listas de
   *  antes no lo tienen, y no viaja en el link para compartir. */
  pedido?: string;
  /** "Ya esta en el changuito" (openspec lista-compartida-en-vivo). */
  tachado?: boolean;
  /** Cuando se sumo (ms), para que todos los telefonos del hogar vean el mismo
   *  orden. Solo con cuenta. */
  orden?: number;
};

/** Tu canasta en cada cadena (POST /canasta-personalizada/por-cadena). */
export type CanastaPorCadena = {
  /** Como se comparan las cadenas: por su nivel en productos identicos (desde
   *  2026-10-28) o por la mediana de la gama en sus sucursales (si la API no
   *  pudo cargar El mismo producto). */
  metodo?: "productos_identicos" | "mediana_de_la_gama";
  /** "zona" si se usaron solo las sucursales de las localidades elegidas. */
  ambito: "zona" | "pais";
  cadenas: {
    cadena: string;
    total: number;
    con_otra_gama: number;
    sucursales: number;
    /** Categorias valuadas con el nivel general de la cadena. */
    con_nivel_general?: number;
    /** Categorias sin ningun nivel: van con el precio propio de la cadena. */
    con_precio_propio?: number;
  }[];
  /** Las categorias que venden todas las cadenas comparadas: sobre ellas se suma. */
  categorias_comparadas: string[];
  categorias_afuera: string[];
  /** Cadenas que no venden lo suficiente de la canasta para comparar parejo. */
  cadenas_afuera: { cadena: string; categorias_con_precio: number }[];
  total_categorias: number;
  fecha_datos: string | null;
};

/** Un producto comun de una categoria, para elegir la marca desde Tu canasta. */
export type ProductoSugerido = ProductoComparado & {
  /** Sucursales con precio creible, sumando todas las cadenas. */
  sucursales: number;
};

/** Cuanto sale Tu lista en una cadena. */
export type TotalCadenaLista = {
  cadena: string;
  total: number;
  productos_con_precio: number;
  /** Tiene precio de todos los productos de la lista: solo los totales de
   *  cadenas completas se comparan entre si. */
  completa: boolean;
  faltan: string[];
};

export type ResultadoLista = {
  productos: (ProductoComparado & {
    cantidad: number;
    mas_barato: { cadena: string; precio: number; cambio?: CambioDePrecio | null };
    /** Los ids de sus grupos de compra (openspec grupos-tematicos). Opcional: la API vieja no lo manda. */
    grupos?: string[];
    /** El precio en cada cadena que lo tiene (app-para-el-usuario): Mi compra muestra el de la cadena de la cifra. */
    precios?: Record<string, number>;
  })[];
  no_encontrados: string[];
  cadenas: TotalCadenaLista[];
  /** Cada producto en la cadena donde esta mas barato: el piso, yendo a varias. */
  combinando_cadenas: number;
  fecha_datos: string | null;
  /** Solo si se cotizo con las cadenas de la zona: la misma cuenta entre ellas.
   *  "completa" es tener todo lo que se consigue en la zona (lista-en-tu-zona). */
  zona?: {
    cadenas: TotalCadenaLista[];
    combinando_cadenas: number;
    no_en_zona: string[];
    mas_barato: Record<string, { cadena: string; precio: number; cambio?: CambioDePrecio | null }>;
  };
  /** Con super de la zona que no publican: cuanto sale la lista con sus
   *  ultimos precios, y lo que solo se consigue ahi. Aparte de los totales. */
  viejos?: (TotalCadenaLista & { fecha_precio: string; precios: Record<string, number> })[];
  solo_viejos?: (ProductoComparado & { cantidad: number })[];
  /** Solo si se cotizo con mayoristas cerca (openspec sumar-mayoristas): por
   *  cada uno, cuantos productos tiene y cuanto suman por unidad comprando el
   *  bulto. No entran en ningun total. */
  mayoristas?: { cadena: string; productos_con_precio: number; productos: number; total: number }[];
};

/** Una promo vigente de un producto en una sucursal cerca de la zona
 *  (GET /promos/productos, openspec promos-de-tu-lista). Los datos de la
 *  sucursal son los de la mas cercana al centro de la zona. */
export type PromoCerca = SucursalMapa & {
  /** Mayoristas (openspec sumar-mayoristas): la promo es por unidad comprando el bulto. */
  unidades_bulto?: number;
  id_producto: string;
  descripcion: string;
  /** La descripcion con las abreviaturas de SEPA desplegadas (openspec
   *  abreviaturas-de-sepa). Opcional: una API anterior no lo manda. */
  nombre?: string;
  distancia_km: number;
  otras_sucursales_cerca: number;
  precio_lista: number;
  precio_promo: number;
  descuento_pct: number;
  leyenda: string | null;
  nivel_evidencia: "leyenda" | "mercado" | "sin_verificar";
  /** AAAA-MM-DD, o null si la cadena no dice hasta cuando vale. */
  vigente_hasta: string | null;
  requiere_compra_multiple: boolean;
};

/* ------------------------------------------------------------------------
   Mis gastos (openspec mis-gastos-y-barra-nueva)
   ------------------------------------------------------------------------ */

/** Una linea de un ticket, como la devuelve la API y como se guarda. */
export type LineaGasto = {
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  importe: number;
  codigo: string | null;
  /** El producto de SEPA vinculado, o null. */
  id_producto: string | null;
  nombre: string | null;
  categoria: string;
  vinculo: "codigo" | "candidato" | "ninguno";
};

export type DescuentoGasto = { descripcion: string; importe: number };

/** Un ticket leido por la API, antes de que el usuario lo revise. */
export type TicketLeido = {
  cadena: string | null;
  cadenas_sepa: string[];
  sucursal: string | null;
  fecha: string | null;
  comprobante: string | null;
  /** Para los puntos (openspec puntos-changuito): datos del comercio, no de la persona. */
  cuit_comercio?: string | null;
  cae?: string | null;
  cae_vencimiento?: string | null;
  total: number | null;
  lineas: LineaGasto[];
  descuentos: DescuentoGasto[];
};

/** Que es un comercio que no es un super (TIPOS_DE_COMERCIO en api/tickets.py). */
export type TipoComercio =
  | "carniceria"
  | "verduleria"
  | "panaderia"
  | "kiosco"
  | "farmacia"
  | "estacion_de_servicio"
  | "bar_restaurante"
  | "ferreteria"
  | "veterinaria"
  | "otro";

/** Un ticket, nota o comprobante de otro comercio (openspec tickets-de-otros-comercios): sin lineas. */
export type ComercioLeido = {
  tipo_comercio: TipoComercio;
  nombre: string | null;
  fecha: string | null;
  total: number | null;
  comprobante: string | null;
  rubro_sugerido: string | null;
};

export type RespuestaLecturaTicket =
  | { legible: false }
  | { legible: true; tipo: "comercio"; comercio: ComercioLeido }
  | {
      legible: true;
      tipo: "super";
      ticket: TicketLeido;
      constantes: { maximo_fotos: number; cobertura_minima_comparacion: number };
    };

/** Con que se pago un gasto y cuanto ahorro el banco. Los campos opcionales
 *  (openspec tope-restante-y-reintegro-esperado) son una foto de la promo que
 *  se uso: el tope y el plazo se calculan con lo que valia ese dia. */
export type PagoDelGasto = {
  entidad: string;
  tipo: "descuento" | "reintegro";
  porcentaje: number;
  ahorro: number;
  promo_id?: string;
  tope?: number | null;
  tope_periodo?: "compra" | "dia" | "semana" | "mes" | null;
  /** Reintegro: entre que fechas (AAAA-MM-DD) se espera que llegue. */
  acredita_desde?: string;
  acredita_hasta?: string;
  /** Reintegro: si el usuario marco que llego ("si") o que no ("no"). */
  recibido?: "si" | "no";
};

/** Cuanto salian los productos de un ticket en la zona, a precio de lista, el dia
 *  que se cargo (openspec ahorro-por-ticket). Queda congelado: los precios cambian. */
export type ComparacionGuardada = {
  cara: { cadena: string; total: number };
  barata: { cadena: string; total: number };
  /** Lo que figura en el ticket para esos productos, antes de descuentos. */
  pagado: number;
  /** Cuantas lineas del ticket entran en la comparacion, y de cuantas. */
  productos: number;
  productos_del_ticket: number;
};

/** Un gasto guardado en el telefono: de una foto o anotado a mano. */
export type Gasto = {
  id: string;
  origen: "foto" | "mano" | "online";
  /** Como se muestra el super: el nombre del ticket o el elegido a mano. */
  cadena: string;
  cadenas_sepa: string[];
  sucursal: string | null;
  /** "AAAA-MM-DD". */
  fecha: string;
  comprobante: string | null;
  total: number;
  lineas: LineaGasto[];
  descuentos: DescuentoGasto[];
  /** Cuando se guardo (ms desde 1970), para ordenar los del mismo dia. */
  creado: number;
  /** Con que se pago y cuanto ahorro el banco (openspec diseno-v2): se calcula al
   *  guardar y queda congelado. Opcional: los gastos viejos no lo tienen. */
  pago?: PagoDelGasto;
  /** Solo en tickets de super con foto: contra que se midio el ahorro. */
  comparacion?: ComparacionGuardada;
  /** Un gasto que no es del super (openspec gastos-compartidos): la clave de
   *  RUBROS_NO_SUPER. Sin rubro (o null), el gasto es del super. */
  rubro?: string | null;
  /** Que se compro, opcional, para los gastos que no son del super. */
  descripcion?: string | null;
  /** Hogar compartido (gastos-compartidos, fase con cuenta): quien pago y la parte
   *  de cada miembro en porcentaje. Sin hogar no se usan. */
  pago_de?: string | null;
  reparto?: Record<string, number> | null;
  /** Ultimo cambio (ms desde 1970), para sincronizar. */
  actualizado?: number;
  /** El consumo de la tarjeta de credito del que salio (openspec tarjeta-de-credito). */
  de_tarjeta?: string;
  /** Solo en este telefono: la persona eligio no subirlo a su cuenta. No viaja. */
  solo_en_telefono?: boolean;
  /** Quien lo cargo, segun el servidor (para "Borrar todos mis gastos" en un hogar). No viaja. */
  cargado_por?: string;
  /** El gasto fijo del que salio (openspec carga-rapida-en-gastos). */
  fijo?: string;
  /** Total calculado al pagar una compra online, sin ticket ni correccion (openspec terminar-la-compra). */
  estimado?: boolean;
};

/* Un gasto fijo de cada mes (openspec carga-rapida-en-gastos): la plantilla. */
export type GastoFijo = {
  id: string;
  /** Clave de RUBROS_NO_SUPER: los fijos nunca son del super. */
  rubro: string;
  descripcion: string | null;
  monto: number;
  /** 1 a 31; en un mes mas corto, el ultimo dia. */
  dia: number;
  /** Primer mes, "AAAA-MM". */
  desde: string;
  /** Meses borrados que no vuelven, "AAAA-MM". */
  saltear: string[];
  pago_de?: string | null;
  reparto?: Record<string, number> | null;
  actualizado: number;
};

/* Mi compra: donde comprar la lista cerca (openspec mi-compra). */
export type SucursalDondeComprar = {
  id: string;
  cadena: string;
  nombre_sucursal: string;
  direccion: string | null;
  localidad: string;
  provincia: string;
  latitud: number;
  longitud: number;
  distancia_km: number;
  subtotal: number;
  productos: { id_producto: string; descripcion: string; nombre?: string; cantidad: number; precio_unitario: number; costo: number }[];
};

export type OpcionDondeComprar = {
  max_sucursales: number;
  total: number;
  productos_cubiertos: number;
  distancia_suma_km: number;
  sucursales: SucursalDondeComprar[];
};

export type ResultadoDondeComprar = {
  radio_km: number;
  productos: number;
  sin_precio_cerca: { id_producto: string; descripcion: string; nombre?: string }[];
  opciones: OpcionDondeComprar[];
};

/** Una promo de la vidriera: trae solo su sucursal mas cercana (o la primera,
 *  sin zona) y en cuantas sucursales esta. */
/** La pagina de un super. Opcionales: una API anterior no manda la condicion. */
export type PromoDeSuper = PromoMapa & Partial<Pick<PromoVidriera, "requiere_compra_multiple" | "vigente_hasta" | "condicion">>;

export type PromoVidriera = PromoMapa & {
  requiere_compra_multiple: boolean;
  vigente_hasta: string | null;
  /** Lo que pide la leyenda ademas de comprar el producto: "solo por la tarde". */
  condicion?: string;
};

/** destacadas: las de Inicio del celular. Opcional: una API anterior no las manda. */
export type FilaDeCadena = { cadena: string; cantidad: number; promos: PromoVidriera[]; destacadas?: PromoVidriera[]; mayorista?: boolean };

/** La portada de Promos (openspec promos-navegables-y-mes-en-gastos). */
export type Vidriera = {
  con_zona: boolean;
  radio_km: number;
  /** Promos vigentes cerca (o en todo el pais). */
  total: number;
  fuertes: PromoVidriera[];
  categorias: { rubro: string; slug: string; cantidad: number; promos: PromoVidriera[] }[];
  /** mayorista: la fila es de un mayorista (va despues de las de super). */
  cadenas: FilaDeCadena[];
  poco_informan: string[];
  sucursales: Record<string, SucursalMapa>;
};

/** Una promo de banco o billetera en supermercados (openspec promos-bancarias). Las
 *  cadenas van con los nombres de SEPA, como zona.cadenas. */
export type PromoBancaria = {
  id: string;
  cadenas: string[];
  entidad: string;
  medio: "credito" | "debito" | "qr" | "billetera" | "prepaga";
  segmento: string | null;
  dias: string[];
  porcentaje: number;
  tipo: "descuento" | "reintegro";
  canal: "sucursal" | "online" | "ambos";
  tope: number | null;
  tope_periodo: "compra" | "dia" | "semana" | "mes" | null;
  compra_minima: number | null;
  rubros: string[] | null;
  acumula: "si" | "no" | "no_se_sabe";
  vigente_desde: string;
  vigente_hasta: string;
  fuente: string;
  revisada: string;
  nota?: string | null;
  /** Dias (minimo, maximo) en que se acredita un reintegro, segun sus bases
   *  (openspec tope-restante-y-reintegro-esperado). Sin dato: plazo generico. */
  acreditacion_dias?: [number, number] | null;
};

/* Precio y nutricion (openspec nutricion-por-peso). Valores cada 100 g o 100 ml. */
/** Los rankings de Alimentos (openspec seccion-fitness): ya no hay "calorias mas baratas". */
export type Nutriente = "proteina" | "proteina_liviana" | "fibra";

export type TablaNutricional = {
  kcal: number;
  proteinas: number;
  hidratos?: number;
  azucares?: number;
  grasas?: number;
  saturadas?: number;
  fibra?: number;
  /** En miligramos. */
  sodio?: number;
};

export type ProductoNutricional = {
  id_producto: string;
  descripcion: string;
  nombre?: string;
  marca: string | null;
  categoria: string | null;
  cantidad_normalizada: number | null;
  unidad_normalizada: "g" | "cc" | "unidad" | null;
};

export type FilaNutricional = ProductoNutricional & {
  cadena: string;
  precio: number;
  /** null en proteina liviana: ahi no se ordena por precio. */
  precio_nutriente: number | null;
  /** Lo que ordena: g cada 100 g, o g de proteina cada 100 kcal en proteina liviana. */
  por_100: number;
};

export type RankingNutricional = {
  nutriente: Nutriente;
  porcion: number | null;
  filas: FilaNutricional[];
  comparados: number;
  categorias: string[];
  fecha: string | null;
  umbrales: { minimo_por_100: number; minimo_de_calorias: number | null; maximo_filas: number };
  motivo: string | null;
};

export type AlternativaNutricional = ProductoNutricional & {
  tipo: "proteina" | "azucar";
  cadena: string;
  precio: number;
  precio_por_kilo: number;
  valor: number;
  valor_actual: number;
};

export type NutricionProducto = {
  id_producto: string;
  unidad_normalizada: "g" | "cc" | "unidad" | null;
  tabla: TablaNutricional | null;
  /** Cuanto cuestan 10 g de proteina, 100 kcal y 10 g de fibra. */
  por_nutriente: Record<"proteina" | "kcal" | "fibra", number | null> | null;
  cadena: string | null;
  precio_por_kilo: number | null;
  alternativas: AlternativaNutricional[];
  fecha: string | null;
};

/* Mis comidas (openspec registro-de-comidas). */
export type UmbralesTabla = {
  maximo_gramos: number;
  maximo_suma_macros: number;
  tolerancia_kcal_pct: number;
  tolerancia_kcal: number;
};

export type Corte = {
  clave: string;
  nombre: string;
  grupo: string;
  nota?: string;
  /** Parte del peso que se compra que es hueso (%), de USDA SR28. */
  hueso?: number;
  crudo: TablaNutricional;
  cocido?: TablaNutricional & { como: string };
};

export type CortesRespuesta = {
  fecha: string | null;
  fuente: string | null;
  licencia: string | null;
  cortes: Corte[];
  umbrales: UmbralesTabla;
  /** El interruptor de las tablas cargadas por usuarios. */
  tablas_compartidas: boolean;
};

/* Frutas y verduras (openspec frutas-y-verduras). */
export type UnidadDeAlimento = { nombre: string; gramos: number };

export type AlimentoFresco = {
  clave: string;
  nombre: string;
  grupo: "Frutas" | "Verduras" | "Platos";
  nota?: string;
  /** Lo que no se come de lo que se compra (cascara, carozo, chala). */
  desperdicio?: { porcentaje: number; que: string };
  crudo: TablaNutricional & { unidades?: UnidadDeAlimento[] };
  cocido?: TablaNutricional & { como: string; unidades?: UnidadDeAlimento[] };
};

/* Los productos de un ticket (openspec del-ticket-al-plato). */
export type InfoDeProducto = {
  tabla: TablaNutricional | null;
  /** Gramos o cc de un envase; null si no se sabe. */
  tamano: number | null;
  unidad_normalizada: string | null;
  nombre: string;
};

/* Contar el plato con palabras (openspec del-ticket-al-plato). */
export type ParteLeida = {
  /** "corte:pollo-pechuga-sin-piel", "fresco:papa" o "plato:pure-de-papas"; null si no esta en las bases. */
  clave: string | null;
  nombre: string;
  estado: "crudo" | "cocido" | null;
  gramos: number;
  confianza: "alta" | "media" | "baja";
  /** Solo si la parte no esta en nuestras bases: los valores cada 100 g que estimo la IA. */
  estimado?: { kcal: number; proteinas: number; hidratos: number; grasas: number };
};

/** Lo que una respuesta a una pregunta cambia (openspec foto-del-plato-precisa): efectos cerrados. */
export type EfectoDePregunta =
  | { tipo: "nada" }
  | { tipo: "estado"; estado: "crudo" | "cocido" }
  | { tipo: "factor"; factor: number }
  | { tipo: "sumar"; clave: string | null; nombre: string; gramos: number; estimado?: { kcal: number; proteinas: number; hidratos: number; grasas: number } };

export type PreguntaDePlato = {
  /** Posicion de la parte (desde 0) a la que se refiere. */
  parte: number;
  texto: string;
  opciones: { etiqueta: string; efecto: EfectoDePregunta }[];
};

export type LecturaDePlato = { hay_comida: boolean; partes: ParteLeida[]; preguntas?: PreguntaDePlato[] };

/** Una parte como la manda la pagina para corregir con palabras. */
export type ParteParaCorregir = { clave: string | null; nombre: string; estado: "crudo" | "cocido" | null; gramos: number; estimado?: { kcal: number; proteinas: number; hidratos: number; grasas: number } };

export type FrescosRespuesta = {
  fecha: string | null;
  fuente: string | null;
  licencia: string | null;
  alimentos: AlimentoFresco[];
  umbrales: UmbralesTabla;
};

export type TablaDeUsuarios = {
  tabla: TablaNutricional | null;
  fuente: "openfoodfacts" | "usuarios" | null;
  personas: number;
};

/* Ofertas de una sucursal (openspec ofertas-en-una-pantalla). */
export type Oferta = {
  id_producto: string | null;
  descripcion: string;
  nombre?: string;
  marca: string;
  categoria: string | null;
  rubro: string | null;
  cadena: string;
  /** Codigo de la sucursal donde vale; vacio en las del pais, sin zona. */
  sucursal: string;
  precio_lista: number;
  precio_promo: number;
  descuento_pct: number;
  leyenda: string | null;
  nivel_evidencia: "leyenda" | "mercado" | "sin_verificar";
  vigente_hasta: string | null;
  requiere_compra_multiple: boolean;
  condicion?: string;
  unidades_bulto?: number;
  /** De un super que dejo de publicar: el dia de sus precios. */
  fecha_precio?: string;
};

/** Lo de un super que dejo de publicar (POST /promos/ausente). */
export type SuperAusente = {
  radio_km: number;
  cadena: string;
  fecha_precio: string;
  elegidas: string[];
  total: number;
  sucursales: SucursalConOfertas[];
  /** Sin busqueda. */
  ofertas?: Oferta[];
  a_precio_de_lista?: Oferta[];
  /** Con busqueda. */
  resultados?: Oferta[];
};

export type SucursalConOfertas = SucursalMapa & { sucursal: string; distancia_km: number; cantidad: number };

export type GondolaDeOfertas = { gondola: string; nombre: string; cantidad: number; ofertas: Oferta[] };

export type OfertasDeSucursales = {
  radio_km: number;
  /** El super mirado, o null en "Todos". */
  cadena: string | null;
  elegidas: string[];
  total: number;
  supers: { cadena: string; sucursal: string; mayorista?: boolean }[];
  sucursales: SucursalConOfertas[];
  poco_informan: string[];
  /** La gondola pedida, ya traducida ("condimentos" es "almacen"). */
  gondola?: string | null;
  /** Sin busqueda. */
  gondolas?: GondolaDeOfertas[];
  habituales?: Oferta[];
  /** Con busqueda. */
  resultados?: Oferta[];
};
