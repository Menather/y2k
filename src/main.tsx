import { createRoot } from "react-dom/client";
import "./style.css";

// Page d'attente, à remplacer par le bureau au jalon 1. Elle sert à vérifier la mise en ligne.
createRoot(document.getElementById("root")!).render(
  <main className="wait" role="status">
    <p className="wait-title">MillenniOS 99 Setup</p>
    <p className="wait-text">Your workstation is being prepared. Please do not touch the workstation.</p>
    <p className="wait-version">Version {__VERSION__}</p>
  </main>,
);
