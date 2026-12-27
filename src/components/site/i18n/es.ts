import type { BookingMessage, Dictionary } from "./en";

/** Spanish texts of the public site (same keys as ./en.ts, the reference). Visitors are addressed as « tú ». */

const WORDS = ["Ningún", "Un", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez", "Once", "Doce"];
const count = (n: number) => WORDS[n] ?? String(n);
const word = (n: number) => (n === 1 ? "uno" : count(n).toLowerCase());
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const es: Dictionary = {
  name: "Español",
  ogLocale: "es_ES",
  dateLocale: "es-ES",
  skip: "Saltar al contenido",

  meta: {
    homeTitle: "Wild Haven: treks en el Alto Atlas",
    description:
      "Treks de dos a ocho días en el Alto Atlas: el valle de Azzaden, Imlil, el lago Ifni, el valle de Amizmiz y la cumbre del Toubkal, a 4167 m.",
    treksTitle: "Treks y circuitos en el Alto Atlas",
    excursionsTitle: "Excursiones alrededor de Ouirgane",
    excursionsDescription:
      "Excursiones sin pernoctar alrededor de Ouirgane, en las montañas del Alto Atlas, al sur de Marrakech.",
    bookTitle: "Reserva un trek en el Alto Atlas",
    bookDescription:
      "Elige un trek o un circuito en el Alto Atlas y envíanos tu solicitud. Todos los treks incluyen traslados desde Marrakech, un guía de montaña y el almuerzo.",
    notFound: "Página no encontrada",
  },

  nav: {
    main: "Principal",
    footer: "Pie de página",
    activities: "Actividades",
    treks: "Treks y circuitos",
    home: "Inicio",
    homeLabel: "Wild Haven, inicio",
    book: "Reservar un viaje",
    bookShort: "Reservar",
    language: "Idioma",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "Un excursionista en el sendero sobre un pueblo de piedra",
    "ouirgane-trekking.jpg": "Una fila de excursionistas cruzando un valle rocoso",
    "ouirgane-hiking.jpg": "Un lago entre laderas boscosas",
    "hiking-ascent-mount-toubkal-01.jpg": "Un refugio de montaña con tiendas bajo picos rocosos",
    "hiking-ascent-mount-toubkal-04.jpg": "Un amplio valle rocoso con árboles otoñales bajo un cielo azul",
    "hiking-ascent-mount-toubkal-05.jpg": "Excursionistas en un sendero pedregoso sobre un valle",
    "hiking-ascent-to-mount-of-toubkal.jpg": "Excursionistas en la cresta rocosa de la cumbre",
    "hiking-in-amizmiz-valley.jpg": "Campos verdes en terrazas en un valle",
    "trek-morocco-high-atlas.jpg": "Un excursionista entre rocas y nieve en un valle alto",
    "mount-toubkal-trek.jpg": "Tres excursionistas descansando sobre las cordilleras",
    "berber-experience-cooking-class.jpg": "Tajines y pequeños platos sobre una mesa redonda",
    "atlas-landscape-with-mule-ride-in-mountain.jpg": "El verde valle de Ouirgane visto desde arriba",
  },

  days: (n) => (n === 1 ? "1 día" : `${n} días`),
  options: (n) => plural(n, "opción", "opciones"),
  count,
  daysRange: (min, max) => (min === max ? `de ${word(min)} días` : `de ${word(min)} a ${word(max)} días`),
  or: " o ",

  levels: ["", "Fácil", "Subidas suaves", "Un esfuerzo de montaña completo", "Exigente"],
  starts: "Salida",
  notIncluded: { excursion: "gastos personales", trek: "gastos personales, refrescos" },
  whatsappHello: "Hola, me gustaría información sobre un viaje desde Ouirgane.",
  whatsappLabel: "Escríbenos por WhatsApp",

  home: {
    eyebrow: "Ouirgane · Alto Atlas · Marruecos",
    title: "Camina por el Alto Atlas\ndesde *Ouirgane*",
    chooseActivity: "Elige una actividad",
    aboutEyebrow: "Dónde caminamos",
    aboutTitle: "Treks y circuitos en los valles alrededor del *Toubkal*",
    intro:
      "Treks y circuitos de dos a ocho días alrededor del Parque Nacional del Toubkal: desde Ouirgane, un pueblo bereber a unos 60 km al sur de Marrakech, y desde Imlil, al pie del Toubkal.",
    aboutSubtitle: "Valles tranquilos, un lago de montaña y *el techo del norte de África*",
    aboutText:
      "Recorre el valle de Azzaden hasta Imlil, acampa junto al lago Ifni o sube al Toubkal: con 4167 m, el punto más alto del norte de África.",
    highlightsEyebrow: "Destacados",
    highlightsTitle: (n) => (n === 1 ? "Empieza por *este viaje*" : "Empieza por *estos dos viajes*"),
    seeTrip: "Ver el viaje",
    activitiesEyebrow: "Actividades",
    activitiesTitle: (hasExcursions) => (hasExcursions ? "Elige tu *actividad*" : "Elige tu *trek*"),
    activitiesLede: (treks, excursions) => {
      const extra = excursions === 1 ? " y una excursión" : ` y ${word(excursions)} excursiones`;
      return `${count(treks)} treks y circuitos${excursions > 0 ? extra : ""} en el Alto Atlas.`;
    },
    includedEyebrow: "Incluido",
    includedTitle: "Lo que incluye *cada trek*",
  },

  included: {
    guide: { title: "Un guía de montaña", text: "Todos los treks incluyen un guía de montaña local." },
    transfers: {
      title: "Recogida y regreso",
      text: "Los traslados desde y hasta tu alojamiento en Marrakech están incluidos.",
    },
    nights: {
      title: "Mulas y noches",
      text: "Las mulas llevan el equipaje y la comida. Duermes en casas de pueblo, albergues, refugios, tiendas o, en la semana de bienestar, en un riad u hotel.",
    },
    meals: {
      title: "Comidas",
      text: "Almuerzo todos los días y, en la mayoría de los treks, también cena y desayuno. Comidas vegetarianas bajo petición.",
    },
  },

  conditions: {
    eyebrow: "Información útil",
    title: "Antes de *venir*",
    payment: {
      title: "Reserva y pago",
      text: "Un anticipo del 30 % cuatro semanas antes de la llegada y el 70 % restante en efectivo al llegar. Euros, dólares, libras o dírhams.",
    },
    bring: {
      title: "Qué traer",
      text: "Ropa cómoda y calzado de montaña, gafas de sol, un sombrero, crema solar y una cámara.",
    },
    food: { title: "Comida", text: "Comidas vegetarianas bajo petición." },
    pickup: {
      title: "Recogida",
      text: "Si no se puede llegar a tu hotel en coche, por ejemplo dentro de la medina, te esperamos en el aparcamiento más cercano.",
    },
  },

  footer: {
    eyebrow: "Cuando quieras",
    title: "Empieza en *Ouirgane*",
    whatsapp: "Escribir por WhatsApp",
    phone: "Teléfono",
    email: "Correo",
  },

  treks: {
    title: "Treks y circuitos",
    eyebrow: "Actividades · Varios días",
    lede: (n, range) => `${count(n)} viajes a pie por el Alto Atlas, ${range}.`,
    ledeFallback: "Viajes a pie de varios días por el Alto Atlas.",
    filterLabel: "Filtrar por duración",
    all: "Todos los treks y circuitos",
  },

  excursions: {
    title: "Excursiones",
    eyebrow: "Actividades · Sin pernoctar",
    lede: "Salidas sin pernoctar, alrededor de Ouirgane y en el Alto Atlas.",
    listTitle: "Ida y vuelta *el mismo día*",
  },

  trekGroups: {
    short: {
      label: "2 a 3 días",
      title: "Dos y tres días",
      intro: "Una primera muestra de los valles, o una subida rápida a la cumbre.",
    },
    mid: { label: "4 a 6 días", title: "De cuatro a seis días", intro: "Tiempo para dejar atrás los senderos concurridos." },
    long: { label: "7 días o más", title: "Siete días o más", intro: "Largas travesías y una semana más tranquila en Ouirgane." },
  },

  activities: {
    groupLabel: "Mostrar actividades",
    all: "Todas",
    excursions: "Excursiones",
    treks: "Treks y circuitos",
    excursion: "Excursión",
    trek: "Trek",
    details: "Detalles",
    book: "Reservar",
  },

  trip: {
    excursionList: "Excursiones",
    trekList: "Treks y circuitos",
    excursionEyebrow: "Excursión",
    trekEyebrow: "Treks y circuitos",
    breadcrumb: "Ruta de navegación",
    factsLabel: "Datos del viaje",
    length: "Duración",
    level: "Nivel",
    start: "Salida",
    book: "Reservar este viaje",
    allExcursions: "Todas las excursiones",
    allTreks: "Todos los treks y circuitos",
    see: "Ver el viaje",
    planEyebrow: "Día a día",
    planTitle: "El programa, *día a día*",
    dayByDay: "Día a día",
    day: (n) => `Día ${n}`,
    stepByStep: "Paso a paso",
    stepsTitle: "El programa, *paso a paso*",
    formulasEyebrow: "Opciones",
    formulasTitle: "Elige *tu opción*",
    formulasText: "Elige la que prefieras: se añade a tu solicitud de reserva.",
    extras: "Opcional, bajo petición",
    detailsEyebrow: "En detalle",
    detailsTitle: "Más sobre *este viaje*",
    includedEyebrow: "Incluido",
    includedTitle: "Qué está *incluido*",
    whatIsIncluded: "Qué está incluido",
    included: "Incluido",
    notIncluded: "No incluido",
    notIncludedInline: (items) => `No incluido: ${items}.`,
    photosEyebrow: "Fotos",
    photosTitle: "Más *fotos*",
    photoAlt: (title, n, total) => `${title}: foto ${n} de ${total}`,
  },

  journey: {
    eyebrow: "Mapa",
    title: "Explora *tu recorrido*",
    dayFilter: "Elegir un día",
    allDays: "Todo el recorrido",
    loading: "Cargando el mapa…",
    recentre: "Centrar el mapa",
    showOnMap: "Ver en el mapa",
    startLink: "Punto de salida en Google Maps",
    illustrative: "Itinerario orientativo",
    illustrativeNote: "Solo se dibujan los lugares y los trazados confirmados.",
    orientation: "Solo para orientarse: no uses este mapa para navegar en la montaña.",
    noBasemap: "El mapa de fondo no está disponible en este momento. Los lugares y los trazados siguen visibles.",
    noMap: "El mapa interactivo no se puede mostrar en este dispositivo. El croquis muestra los lugares y los trazados.",
    sketch: "Croquis de los lugares y los trazados",
    roles: { start: "Salida", end: "Llegada" },
    modes: { car: "En coche", walk: "A pie", horse: "A caballo" },
    pin: (numbers, name) => `Etapa ${numbers}: ${name}`,
    controls: {
      title: "Mapa del viaje",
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
    eyebrow: "Reserva",
    title: "Reserva un viaje",
    lede: "Responde a unas preguntas y envíanos tu solicitud.",
  },

  notFound: {
    eyebrow: "Error 404",
    title: "Página *no encontrada*",
    text: "Esta página no existe o se ha movido.",
    back: "Volver al inicio",
  },

  booking: {
    errors: {
      trip: "Elige un viaje.",
      formula: "Elige una opción.",
      date: "Elige una fecha, hoy o más adelante.",
      adults: (max) => `Elige entre 1 y ${max} adultos.`,
      children: (max) => `Elige entre 0 y ${max} niños.`,
      name: "Escribe tu nombre.",
      email: "Escribe un correo electrónico válido.",
      phone: "Escribe un teléfono donde podamos llamarte (de 6 a 20 caracteres).",
      note: "Tu mensaje es demasiado largo (1000 caracteres como máximo).",
    },
    tooMany: "Has enviado varias solicitudes en poco tiempo. Espera unos minutos, o envíala por WhatsApp o por correo.",
    failed: "Lo sentimos, no hemos podido enviar tu solicitud. Inténtalo de nuevo, o envíala por WhatsApp o por correo.",
    offline: "Lo sentimos, no hemos podido enviar tu solicitud. Comprueba tu conexión e inténtalo de nuevo.",
    message: ({ adults, children, trip, formula, date, name, note }: BookingMessage) => {
      const total = adults + children;
      const solo = total === 1;
      const who =
        children > 0
          ? `${total} personas (${plural(adults, "adulto", "adultos")} y ${plural(children, "niño", "niños")})`
          : `${total} personas`;
      const what = trip ? `el viaje «${trip}»${formula ? ` (opción: ${formula})` : ""}` : "un viaje";
      return (
        (solo ? "Hola, viajo por mi cuenta" : `Hola, somos ${who}`) +
        ` y ${solo ? "me" : "nos"} interesa ${what} desde Ouirgane. ` +
        (date
          ? `${solo ? "Me" : "Nos"} gustaría venir el ${date}.`
          : `Aún no ${solo ? "tengo" : "tenemos"} fechas fijas.`) +
        ` ¿${solo ? "Me" : "Nos"} pueden ayudar a organizarlo?` +
        (name ? ` Me llamo ${name}.` : "") +
        (note ? `\n\n${note}` : "")
      );
    },
    subject: (trip) => (trip ? `Solicitud de reserva: ${trip}` : "Solicitud de reserva"),
    thanks: (name) => (name ? `Gracias, ${name}` : "Gracias"),
    sentBooking: [
      "Hemos recibido tu solicitud de reserva. Tu referencia es ",
      ". Te contactaremos por correo o por teléfono para confirmarla.",
    ],
    sentQuestion: "Hemos recibido tu mensaje. Te responderemos por correo para ayudarte a organizar tu viaje.",
    trip: "¿Qué viaje?",
    notSure: "Todavía no lo sé",
    formula: "¿Qué opción?",
    chooseFormula: "Elige una opción",
    date: "¿Cuándo?",
    dateHint: "¿Aún sin fecha? Puedes dejarlo vacío.",
    adults: "Adultos",
    children: "Niños",
    fewerAdults: "Menos adultos",
    moreAdults: "Más adultos",
    fewerChildren: "Menos niños",
    moreChildren: "Más niños",
    name: "Tu nombre",
    email: "Correo electrónico",
    phone: "Teléfono",
    optional: " (opcional)",
    note: "¿Algo más? (opcional)",
    honeypot: "Deja este campo vacío",
    sending: "Enviando…",
    sendBooking: "Enviar solicitud de reserva",
    sendQuestion: "Enviar mi pregunta",
    yourMessage: "Tu mensaje",
    sendWhatsapp: "Enviar por WhatsApp",
    sendEmail: "Enviar por correo",
    preferTalk: "¿Prefieres hablar?",
    writeTo: "Escribe a",
    call: "Llama al",
  },
};
