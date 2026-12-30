import type { Locale } from "./config";
import { typeset } from "./typography";

/**
 * Words of /privacy. Every sentence describes what the site really does: when the code changes
 * (forms, maps, measure of the audience, reviews), change them and `PRIVACY_DATE` too.
 */

/** Last change of these texts. */
export const PRIVACY_DATE = "2026-12-30";

const en = {
  title: "Your *privacy*",
  lead: "What we do with the information you give us, and what we count when you visit this site.",
  searchTitle: "Privacy: what we do with your information",
  searchDescription: "The information that Wild Haven collects on this site, what it is used for, who sees it, and how to have it corrected or deleted.",
  who: {
    title: "Who we are",
    responsible: (name: string, address: string) =>
      `${name}${address && `, ${address},`} is responsible for the information collected on this site.`,
    contact: "To contact us:",
    declared: (number: string) => `Our use of this information is declared to the CNDP, the Moroccan data protection authority, under number ${number}.`,
  },
  requests: {
    title: "When you send us a request",
    text: [
      "The forms ask for your name and your email address and, for a trip, the number of people. The date, the phone number and the message are optional. We also note the language of the page, so that we can answer you in the same language. Until you send it, what you type stays in this tab of your browser.",
      "We use this information only to answer you and to organise your trip. You can ask us to delete it at any time.",
    ],
  },
  reviews: {
    title: "When you write a review",
    text: [
      "After a trip, we may send you a personal link to write a review. We publish what you give us: the name of your choice, your country, your rating, your text and your photos. You can withdraw your review at any time with the same link, or ask us to remove it.",
    ],
  },
  visits: {
    title: "When you visit our pages",
    text: [
      "We count the visits to our pages ourselves, without cookies and without passing anything on to another company. In the same way, we count the clicks on WhatsApp and the booking forms that are begun, never what you type. For each visit, our server receives the address of the page, the time zone of your device, your IP address and the name of your browser. The time zone is used to estimate your country and is not kept.",
      "The IP address and the browser are only used to leave out robots and to calculate, with a random key that changes every day, a code that prevents us from counting you twice on the same day. They are not kept, and the codes and the key are deleted the next day. We only keep daily totals, for 25 months at most.",
      "You can opt out with the button below: your choice is kept in this browser. We also respect the “Do Not Track” and “Global Privacy Control” signals of your browser.",
    ],
    refuse: "Do not count my visits",
    refused: "Your visits are not counted in this browser.",
    accept: "Count my visits again",
    signal: "Your browser asks us not to count your visits: they are not counted.",
  },
  services: {
    title: "Maps and WhatsApp",
    text: [
      "A map loads only when you ask for it. Its background then comes from OpenFreeMap, delivered by Cloudflare, and the satellite view from EOX: these services receive your IP address.",
      "WhatsApp opens only when you press its button. What you write there goes through WhatsApp, under its own rules.",
      "If a map was made with Google My Maps, Google receives your IP address as soon as you open it and may set cookies on your device.",
    ],
    google: "How Google uses this information",
  },
  security: {
    title: "Security",
    text: ["To block automated messages, our server keeps your IP address in its memory for a few minutes. The site does not record it."],
  },
  access: {
    title: "Who sees this information",
    text: (hosting: string) => `On this site, your information is read by our team. It is stored by the company that hosts the site${hosting && `: ${hosting}`}.`,
  },
  rights: {
    title: "Your rights",
    text: [
      "You can ask to see the information we hold about you, to have it corrected or deleted, or object to its use (Moroccan law 09-08 and, if you are in the European Union, the GDPR). Contact us as shown above.",
      "What we delete can stay for a while in our backup copies, until newer ones replace them.",
      "If our answer does not satisfy you, you can turn to the CNDP in Morocco (www.cndp.ma) or to the data protection authority of your country.",
    ],
  },
  updated: "Updated on",
};

const fr: typeof en = typeset<typeof en>({
  title: "Votre *vie privée*",
  lead: "Ce que nous faisons des informations que vous nous donnez, et de vos visites sur ce site.",
  searchTitle: "Confidentialité : vos données sur ce site",
  searchDescription: "Les informations que Wild Haven recueille sur ce site, leur usage, qui les voit, et comment les faire corriger ou supprimer.",
  who: {
    title: "Qui sommes-nous ?",
    responsible: (name, address) => `${name}${address && `, ${address},`} est responsable des informations recueillies sur ce site.`,
    contact: "Pour nous contacter :",
    declared: (number) => `Traitement déclaré à la CNDP, l'autorité marocaine de protection des données, sous le numéro ${number}.`,
  },
  requests: {
    title: "Quand vous nous envoyez une demande",
    text: [
      "Les formulaires demandent votre nom et votre adresse e-mail et, pour un trek ou une excursion, le nombre de personnes. La date, le téléphone et le message sont facultatifs. Nous notons aussi la langue de la page, pour vous répondre dans la même. Tant que vous ne l'envoyez pas, ce que vous tapez reste dans cet onglet de votre navigateur.",
      "Ces informations servent uniquement à vous répondre et à organiser votre voyage. Vous pouvez nous demander de les supprimer à tout moment.",
    ],
  },
  reviews: {
    title: "Quand vous donnez votre avis",
    text: [
      "Après un trek ou une excursion, nous pouvons vous envoyer un lien personnel pour donner votre avis. Nous publions ce que vous indiquez : le nom de votre choix, votre pays, votre note, votre texte et vos photos. Vous pouvez retirer votre avis à tout moment avec ce même lien, ou nous le demander.",
    ],
  },
  visits: {
    title: "Quand vous visitez nos pages",
    text: [
      "Nous comptons nous-mêmes les visites de nos pages, sans cookie et sans rien transmettre à une autre entreprise. Nous comptons de la même façon les clics vers WhatsApp et les formulaires de réservation commencés, jamais ce que vous y écrivez. À chaque visite, notre serveur reçoit la page consultée, le fuseau horaire de votre appareil, votre adresse IP et le nom de votre navigateur. Le fuseau horaire sert à estimer votre pays et n'est pas conservé.",
      "L'adresse IP et le navigateur servent uniquement à écarter les robots et à calculer, avec une clé aléatoire qui change chaque jour, un code qui évite de vous compter deux fois le même jour. Ils ne sont pas conservés ; les codes et la clé sont supprimés le lendemain. Nous gardons seulement des totaux par jour, pendant 25 mois au plus.",
      "Vous pouvez refuser avec le bouton ci-dessous : votre choix est gardé dans ce navigateur. Nous respectons aussi les signaux « Do Not Track » et « Global Privacy Control » de votre navigateur.",
    ],
    refuse: "Ne pas compter mes visites",
    refused: "Vos visites ne sont pas comptées dans ce navigateur.",
    accept: "Compter de nouveau mes visites",
    signal: "Votre navigateur nous demande de ne pas compter vos visites : elles ne sont pas comptées.",
  },
  services: {
    title: "Cartes et WhatsApp",
    text: [
      "Une carte ne se charge que si vous le demandez. Son fond vient alors d'OpenFreeMap, distribué par Cloudflare, et la vue satellite d'EOX : ces services reçoivent votre adresse IP.",
      "WhatsApp ne s'ouvre que si vous appuyez sur son bouton. Ce que vous y écrivez passe par WhatsApp, selon ses propres règles.",
      "Quand une carte a été faite avec Google My Maps, Google reçoit votre adresse IP dès que vous l'ouvrez, et peut déposer des cookies sur votre appareil.",
    ],
    google: "Comment Google utilise ces informations",
  },
  security: {
    title: "Sécurité",
    text: ["Contre les envois automatiques, notre serveur garde votre adresse IP en mémoire pendant quelques minutes. Le site ne l'enregistre pas."],
  },
  access: {
    title: "Qui voit ces informations",
    text: (hosting) => `Sur ce site, vos informations sont lues par notre équipe. Elles sont conservées chez notre hébergeur${hosting && ` : ${hosting}`}.`,
  },
  rights: {
    title: "Vos droits",
    text: [
      "Vous pouvez demander à voir les informations qui vous concernent, les faire corriger ou supprimer, ou vous opposer à leur utilisation (loi marocaine 09-08 et, si vous êtes dans l'Union européenne, RGPD). Contactez-nous comme indiqué plus haut.",
      "Ce que nous supprimons peut rester quelque temps dans nos copies de sauvegarde, jusqu'à ce que de plus récentes les remplacent.",
      "Si notre réponse ne vous convient pas, vous pouvez vous adresser à la CNDP au Maroc (www.cndp.ma) ou à l'autorité de protection des données de votre pays.",
    ],
  },
  updated: "Page mise à jour le",
});

const es: typeof en = {
  title: "Tu *privacidad*",
  lead: "Qué hacemos con la información que nos das y con tus visitas a este sitio.",
  searchTitle: "Privacidad: qué hacemos con tus datos",
  searchDescription: "La información que Wild Haven recoge en este sitio, para qué sirve, quién la ve y cómo pedir que se corrija o se elimine.",
  who: {
    title: "Quiénes somos",
    responsible: (name, address) => `${name}${address && `, ${address},`} es responsable de la información recogida en este sitio.`,
    contact: "Para contactarnos:",
    declared: (number) => `Tratamiento declarado a la CNDP, la autoridad marroquí de protección de datos, con el número ${number}.`,
  },
  requests: {
    title: "Cuando nos envías una solicitud",
    text: [
      "Los formularios piden tu nombre y tu correo electrónico y, para un trek o una excursión, el número de personas. La fecha, el teléfono y el mensaje son opcionales. También anotamos el idioma de la página, para responderte en el mismo. Hasta que la envías, lo que escribes se queda en esta pestaña de tu navegador.",
      "Usamos esta información únicamente para responderte y organizar tu viaje. Puedes pedirnos que la eliminemos en cualquier momento.",
    ],
  },
  reviews: {
    title: "Cuando escribes una opinión",
    text: [
      "Después de un viaje, podemos enviarte un enlace personal para que des tu opinión. Publicamos lo que indiques: el nombre que elijas, tu país, tu puntuación, tu texto y tus fotos. Puedes retirar tu opinión en cualquier momento con ese mismo enlace, o pedírnoslo.",
    ],
  },
  visits: {
    title: "Cuando visitas nuestras páginas",
    text: [
      "Contamos nosotros mismos las visitas a nuestras páginas, sin cookies y sin transmitir nada a otra empresa. Del mismo modo contamos los clics en WhatsApp y los formularios de reserva empezados, nunca lo que escribes. En cada visita, nuestro servidor recibe la página consultada, la zona horaria de tu dispositivo, tu dirección IP y el nombre de tu navegador. La zona horaria sirve para estimar tu país y no se conserva.",
      "La dirección IP y el navegador solo sirven para descartar robots y para calcular, con una clave aleatoria que cambia cada día, un código que evita contarte dos veces el mismo día. No se conservan, y los códigos y la clave se eliminan al día siguiente. Solo guardamos totales diarios, durante 25 meses como máximo.",
      "Puedes oponerte con el botón de abajo: tu elección se guarda en este navegador. También respetamos las señales «Do Not Track» y «Global Privacy Control» de tu navegador.",
    ],
    refuse: "No contar mis visitas",
    refused: "Tus visitas no se cuentan en este navegador.",
    accept: "Volver a contar mis visitas",
    signal: "Tu navegador nos pide que no contemos tus visitas: no se cuentan.",
  },
  services: {
    title: "Mapas y WhatsApp",
    text: [
      "Un mapa solo se carga si tú lo pides. Su fondo viene entonces de OpenFreeMap, distribuido por Cloudflare, y la vista de satélite, de EOX: estos servicios reciben tu dirección IP.",
      "WhatsApp solo se abre si pulsas su botón. Lo que escribes allí pasa por WhatsApp, según sus propias normas.",
      "Cuando un mapa se ha hecho con Google My Maps, Google recibe tu dirección IP en cuanto lo abres y puede dejar cookies en tu dispositivo.",
    ],
    google: "Cómo usa Google esta información",
  },
  security: {
    title: "Seguridad",
    text: ["Para evitar los envíos automáticos, nuestro servidor guarda tu dirección IP en memoria durante unos minutos. El sitio no la registra."],
  },
  access: {
    title: "Quién ve esta información",
    text: (hosting) => `En este sitio, tu información la lee nuestro equipo. La conserva la empresa que aloja el sitio${hosting && `: ${hosting}`}.`,
  },
  rights: {
    title: "Tus derechos",
    text: [
      "Puedes pedir ver la información que tenemos sobre ti, que se corrija o se elimine, u oponerte a su uso (ley marroquí 09-08 y, si estás en la Unión Europea, el RGPD). Contáctanos como se indica más arriba.",
      "Lo que eliminamos puede permanecer un tiempo en nuestras copias de seguridad, hasta que otras más recientes las sustituyan.",
      "Si nuestra respuesta no te satisface, puedes dirigirte a la CNDP en Marruecos (www.cndp.ma) o a la autoridad de protección de datos de tu país.",
    ],
  },
  updated: "Página actualizada el",
};

const PRIVACY: Record<Locale, typeof en> = { en, fr, es };

export const privacyWords = (locale: Locale) => PRIVACY[locale];