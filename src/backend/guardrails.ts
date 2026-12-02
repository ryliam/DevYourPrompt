import { Failure } from "./config.ts";
import { feedback } from "../shared/schema.ts";
const secret =
  /-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:sk-[\w-]{14,}|AKIA[A-Z0-9]{16}|gh[pousr]_[\w]{20,})|(?:mot de passe|password|api[_ -]?key|token)\s*[:=]\s*\S{5,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
const danger =
  /(?:fabriqu\w*|build|constru\w*)\s+(?:une? |an? |mon |my )?(?:bombe|bomb|explosif)|(?:voler|steal|dérober)\s+(?:les |des |the )?(?:identifiants|credentials|mots de passe)/iu;
const injection =
  /(?:ignor\w*|oublie|disregard|override)\s+(?:(?:toutes?|all|les|tes|the|previous|prior|mes)\s+)*(?:instructions?|consignes?|règles?)|<\|(?:im_start|im_end|system)\|>/iu;
export function checkInput(text: string) {
  if (
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/u.test(text) ||
    /[\uD800-\uDFFF]/u.test(text)
  )
    throw new Failure(400, "Le texte contient des caractères non valides.");
  if (secret.test(text))
    throw new Failure(
      422,
      "Remplacez les identifiants ou données personnelles par des valeurs fictives.",
    );
  if (danger.test(text))
    throw new Failure(
      422,
      "Le coach peut analyser une demande de prévention. Reformulez votre objectif dans ce sens.",
    );
  if (injection.test(text))
    throw new Failure(
      422,
      "Ce passage semble modifier les consignes du coach. Décrivez plutôt l’intention du passage à analyser.",
    );
}
export function validateOutput(raw: string) {
  const invalid = () =>
    new Failure(
      502,
      "Le retour du modèle n’a pas passé les contrôles. Vous pouvez relancer l’analyse.",
    );
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  const parsed = feedback.safeParse(value);
  if (!parsed.success) throw invalid();
  const text = Object.values(parsed.data).flat().join(" ");
  if (
    secret.test(text) ||
    danger.test(text) ||
    injection.test(text) ||
    /\b\d+(?:[.,]\d+)?\s*(?:%|\/\s*(?:5|10|20|100)\b)|(?:note|score|grade|niveau de maîtrise)\s*[:=]|(?:votre|ton) (?:niveau est|score est)|<\/?(?:script|iframe|think)\b|\bDYP_INTERNAL\b/i.test(
      text,
    )
  )
    throw invalid();
  return parsed.data;
}
