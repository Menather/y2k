/** Le visage d'un stagiaire, dessiné sur une grille de 16 : mèche, grand sourire et cravate trop longue. */
export function Face({ away }: { away: boolean }) {
  return (
    <svg className={`chat-face sunken${away ? " away" : ""}`} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#a0e0d0" d="M0 0h16v16H0z" />
      <path fill="#a05010" d="M4 1h3V0h2v1h3v1h1v5h-1V4H8v1H5v2H3V3h1z" />
      <path fill="#f8c898" d="M4 5h8v6h-1v1H5v-1H4zM3 7h1v2H3zM12 7h1v2h-1zM7 12h2v1H7z" />
      <path fill="#a05010" d="M4 4h4v1H5v1H4zM8 4h4v1H8z" />
      <path fill="#fff" d="M5 6h2v2H5zM9 6h2v2H9z" />
      <path fill="#000" d="M6 6h1v2H6zM9 6h1v2H9z" />
      <path fill="#a02020" d="M5 9h6v1h-1v1H6v-1H5z" />
      <path fill="#fff" d="M6 9h4v1H6zM2 14h1v-1h3v3H2zM10 13h3v1h1v2h-4zM6 13h4v3H6z" />
      <path fill="#e06000" d="M7 13h2v3H7z" />
    </svg>
  );
}
