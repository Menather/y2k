import type { ReactNode } from "react";

// Icônes dessinées pour le jeu, sur une grille de 32 pixels (10 pour les boutons de fenêtre).
const drawings = {
  // Le soleil d'un nouveau millénaire qui se lève sur l'horizon.
  logo: (
    <>
      <path fill="#000" d="M9 5h14v2h3v3h2v3h2v7H2v-7h2v-3h2V7h3z" />
      <path fill="#ff8000" d="M10 7h12v2h3v3h2v3h1v4H4v-4h1v-3h2V9h3z" />
      <path fill="#ffff00" d="M12 11h8v2h3v3h1v3H8v-3h1v-3h3z" />
      <path fill="#fff" d="M13 13h4v2h-3v2h-2v-3h1z" />
      <path fill="#000080" d="M2 20h28v3H2zM5 25h22v2H5zM10 29h12v2H10z" />
      <path fill="#1084d0" d="M4 21h8v1H4zM18 21h6v1h-6zM9 25h7v1H9z" />
    </>
  ),
  // Une feuille quadrillée sous une loupe.
  inspector: (
    <>
      <path fill="#000" d="M3 1h16l6 6v23H3z" />
      <path fill="#fff" d="M4 2h14v6h6v21H4z" />
      <path fill="#c0c0c0" d="M19 3v4h4v-1h-1V5h-1V4h-1V3zM23 9h1v20H5v-1h18z" />
      <path fill="#000080" d="M6 5h9v2H6z" />
      <path fill="#808080" d="M6 10h13v1H6zM6 13h6v1H6zM6 16h4v1H6zM6 19h4v1H6zM6 22h5v1H6zM6 25h9v1H6z" />
      <path fill="#000" d="M15 11h7v1h2v2h1v7h-1v2h-2v1h-7v-1h-2v-2h-1v-7h1v-2h2z" />
      <path fill="#c0c0c0" d="M15 12h7v2h2v7h-2v2h-7v-2h-2v-7h2z" />
      <path fill="#a0ffff" d="M15 14h7v7h-7z" />
      <path fill="#fff" d="M16 14h3v1h-2v1h-1v2h-1v-3h1z" />
      <path fill="#ff0000" d="M18 15h2v3h-2zM18 19h2v1h-2z" />
      <path fill="#000" d="M23 22h2v1h1v1h1v1h1v1h1v1h1v3h-3v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-2h1z" />
      <path fill="#ff8000" d="M24 23h1v1h1v1h1v1h1v1h1v2h-1v-1h-1v-1h-1v-1h-1v-1h-1z" />
    </>
  ),
  // Une enveloppe cachetée.
  messages: (
    <>
      <path fill="#000" d="M1 6h30v21H1z" />
      <path fill="#ffffc0" d="M2 7h28v19H2z" />
      <path fill="#a89870" d="M3 25h27V8h-1v16H3z" />
      <path fill="#000" d="M2 7h2v2h2v2h2v2h2v2h2v2h2v1h4v-1h2v-2h2v-2h2v-2h2V9h2V7h2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v1h-4v-1h-2v-2h-2v-2H8v-2H6v-2H4V9H2z" />
      <path fill="#800000" d="M13 15h6v1h1v5h-1v1h-6v-1h-1v-5h1z" />
      <path fill="#ff0000" d="M13 16h6v4h-6z" />
      <path fill="#ff8080" d="M14 16h2v1h-1v1h-1z" />
    </>
  ),
  // Trois curseurs sur un boîtier beige.
  settings: (
    <>
      <path fill="#000" d="M2 3h28v26H2z" />
      <path fill="#e8dcc0" d="M3 4h26v24H3z" />
      <path fill="#fff" d="M3 4h26v1H3zM3 4h1v24H3z" />
      <path fill="#a89870" d="M28 5h1v23H4v-1h24z" />
      <path fill="#000" d="M8 7h2v18H8zM15 7h2v18h-2zM22 7h2v18h-2z" />
      <path fill="#000" d="M5 17h8v5H5zM12 9h8v5h-8zM19 14h8v5h-8z" />
      <path fill="#ff0000" d="M6 18h6v3H6z" />
      <path fill="#ffff00" d="M13 10h6v3h-6z" />
      <path fill="#0000c0" d="M20 15h6v3h-6z" />
      <path fill="#fff" d="M6 18h6v1H6zM13 10h6v1h-6zM20 15h6v1h-6z" />
    </>
  ),
  // Une feuille avec un ruban.
  report: (
    <>
      <path fill="#000" d="M4 1h24v26H4z" />
      <path fill="#fff" d="M5 2h22v24H5z" />
      <path fill="#c0c0c0" d="M26 3h1v23H6v-1h20z" />
      <path fill="#000080" d="M8 5h16v2H8z" />
      <path fill="#808080" d="M8 10h16v1H8zM8 13h16v1H8zM8 16h7v1H8zM8 19h7v1H8z" />
      <path fill="#000" d="M18 15h6v1h1v1h1v6h-1v8h-2v-1h-1v-1h-2v1h-1v1h-2v-8h-1v-6h1v-1h1z" />
      <path fill="#0000c0" d="M18 23h2v5h-1v1h-1zM22 23h2v6h-1v-1h-1z" />
      <path fill="#ff8000" d="M18 16h6v1h1v5h-1v1h-6v-1h-1v-5h1z" />
      <path fill="#ffff00" d="M19 17h4v5h-4z" />
    </>
  ),
  // Un classeur à tiroirs, dont un ouvert.
  explorer: (
    <>
      <path fill="#000" d="M7 1h19v30H7z" />
      <path fill="#dfdfdf" d="M8 2h15v28H8z" />
      <path fill="#808080" d="M23 2h2v28h-2zM8 10h15v1H8zM8 29h15v1H8z" />
      <path fill="#fff" d="M8 2h15v1H8zM8 2h1v8H8zM8 22h15v1H8z" />
      <path fill="#404040" d="M13 5h5v2h-5zM13 25h5v2h-5z" />
      <path fill="#ffff00" d="M6 9h5v1h9v4H6z" />
      <path fill="#808000" d="M6 9h1v4H6zM11 9h1v1h-1z" />
      <path fill="#fff" d="M9 11h10v2H9z" />
      <path fill="#000" d="M3 13h20v9H3z" />
      <path fill="#c0c0c0" d="M4 14h18v7H4z" />
      <path fill="#fff" d="M4 14h18v1H4zM4 14h1v7H4z" />
      <path fill="#404040" d="M10 17h6v2h-6z" />
    </>
  ),
  // Un écran beige et sa courbe d'activité.
  tasks: (
    <>
      <path fill="#000" d="M2 3h28v21H2zM10 24h12v3h4v3H6v-3h4z" />
      <path fill="#e8dcc0" d="M3 4h26v19H3zM11 24h10v3H11zM7 28h18v1H7z" />
      <path fill="#a89870" d="M28 5h1v18H4v-1h24zM11 26h10v1H11z" />
      <path fill="#000" d="M5 6h22v14H5z" />
      <path fill="#006000" d="M6 9h20v1H6zM6 13h20v1H6zM6 17h20v1H6zM10 7h1v12h-1zM15 7h1v12h-1zM20 7h1v12h-1z" />
      <path fill="#00ff00" d="M6 16h3v2H6zM8 13h2v4H8zM9 12h3v2H9zM11 13h2v4h-2zM12 16h3v2h-3zM14 10h2v7h-2zM15 8h3v2h-3zM17 9h2v6h-2zM18 14h4v2h-4zM21 11h2v4h-2zM22 10h4v2h-4z" />
      <path fill="#00c000" d="M24 21h2v1h-2z" />
    </>
  ),
  // Un engrenage qui se lance tout seul.
  autoexec: (
    <>
      <path fill="#000" d="M12 1h8v30h-8zM1 12h30v8H1zM4 4h7v7H4zM21 4h7v7h-7zM4 21h7v7H4zM21 21h7v7h-7zM6 6h20v20H6z" />
      <path fill="#c0c0c0" d="M13 2h6v28h-6zM2 13h28v6H2zM5 5h5v5H5zM22 5h5v5h-5zM5 22h5v5H5zM22 22h5v5h-5zM7 7h18v18H7z" />
      <path fill="#fff" d="M13 2h6v1h-6zM13 2h1v5h-1zM2 13h5v1H2zM2 13h1v6H2zM5 5h5v1H5zM5 5h1v5H5zM22 5h5v1h-5zM5 22h1v5H5zM7 7h1v18H7z" />
      <path fill="#808080" d="M18 25h1v5h-1zM25 18h5v1h-5zM26 6h1v4h-1zM26 22h1v5h-1zM22 26h5v1h-5zM5 26h5v1H5zM24 8h1v17h-1zM8 24h17v1H8z" />
      <path fill="#000" d="M10 9h12v14H10z" />
      <path fill="#00ff00" d="M12 11h2v1h2v1h2v1h2v4h-2v1h-2v1h-2v1h-2z" />
    </>
  ),
  // Deux bulles qui se répondent.
  chat: (
    <>
      <path fill="#000" d="M3 2h18v1h1v12h-1v1h-9v1h-1v1h-1v1H9v1H7v-4H3v-1H2V3h1z" />
      <path fill="#ffff80" d="M3 3h18v12h-9v1h-1v1h-1v1H9v1H8v-4H3z" />
      <path fill="#fff" d="M3 3h18v1H4v11H3z" />
      <path fill="#000080" d="M6 6h12v1H6zM6 9h9v1H6zM6 12h5v1H6z" />
      <path fill="#000" d="M14 17h15v1h1v9h-1v1h-3v4h-2v-1h-1v-1h-1v-1h-1v-1h-7v-1h-1v-9h1z" />
      <path fill="#1084d0" d="M14 18h15v9h-4v4h-1v-1h-1v-1h-1v-1h-1v-1h-7z" />
      <path fill="#80c8ff" d="M14 18h15v1H15v8h-1z" />
      <path fill="#fff" d="M17 22h2v2h-2zM21 22h2v2h-2zM25 22h2v2h-2z" />
    </>
  ),
  // Deux croches reliées, pour le raccourci du lecteur de musique.
  music: (
    <>
      <path fill="#000" d="M25 2h4v22h-1v2h-1v1h-2v1h-5v-1h-2v-2h-1v-3h1v-2h2v-1h4v-8h-1v1h-5v1h-4v15h-1v2h-1v1h-2v1H5v-1H3v-2H2v-3h1v-2h2v-1h4V5h5V4h5V3h6z" />
      <path fill="#0000c0" d="M25 3h3v21h-1v1h-1v1h-5v-1h-2v-3h2v-1h5V9h-2v1h-5v1h-5v16h-1v1h-1v1H6v-1H4v-3h2v-1h5V6h4V5h5V4h5z" />
      <path fill="#1084d0" d="M25 3h3v2h-3v1h-5v1h-5v1h-3V6h3V5h5V4h5zM6 24h3v1H7v1H5v-1h1zM21 21h3v1h-2v1h-2v-1h1z" />
    </>
  ),
  // Un éclair, pour le lecteur de musique.
  amp: (
    <>
      <path fill="#000" d="M15 1h12v3h-1v2h-1v2h-1v2h-1v1h5v3h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v1H6v-4h1v-2h1v-2h1v-2h1v-2H5v-3h1v-2h1v-2h1v-2h1V8h1V6h1V5h1V3h1V2h2z" />
      <path fill="#ffff00" d="M15 3h10v1h-1v2h-1v2h-1v2h-1v3h4v1h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2H9v1H8v-1h1v-2h1v-2h1v-2h1v-4H7v-1h1v-2h1v-2h1v-2h1V8h1V6h1V5h1V4h1z" />
      <path fill="#fff" d="M15 3h3v1h-1v2h-1v2h-1v2h-1v2h-1v1h-2v-1h1v-2h1V8h1V6h1V4h-1z" />
      <path fill="#ff8000" d="M23 5h1v1h-1v2h-1v2h-1V8h1V6h1zM21 14h2v2h-2v2h-2v2h-2v-1h1v-2h1v-1h2z" />
    </>
  ),
  // Une fiche avec un « i ».
  about: (
    <>
      <path fill="#000" d="M11 2h10v1h4v2h2v2h2v4h1v8h-1v4h-2v2h-2v2h-4v1h-3v3h-2v-1h-2v-2h-3v-1H7v-2H5v-2H3v-4H2v-8h1V7h2V5h2V3h4z" />
      <path fill="#fff" d="M11 3h10v2h4v2h2v4h1v8h-1v4h-2v2h-4v1h-4v2h-1v-2h-5v-2H7v-2H5v-4H3v-8h2V7h2V5h4z" />
      <path fill="#0000c0" d="M14 6h4v4h-4zM12 12h6v9h2v2h-8v-2h2v-7h-2z" />
    </>
  ),
  // Un interrupteur mural.
  shutDown: (
    <>
      <path fill="#000" d="M7 2h18v28H7z" />
      <path fill="#e8dcc0" d="M8 3h16v26H8z" />
      <path fill="#fff" d="M8 3h16v1H8zM8 3h1v26H8z" />
      <path fill="#a89870" d="M23 4h1v25H9v-1h14z" />
      <path fill="#000" d="M12 9h8v14h-8z" />
      <path fill="#808080" d="M13 10h6v5h-6z" />
      <path fill="#ff0000" d="M13 15h6v7h-6z" />
      <path fill="#ff8080" d="M13 15h6v1h-6z" />
      <path fill="#808080" d="M15 5h2v2h-2zM15 25h2v2h-2z" />
    </>
  ),
  // Une enceinte beige, qui joue ou barrée de rouge.
  soundOn: (
    <>
      <path fill="#000" d="M2 2h17v28H2z" />
      <path fill="#e8dcc0" d="M3 3h15v26H3z" />
      <path fill="#fff" d="M3 3h15v1H3zM3 3h1v26H3z" />
      <path fill="#a89870" d="M17 4h1v25H4v-1h13z" />
      <path fill="#000" d="M8 6h5v1h1v4h-1v1H8v-1H7V7h1zM8 15h5v1h2v2h1v5h-1v2h-2v1H8v-1H6v-2H5v-5h1v-2h2z" />
      <path fill="#808080" d="M9 18h3v1h1v3h-1v1H9v-1H8v-3h1z" />
      <path fill="#0000c0" d="M21 11h2v2h1v6h-1v2h-2v-3h1v-4h-1zM25 7h2v2h2v3h1v8h-1v3h-2v2h-2v-3h2v-3h1v-6h-1v-3h-2z" />
    </>
  ),
  soundOff: (
    <>
      <path fill="#000" d="M2 2h17v28H2z" />
      <path fill="#e8dcc0" d="M3 3h15v26H3z" />
      <path fill="#fff" d="M3 3h15v1H3zM3 3h1v26H3z" />
      <path fill="#a89870" d="M17 4h1v25H4v-1h13z" />
      <path fill="#000" d="M8 6h5v1h1v4h-1v1H8v-1H7V7h1zM8 15h5v1h2v2h1v5h-1v2h-2v1H8v-1H6v-2H5v-5h1v-2h2z" />
      <path fill="#808080" d="M9 18h3v1h1v3h-1v1H9v-1H8v-3h1z" />
      <path fill="#c00000" d="M12 11h4v2h2v2h2v2h2v-2h2v-2h2v-2h4v4h-2v2h-2v2h-2v2h2v2h2v2h2v4h-4v-2h-2v-2h-2v-2h-2v2h-2v2h-2v2h-4v-4h2v-2h2v-2h2v-2h-2v-2h-2v-2h-2z" />
    </>
  ),
  warning: (
    <>
      <path fill="#808080" d="M17 4h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v5H5v-2z" />
      <path fill="#000" d="M14 1h4v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v4H2v-4h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1V3h1z" />
      <path fill="#ffff00" d="M15 3h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2H4v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1z" />
      <path fill="#000" d="M14 10h4v7h-1v3h-2v-3h-1zM14 22h4v3h-4z" />
    </>
  ),
  minimize: <path d="M1 8h6v2H1z" />,
  maximize: <path fillRule="evenodd" d="M0 0h10v10H0zM1 2v7h8V2z" />,
  restore: <path fillRule="evenodd" d="M3 0h7v7H7v3H0V3h3zM4 2v1h3v3h2V2zM1 5v4h5V5z" />,
  close: <path d="M1 1h2v1h1v1h2V2h1V1h2v1H8v1H7v1H6v2h1v1h1v1h1v1H7V8H6V7H4v1H3v1H1V8h1V7h1V6h1V4H3V3H2V2H1z" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof drawings;

const SMALL_GRID: IconName[] = ["minimize", "maximize", "restore", "close"];

export function Icon({ name, size }: { name: IconName; size: number }) {
  const grid = SMALL_GRID.includes(name) ? 10 : 32;
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      // Pixels nets à taille réelle, lissés quand l'icône est réduite.
      shapeRendering={size < grid ? "auto" : "crispEdges"}
      aria-hidden="true"
    >
      {drawings[name]}
    </svg>
  );
}
