import type { Dictionary } from "./en";
import { typeset, unitSpacing } from "./typography";

/** Spanish texts of the public site (same keys as ./en.ts, the reference). Visitors are addressed as « tú ». */

const WORDS = ["Ningún", "Un", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez", "Once", "Doce"];
const count = (n: number) => WORDS[n] ?? String(n);
const word = (n: number) => (n === 1 ? "uno" : count(n).toLowerCase());
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const es: Dictionary = typeset<Dictionary>({
  name: "Español",
  ogLocale: "es_ES",
  dateLocale: "es-ES",
  skip: "Saltar al contenido",

  meta: {
    homeTitle: "Wild Haven: trekking en el Alto Atlas, Marruecos",
    description:
      "Trekking de dos a ocho días en el Alto Atlas con guía de montaña local: Toubkal, 4167 m, lago Ifni, valles de Azzaden y Amizmiz. Traslados incluidos.",
    treksTitle: "Trekking y rutas por el Alto Atlas, Marruecos",
    treksDescription:
      "Trekking en el Alto Atlas con traslados desde Marrakech: Toubkal, lago Ifni, valles de Azzaden y Amizmiz. Etapas, noches y lo que incluye cada trek.",
    excursionsTitle: "Excursiones cerca de Ouirgane, Atlas, Marruecos",
    excursionsDescription: (names) => `Excursiones de unas horas o de un día en el Alto Atlas: ${names}.`,
    bookTitle: "Solicitud de reserva: trekking en el Alto Atlas",
    bookDescription:
      "Elige un trek o una excursión en el Alto Atlas y envíanos tu solicitud. Los treks incluyen traslados desde Marrakech, guía de montaña y almuerzo.",
    notFound: "Página no encontrada",
  },

  nav: {
    main: "Menú principal",
    footer: "Pie de página",
    menu: "Menú",
    breadcrumb: "Ruta de navegación",
    home: "Inicio",
    homeLabel: "Wild Haven, inicio",
    treks: "Trekking",
    excursions: "Excursiones",
    destinations: "Destinos",
    guides: "Consejos",
    about: "Quiénes somos",
    reviews: "Opiniones",
    book: "Reservar",
    language: "Idioma",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "Senderistas en un sendero por encima de un pueblo de montaña con un minarete rojo",
    "ouirgane-trekking.jpg": "Una fila de senderistas entre rocas rojas, al pie de unos acantilados",
    "ouirgane-hiking.jpg": "Un lago con poca agua entre colinas arboladas",
    "hiking-ascent-mount-toubkal-01.jpg": "Refugio de montaña de piedra con ventanas en arco y tiendas de campaña junto a su muro",
    "hiking-ascent-mount-toubkal-04.jpg": "Lecho de río pedregoso con árboles otoñales anaranjados y laderas de enebros",
    "hiking-ascent-mount-toubkal-05.jpg": "Senderistas haciendo una pausa en un sendero pedregoso sobre un valle",
    "hiking-in-amizmiz-valley.jpg": "Campos verdes en terrazas con muros de piedra y montañas nevadas al fondo",
    "berber-experience-cooking-class.jpg": "Tres tajines listos para cocinar, con especias y aceitunas, sobre mesas bajas",
  },

  days: (n) => (n === 1 ? "1 día" : `${n} días`),
  options: (n) => plural(n, "opción", "opciones"),
  daysRange: (min, max) =>
    min === max ? `de ${min === 1 ? "un día" : `${word(min)} días`}` : `de ${word(min)} a ${word(max)} días`,

  kinds: { trek: "Trekking", excursion: "Excursión" },
  levels: ["", "Fácil", "Moderado", "Difícil", "Muy difícil"],
  notIncluded: { excursion: "Gastos personales", trek: "Gastos personales\nRefrescos" },

  whatsapp: {
    name: "WhatsApp",
    label: "Escríbenos por WhatsApp",
    choose: "¿A qué número quieres escribir?",
    hello: "Hola, me gustaría recibir información sobre las rutas y excursiones de Wild Haven.\nIdioma: español",
    trip: (title, url, details = "") =>
      `Hola, me gustaría recibir información sobre «${title}».\n${url}${details}\nIdioma: español`,
  },

  home: {
    kicker: "Ouirgane · Alto Atlas · Marruecos",
    title: "Trekking por el Alto Atlas\ndesde *Ouirgane*",
    lede: "Treks de dos a ocho días alrededor del Toubkal y excursiones cerca de Ouirgane, a unos 60 km al sur de Marrakech.",
    seeTreks: "Ver los treks",
    seeExcursions: "Ver las excursiones",
    facts: {
      guide: "Un guía de montaña local en todos los treks",
      transfers: "Traslados desde Marrakech incluidos en los treks",
      reply: "Respondemos a tu solicitud por correo electrónico o por teléfono",
    },
    listTitle: (hasExcursions) => (hasExcursions ? "Nuestros *treks y excursiones*" : "Nuestros *treks*"),
    listLede: (treks, excursions) => {
      const walks = `${count(treks)} ${treks < 2 ? "trek" : "treks"}`;
      const outings = `${excursions === 1 ? "una" : word(excursions)} ${excursions === 1 ? "excursión" : "excursiones"}`;
      return `${walks}${excursions > 0 ? ` y ${outings}` : ""} en el Alto Atlas.`;
    },
    allTreks: (n) => (n === 1 ? "Ver el trek" : `Ver los ${n} treks`),
    allExcursions: (n) => (n === 1 ? "Ver la excursión" : `Ver las ${n} excursiones`),
    destinationsTitle: "Nuestros *destinos*",
    allDestinations: "Todos los destinos",
    aboutTitle: "Los valles alrededor del *Toubkal*",
    aboutText: [
      "Caminamos por el Parque Nacional del Toubkal y sus alrededores, desde Ouirgane, un pueblo bereber a unos 60 km al sur de Marrakech, y desde Imlil, al pie del Toubkal.",
      "Recorre el valle de Azzaden hasta Imlil, acampa junto al lago Ifni o sube al Toubkal, el punto más alto del norte de África (4167 m).",
    ],
    aboutLink: "Quiénes somos",
    includedTitle: "Lo que incluye *cada trek*",
    reviewsTitle: "Lo que dicen *nuestros viajeros*",
    allReviews: "Todas las opiniones",
    allGuides: "Todos los consejos",
  },

  included: {
    guide: { title: "Un guía de montaña", text: "Un guía local te acompaña en todos los treks." },
    transfers: {
      title: "Recogida y regreso",
      text: "Los traslados desde y hasta tu alojamiento en Marrakech están incluidos.",
    },
    nights: {
      title: "Equipaje y alojamiento",
      text: "Las mulas llevan el equipaje y la comida, y duermes en casas de familias, albergues, refugios o tiendas de campaña. Solo cambia la semana de bienestar: noches en riad o en hotel, sin mulas.",
    },
    meals: {
      title: "Comidas",
      text: "Almuerzo todos los días de marcha y, en la mayoría de los treks, también cena y desayuno. Comidas vegetarianas a petición.",
    },
  },

  conditions: {
    title: "Antes de *venir*",
    payment: {
      title: "Reserva y pago",
      text: "Para un trek, pagas un anticipo del 30\u00A0% cuatro semanas antes de la llegada y el 70\u00A0% restante en efectivo al llegar, en euros, dólares, libras o dírhams.",
    },
    bring: {
      title: "Qué traer",
      text: "Ropa cómoda y calzado de senderismo, gafas de sol, un sombrero, crema solar y una cámara.",
    },
    pickup: {
      title: "Recogida",
      text: "Si no se puede llegar a tu hotel en coche, por ejemplo porque está en la medina, te esperamos en el aparcamiento más cercano.",
    },
  },

  call: {
    title: "Prepara *tu ruta*",
    text: "Cuéntanos por dónde te gustaría caminar, cuándo y con cuántas personas. Te respondemos por correo electrónico o por teléfono para acordar los detalles. En este sitio web no se paga nada.",
    book: "Solicitar reserva",
  },

  footer: {
    tagline: "Trekking y excursiones en el Alto Atlas, Marruecos.",
    explore: "Explorar",
    contact: "Contacto",
    phone: "Teléfono",
    licence: "Licencia",
    privacy: "Privacidad",
  },

  treks: {
    title: "Trekking en el *Alto Atlas*",
    lede: (n, range) =>
      `${n === 1 ? "Un trek" : `${count(n)} treks`} alrededor del Toubkal y por los valles cercanos a Marrakech, ${range}.`,
    ledeFallback: "Treks de varios días alrededor del Toubkal y por los valles cercanos a Marrakech.",
    jump: "Elige una duración",
    compareTitle: "Compara *los treks*",
    compareCaption: "Del más corto al más largo.",
  },

  compare: { name: "Trek", length: "Duración", start: "Salida", end: "Final", level: "Dificultad" },

  excursions: {
    title: "Excursiones *cerca de Ouirgane*",
    lede: "Unas horas o un día entero en las montañas alrededor de Ouirgane, sin hacer noche.",
  },

  trekGroups: {
    short: {
      label: "2 o 3 días",
      title: "Dos o tres días",
      intro: "Un primer contacto con los valles, o la cumbre del Toubkal en dos días.",
    },
    mid: { label: "De 4 a 6 días", title: "De cuatro a seis días", intro: "De Ouirgane a Imlil a pie, el Toubkal con un día de entrenamiento o el valle de Amizmiz." },
    long: { label: "7 días o más", title: "Siete días o más", intro: "El lago Ifni y la cumbre del Toubkal, o una semana tranquila en Ouirgane." },
  },

  trip: {
    facts: "Lo esencial",
    length: "Duración",
    level: "Dificultad",
    start: "Salida",
    end: "Final",
    distance: "Distancia",
    ascent: "Desnivel positivo",
    places: "Zona",
    book: "Solicitar reserva",
    bookNote: "Es solo una solicitud: en este sitio web no se paga nada. Te respondemos por correo electrónico o por teléfono.",
    untranslated: "Esta página aún no está traducida: parte del texto está en inglés.",
    description: "La ruta",
    highlights: "Lo más destacado",
    day: (n) => `Día ${n}`,
    days: "Día a día",
    steps: "Cómo es la excursión",
    choices: "Elige tu opción",
    choicesText: "La que elijas se añade a tu solicitud de reserva.",
    included: "Incluido",
    notIncluded: "No incluido",
    includedTitle: "Qué incluye",
    extras: "Opcional, a petición",
    tip: "El consejo del guía",
    practical: "Información práctica",
    faq: "Preguntas frecuentes",
    reviews: "Opiniones sobre esta ruta",
    similar: "También *te puede interesar*",
    photoAlt: (title, n, total) => `${title}: foto ${n} de ${total}`,
    photos: (n) => `Ver las ${n} fotos`,
    closePhotos: "Cerrar",
  },

  map: {
    title: "Mapa",
    open: "Abrir el mapa interactivo",
    openGoogle: "Mostrar el mapa",
    googleNote: "Este mapa está alojado en Google My Maps. Google puede instalar cookies cuando se muestra.",
    googlePrivacy: "Política de privacidad de Google",
    googleLink: "Abrir este mapa en el sitio de Google",
    dayFilter: "Elegir un día",
    wholeTrip: "Todo el recorrido",
    loading: "Cargando el mapa…",
    recentre: "Centrar el mapa",
    previous: "Lugar anterior",
    next: "Lugar siguiente",
    startLink: "Punto de salida en Google Maps",
    illustrative: "Las líneas discontinuas indican el orden de los lugares, no el camino entre ellos.",
    orientation: "Este mapa es solo una referencia: no te guíes por él en la montaña.",
    noBasemap: "El mapa de fondo no está disponible en este momento. Los lugares y los trazados siguen visibles.",
    noMap: "El mapa interactivo no se puede mostrar en este dispositivo. El croquis muestra los lugares y los trazados.",
    sketch: "Croquis del recorrido, de la salida a la llegada",
    unconfirmed: "Aún no está en el mapa",
    modes: { car: "En coche", walk: "A pie", horse: "A caballo" },
    kinds: {
      recorded: "Trazado GPS confirmado por nuestro equipo",
      drawn: "Trazado hecho a mano, orientativo",
      computed: "Ruta calculada, orientativa",
    },
    link: "Enlace entre dos lugares, no es un camino",
    start: "Salida",
    end: "Llegada",
    pin: "Lugar {number}: {name}",
    controls: {
      title: "Mapa del recorrido",
      zoomIn: "Acercar",
      zoomOut: "Alejar",
      enterFullscreen: "Pantalla completa",
      exitFullscreen: "Salir de pantalla completa",
      attribution: "Créditos del mapa",
      ctrlScroll: "Usa Ctrl + rueda para acercar el mapa",
      cmdScroll: "Usa ⌘ + rueda para acercar el mapa",
      twoFingers: "Usa dos dedos para mover el mapa",
    },
  },

  book: {
    title: "Solicitud *de reserva*",
    lede: "Es cosa de un minuto, y aquí no se paga nada.",
  },

  notFound: {
    title: "Página *no encontrada*",
    text: "Esta página no existe o se ha movido.",
    back: "Volver al inicio",
  },
}, unitSpacing);
