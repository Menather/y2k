import text from "../data/text.json";

export const desktopText = text.desktop;
export const inspectorText = text.inspector;

/** Remplace les {mots} d'un texte par leur valeur. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}
