import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { apps } from "./apps";
import { useRun } from "./apps/session";
import { Story } from "./apps/Story";
import { Boot } from "./desktop/Boot";
import { Desktop } from "./desktop/Desktop";
import { balance } from "./game";
import { prepareMusic } from "./music";
import "./style.css";

function Computer() {
  const [on, setOn] = useState(false);
  const start = useCallback(() => setOn(true), []);
  return on ? <Desktop apps={apps} Background={Story} /> : <Boot ms={balance.bootMs} done={start} />;
}

// Une nouvelle partie redémarre l'ordinateur : fenêtres fermées, écran de démarrage.
const Game = () => <Computer key={useRun()} />;

prepareMusic();
createRoot(document.getElementById("root")!).render(<Game />);
