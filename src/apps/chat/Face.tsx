import type { ReactNode } from "react";
import type { InternId } from "../../game";

const skin = "M4 5h8v6h-1v1H5v-1H4zM3 7h1v2H3zM12 7h1v2h-1zM7 12h2v1H7z";

/** Un visage par stagiaire, dessiné sur une grille de 16. */
const FACES: Record<InternId, ReactNode> = {
  // Mèche, grand sourire et cravate trop longue.
  first: (
    <>
      <path fill="#a0e0d0" d="M0 0h16v16H0z" />
      <path fill="#a05010" d="M4 1h3V0h2v1h3v1h1v5h-1V4H8v1H5v2H3V3h1z" />
      <path fill="#f8c898" d={skin} />
      <path fill="#a05010" d="M4 4h4v1H5v1H4zM8 4h4v1H8z" />
      <path fill="#fff" d="M5 6h2v2H5zM9 6h2v2H9z" />
      <path fill="#000" d="M6 6h1v2H6zM9 6h1v2H9z" />
      <path fill="#a02020" d="M5 9h6v1h-1v1H6v-1H5z" />
      <path fill="#fff" d="M6 9h4v1H6zM2 14h1v-1h3v3H2zM10 13h3v1h1v2h-4zM6 13h4v3H6z" />
      <path fill="#e06000" d="M7 13h2v3H7z" />
    </>
  ),
  // Carré net, sourcil levé, micro-casque et veste violette.
  second: (
    <>
      <path fill="#f0c8e0" d="M0 0h16v16H0z" />
      <path fill="#301810" d="M4 1h8v1h1v1h1v9h-3V5H5v7H2V3h1V2h1z" />
      <path fill="#c08050" d={skin} />
      <path fill="#301810" d="M4 4h8v1H6v1H4zM5 6h2v1H5zM9 5h2v1H9z" />
      <path fill="#fff" d="M5 7h2v1H5zM9 7h2v1H9z" />
      <path fill="#000" d="M6 7h1v1H6zM9 7h1v1H9z" />
      <path fill="#d02040" d="M6 10h4v1H6z" />
      <path fill="#404040" d="M12 6h2v3h-1v2h-1v1h-2v-1h2z" />
      <path fill="#602080" d="M2 14h1v-1h10v1h1v2H2z" />
      <path fill="#fff" d="M6 13h4v1H9v1H7v-1H6z" />
    </>
  ),
  // Crâne nu, lunettes, moustache blanche et nœud papillon.
  third: (
    <>
      <path fill="#c8d0a0" d="M0 0h16v16H0z" />
      <path fill="#f0c0a0" d="M5 1h6v1h1v3H4V2h1z" />
      <path fill="#f0c0a0" d={skin} />
      <path fill="#fff" d="M3 4h1v3H3zM12 4h1v3h-1zM6 2h2v1H6z" />
      <path fill="#000" d="M4 6h3v1h2V6h3v3H9V7H7v2H4z" />
      <path fill="#d0f0ff" d="M5 7h1v1H5zM10 7h1v1h-1z" />
      <path fill="#fff" d="M5 9h6v1h1v1h-2v-1H6v1H4v-1h1z" />
      <path fill="#605040" d="M2 14h1v-1h10v1h1v2H2z" />
      <path fill="#fff" d="M6 13h4v3H6z" />
      <path fill="#a02020" d="M5 13h2v1h2v-1h2v2H9v-1H7v1H5z" />
    </>
  ),
  // Cheveux en brosse, bandeau rouge, toutes ses dents et maillot jaune.
  fourth: (
    <>
      <path fill="#90b8f0" d="M0 0h16v16H0z" />
      <path fill="#e8c030" d="M4 1h1V0h1v1h1V0h1v1h1V0h1v1h1V0h1v1h1v3H3V2h1z" />
      <path fill="#e8a878" d={skin} />
      <path fill="#d02020" d="M3 4h10v1H3zM13 5h1v2h-1z" />
      <path fill="#a07010" d="M5 5h2v1H5zM9 5h2v1H9z" />
      <path fill="#000" d="M5 6h2v2H5zM9 6h2v2H9z" />
      <path fill="#fff" d="M5 6h1v1H5zM9 6h1v1H9zM5 9h6v2H5z" />
      <path fill="#a0a0a0" d="M7 9h1v2H7zM9 9h1v2H9z" />
      <path fill="#ffd000" d="M2 14h1v-1h3v1h4v-1h3v1h1v2H2z" />
      <path fill="#e8a878" d="M6 13h4v1H6z" />
      <path fill="#0040a0" d="M7 15h2v1H7z" />
    </>
  ),
};

export function Face({ id, away }: { id: InternId; away: boolean }) {
  return (
    <svg className={`chat-face sunken${away ? " away" : ""}`} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {FACES[id]}
    </svg>
  );
}
