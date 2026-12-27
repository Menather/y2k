import type { ComponentType } from "react";
import type { IconName } from "./icons";

export interface ContentProps {
  close: () => void;
}

/** Ce qu'une application donne au bureau. Le bureau ne sait rien d'autre d'elle. */
export interface DesktopApp {
  id: string;
  name: string;
  icon: IconName;
  /** Titre de la fenêtre, s'il n'est pas le nom de l'application. */
  title?: string;
  /** « both » : sur le bureau et dans le menu Démarrer. « menuEnd » : seulement au bas du menu. */
  place: "both" | "menuEnd";
  width: number;
  /** Une boîte de message ne se réduit pas et ne s'agrandit pas. */
  dialog?: boolean;
  Content: ComponentType<ContentProps>;
}
