import type { RefusalReason } from "@/modules/testimonials/testimonial.rules";
import type { Locale } from "./config";
import { typeset } from "./typography";

/**
 * Words of the personal page of a traveller (/review/<link>). `form` and `withdrawal` go to the
 * browser, in the language of the page only: plain strings, whose {words} are replaced there
 * (../journey/fill.ts).
 */

const en = {
  searchTitle: "Write a review of your trip",
  searchDescription: "Your personal link to tell Wild Haven how your trip went.",
  /** The name of the trip is on its own line. */
  title: "Your review\n*{trip}*",
  lead: "Tell us how it went, the good and the less good. It only takes a few minutes, and you do not need an account.",
  form: {
    rating: "Your rating",
    ratingHint: "Choose from 1 to 5.",
    ratings: ["Very disappointing", "Disappointing", "Fair", "Good", "Excellent"],
    ratingValue: "{count} out of 5: {word}",
    text: "Your review",
    textHint:
      "What did you enjoy? What could be better? What would you say to someone who is thinking of going? Please leave out phone numbers, addresses and surnames.",
    photos: "Your photos",
    optional: "(optional)",
    photosHint: "Three at most. Your device makes them smaller before they are sent.",
    addPhotos: "Add photos",
    preparing: "Preparing your photos…",
    photo: "Photo {number}",
    removePhoto: "Remove photo {number}",
    photoCount: "Photos added: {count} out of 3",
    name: "First name or nickname",
    nameHint: "Shown next to your review.",
    country: "Country",
    agree:
      "I agree that Wild Haven may publish this review on its website, with the name, the country and the photos given here. The photos are mine, and the people who can be recognised in them agree.",
    honeypot: "Leave this field empty",
    send: "Send my review",
    sending: "Sending…",
    slow: "With photos, this can take a minute on a slow connection. Please keep this page open.",
    errors: {
      rating: "Please choose a rating.",
      text: "Please write at least one sentence.",
      tooLong: "Your review is too long: 2,000 characters at most, {count} too many.",
      name: "Please enter a first name or a nickname of at least two letters.",
      agree: "Please tick this box: without your agreement, we cannot publish your review.",
    },
    photoProblems: {
      type: "“{name}” is not a photo. Please choose a JPG, PNG or WebP file.",
      heic: "This browser cannot open “{name}”, an iPhone photo in HEIC format. Please add it from your iPhone, or choose another one.",
      unreadable: "“{name}” could not be opened. Please choose another photo.",
      tooMany: "Three photos at most: the others were not added.",
    },
    failures: {
      closed:
        "This link is no longer valid. Your text is still here: copy it if you would like to keep it, then write to us for a new link.",
      tooMany: "Too many attempts in a short time. Please wait ten minutes and try again: what you wrote is still here.",
      tooHeavy: "Your photos are too large to be sent together. Please remove one and try again.",
      photo: "One of your photos could not be read. Please remove it and try again.",
      failed: "Sorry, your review could not be sent. Please try again: what you wrote is still here.",
      offline: "Sorry, your review could not be sent. Check your connection and try again: what you wrote is still here.",
    },
    sent: {
      thanks: "Thank you, {name}",
      text: "We have your review. Our team will read it before it appears on this site, exactly as you wrote it.",
      keep: "Keep your personal link: open it again to see what has become of your review, or to withdraw it.",
    },
  },
  /** Under the thanks, whatever the rating. */
  elsewhere: "You can also leave a review on our official pages:",
  noScript:
    "This form needs JavaScript, which is switched off in your browser. You can also send us your review in a message: our contact details are at the bottom of this page.",
  privacy: "{name} uses these details only to check your review and publish it.",
  next: {
    title: "What happens next",
    steps: [
      "Our team reads your review before it appears on this site. A review is never refused because of its rating.",
      "Your words are published as you wrote them. If we cannot publish your review, this link will tell you why.",
      "You can withdraw your review at any time: just open this link again.",
    ],
  },
  /** The link was used: where the review stands. */
  written: {
    PENDING: "We have your review and our team is reading it. It does not appear on this site yet.",
    APPROVED: "Your review is published on this site.",
    REFUSED: "Your review is not on this site, because {reason}.",
    see: "See my review",
    reasons: {
      SPAM: "it looks like advertising",
      OFFENSIVE: "it contains insults or threats",
      PERSONAL_DATA: "it contains personal details, such as a phone number, an address or a surname",
      OFF_TOPIC: "it is not about a trip with us",
      NOT_A_CUSTOMER: "we did not find the trip it is about",
      DUPLICATE: "you have already given us a review of this trip",
    } satisfies Record<RefusalReason, string>,
    mistake: "If you think this is a mistake, write to us:",
  },
  withdrawal: {
    title: "Withdraw your review",
    text: "Your review will not appear on this site, now or later, and your photos will be deleted.",
    ask: "Withdraw my review",
    question: "Withdraw your review for good?",
    warning: "You will not be able to undo this.",
    confirm: "Yes, withdraw it",
    keep: "No, keep it",
    sending: "One moment…",
    done: "Your review is withdrawn",
    doneText: "It no longer appears on this site, and your photos have been deleted.",
    failures: {
      closed: "This review has already been withdrawn or deleted.",
      tooMany: "Too many attempts in a short time. Please wait ten minutes and try again.",
      failed: "Sorry, your review could not be withdrawn. Please try again, or write to us.",
      offline: "Sorry, your review could not be withdrawn. Check your connection and try again.",
    },
  },
  /** The same words for a link that is unknown, used, cancelled or too old. */
  closed: {
    title: "This link *is no longer valid*",
    lead: "A personal link is for one review, written within 60 days. This one has already been used, has been cancelled, is too old, or is not complete.",
    text: "Would you like to give us your review, or to have one taken down? Write to us and we will help you.",
  },
};

const fr: typeof en = typeset<typeof en>({
  searchTitle: "Donnez votre avis sur votre voyage",
  searchDescription: "Votre lien personnel pour raconter à Wild Haven comment s'est passé votre voyage.",
  title: "Votre avis\n*{trip}*",
  lead: "Racontez-nous comment cela s'est passé, le bon comme le moins bon. Quelques minutes suffisent, sans créer de compte.",
  form: {
    rating: "Votre note",
    ratingHint: "Choisissez de 1 à 5.",
    ratings: ["Très décevant", "Décevant", "Correct", "Bien", "Excellent"],
    ratingValue: "{count} sur 5 : {word}",
    text: "Votre avis",
    textHint:
      "Qu'est-ce qui vous a plu ? Qu'est-ce qui pourrait être mieux ? Que diriez-vous à quelqu'un qui hésite à partir ? N'indiquez ni numéro de téléphone, ni adresse, ni nom de famille.",
    photos: "Vos photos",
    optional: "(facultatif)",
    photosHint: "Trois au maximum. Votre appareil les allège avant de les envoyer.",
    addPhotos: "Ajouter des photos",
    preparing: "Préparation de vos photos…",
    photo: "Photo {number}",
    removePhoto: "Retirer la photo {number}",
    photoCount: "Photos ajoutées : {count} sur 3",
    name: "Prénom ou pseudonyme",
    nameHint: "Affiché à côté de votre avis.",
    country: "Pays",
    agree:
      "J'accepte que Wild Haven publie cet avis sur son site, avec le nom, le pays et les photos que j'indique ici. Les photos sont les miennes, et les personnes que l'on peut y reconnaître sont d'accord.",
    honeypot: "Laissez ce champ vide",
    send: "Envoyer mon avis",
    sending: "Envoi en cours…",
    slow: "Avec des photos, l'envoi peut prendre une minute si la connexion est lente. Gardez cette page ouverte.",
    errors: {
      rating: "Veuillez choisir une note.",
      text: "Veuillez écrire au moins une phrase.",
      tooLong: "Votre avis est trop long : 2 000 caractères au maximum, {count} de trop.",
      name: "Veuillez indiquer un prénom ou un pseudonyme d'au moins deux lettres.",
      agree: "Veuillez cocher cette case : sans votre accord, nous ne pouvons pas publier votre avis.",
    },
    photoProblems: {
      type: "« {name} » n'est pas une photo. Veuillez choisir un fichier JPG, PNG ou WebP.",
      heic: "Ce navigateur ne sait pas ouvrir « {name} », une photo d'iPhone au format HEIC. Ajoutez-la depuis votre iPhone, ou choisissez-en une autre.",
      unreadable: "« {name} » n'a pas pu être ouverte. Veuillez choisir une autre photo.",
      tooMany: "Trois photos au maximum : les autres n'ont pas été ajoutées.",
    },
    failures: {
      closed:
        "Ce lien n'est plus valable. Votre texte est toujours là : copiez-le si vous voulez le garder, puis écrivez-nous pour recevoir un nouveau lien.",
      tooMany: "Trop d'essais en peu de temps. Veuillez patienter dix minutes, puis réessayer : ce que vous avez écrit est toujours là.",
      tooHeavy: "Vos photos sont trop lourdes pour être envoyées ensemble. Veuillez en retirer une, puis réessayer.",
      photo: "Une de vos photos n'a pas pu être lue. Veuillez la retirer, puis réessayer.",
      failed: "Désolés, votre avis n'a pas pu être envoyé. Veuillez réessayer : ce que vous avez écrit est toujours là.",
      offline:
        "Désolés, votre avis n'a pas pu être envoyé. Vérifiez votre connexion et réessayez : ce que vous avez écrit est toujours là.",
    },
    sent: {
      thanks: "Merci, {name}",
      text: "Nous avons bien reçu votre avis. Notre équipe le lira avant qu'il ne paraisse sur ce site, exactement comme vous l'avez écrit.",
      keep: "Gardez votre lien personnel : rouvrez-le pour savoir ce qu'est devenu votre avis, ou pour le retirer.",
    },
  },
  elsewhere: "Vous pouvez aussi laisser un avis sur nos pages officielles :",
  noScript:
    "Ce formulaire a besoin de JavaScript, qui est désactivé dans votre navigateur. Vous pouvez aussi nous envoyer votre avis dans un message : nos coordonnées sont en bas de cette page.",
  privacy: "{name} utilise ces informations uniquement pour vérifier votre avis et le publier.",
  next: {
    title: "Et ensuite ?",
    steps: [
      "Notre équipe lit votre avis avant qu'il ne paraisse sur ce site. Un avis n'est jamais refusé à cause de sa note.",
      "Vos mots sont publiés tels que vous les avez écrits. Si nous ne pouvons pas publier votre avis, ce lien vous dira pourquoi.",
      "Vous pouvez retirer votre avis à tout moment : il suffit de rouvrir ce lien.",
    ],
  },
  written: {
    PENDING: "Nous avons bien reçu votre avis, et notre équipe est en train de le lire. Il n'apparaît pas encore sur ce site.",
    APPROVED: "Votre avis est publié sur ce site.",
    REFUSED: "Votre avis n'est pas sur ce site, parce que {reason}.",
    see: "Voir mon avis",
    reasons: {
      SPAM: "son texte ressemble à de la publicité",
      OFFENSIVE: "son texte contient des insultes ou des menaces",
      PERSONAL_DATA: "son texte contient des informations personnelles, comme un numéro de téléphone, une adresse ou un nom de famille",
      OFF_TOPIC: "son texte ne parle pas d'un voyage avec nous",
      NOT_A_CUSTOMER: "nous n'avons pas trouvé le voyage dont il parle",
      DUPLICATE: "vous nous avez déjà donné un avis sur ce voyage",
    },
    mistake: "Si vous pensez que c'est une erreur, écrivez-nous :",
  },
  withdrawal: {
    title: "Retirer votre avis",
    text: "Votre avis n'apparaîtra pas sur ce site, ni maintenant ni plus tard, et vos photos seront supprimées.",
    ask: "Retirer mon avis",
    question: "Retirer définitivement votre avis ?",
    warning: "Vous ne pourrez pas revenir en arrière.",
    confirm: "Oui, le retirer",
    keep: "Non, le garder",
    sending: "Un instant…",
    done: "Votre avis est retiré",
    doneText: "Il n'apparaît plus sur ce site, et vos photos ont été supprimées.",
    failures: {
      closed: "Cet avis a déjà été retiré ou supprimé.",
      tooMany: "Trop d'essais en peu de temps. Veuillez patienter dix minutes, puis réessayer.",
      failed: "Désolés, votre avis n'a pas pu être retiré. Veuillez réessayer, ou écrivez-nous.",
      offline: "Désolés, votre avis n'a pas pu être retiré. Vérifiez votre connexion et réessayez.",
    },
  },
  closed: {
    title: "Ce lien *n'est plus valable*",
    lead: "Un lien personnel permet d'écrire un seul avis, dans les 60 jours. Celui-ci a déjà servi, a été annulé, est trop ancien ou n'est pas complet.",
    text: "Vous souhaitez nous donner votre avis, ou en faire retirer un ? Écrivez-nous : nous vous aiderons.",
  },
});

const es: typeof en = {
  searchTitle: "Escribe tu opinión sobre tu viaje",
  searchDescription: "Tu enlace personal para contarle a Wild Haven cómo fue tu viaje.",
  title: "Tu opinión\n*{trip}*",
  lead: "Cuéntanos cómo fue, lo bueno y lo menos bueno. Solo te llevará unos minutos y no necesitas crear una cuenta.",
  form: {
    rating: "Tu puntuación",
    ratingHint: "Elige de 1 a 5.",
    ratings: ["Muy decepcionante", "Decepcionante", "Correcto", "Bueno", "Excelente"],
    ratingValue: "{count} de 5: {word}",
    text: "Tu opinión",
    textHint:
      "¿Qué te gustó? ¿Qué podría mejorar? ¿Qué le dirías a alguien que está pensando en ir? No incluyas números de teléfono, direcciones ni apellidos.",
    photos: "Tus fotos",
    optional: "(opcional)",
    photosHint: "Tres como máximo. Tu dispositivo las hace más ligeras antes de enviarlas.",
    addPhotos: "Añadir fotos",
    preparing: "Preparando tus fotos…",
    photo: "Foto {number}",
    removePhoto: "Quitar la foto {number}",
    photoCount: "Fotos añadidas: {count} de 3",
    name: "Nombre o apodo",
    nameHint: "Se muestra junto a tu opinión.",
    country: "País",
    agree:
      "Acepto que Wild Haven publique esta opinión en su sitio web, con el nombre, el país y las fotos que indico aquí. Las fotos son mías y las personas que se pueden reconocer en ellas están de acuerdo.",
    honeypot: "Deja este campo vacío",
    send: "Enviar mi opinión",
    sending: "Enviando…",
    slow: "Con fotos, puede tardar un minuto si la conexión es lenta. Mantén esta página abierta.",
    errors: {
      rating: "Elige una puntuación.",
      text: "Escribe al menos una frase.",
      tooLong: "Tu opinión es demasiado larga: 2000 caracteres como máximo, sobran {count}.",
      name: "Escribe un nombre o un apodo de al menos dos letras.",
      agree: "Marca esta casilla: sin tu consentimiento no podemos publicar tu opinión.",
    },
    photoProblems: {
      type: "«{name}» no es una foto. Elige un archivo JPG, PNG o WebP.",
      heic: "Este navegador no puede abrir «{name}», una foto de iPhone en formato HEIC. Añádela desde tu iPhone o elige otra.",
      unreadable: "No se ha podido abrir «{name}». Elige otra foto.",
      tooMany: "Tres fotos como máximo: las demás no se han añadido.",
    },
    failures: {
      closed: "Este enlace ya no es válido. Tu texto sigue aquí: cópialo si quieres conservarlo y escríbenos para recibir un enlace nuevo.",
      tooMany: "Demasiados intentos en poco tiempo. Espera diez minutos e inténtalo de nuevo: lo que has escrito sigue aquí.",
      tooHeavy: "Tus fotos pesan demasiado para enviarlas juntas. Quita una e inténtalo de nuevo.",
      photo: "No se ha podido leer una de tus fotos. Quítala e inténtalo de nuevo.",
      failed: "Lo sentimos, no se ha podido enviar tu opinión. Inténtalo de nuevo: lo que has escrito sigue aquí.",
      offline:
        "Lo sentimos, no se ha podido enviar tu opinión. Comprueba tu conexión e inténtalo de nuevo: lo que has escrito sigue aquí.",
    },
    sent: {
      thanks: "Gracias, {name}",
      text: "Hemos recibido tu opinión. Nuestro equipo la leerá antes de que aparezca en este sitio, tal como la has escrito.",
      keep: "Conserva tu enlace personal: ábrelo de nuevo para saber qué ha pasado con tu opinión o para retirarla.",
    },
  },
  elsewhere: "También puedes dejar tu opinión en nuestras páginas oficiales:",
  noScript:
    "Este formulario necesita JavaScript, que está desactivado en tu navegador. También puedes enviarnos tu opinión en un mensaje: nuestros datos de contacto están al final de esta página.",
  privacy: "{name} utiliza estos datos únicamente para comprobar tu opinión y publicarla.",
  next: {
    title: "¿Y después?",
    steps: [
      "Nuestro equipo lee tu opinión antes de que aparezca en este sitio. Nunca rechazamos una opinión por su puntuación.",
      "Publicamos tus palabras tal como las has escrito. Si no podemos publicar tu opinión, este enlace te dirá por qué.",
      "Puedes retirar tu opinión en cualquier momento: basta con volver a abrir este enlace.",
    ],
  },
  written: {
    PENDING: "Hemos recibido tu opinión y nuestro equipo la está leyendo. Todavía no aparece en este sitio.",
    APPROVED: "Tu opinión está publicada en este sitio.",
    REFUSED: "Tu opinión no está en este sitio porque {reason}.",
    see: "Ver mi opinión",
    reasons: {
      SPAM: "parece publicidad",
      OFFENSIVE: "contiene insultos o amenazas",
      PERSONAL_DATA: "contiene datos personales, como un número de teléfono, una dirección o un apellido",
      OFF_TOPIC: "no habla de un viaje con nosotros",
      NOT_A_CUSTOMER: "no hemos encontrado el viaje del que habla",
      DUPLICATE: "ya nos habías dado una opinión sobre este viaje",
    },
    mistake: "Si crees que es un error, escríbenos:",
  },
  withdrawal: {
    title: "Retirar tu opinión",
    text: "Tu opinión no aparecerá en este sitio, ni ahora ni más adelante, y se eliminarán tus fotos.",
    ask: "Retirar mi opinión",
    question: "¿Retirar tu opinión definitivamente?",
    warning: "No podrás deshacerlo.",
    confirm: "Sí, retirarla",
    keep: "No, conservarla",
    sending: "Un momento…",
    done: "Tu opinión se ha retirado",
    doneText: "Ya no aparece en este sitio y tus fotos se han eliminado.",
    failures: {
      closed: "Esta opinión ya se había retirado o eliminado.",
      tooMany: "Demasiados intentos en poco tiempo. Espera diez minutos e inténtalo de nuevo.",
      failed: "Lo sentimos, no se ha podido retirar tu opinión. Inténtalo de nuevo o escríbenos.",
      offline: "Lo sentimos, no se ha podido retirar tu opinión. Comprueba tu conexión e inténtalo de nuevo.",
    },
  },
  closed: {
    title: "Este enlace *ya no es válido*",
    lead: "Un enlace personal permite escribir una sola opinión, en un plazo de 60 días. Este ya se ha utilizado, se ha cancelado, es demasiado antiguo o no está completo.",
    text: "¿Quieres darnos tu opinión o que retiremos una? Escríbenos y te ayudaremos.",
  },
};

const WORDS: Record<Locale, typeof en> = { en, fr, es };

export const reviewFormWords = (locale: Locale) => WORDS[locale];
export type ReviewFormWords = (typeof en)["form"];
export type WithdrawalWords = (typeof en)["withdrawal"];
