import { useEffect } from "react";
import { desktopText as t } from "../text";
import "./desktop.css";
import { Icon } from "./icons";

/** Écran de démarrage. Un clic ou une touche le passe. */
export function Boot({ ms, done }: { ms: number; done: () => void }) {
  useEffect(() => {
    const timer = setTimeout(done, ms);
    const onKeyDown = (event: KeyboardEvent) => {
      // La touche ne doit pas presser aussi le bouton de la première fenêtre.
      if (event.key === "Enter" || event.key === " ") event.preventDefault();
      done();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [ms, done]);

  return (
    <div className="boot" onClick={done}>
      <Icon name="logo" size={160} />
      <p>{t.boot}</p>
      <div className="boot-bar" aria-hidden="true"><div style={{ animationDuration: `${ms}ms` }} /></div>
    </div>
  );
}
