import { createRoot } from "react-dom/client";
import { apps } from "./apps";
import { Desktop } from "./desktop/Desktop";
import "./style.css";

createRoot(document.getElementById("root")!).render(<Desktop apps={apps} />);
