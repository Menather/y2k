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
};
