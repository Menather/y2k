import type { ReactNode } from "react";
import type { InspectorUpgradeId, Problem } from "../../game";

// Icônes de File Inspector, dessinées en pixels pour le jeu.
const icon = (size: number, box: number) =>
  ({ className: "icon", width: size, height: size, viewBox: `0 0 ${box} ${box}`, shapeRendering: "crispEdges", "aria-hidden": true }) as const;

/** Coche verte, panneau jaune ou deux feuilles : le résultat de l'analyse d'un coup d'œil. */
export function ResultIcon({ problem }: { problem: Problem }) {
  if (problem === "none") {
    return (
      <svg {...icon(48, 24)}>
        <path fill="#006000" d="M8 1h8v1h3v2h2v3h2v10h-2v3h-2v2h-3v1H8v-1H5v-2H3v-3H1V7h2V4h2V2h3z" />
        <path fill="#00a820" d="M8 2h8v1h2v2h2v3h2v8h-2v3h-2v2h-2v1H8v-1H6v-2H4v-3H2V8h2V5h2V3h2z" />
        <path fill="#fff" d="M17 7h2v3h-2v2h-2v2h-2v2h-1v1h-2v-1H9v-2H7v-2H5v-2h2v1h2v2h2v-1h2v-2h2V9h2z" />
      </svg>
    );
  }
  if (problem === "duplicate") {
    return (
      <svg {...icon(48, 24)}>
        <path fill="#000" d="M2 1h10l4 4v13H2z" /><path fill="#fff" d="M3 2h8v4h4v11H3z" />
        <path fill="#000" d="M8 6h10l4 4v13H8z" /><path fill="#ffe860" d="M9 7h8v4h4v11H9z" />
        <path fill="#808080" d="M11 10h4v1h-4zM11 13h8v1h-8zM11 16h8v1h-8zM11 19h6v1h-6z" />
      </svg>
    );
  }
  return (
    <svg {...icon(48, 24)}>
      <path fill="#000" d="M11 1h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v3h-1v1H3v-1H2v-3h1v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1V3h1z" />
      <path fill="#ffd000" d="M11 3h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2H3v-2h1v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1z" />
      <path fill="#000" d="M11 8h2v7h-2zM11 17h2v2h-2z" />
    </svg>
  );
}

export const TipIcon = () => (
  <svg {...icon(32, 16)}>
    <path fill="#000" d="M6 1h4v1h2v2h1v4h-1v2h-1v4h-1v1H6v-1H5v-4H4V8H3V4h1V2h2z" />
    <path fill="#ffe860" d="M6 2h4v1h1v2h1v2h-1v2h-1v2H6V9H5V7H4V5h1V3h1z" />
    <path fill="#fff" d="M6 3h2v1H7v2H6z" /><path fill="#a0a0a0" d="M6 12h4v1H6zM7 14h2v1H7z" />
  </svg>
);

export function UpgradeIcon({ id }: { id: InspectorUpgradeId }) {
  return <svg {...icon(40, 20)}>{UPGRADES[id]}</svg>;
}

const UPGRADES: Record<InspectorUpgradeId, ReactNode> = {
  ram: (
    <>
      <path fill="#004010" d="M0 5h20v9H0z" /><path fill="#20a040" d="M1 6h18v7H1z" />
      <path fill="#202020" d="M2 7h4v4H2zM8 7h4v4H8zM14 7h4v4h-4z" /><path fill="#808080" d="M3 8h2v1H3zM9 8h2v1H9zM15 8h2v1h-2z" />
      <path fill="#e0b020" d="M1 14h2v2H1zM4 14h2v2H4zM7 14h2v2H7zM11 14h2v2h-2zM14 14h2v2h-2zM17 14h2v2h-2z" />
    </>
  ),
  inspector: (
    <>
      <path fill="#000" d="M1 1h12v17H1z" /><path fill="#1050b0" d="M4 2h8v15H4z" /><path fill="#80b0e8" d="M2 2h2v15H2z" />
      <path fill="#fff" d="M5 4h6v5H5z" /><path fill="#ffd040" d="M5 11h6v1H5z" /><path fill="#808080" d="M6 5h4v1H6zM6 7h3v1H6z" />
      <path fill="#000" d="M12 9h4v1h2v2h1v4h-1v2h-2v1h-4v-1h-2v-2H9v-4h1v-2h2z" />
      <path fill="#e0e0f0" d="M12 10h4v1h1v1h1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-4h1v-1h1z" /><path fill="#a0e0c0" d="M11 12h2v1h-2zM15 15h2v1h-2z" /><path fill="#606060" d="M13 13h2v2h-2z" />
    </>
  ),
  mouse: (
    <>
      <path fill="#404040" d="M9 0h6v1H9zM15 1h1v2h-1zM9 1h1v3H9z" />
      <path fill="#000" d="M7 4h6v1h2v2h1v9h-1v2h-2v1H7v-1H5v-2H4V7h1V5h2z" />
      <path fill="#e8e8e0" d="M7 5h6v1h1v2h1v7h-1v2h-1v1H7v-1H6v-2H5V8h1V6h1z" />
      <path fill="#a0a098" d="M5 10h10v1H5zM13 11h2v4h-1v2h-1z" /><path fill="#808080" d="M9 5h2v5H9z" /><path fill="#202020" d="M9 6h2v3H9z" />
    </>
  ),
  retriever: (
    <>
      <path fill="#000" d="M4 1h9v1h2v3h4v5h-2v2h-4v2h1v5H3v-4H2v-4H1V4h1V2h2z" />
      <path fill="#d89838" d="M5 2h8v1h1v3h4v3h-2v2h-5v3h2v4H4v-6h2V4H5z" />
      <path fill="#905810" d="M3 3h2v1h1v7H4v1H3v-1H2V4h1z" />
      <path fill="#000" d="M10 5h2v2h-2zM17 5h2v2h-2z" /><path fill="#d00000" d="M5 13h7v2H5z" /><path fill="#ffd000" d="M8 14h2v2H8z" />
    </>
  ),
  glasses: (
    <>
      <path fill="#000" d="M1 7h7v1h4V7h7v6h-1v1h-5v-1h-1v-3H8v3H7v1H2v-1H1zM0 5h2v3H0zM18 5h2v3h-2z" />
      <path fill="#c0e8ff" d="M2 8h5v5H2zM13 8h5v5h-5z" /><path fill="#fff" d="M3 9h2v1H3zM14 9h2v1h-2z" />
    </>
  ),
  lamp: (
    <>
      <path fill="#000" d="M8 1h6v1h2v2h2v4H7V6H5v5h2v5h6v3H1v-3h3v-4H3V5h2V3h3z" />
      <path fill="#208040" d="M9 2h4v1h2v2h2v2H8V3h1zM2 17h10v1H2z" /><path fill="#c0c0c0" d="M4 6h1v5H4zM5 12h1v4H5z" />
      <path fill="#ffe860" d="M9 8h7v2h1v3H8v-3h1z" />
    </>
  ),
  coffee: (
    <>
      <path fill="#808080" d="M6 1h1v2H6zM7 3h1v2H7zM10 1h1v2h-1zM11 3h1v2h-1z" />
      <path fill="#000" d="M2 6h13v2h3v1h1v5h-1v1h-3v2h-1v1H3v-1H2zM15 10v3h2v-3z" />
      <path fill="#fff" d="M3 8h11v8h-1v1H4v-1H3z" /><path fill="#603010" d="M3 7h11v2H3z" /><path fill="#d00000" d="M6 11h5v3H6z" />
    </>
  ),
  monitor: (
    <>
      <path fill="#000" d="M0 1h20v14h-7v2h3v2H4v-2h3v-2H0z" /><path fill="#e0e0d8" d="M1 2h18v12H1zM8 15h4v2H8z" />
      <path fill="#000" d="M3 4h14v8H3z" /><path fill="#1070c0" d="M4 5h12v6H4z" /><path fill="#fff" d="M5 6h6v1H5zM5 8h8v1H5z" /><path fill="#00a020" d="M16 13h2v1h-2z" />
    </>
  ),
  chair: (
    <>
      <path fill="#000" d="M4 0h9v10h3v4h-5v2h4v1h2v3h-3v-2h-3v2H8v-2H5v2H2v-3h2v-1h4v-2H4z" />
      <path fill="#2050a0" d="M5 1h7v8H5zM5 11h10v2H5z" /><path fill="#6090e0" d="M6 2h2v6H6z" /><path fill="#808080" d="M5 9h1v2H5zM9 14h1v2H9z" />
    </>
  ),
  biscuits: (
    <>
      <path fill="#000" d="M3 3h4v2h6V3h4v2h2v4h-3v2h3v4h-2v2h-4v-2H7v2H3v-2H1v-4h3V9H1V5h2z" />
      <path fill="#d89838" d="M4 4h2v2h8V4h2v2h2v2h-3v4h3v2h-2v2h-2v-2H6v2H4v-2H2v-2h3V8H2V6h2z" />
      <path fill="#f0c878" d="M6 7h8v1H6z" /><path fill="#905810" d="M7 10h1v1H7zM10 9h1v1h-1zM12 11h1v1h-1z" />
    </>
  ),
  scooter: (
    <>
      <path fill="#000" d="M12 1h5v2h-2l2 10h-2L13 3h-1zM2 6h8v2H9v4h5v3H1V9h1z" />
      <path fill="#d02020" d="M3 9h5v4h7v1H2v-4h1z" /><path fill="#606060" d="M3 7h6v1H3z" />
      <path fill="#000" d="M2 13h5v5H2zM13 13h5v5h-5z" /><path fill="#c0c0c0" d="M4 15h1v1H4zM15 15h1v1h-1z" />
      <path fill="#ffe860" d="M16 4h2v2h-2z" />
    </>
  ),
  overtime: (
    <>
      <path fill="#000" d="M6 1h8v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2z" />
      <path fill="#fff" d="M6 3h8v1h2v2h1v8h-1v2h-2v1H6v-1H4v-2H3V6h1V4h2z" /><path fill="#000" d="M9 5h2v5h4v2H9z" /><path fill="#d00000" d="M9 3h2v1H9zM9 16h2v1H9z" />
    </>
  ),
  gloves: (
    <>
      <path fill="#000" d="M5 1h3v1h1V1h3v2h3v5h1V7h3v4h-1v2h-2v2h-1v4H5v-4H4v-2H3V4h2z" />
      <path fill="#fff" d="M6 2h1v6h2V2h2v6h1V4h2v6h2V8h2v2h-1v2h-2v2h-1v1H6v-2H5v-2H4V5h1v3h1z" /><path fill="#c0c0c0" d="M6 16h8v2H6z" />
    </>
  ),
  apron: (
    <>
      <path fill="#000" d="M6 1h2v3h4V1h2v6h4v2h-1v10H3V9H2V7h4z" />
      <path fill="#905010" d="M7 5h6v3h3v10H4V8h3z" /><path fill="#d89040" d="M7 5h6v1H7zM6 11h8v1H6z" /><path fill="#603008" d="M6 12h8v4H6z" />
    </>
  ),
  ribbon: (
    <>
      <path fill="#000" d="M3 1h5v2h1v1h2V3h1V1h5v2h1v3h-1v1h2v12H1V7h2V6H2V3h1z" />
      <path fill="#d02020" d="M4 2h3v2h2v2H4V5H3V4h1zM13 2h3v2h1v1h-1v1h-5V4h2z" /><path fill="#f0e8c0" d="M2 8h16v10H2z" /><path fill="#d02020" d="M9 7h2v11H9zM2 12h16v2H2z" />
    </>
  ),
  certificate: (
    <>
      <path fill="#000" d="M1 2h18v13h-3v4h-2v-1h-2v1h-2v-4H1z" /><path fill="#fff8d8" d="M2 3h16v11H2z" />
      <path fill="#806020" d="M5 5h10v1H5zM4 8h7v1H4zM4 10h5v1H4z" /><path fill="#ffc000" d="M11 9h4v4h-4z" /><path fill="#d02020" d="M12 10h2v2h-2zM11 14h1v3h-1zM14 14h1v3h-1z" />
    </>
  ),
  violinist: (
    <>
      <path fill="#000" d="M9 0h3v7h2v1h1v3h-1v1h1v1h1v4h-1v1h-2v2H8v-2H6v-1H5v-4h1v-1h1v-1H6V8h1V7h2z" />
      <path fill="#c06818" d="M8 8h5v3h-1v2h2v4h-2v1H9v-1H7v-4h2v-2H8z" /><path fill="#201000" d="M10 1h1v13h-1z" /><path fill="#f0c080" d="M8 14h1v2H8zM12 14h1v2h-1z" /><path fill="#603008" d="M2 3h1v14H2z" /><path fill="#fff" d="M3 4h1v12H3z" />
    </>
  ),
  limited: (
    <>
      <path fill="#000" d="M2 5h12l5 5-5 6H2z" /><path fill="#ffd040" d="M3 6h10l4 4-4 5H3z" /><path fill="#fff" d="M13 9h2v2h-2z" />
      <path fill="#a00000" d="M5 8h1v5H5zM7 8h1v5H7zM4 9h5v1H4zM4 11h5v1H4zM11 8h1v5h-1zM10 9h1v1h-1z" />
    </>
  ),
  cards: (
    <>
      <path fill="#000" d="M4 2h15v10h-3v5H1V6h3z" /><path fill="#fff8d8" d="M5 3h13v8H5z" /><path fill="#fff" d="M2 7h13v9H2z" /><path fill="#000080" d="M4 9h4v4H4z" /><path fill="#404040" d="M9 9h5v1H9zM9 11h4v1H9zM4 14h9v1H4z" />
    </>
  ),
  cushion: (
    <>
      <path fill="#000" d="M1 6h2V5h14v1h2v3h-1v5h1v3h-2v1H3v-1H1v-3h1V9H1z" /><path fill="#8020a0" d="M3 6h14v3h-1v5h1v3H3v-3h1V9H3z" /><path fill="#c060e0" d="M4 7h11v1H4z" /><path fill="#ffc000" d="M2 7h1v1H2zM17 7h1v1h-1zM2 15h1v1H2zM17 15h1v1h-1zM9 11h2v2H9z" /><path fill="#000" d="M6 1h8v5H6z" /><path fill="#fff" d="M7 2h6v4H7z" />
    </>
  ),
  accent: (
    <>
      <path fill="#000" d="M2 2h16v1h1v10h-1v1h-7v1h-1v1H9v1H8v1H6v-4H2v-1H1V3h1z" /><path fill="#fff" d="M2 3h16v10h-8v1H9v1H8v1H7v-3H2z" /><path fill="#0050c0" d="M4 5h4v6H4z" /><path fill="#e0e0e0" d="M8 5h4v6H8z" /><path fill="#d02020" d="M12 5h4v6h-4z" />
    </>
  ),
  waxSeal: (
    <>
      <path fill="#000" d="M1 3h18v13H1z" /><path fill="#fff0c8" d="M2 4h16v11H2z" /><path fill="#a08040" d="M2 4h2v1h2v1h2v1h4V6h2V5h2V4h2v1h-2v1h-2v1h-2v1H8V7H6V6H4V5H2z" /><path fill="#600000" d="M7 7h6v1h1v5h-1v1H7v-1H6V8h1z" /><path fill="#d02020" d="M7 8h6v5H7z" /><path fill="#ff8080" d="M9 9h2v3H9z" />
    </>
  ),
  photo: (
    <>
      <path fill="#000" d="M2 1h16v18H2z" /><path fill="#fff" d="M3 2h14v16H3z" /><path fill="#80c0f0" d="M4 3h12v10H4z" /><path fill="#603008" d="M8 4h4v2H8z" /><path fill="#f0b080" d="M8 6h4v4H8z" /><path fill="#202080" d="M6 10h8v3H6z" /><path fill="#d02020" d="M5 15h2v1H5zM7 14h2v1H7zM9 15h3v1H9zM12 14h3v1h-3z" />
    </>
  ),
  waitingList: (
    <>
      <path fill="#000" d="M3 3h4V1h6v2h4v16H3z" /><path fill="#b07030" d="M4 4h12v14H4z" /><path fill="#fff" d="M5 5h10v12H5z" /><path fill="#c0c0c0" d="M8 2h4v3H8z" /><path fill="#d02020" d="M6 7h2v1H6zM6 10h2v1H6zM6 13h2v1H6z" /><path fill="#404040" d="M9 7h5v1H9zM9 10h4v1H9zM9 13h5v1H9z" />
    </>
  ),
  monocle: (
    <>
      <path fill="#604000" d="M6 1h7v1h2v2h1v7h-1v2h-2v1H6v-1H4v-2H3V4h1V2h2z" /><path fill="#ffc000" d="M6 2h7v1h2v8h-2v2H6v-2H4V3h2z" /><path fill="#c8f0ff" d="M7 4h5v1h1v5h-1v1H7v-1H6V5h1z" /><path fill="#fff" d="M7 5h2v2H7z" /><path fill="#604000" d="M14 13h1v2h1v2h-1v1h-2v1h-3v-1h3v-1h1v-2h-1v-1z" />
    </>
  ),
  fanClub: (
    <>
      <path fill="#000" d="M9 1h2v2h1v3h6v2h-1v1h-1v1h-1v3h1v5h-3v-1h-2v-1H9v1H7v1H4v-5h1v-3H4V9H3V8H2V6h6V3h1z" /><path fill="#ffc000" d="M9 3h2v4h5v1h-2v2h-1v3h1v3h-1v-1h-2v-1H9v1H7v1H6v-3h1v-3H6V8H4V7h5z" /><path fill="#fff0a0" d="M9 4h1v4H9z" />
    </>
  ),
  chandelier: (
    <>
      <path fill="#604000" d="M9 0h2v7h7v5h-3V9h-4v7H9V9H5v3H2V7h7z" /><path fill="#ffc000" d="M3 8h2v3H3zM15 8h2v3h-2zM5 8h10v1H5zM9 9h2v6H9z" /><path fill="#ffe860" d="M3 4h2v3H3zM15 4h2v3h-2z" /><path fill="#a0e0ff" d="M3 13h2v3H3zM15 13h2v3h-2zM9 17h2v2H9zM6 11h1v2H6zM13 11h1v2h-1z" />
    </>
  ),
  butler: (
    <>
      <path fill="#000" d="M7 1h6v2h1v5h-1v2h3v2h1v7H3v-7h1v-2h3V8H6V3h1z" /><path fill="#f0b080" d="M7 4h6v4h-1v2H8V8H7z" /><path fill="#000" d="M8 5h1v1H8zM11 5h1v1h-1zM9 7h2v1H9z" /><path fill="#fff" d="M8 11h4v7H8z" /><path fill="#d02020" d="M8 11h1v2H8zM11 11h1v2h-1zM9 12h2v1H9z" /><path fill="#404040" d="M4 12h3v6H4zM13 12h3v6h-3z" />
    </>
  ),
  marbleDesk: (
    <>
      <path fill="#000" d="M1 5h18v5h-2v9h-5v-9H8v9H3v-9H1z" /><path fill="#f0f0f0" d="M2 6h16v3H2zM4 10h3v8H4zM13 10h3v8h-3z" /><path fill="#a0a8b0" d="M4 6h1v1h2v1H6V7H4zM11 7h2v1h2v1h-3V8h-1zM5 11h1v3H5zM14 13h1v4h-1z" /><path fill="#000" d="M8 1h5v4H8z" /><path fill="#fff" d="M9 2h3v3H9z" />
    </>
  ),
  rope: (
    <>
      <path fill="#604000" d="M2 2h4v3H5v11h2v2H1v-2h2V5H2zM14 2h4v3h-1v11h2v2h-6v-2h2V5h-1z" /><path fill="#ffc000" d="M3 3h2v1H4v13H3zM15 3h2v1h-1v13h-1z" /><path fill="#600000" d="M5 6h2v2h1v1h4V8h1V6h2v3h-1v2h-1v1H7v-1H6V9H5z" /><path fill="#d02020" d="M5 7h1v2h1v1h6V9h1V7h1v1h-1v2h-1v1H7v-1H6V9H5z" />
    </>
  ),
  carpet: (
    <>
      <path fill="#604000" d="M1 3h2v14H1zM17 3h2v14h-2z" /><path fill="#ffc000" d="M1 2h2v2H1zM17 2h2v2h-2z" /><path fill="#600000" d="M7 3h6v4h1v4h1v4h1v4H4v-4h1v-4h1V7h1z" /><path fill="#d02020" d="M8 3h4v4h1v4h1v4h1v3H5v-3h1v-4h1V7h1z" /><path fill="#ff8080" d="M8 3h1v4H8v4H7v4H6v3H5v-3h1v-4h1V7h1z" />
    </>
  ),
  arms: (
    <>
      <path fill="#000" d="M2 2h16v9h-1v3h-2v2h-2v2h-2v1H9v-1H7v-2H5v-2H3v-3H2z" /><path fill="#0050a0" d="M3 3h7v8H3z" /><path fill="#d02020" d="M10 3h7v8h-7z" /><path fill="#ffc000" d="M4 11h12v2h-2v2h-2v2h-2v1h-1v-1H8v-2H6v-2H4z" /><path fill="#fff" d="M5 5h3v4H5zM12 5h4v1h-4zM12 8h4v1h-4z" /><path fill="#000" d="M6 5h1v2H6z" />
    </>
  ),
  perfume: (
    <>
      <path fill="#000" d="M8 4h5v3h3v1h1v10h-1v1H5v-1H4V8h1V7h3z" /><path fill="#ffc000" d="M9 5h3v2H9z" /><path fill="#ffc0e0" d="M5 8h11v10H5z" /><path fill="#ff70b0" d="M5 12h11v6H5z" /><path fill="#fff" d="M6 9h1v6H6zM9 13h4v3H9z" /><path fill="#80c8ff" d="M1 2h1v1H1zM3 4h1v1H3zM1 6h1v1H1zM5 3h1v1H5zM4 1h1v1H4z" />
    </>
  ),
  bodyguard: (
    <>
      <path fill="#000" d="M7 1h6v1h1v7h3v1h2v9H1v-9h2V9h3V2h1z" /><path fill="#f0b080" d="M7 3h6v5h-1v1H8V8H7z" /><path fill="#000" d="M6 4h8v2h-3V5H9v1H6zM9 7h3v1H9z" /><path fill="#404040" d="M3 11h4v7H2v-7zM13 11h5v7h-5z" /><path fill="#fff" d="M8 10h4v8H8z" /><path fill="#000" d="M9 11h2v6H9z" />
    </>
  ),
  paparazzi: (
    <>
      <path fill="#000" d="M2 6h4V4h6v2h6v12H2z" /><path fill="#606060" d="M3 7h14v10H3z" /><path fill="#c0c0c0" d="M7 5h4v2H7zM3 7h14v1H3z" /><path fill="#000" d="M7 9h6v1h1v5h-1v1H7v-1H6v-5h1z" /><path fill="#80c8ff" d="M8 10h4v5H8z" /><path fill="#fff" d="M8 10h2v2H8z" /><path fill="#ffff00" d="M15 1h1v2h2v1h-2v2h-1V4h-2V3h2z" />
    </>
  ),
  statue: (
    <>
      <path fill="#000" d="M8 0h4v1h1v4h2v5h-2v3h2v2h2v5H3v-5h2v-2h2v-3H5V5h2V1h1z" /><path fill="#b0b8b0" d="M8 1h4v4H8zM6 6h8v3H6zM8 9h4v4H8zM6 14h8v1H6z" /><path fill="#e0e8e0" d="M8 1h1v4H8zM6 6h3v1H6zM8 9h1v4H8z" /><path fill="#808880" d="M4 16h12v3H4z" /><path fill="#ffc000" d="M7 17h6v1H7z" />
    </>
  ),
  crown: (
    <>
      <path fill="#604000" d="M2 4h2v2h2V4h1V2h2v2h2V2h2v2h1v2h2V4h2v12H2z" /><path fill="#ffc000" d="M3 6h1v2h2V6h1V4h1v3h4V4h1v2h1v2h2V6h1v9H3z" /><path fill="#ff70b0" d="M4 12h12v2H4z" /><path fill="#00a820" d="M5 9h2v2H5zM13 9h2v2h-2z" /><path fill="#d02020" d="M9 9h2v2H9z" />
    </>
  ),
  biography: (
    <>
      <path fill="#000" d="M3 2h14v16H3z" /><path fill="#a02020" d="M4 3h12v12H4z" /><path fill="#601010" d="M4 3h2v12H4z" /><path fill="#fff" d="M5 16h11v1H5z" /><path fill="#ffc000" d="M8 4h6v1H8zM8 13h6v1H8z" /><path fill="#f0b080" d="M9 6h4v4H9z" /><path fill="#000" d="M9 6h4v1H9zM10 8h1v1h-1zM12 8h1v1h-1z" /><path fill="#0050a0" d="M8 10h6v2H8z" />
    </>
  ),
  postage: (
    <>
      <path fill="#000" d="M2 2h2v1h2V2h2v1h2V2h2v1h2V2h2v1h2v15H2z" /><path fill="#fff" d="M3 4h14v13H3z" /><path fill="#80c8ff" d="M4 5h12v11H4z" /><path fill="#f0b080" d="M5 9h1V7h1v2h1V6h1v6h1v3H6v-2H5zM11 9h1V6h1v3h1V7h1v5h-1v3h-3z" /><path fill="#d02020" d="M12 5h4v1h-4z" />
    </>
  ),
  fountain: (
    <>
      <path fill="#000" d="M8 8h4v4h6v5h-2v2H4v-2H2v-5h6z" /><path fill="#b0b8b0" d="M9 9h2v4h6v3H3v-3h6z" /><path fill="#808880" d="M5 16h10v2H5z" /><path fill="#40a0ff" d="M4 13h12v1H4zM9 2h2v6H9zM6 3h3v1H6zM11 3h3v1h-3zM5 4h1v4H5zM14 4h1v4h-1zM3 9h1v2H3zM16 9h1v2h-1z" /><path fill="#c8f0ff" d="M9 2h1v5H9zM5 9h1v2H5zM14 9h1v2h-1z" />
    </>
  ),
  orchestra: (
    <>
      <path fill="#000" d="M9 1h9v3h-1v9h-4v-3h2V5h-4v11H6v-4h3z" /><path fill="#0050a0" d="M10 2h7v2h-7z" /><path fill="#0050a0" d="M7 13h3v2H7zM14 11h2v1h-2z" /><path fill="#604000" d="M1 3h1v1h1v1h1v1h1v1H4V6H3V5H2V4H1zM2 15h1v3H2zM4 16h1v2H4z" /><path fill="#ffc000" d="M1 18h6v1H1z" />
    </>
  ),
  museum: (
    <>
      <path fill="#000" d="M9 1h2v1h3v1h3v1h2v3h-1v9h1v3H1v-3h1V7H1V4h2V3h3V2h3z" /><path fill="#f0e8d0" d="M9 2h2v1h3v1h3v2H3V4h3V3h3zM3 7h2v9H3zM7 7h2v9H7zM11 7h2v9h-2zM15 7h2v9h-2z" /><path fill="#b0a080" d="M2 17h16v1H2zM5 7h1v9H5zM9 7h1v9H9zM13 7h1v9h-1z" /><path fill="#ffc000" d="M9 3h2v2H9z" />
    </>
  ),
  autograph: (
    <>
      <path fill="#000" d="M15 1h3v3h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H7V9h1V8h1V7h1V6h1V5h1V4h1V3h1V2h1z" /><path fill="#0050a0" d="M15 2h2v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1V9H9V8h1V7h1V6h1V5h1V4h1V3h1z" /><path fill="#ffc000" d="M8 9h1v1h1v1H8z" /><path fill="#fff" d="M1 13h18v6H1z" /><path fill="#0050a0" d="M3 16h1v-2h1v3h1v-2h1v2h1v-1h2v1h1v-2h1v2h2v-1h2v1h-1v1H3z" />
    </>
  ),
  waxFigure: (
    <>
      <path fill="#000" d="M7 1h6v1h1v6h-1v1h2v1h1v6h2v3H2v-3h2v-6h1V9h2V8H6V2h1z" /><path fill="#ffe0a0" d="M7 3h6v5H7zM9 8h2v1H9z" /><path fill="#604000" d="M7 2h6v1H7z" /><path fill="#000" d="M8 4h1v1H8zM11 4h1v1h-1zM8 6h4v1H8z" /><path fill="#0050a0" d="M5 10h10v6H5z" /><path fill="#ffc000" d="M3 17h14v1H3z" /><path fill="#ffe0a0" d="M13 8h1v3h-1zM12 12h1v2h-1z" />
    </>
  ),
  anthem: (
    <>
      <path fill="#604000" d="M3 1h1v18H3z" /><path fill="#ffc000" d="M2 1h3v1H2z" /><path fill="#000" d="M4 2h14v10H4z" /><path fill="#d02020" d="M4 3h13v8H4z" /><path fill="#fff" d="M10 4h5v5h-2V6h-2v4H9V8h1z" />
    </>
  ),
  parade: (
    <>
      <path fill="#000" d="M3 7h14v8H3z" /><path fill="#d02020" d="M4 8h12v6H4z" /><path fill="#fff" d="M4 8h12v1H4zM4 13h12v1H4z" /><path fill="#ffc000" d="M5 9h1v1h1v1h1v1h1v1H8v-1H7v-1H6v-1H5zM14 9h1v1h-1v1h-1v1h-1v1h-1v-1h1v-1h1v-1h1z" /><path fill="#604000" d="M2 1h1v1h1v1h1v1h1v1h1v1H6V5H5V4H4V3H3V2H2zM17 1h1v1h-1v1h-1v1h-1v1h-1v1h-1V5h1V4h1V3h1V2h1z" /><path fill="#00a820" d="M1 16h2v2H1zM9 17h2v2H9z" /><path fill="#ff70b0" d="M5 17h2v2H5zM17 16h2v2h-2z" /><path fill="#40a0ff" d="M13 17h2v2h-2z" />
    </>
  ),
  bridge: (
    <>
      <path fill="#80c8ff" d="M0 15h20v4H0z" /><path fill="#fff" d="M2 16h4v1H2zM11 17h5v1h-5z" /><path fill="#a02020" d="M4 2h2v15H4zM14 2h2v15h-2zM0 11h20v2H0z" /><path fill="#601010" d="M0 13h20v1H0z" /><path fill="#a02020" d="M0 7h2v1H0zM2 5h1v2H2zM3 3h1v2H3zM6 4h1v2H6zM7 6h1v2H7zM8 8h4v1H8zM12 6h1v2h-1zM13 4h1v2h-1zM16 3h1v2h-1zM17 5h1v2h-1zM18 7h2v1h-2zM2 8h1v3H2zM8 9h1v2H8zM11 9h1v2h-1zM17 8h1v3h-1z" />
    </>
  ),
  planet: (
    <>
      <path fill="#000" d="M7 3h6v1h2v2h1v2h3v3h-2v1h-1v2h-1v2h-2v1H7v-1H5v-2H4v-1H1v-3h2V8h1V6h1V4h2z" /><path fill="#9060d0" d="M7 4h6v2h2v7h-2v3H7v-2H5V6h2z" /><path fill="#c8a0ff" d="M7 5h3v1H8v2H6V6h1z" /><path fill="#ffc000" d="M2 11h3v1h4v-1h4v-1h3V9h2v1h-2v1h-2v1h-4v1H5v-1H2z" /><path fill="#fff" d="M1 2h1v1H1zM17 2h1v1h-1zM17 17h1v1h-1zM3 17h1v1H3z" />
    </>
  ),
  holiday: (
    <>
      <path fill="#000" d="M2 3h16v16H2z" /><path fill="#fff" d="M3 4h14v14H3z" /><path fill="#d02020" d="M3 4h14v4H3z" /><path fill="#808080" d="M5 1h2v4H5zM13 1h2v4h-2z" /><path fill="#c0c0c0" d="M5 10h2v2H5zM13 10h2v2h-2zM5 14h2v2H5zM13 14h2v2h-2z" /><path fill="#ffc000" d="M9 9h2v2h2v2h-1v3h-1v-1H9v1H8v-3H7v-2h2z" />
    </>
  ),
  constellation: (
    <>
      <path fill="#101848" d="M0 0h20v20H0z" /><path fill="#6080c0" d="M5 4h1v1h1v1h1v1h1v1h1v1h1V8h1V7h1V6h1V5h1v1h-1v1h-1v1h-1v1h-1v5h1v1h1v1h1v1h-1v-1h-1v-1h-1v-1H9v1H8v1H7v1H6v-1h1v-1h1v-1h1V9H8V8H7V7H6V6H5z" /><path fill="#ffe060" d="M4 2h1v1h1v1H5v1H4V4H3V3h1zM15 3h1v1h1v1h-1v1h-1V5h-1V4h1zM9 7h2v2H9zM9 13h2v2H9zM5 16h2v2H5zM13 16h2v2h-2z" /><path fill="#fff" d="M2 10h1v1H2zM17 12h1v1h-1zM10 2h1v1h-1z" /><path fill="#d02020" d="M17 9h1v1h-1z" />
    </>
  ),
  timeZone: (
    <>
      <path fill="#000" d="M6 1h8v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2z" /><path fill="#4090e0" d="M6 2h8v2h2v2h2v8h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2z" /><path fill="#30a040" d="M5 4h4v2h1v3H8v2H6V9H4V6h1zM12 11h4v3h-2v2h-2z" /><path fill="#fff" d="M10 5h6v6h-6z" /><path fill="#000" d="M10 5h6v1h-6zM10 10h6v1h-6zM10 5h1v6h-1zM15 5h1v6h-1zM12 6h1v3h-1zM13 8h1v1h-1z" />
    </>
  ),
  themePark: (
    <>
      <path fill="#000" d="M7 1h6v1h2v2h2v2h1v6h-1v2h-2v1h1v2h1v2H3v-2h1v-2h1v-1H3v-2H2V6h1V4h2V2h2z" /><path fill="#a0d8ff" d="M7 2h6v2h2v2h2v6h-2v2h-2v1H7v-1H5v-2H3V6h2V4h2z" /><path fill="#808080" d="M9 2h2v13H9zM3 8h14v2H3zM5 4h2v2H5zM13 4h2v2h-2zM5 12h2v2H5zM13 12h2v2h-2zM7 15h1v3H7zM12 15h1v3h-1zM5 17h10v1H5z" /><path fill="#d02020" d="M8 1h4v2H8zM8 13h4v2H8z" /><path fill="#ffc000" d="M2 7h3v4H2zM15 7h3v4h-3z" /><path fill="#00a820" d="M8 7h4v4H8z" />
    </>
  ),
  element: (
    <>
      <path fill="#000" d="M2 2h16v16H2z" /><path fill="#c8f0a0" d="M3 3h14v14H3z" /><path fill="#408020" d="M3 3h14v1H3zM3 16h14v1H3zM3 3h1v14H3zM16 3h1v14h-1z" /><path fill="#000" d="M5 5h1v3H5zM7 5h2v1H7zM8 6h1v1H8zM7 7h1v1H7zM6 9h2v2h1v1h2v-1h1V9h2v2h-1v1h-1v1h-1v3H9v-3H8v-1H7v-1H6z" /><path fill="#d02020" d="M13 5h2v2h-2z" />
    </>
  ),
  weekday: (
    <>
      <path fill="#000" d="M1 4h18v13H1z" /><path fill="#fff" d="M2 5h16v11H2z" /><path fill="#808080" d="M2 5h4v11H2zM14 5h4v11h-4z" /><path fill="#c0c0c0" d="M3 6h2v2H3zM15 6h2v2h-2z" /><path fill="#0050a0" d="M7 2h6v16H7z" /><path fill="#ffc000" d="M8 3h4v3H8z" /><path fill="#fff" d="M8 8h4v1H8zM9 10h2v2h1v1h-1v1H9v-1H8v-1h1zM8 15h4v1H8z" />
    </>
  ),
  season: (
    <>
      <path fill="#000" d="M9 9h2v10H9zM3 1h14v10H3z" /><path fill="#40b0ff" d="M4 2h6v4H4z" /><path fill="#ffc000" d="M10 2h6v4h-6z" /><path fill="#e07020" d="M4 6h6v4H4z" /><path fill="#40a840" d="M10 6h6v4h-6z" /><path fill="#fff" d="M6 3h1v2H6zM5 4h3v-1H5zM8 4h4v4H8z" /><path fill="#9020a0" d="M9 5h2v2H9z" /><path fill="#806040" d="M5 18h10v1H5z" />
    </>
  ),
  newLetter: (
    <>
      <path fill="#000" d="M2 2h16v16H2z" /><path fill="#fff0b0" d="M3 3h14v14H3z" /><path fill="#c8a850" d="M3 15h14v2H3zM15 3h2v14h-2z" /><path fill="#0050a0" d="M5 4h2v2h1v2h3V6h1V4h2v3h-1v2h-2v2h3v2H8v2H6v-2H5v-2h3V9H7V8H6V6H5z" /><path fill="#d02020" d="M11 14h2v1h-2z" />
    </>
  ),
  newColor: (
    <>
      <path fill="#000" d="M3 6h14v13H3z" /><path fill="#c0c0c0" d="M4 9h12v9H4z" /><path fill="#fff" d="M5 10h1v7H5z" /><path fill="#808080" d="M4 7h12v2H4zM7 9h2v5H7zM11 9h2v3h-2zM14 10h2v8h-2z" /><path fill="#000" d="M5 2h10v1H5zM4 3h1v4H4zM15 3h1v4h-1z" /><path fill="#9098a0" d="M6 7h8v1H6z" />
    </>
  ),
  ocean: (
    <>
      <path fill="#a0d8ff" d="M1 2h18v7H1z" /><path fill="#0060b0" d="M1 9h18v9H1z" /><path fill="#40a0e0" d="M1 8h3v2H1zM6 8h4v2H6zM12 8h4v2h-4zM18 8h1v2h-1z" /><path fill="#fff" d="M2 8h2v1H2zM7 8h2v1H7zM13 8h2v1h-2z" /><path fill="#ff9020" d="M7 12h5v1h1v2h-1v1H7v-1H6v-2h1zM13 13h1v-1h1v4h-1v-1h-1z" /><path fill="#000" d="M8 13h1v1H8z" /><path fill="#806040" d="M15 3h1v5h-1z" /><path fill="#fff" d="M11 3h4v3h-4z" /><path fill="#d02020" d="M12 4h2v1h-2z" />
    </>
  ),
  law: (
    <>
      <path fill="#40a840" d="M1 17h18v2H1z" /><path fill="#806040" d="M3 8h2v9H3z" /><path fill="#208030" d="M1 2h9v6H1zM2 1h6v8H2z" /><path fill="#000" d="M11 9h6v1h1v5h-1v1h-6v-1h-1v-5h1z" /><path fill="#d02020" d="M11 10h6v5h-6z" /><path fill="#ff9090" d="M12 11h1v2h-1z" /><path fill="#806040" d="M14 7h1v3h-1z" /><path fill="#40c040" d="M15 7h2v1h-2z" /><path fill="#808080" d="M12 2h1v3h-1zM15 1h1v3h-1z" />
    </>
  ),
  millennium: (
    <>
      <path fill="#000" d="M1 4h18v11H1zM5 15h10v3H5z" /><path fill="#101848" d="M2 5h16v9H2z" /><path fill="#ffc000" d="M3 7h3v3H4v2h2v1H3V9h2V8H3zM7 7h3v6H7zM11 7h3v6h-3zM15 7h2v6h-2z" /><path fill="#101848" d="M8 8h1v4H8zM12 8h1v4h-1zM16 8h1v4h-1z" /><path fill="#ffc000" d="M17 7h1v6h-1z" /><path fill="#c0c0c0" d="M6 16h8v1H6z" /><path fill="#ff60a0" d="M3 1h1v1H3zM10 2h1v1h-1z" /><path fill="#40c0ff" d="M6 2h1v1H6zM16 1h1v1h-1z" /><path fill="#40c040" d="M13 1h1v1h-1z" />
    </>
  ),
  street: (
    <>
      <path fill="#404040" d="M9 1h2v18H9z" /><path fill="#000" d="M1 3h16l2 3-2 3H1z" /><path fill="#0050a0" d="M2 4h14l1 2-1 2H2z" /><path fill="#fff" d="M4 5h3v1H4zM8 5h2v1H8zM11 5h4v1h-4zM4 7h8V6H4z" /><path fill="#000" d="M5 11h10v5H5z" /><path fill="#fff" d="M6 12h8v3H6z" /><path fill="#d02020" d="M7 12h6v1H7zM9 13h2v2H9z" />
    </>
  ),
};
