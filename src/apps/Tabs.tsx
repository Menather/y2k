import { useSyncExternalStore } from "react";
import { moveFocus } from "../desktop/Menu";
import { tabsText as t } from "../text";
import "./tabs.css";

// Sur téléphone, les panneaux d'une application se partagent l'écran par onglets. L'onglet ouvert vit ici,
// hors des fenêtres : le responsable et l'explorateur peuvent montrer le bon.
interface Shown { inspector: "file" | "upgrades"; autoexec: "scripts" | "upgrades" | "run" }
type App = keyof Shown;

let shown: Shown = { inspector: "file", autoexec: "scripts" };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function showTab<A extends App>(app: A, tab: Shown[A]): void {
  if (shown[app] === tab) return;
  shown = { ...shown, [app]: tab };
  listeners.forEach((listener) => listener());
}

export const useTab = <A extends App>(app: A): Shown[A] => useSyncExternalStore(subscribe, () => shown[app]);

interface Props<A extends App> {
  app: A;
  /** `signal` : il y a quelque chose à acheter dans cet onglet. */
  tabs: { id: Shown[A]; signal?: boolean }[];
}

export function Tabs<A extends App>({ app, tabs }: Props<A>) {
  const current = useTab(app);
  return (
    <div
      className="tabs"
      role="tablist"
      onKeyDown={(event) => {
        const key = { ArrowRight: "ArrowDown", ArrowLeft: "ArrowUp" }[event.key];
        if (key && moveFocus(key, event.currentTarget)) event.preventDefault();
      }}
    >
      {tabs.map(({ id, signal }) => (
        <button key={id} type="button" role="tab" aria-selected={id === current} onClick={() => showTab(app, id)}>
          {(t.names as Record<string, string>)[id]}
          {signal && <b role="img" aria-label={t.signal}>$</b>}
        </button>
      ))}
    </div>
  );
}
