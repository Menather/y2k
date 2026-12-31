import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { appsOn } from "./apps";
import { Login } from "./apps/login/Login";
import { useDisk, useRun } from "./apps/session";
import { Story } from "./apps/Story";
import { Boot } from "./desktop/Boot";
import { Desktop } from "./desktop/Desktop";
import { Upright } from "./desktop/Upright";
import { balance } from "./game";
import { prepareMusic } from "./music";
import "./style.css";
import { desktopText } from "./text";

function Computer({ loggedIn, logIn }: { loggedIn: boolean; logIn: () => void }) {
  const [on, setOn] = useState(false);
  const disk = useDisk();
  const start = useCallback(() => setOn(true), []);
  if (!on) return <Boot ms={balance.bootMs} date={desktopText.dates[disk]} done={start} />;
  return loggedIn ? <Desktop apps={appsOn(disk)} Background={Story} /> : <Login enter={logIn} />;
}

// Une nouvelle partie, ou un nouveau disque, redémarre l'ordinateur : fenêtres fermées, écran de démarrage.
// La connexion ne se demande qu'une fois, à l'ouverture du jeu.
function Game() {
  const [loggedIn, setLoggedIn] = useState(false);
  return <Computer key={useRun()} loggedIn={loggedIn} logIn={() => setLoggedIn(true)} />;
}

prepareMusic();
createRoot(document.getElementById("root")!).render(<><Game /><Upright /></>);
