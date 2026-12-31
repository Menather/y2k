import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { appsOn } from "./apps";
import { useDisk, useRun } from "./apps/session";
import { Story } from "./apps/Story";
import { Boot } from "./desktop/Boot";
import { Desktop } from "./desktop/Desktop";
import { balance } from "./game";
import { prepareMusic } from "./music";
import "./style.css";
import { desktopText } from "./text";

function Computer() {
  const [on, setOn] = useState(false);
  const disk = useDisk();
  const start = useCallback(() => setOn(true), []);
  return on ? <Desktop apps={appsOn(disk)} Background={Story} /> : <Boot ms={balance.bootMs} date={desktopText.dates[disk]} done={start} />;
}

// Une nouvelle partie, ou un nouveau disque, redémarre l'ordinateur : fenêtres fermées, écran de démarrage.
const Game = () => <Computer key={useRun()} />;

prepareMusic();
createRoot(document.getElementById("root")!).render(<Game />);
