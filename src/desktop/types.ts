import type { ComponentType } from "react";
import type { IconName } from "./icons";

export interface ContentProps {
  close: () => void;
  /** Ouvre une application, ou la ramène devant. */
  open: (id: string) => void;
  /** Remet chaque fenêtre à sa place de départ. Absent avant le bureau, à l'écran de connexion. */
  arrange?: () => void;
}

/** Ce qu'une application donne au bureau. Le bureau ne sait rien d'autre d'elle. */
export interface DesktopApp {
  id: string;
  name: string;
  icon: IconName;
  /** Icône du bureau, du menu Démarrer et près de l'horloge, si elle diffère de celle de la fenêtre. */
  shortcutIcon?: IconName;
  /** Titre de la fenêtre, s'il n'est pas le nom de l'application. */
  title?: string;
  /** « both » : sur le bureau et dans le menu Démarrer. « menuEnd » : seulement au bas du menu. « hidden » : ouverte par une autre. */
  place: "both" | "menuEnd" | "hidden";
  width: number;
  /** Aussi un petit bouton près de l'horloge. */
  tray?: boolean;
  /** Une boîte de message ne se réduit pas et ne s'agrandit pas. */
  dialog?: boolean;
  Content: ComponentType<ContentProps>;
}
