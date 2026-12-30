import { AppError } from "@/lib/errors";

/**
 * Why the assistant could not answer, in the owner's words. The dashboard has the same sentences in
 * its two languages, by code. Never a 401 nor a 403: the dashboard would take them for its own session.
 */
const FAILURES = {
  off: [503, "ASSISTANT_OFF", "L'assistant n'est pas configuré."],
  limit: [429, "ASSISTANT_LIMIT", "Limite du jour atteinte. Elle repart demain."],
  tooMuch: [429, "ASSISTANT_TOO_MUCH", "Il ne reste pas assez de demandes aujourd'hui pour tous ces textes. Choisissez-en moins."],
  key: [502, "ASSISTANT_KEY", "L'assistant n'est pas autorisé : la clé est refusée."],
  credit: [502, "ASSISTANT_CREDIT", "Le crédit de l'assistant est épuisé chez le fournisseur."],
  settings: [502, "ASSISTANT_SETTINGS", "L'assistant est mal configuré (nom du modèle)."],
  busy: [503, "ASSISTANT_BUSY", "Le service est très demandé. Réessayez dans une minute."],
  silent: [504, "ASSISTANT_SILENT", "L'assistant n'a pas répondu. Votre texte est intact."],
  unusable: [502, "ASSISTANT_UNUSABLE", "L'assistant n'a pas pu répondre pour ce texte."],
  blind: [502, "ASSISTANT_BLIND", "Le modèle choisi ne sait pas regarder les photos."],
  // Nobody waits for the answer any more: the window was closed.
  stopped: [499, "ASSISTANT_STOPPED", "Demande arrêtée."],
} as const satisfies Record<string, readonly [number, string, string]>;

export type FailureKind = keyof typeof FAILURES;

export class AssistantFailure extends AppError {
  constructor(public readonly kind: FailureKind) {
    const [status, code, message] = FAILURES[kind];
    super(status, code, message);
  }
}
