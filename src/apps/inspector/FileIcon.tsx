import type { Extension } from "../../game";

const COLORS: Record<Extension, string> = { TXT: "#404040", JPG: "#800080", DOC: "#000080", XLS: "#006000" };

/** Une feuille cornée avec l'extension sur un bandeau. Sans fichier, une feuille vide. */
export function FileIcon({ extension }: { extension?: Extension }) {
  return (
    <svg className="icon" width="64" height="64" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#000" d="M5 1h16l6 6v24H5z" />
      <path fill="#fff" d="M6 2h14v6h6v22H6z" />
      <path fill="#c0c0c0" d="M21 3v4h4v-1h-1V5h-1V4h-1V3zM25 9h1v21H7v-1h18z" />
      {extension && (
        <>
          <path fill="#808080" d="M9 6h8v1H9zM9 9h8v1H9zM9 12h14v1H9zM9 26h14v1H9z" />
          <path fill={COLORS[extension]} d="M2 15h28v9H2z" />
          <text x="16" y="22" fill="#fff" fontSize="7.5" fontWeight="bold" textAnchor="middle">{extension}</text>
        </>
      )}
    </svg>
  );
}
