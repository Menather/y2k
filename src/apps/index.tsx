import type { DesktopApp } from "../desktop/types";
import { ampText, desktopText as t } from "../text";
import { About } from "./about/About";
import { balance, type Disk } from "../game";
import { Amp } from "./amp/Amp";
import { boxes } from "./amp/boxes";
import { AutoExec } from "./autoexec/AutoExec";
import { Chat } from "./chat/Chat";
import { Explorer } from "./explorer/Explorer";
import { Inspector } from "./inspector/Inspector";
import { Messages } from "./messages/Messages";
import { notInstalled } from "./not-installed/NotInstalled";
import { notSaved } from "./not-saved/NotSaved";
import { Report } from "./report/Report";
import { Settings } from "./settings/Settings";
import { ShutDown } from "./shut-down/ShutDown";
import { StartOver } from "./start-over/StartOver";

// L'ordre est celui des icônes et du menu Démarrer.
const apps: DesktopApp[] = [
  { id: "inspector", name: t.apps.inspector, title: t.inspectorTitle, icon: "inspector", place: "both", width: 900, Content: Inspector },
  { id: "messages", name: t.apps.messages, icon: "messages", place: "both", width: 540, Content: Messages },
  { id: "explorer", name: t.apps.explorer, icon: "explorer", place: "both", width: 880, Content: Explorer },
  { id: "autoexec", name: t.apps.autoexec, icon: "autoexec", place: "both", width: 1000, Content: AutoExec },
  { id: "chat", name: t.apps.chat, icon: "chat", place: "both", width: 800, Content: Chat },
  notInstalled({ id: "tasks", name: t.apps.tasks, icon: "tasks" }),
  { id: "amp", name: t.apps.amp, title: ampText.title, icon: "amp", shortcutIcon: "music", place: "both", tray: true, width: 620, Content: Amp },
  { id: "settings", name: t.apps.settings, icon: "settings", place: "both", width: 480, Content: Settings },
  { id: "about", name: t.apps.about, icon: "about", place: "both", width: 500, Content: About },
  { id: "shutDown", name: t.apps.shutDown, icon: "shutDown", place: "menuEnd", width: 410, dialog: true, Content: ShutDown },
  { id: "report", name: t.apps.report, icon: "report", place: "hidden", width: 520, Content: Report },
  { id: "startOver", name: t.apps.startOver, icon: "warning", place: "hidden", width: 430, dialog: true, Content: StartOver },
  notSaved,
  ...boxes,
];

/** AutoExec 2000 arrive avec le premier disque, après le tutoriel, et la messagerie avec le premier stagiaire. */
const arrivals: Record<string, Disk> = { autoexec: 1, chat: Math.min(...balance.interns.list.map(({ disk }) => disk)) };
const lists = [0, ...balance.disks.map((_, index) => index + 1)].map((disk) => apps.filter(({ id }) => (arrivals[id] ?? 0) <= disk));
export const appsOn = (disk: Disk): DesktopApp[] => lists[disk];
