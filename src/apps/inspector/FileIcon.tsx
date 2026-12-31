import type { Extension } from "../../game";

const COLORS: Record<Extension, string> = { TXT: "#404040", JPG: "#800080", DOC: "#000080", XLS: "#006000", ZIP: "#905000", EXE: "#006070", DLL: "#a01860", DAT: "#603818" };

const GLYPHS: Record<Extension, string> = {
  TXT: "M9 6h8v1H9zM9 9h8v1H9zM9 12h14v1H9z",
  JPG: "M9 5h9v1H9zM9 13h9v1H9zM9 6h1v7H9zM17 6h1v7h-1zM11 7h2v2h-2zM11 12v-1h1v-1h1v1h1v-2h1v1h1v2z",
  DOC: "M9 5h7v2H9zM9 9h9v1H9zM9 11h14v1H9zM9 13h11v1H9z",
  XLS: "M9 5h10v1H9zM9 8h10v1H9zM9 11h10v1H9zM9 14h10v1H9zM9 5h1v10H9zM13 5h1v10h-1zM18 5h1v10h-1z",
  EXE: "M9 4h14v3H9zM9 7h1v6H9zM22 7h1v6h-1zM9 13h14v1H9zM12 9h8v2h-8z",
  DLL: "M9 4h3v10H9zM13 4h3v10h-3zM17 6h3v8h-3zM8 14h15v1H8z",
  DAT: "M12 4h8v1h1v4h-1v1h-3v2h-3V8h4V6h-4v2h-3V5h1zM14 13h3v2h-3z",
  ZIP: "M12 2h2v2h-2zM14 4h2v2h-2zM12 6h2v2h-2zM14 8h2v2h-2zM12 10h4v4h-4z",
};

/** Une feuille cornée avec l'extension sur un bandeau. Sans fichier, une feuille vide. En petit, le bandeau reste muet. */
export function FileIcon({ extension, size = 64 }: { extension?: Extension; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 32 32" shapeRendering={size < 32 ? "auto" : "crispEdges"} aria-hidden="true">
      <path fill="#000" d="M5 1h16l6 6v24H5z" />
      <path fill="#fff" d="M6 2h14v6h6v22H6z" />
      <path fill="#c0c0c0" d="M21 3v4h4v-1h-1V5h-1V4h-1V3zM25 9h1v21H7v-1h18z" />
      {extension && (
        <>
          <path fill={extension === "TXT" ? "#808080" : COLORS[extension]} d={GLYPHS[extension]} />
          <path fill="#808080" d="M9 26h14v1H9z" />
          <path fill={COLORS[extension]} d="M2 15h28v9H2z" />
          {size >= 32 && <text x="16" y="22" fill="#fff" fontSize="7.5" fontWeight="bold" textAnchor="middle">{extension}</text>}
        </>
      )}
    </svg>
  );
}
