import type { DesktopApp } from "../desktop/types";
import { desktopText as t } from "../text";
import { About } from "./about/About";
import { notInstalled } from "./not-installed/NotInstalled";
import { ShutDown } from "./shut-down/ShutDown";

// L'ordre est celui des icônes et du menu Démarrer.
export const apps: DesktopApp[] = [
  // File Inspector arrive au jalon 2 : d'ici là, il répond comme les autres absents.
  notInstalled({ id: "inspector", name: t.apps.inspector, icon: "inspector" }),
  notInstalled({ id: "explorer", name: t.apps.explorer, icon: "explorer" }),
  notInstalled({ id: "tasks", name: t.apps.tasks, icon: "tasks" }),
  { id: "about", name: t.apps.about, icon: "about", place: "both", width: 500, Content: About },
  { id: "shutDown", name: t.apps.shutDown, icon: "shutDown", place: "menuEnd", width: 410, dialog: true, Content: ShutDown },
];
