import text from "../data/text.json";

export const ampText = text.amp;
export const autoexecText = text.autoexec;
export const chatText = text.chat;
export const desktopText = text.desktop;
export const explorerText = text.explorer;
export const guideText = text.guide;
export const inspectorText = text.inspector;
export const loginText = text.login;
export const messagesText = text.messages;
export const reportText = text.report;
export const settingsText = text.settings;
export const startOverText = text.startOver;
export const tabsText = text.tabs;

/** Un nombre à l'écran : 1,000,000. */
export const count = (value: number): string => value.toLocaleString("en-US");

/** Une durée à l'écran : 1:05. */
export function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Remplace les {mots} d'un texte par leur valeur. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}
