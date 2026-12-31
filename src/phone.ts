import { useSyncExternalStore, type MouseEvent } from "react";
import "./phone.css";

// Le téléphone : un écran tactile étroit, ou bas quand il est couché. Un ordinateur, même dans une petite fenêtre, n'est pas concerné.
const phone = window.matchMedia("(pointer: coarse) and (max-width: 640px), (pointer: coarse) and (max-height: 500px)");
const lying = window.matchMedia("(pointer: coarse) and (max-height: 500px) and (min-aspect-ratio: 4/3)");

/** Toutes les feuilles de style écrivent leurs règles de téléphone sous cette classe. */
const mark = () => document.documentElement.classList.toggle("phone", phone.matches);
mark();
phone.addEventListener("change", mark);

const watch = (query: MediaQueryList) => {
  const subscribe = (listener: () => void) => {
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  };
  return () => useSyncExternalStore(subscribe, () => query.matches);
};

export const usePhone = watch(phone);
/** Le téléphone est couché : le jeu se joue debout. */
export const useLying = watch(lying);
export const onPhone = (): boolean => phone.matches;

/**
 * Pour ce qui s'ouvre d'un double-clic. Un « clic » sans souris vient du clavier ou d'un lecteur d'écran : il ouvre tout de suite.
 * Au doigt, un seul appui suffit, et le deuxième d'un double appui ne touche pas ce qui vient d'apparaître dessous.
 */
export const opens = ({ detail }: MouseEvent): boolean => detail === 0 || (detail === 1 && phone.matches);
