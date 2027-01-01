import { useEffect, useRef, type RefObject } from "react";
import { keyOf } from "./inspector/Button";

export interface Command { label: string; enabled: boolean; run: () => void }

/** Les lettres soulignées marchent partout dans la fenêtre, barre de titre comprise. */
export function useShortcuts(root: RefObject<HTMLElement | null>, commands: Command[]): void {
  const latest = useRef(commands);
  latest.current = commands;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      if (!root.current?.closest("[role=dialog]")?.contains(event.target as Node)) return;
      const command = latest.current.find(({ label }) => keyOf(label) === event.key.toLowerCase());
      if (command?.enabled) command.run();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  // Le bouton qui avait le clavier a pu disparaître avec sa vue.
  useEffect(() => {
    if (document.activeElement === document.body && root.current?.closest(".window.active")) root.current.focus();
  });
}
