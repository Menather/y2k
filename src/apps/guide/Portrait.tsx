/** Mr Sylvester, penché vers l'écran du joueur. Dessiné en pixels pour le jeu, sur une grille de 32. */
export const Portrait = () => (
  <svg className="icon" width="64" height="64" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#008080" d="M0 0h32v32H0z" />
    {/* Costume, chemise et nœud papillon. */}
    <path fill="#000" d="M7 24h18v1h3v1h2v2h1v4H1v-4h1v-2h2v-1h3z" />
    <path fill="#606080" d="M7 25h18v1h3v1h1v2h1v3H2v-3h1v-2h1v-1h3z" />
    <path fill="#404060" d="M9 26h1v3h1v3h-1v-2H9zM22 26h1v4h-1v2h-1v-3h1z" />
    <path fill="#fff" d="M11 24h10v4h-1v2h-1v2h-6v-2h-1v-2h-1z" />
    <path fill="#800000" d="M11 26h3v1h4v-1h3v4h-3v-1h-4v1h-3z" />
    <path fill="#ff4040" d="M12 27h1v1h-1zM19 27h1v1h-1zM15 27h2v1h-2z" />
    {/* Tête chauve, oreilles, touffes de cheveux blancs. */}
    <path fill="#000" d="M11 2h10v1h2v1h1v2h1v5h2v6h-2v2h-1v2h-1v2h-2v1H11v-1H9v-2H8v-2H7v-2H5v-6h2V6h1V4h1V3h2z" />
    <path fill="#ffc8a0" d="M11 3h10v1h2v2h1v6h2v4h-2v2h-1v2h-1v2h-2v1h-8v-1h-2v-2H9v-2H8v-2H6v-4h2V6h1V4h2z" />
    <path fill="#e09870" d="M22 5h1v2h1v5h2v4h-2v2h-1v2h-1v2h-2v1h-8v-1h8v-1h1v-2h1v-2h1zM7 13h1v2H7z" />
    <path fill="#fff" d="M12 4h4v1h-3v1h-2V5h1z" />
    <path fill="#fff" d="M6 8h2v4H6zM5 9h1v3H5zM24 8h2v4h-2zM26 9h1v3h-1z" />
    <path fill="#c0c0c0" d="M6 11h2v1H6zM24 11h2v1h-2z" />
    {/* Sourcils, lunettes rondes, nez, sourire poli. */}
    <path fill="#c0c0c0" d="M10 8h4v1h-4zM18 8h4v1h-4z" />
    <path fill="#000" d="M10 10h4v1h1v1h2v-1h1v-1h4v1h1v3h-1v1h-4v-1h-1v-1h-2v1h-1v1h-4v-1H9v-3h1z" />
    <path fill="#d0ffff" d="M10 11h4v3h-4zM18 11h4v3h-4z" />
    <path fill="#000" d="M12 12h1v2h-1zM19 12h1v2h-1z" />
    <path fill="#e09870" d="M15 14h2v3h-3v-1h1z" />
    <path fill="#800000" d="M12 18h1v1h6v-1h1v1h-1v1h-6v-1h-1z" />
  </svg>
);
