import type { Locale } from "./config";
import { typeset } from "./typography";

/**
 * Words of the request form. `form` goes to the browser, in the language of the page only: plain
 * strings, whose {words} are replaced there (../journey/fill.ts).
 */

const en = {
  form: {
    trip: "Which trip?",
    notSure: "I am not sure yet",
    helpToChoose: "We will help you choose",
    formula: "Which option?",
    chooseFormula: "Choose an option",
    date: "When?",
    dateHint: "No date yet? Leave this empty and we will choose one together.",
    adults: "Adults",
    children: "Children",
    fewerAdults: "Fewer adults",
    moreAdults: "More adults",
    fewerChildren: "Fewer children",
    moreChildren: "More children",
    people: { adult: "1 adult", adults: "{count} adults", child: "1 child", children: "{count} children" },
    name: "Your name",
    email: "Email",
    phone: "Phone or WhatsApp",
    phoneHint: "Start with your country code, for example +44.",
    note: "Anything else?",
    optional: "(optional)",
    honeypot: "Leave this field empty",
    send: "Send my request",
    sending: "Sending…",
    /** Second way to send: a link, or the two numbers of the dashboard after `whatsappNumbers`. */
    whatsapp: "Send it on WhatsApp instead",
    whatsappNumbers: "Or send it on WhatsApp:",
    errors: {
      trip: "This trip is no longer offered. Please choose another one.",
      formula: "Please choose an option.",
      date: "Please choose a date between today and two years from now, or leave it empty.",
      name: "Please enter your name.",
      email: "Please enter your full email address, such as name@example.com.",
      phone: "Please check this number, or leave it empty.",
    },
    failures: {
      tooMany: "You have sent several requests in a short time. Please wait ten minutes, or write to us directly.",
      failed: "Sorry, your request could not be sent. Please try again, or write to us directly.",
      offline: "Sorry, your request could not be sent. Check your connection and try again: what you typed is still here.",
    },
    /** What the team reads: a request whose date is open, and the end of the WhatsApp message. */
    message: {
      noTrip: "Trip: not chosen yet",
      date: "Date: {date}",
      openDate: "Date: not fixed yet",
      people: "People: {people}",
    },
    sent: {
      thanks: "Thank you, {name}",
      booking: "We have your request. Your booking is not confirmed yet: we will contact you to confirm it.",
      openDate: "We have your request. The date is still open: we will contact you to choose it together.",
      question: "We have your message. We will contact you to help you plan your trip.",
      trip: "Trip",
      formula: "Option",
      date: "Date",
      people: "People",
      contact: "Your contact details",
      reference: "Reference",
      noTrip: "Not chosen yet",
      noDate: "Not fixed yet",
      again: "Send another request",
    },
  },
  noScript:
    "This form needs JavaScript, which is switched off in your browser. You can also call us or write to us: our details are on this page.",
  next: {
    title: "What happens next",
    steps: ["We reply by email or phone.", "We agree on the date and the details with you, then confirm your booking."],
  },
  talk: "Prefer to talk to us?",
  /** Under the form. What the owner has not filled in the dashboard is left out. `\u2060` keeps the number of the law on one line. */
  privacy: {
    use: "{name} uses these details only to answer your request and organise your trip.",
    rights: "You can see them, correct them or object to their use (Moroccan law 09-\u206008).",
    rightsAt: "You can see them, correct them or object to their use (Moroccan law 09-\u206008) by writing to {email}.",
    declared: "Our use of these details is declared to the CNDP, the Moroccan data protection authority, under number {number}.",
    more: "Privacy",
  },
};

const fr: typeof en = typeset<typeof en>({
  form: {
    trip: "Quel trek ou quelle excursion ?",
    notSure: "Je ne sais pas encore",
    helpToChoose: "Nous vous aiderons à choisir",
    formula: "Quelle formule ?",
    chooseFormula: "Choisir une formule",
    date: "Quand ?",
    dateHint: "Date pas encore fixée ? Laissez ce champ vide : nous la choisirons ensemble.",
    adults: "Adultes",
    children: "Enfants",
    fewerAdults: "Moins d'adultes",
    moreAdults: "Plus d'adultes",
    fewerChildren: "Moins d'enfants",
    moreChildren: "Plus d'enfants",
    people: { adult: "1 adulte", adults: "{count} adultes", child: "1 enfant", children: "{count} enfants" },
    name: "Votre nom",
    email: "E-mail",
    phone: "Téléphone ou WhatsApp",
    phoneHint: "Commencez par l'indicatif de votre pays, par exemple +33.",
    note: "Autre chose à nous dire ?",
    optional: "(facultatif)",
    honeypot: "Laissez ce champ vide",
    send: "Envoyer ma demande",
    sending: "Envoi en cours…",
    whatsapp: "Envoyer plutôt par WhatsApp",
    whatsappNumbers: "Ou envoyez-la par WhatsApp :",
    errors: {
      trip: "Ce choix n'est plus proposé. Veuillez en faire un autre.",
      formula: "Veuillez choisir une formule.",
      date: "Veuillez choisir une date d'ici deux ans, ou laisser ce champ vide.",
      name: "Veuillez indiquer votre nom.",
      email: "Veuillez indiquer votre adresse e-mail complète, comme nom@exemple.com.",
      phone: "Veuillez vérifier ce numéro, ou laisser ce champ vide.",
    },
    failures: {
      tooMany: "Vous avez envoyé plusieurs demandes en peu de temps. Veuillez patienter dix minutes, ou écrivez-nous directement.",
      failed: "Désolés, votre demande n'a pas pu être envoyée. Veuillez réessayer, ou écrivez-nous directement.",
      offline:
        "Désolés, votre demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez : ce que vous avez écrit est toujours là.",
    },
    message: {
      noTrip: "Trek ou excursion : à choisir",
      date: "Date : {date}",
      openDate: "Date : pas encore fixée",
      people: "Personnes : {people}",
    },
    sent: {
      thanks: "Merci, {name}",
      booking: "Nous avons bien reçu votre demande. Votre réservation n'est pas encore confirmée : nous vous contacterons pour la confirmer.",
      openDate: "Nous avons bien reçu votre demande. La date reste à fixer : nous vous contacterons pour la choisir ensemble.",
      question: "Nous avons bien reçu votre message. Nous vous contacterons pour vous aider à préparer votre séjour.",
      trip: "Trek ou excursion",
      formula: "Formule",
      date: "Date",
      people: "Personnes",
      contact: "Vos coordonnées",
      reference: "Référence",
      noTrip: "À choisir",
      noDate: "Pas encore fixée",
      again: "Envoyer une autre demande",
    },
  },
  noScript:
    "Ce formulaire a besoin de JavaScript, qui est désactivé dans votre navigateur. Vous pouvez aussi nous appeler ou nous écrire : nos coordonnées sont sur cette page.",
  next: {
    title: "Et ensuite ?",
    steps: [
      "Nous vous répondons par e-mail ou par téléphone.",
      "Nous choisissons avec vous la date et les détails, puis nous confirmons votre réservation.",
    ],
  },
  talk: "Vous préférez nous parler ?",
  privacy: {
    use: "{name} utilise ces informations uniquement pour répondre à votre demande et organiser votre voyage.",
    rights: "Vous pouvez y accéder, les rectifier ou vous opposer à leur utilisation (loi marocaine 09-\u206008).",
    rightsAt: "Vous pouvez y accéder, les rectifier ou vous opposer à leur utilisation (loi marocaine 09-\u206008) en écrivant à {email}.",
    declared: "Traitement déclaré à la CNDP, l'autorité marocaine de protection des données, sous le numéro {number}.",
    more: "Confidentialité",
  },
});

const es: typeof en = {
  form: {
    trip: "¿Qué ruta o excursión?",
    notSure: "Todavía no lo sé",
    helpToChoose: "Te ayudaremos a elegir",
    formula: "¿Qué opción?",
    chooseFormula: "Elige una opción",
    date: "¿Cuándo?",
    dateHint: "¿Aún sin fecha? Déjalo vacío: la elegiremos juntos.",
    adults: "Adultos",
    children: "Niños",
    fewerAdults: "Menos adultos",
    moreAdults: "Más adultos",
    fewerChildren: "Menos niños",
    moreChildren: "Más niños",
    people: { adult: "1 adulto", adults: "{count} adultos", child: "1 niño", children: "{count} niños" },
    name: "Tu nombre",
    email: "Correo electrónico",
    phone: "Teléfono o WhatsApp",
    phoneHint: "Empieza por el prefijo de tu país, por ejemplo +34.",
    note: "¿Algo más?",
    optional: "(opcional)",
    honeypot: "Deja este campo vacío",
    send: "Enviar mi solicitud",
    sending: "Enviando…",
    whatsapp: "Prefiero enviarla por WhatsApp",
    whatsappNumbers: "O envíala por WhatsApp:",
    errors: {
      trip: "Esta ruta o excursión ya no está disponible. Elige otra.",
      formula: "Elige una opción.",
      date: "Elige un día a partir de hoy, dentro de los próximos dos años, o déjalo vacío.",
      name: "Escribe tu nombre.",
      email: "Escribe tu correo electrónico completo, como nombre@ejemplo.com.",
      phone: "Comprueba este número, o déjalo vacío.",
    },
    failures: {
      tooMany: "Has enviado varias solicitudes en poco tiempo. Espera diez minutos, o escríbenos directamente.",
      failed: "Lo sentimos, no se ha podido enviar tu solicitud. Inténtalo de nuevo, o escríbenos directamente.",
      offline:
        "Lo sentimos, no se ha podido enviar tu solicitud. Comprueba tu conexión e inténtalo de nuevo: lo que has escrito sigue aquí.",
    },
    message: {
      noTrip: "Ruta o excursión: aún por elegir",
      date: "Fecha: {date}",
      openDate: "Fecha: aún sin fijar",
      people: "Personas: {people}",
    },
    sent: {
      thanks: "Gracias, {name}",
      booking: "Hemos recibido tu solicitud. Tu reserva todavía no está confirmada: nos pondremos en contacto contigo para confirmarla.",
      openDate: "Hemos recibido tu solicitud. La fecha sigue abierta: nos pondremos en contacto contigo para elegirla juntos.",
      question: "Hemos recibido tu mensaje. Nos pondremos en contacto contigo para ayudarte a preparar tu viaje.",
      trip: "Ruta o excursión",
      formula: "Opción",
      date: "Fecha",
      people: "Personas",
      contact: "Tus datos",
      reference: "Referencia",
      noTrip: "Aún por elegir",
      noDate: "Aún sin fijar",
      again: "Enviar otra solicitud",
    },
  },
  noScript:
    "Este formulario necesita JavaScript, que está desactivado en tu navegador. También puedes llamarnos o escribirnos: nuestros datos están en esta página.",
  next: {
    title: "¿Y después?",
    steps: [
      "Te respondemos por correo electrónico o por teléfono.",
      "Elegimos contigo la fecha y los detalles, y confirmamos tu reserva.",
    ],
  },
  talk: "¿Prefieres hablar con nosotros?",
  privacy: {
    use: "{name} utiliza estos datos únicamente para responder a tu solicitud y organizar tu viaje.",
    rights: "Puedes acceder a ellos, rectificarlos u oponerte a su uso (ley marroquí 09-\u206008).",
    rightsAt: "Puedes acceder a ellos, rectificarlos u oponerte a su uso (ley marroquí 09-\u206008) escribiendo a {email}.",
    declared: "Tratamiento declarado a la CNDP, la autoridad marroquí de protección de datos, con el número {number}.",
    more: "Privacidad",
  },
};

const BOOKING: Record<Locale, typeof en> = { en, fr, es };

export const bookingWords = (locale: Locale) => BOOKING[locale];
export type FormWords = (typeof en)["form"];
