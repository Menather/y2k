// Icônes de l'explorateur, dessinées en pixels pour le jeu, affichées à taille réelle.
const icon = { className: "icon", width: 20, height: 20, viewBox: "0 0 20 20", shapeRendering: "crispEdges", "aria-hidden": true } as const;

export function FolderIcon({ open = false }: { open?: boolean }) {
  return (
    <svg {...icon}>
      <path fill="#000" d="M2 3h7v1h1v1h8v12H1V4h1z" />
      <path fill="#ffe860" d="M2 4h7v1h1v1h7v10H2z" />
      <path fill="#fff" d="M2 6h15v1H2zM2 6h1v10H2z" />
      <path fill="#a08000" d="M16 7h1v9H3v-1h13z" />
      {open && <path fill="#000" d="M4 8h16v2h-1v3h-1v3h-1v1H1v-2h1v-3h1V9h1z" />}
      {open && <path fill="#ffffa0" d="M5 9h14v1h-1v3h-1v3H2v-1h1v-3h1v-2h1z" />}
    </svg>
  );
}

/** Le disque dur, à la racine. */
export const DriveIcon = () => (
  <svg {...icon}>
    <path fill="#000" d="M3 5h14v1h1v1h1v8H1V7h1V6h1z" />
    <path fill="#dfdfdf" d="M3 6h14v1h1v7H2V7h1z" />
    <path fill="#fff" d="M3 6h14v1H3zM2 7h1v7H2z" />
    <path fill="#808080" d="M2 9h16v1H2zM3 13h15v1H3z" />
    <path fill="#00c000" d="M14 11h2v1h-2z" />
    <path fill="#404040" d="M4 11h7v1H4z" />
  </svg>
);

export const DoneIcon = () => (
  <svg {...icon} width="16" height="16" viewBox="0 0 16 16">
    <path fill="#008000" d="M13 3h2v3h-2v2h-2v2H9v2H7v1H5v-1H4v-2H2V7h2v1h1v1h1V8h2V7h1V5h2V4h2z" />
  </svg>
);

export const UpIcon = () => (
  <svg {...icon}>
    <path fill="#000" d="M2 3h7v1h1v1h8v12H1V4h1z" />
    <path fill="#ffe860" d="M2 4h7v1h1v1h7v10H2z" />
    <path fill="#000" d="M8 7h1v1h1v1h1v1h1v1h-3v3h5v1H8v-4H5v-1h1V9h1V8h1z" />
  </svg>
);
